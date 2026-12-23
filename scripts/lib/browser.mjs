/**
 * What every browser gate needs before it can measure anything: the built
 * showcase on a loopback port, a headless Chrome that is gone when the gate
 * is, and a way to ask the page a question and wait for the answer.
 *
 * Until 2026-12-23 each of the 34 browser gates carried its own copy of this:
 * 19,281 lines of scripts, about a hundred of them the same in every file. The
 * copies had drifted in the ways copies do, and each drift was a way for a gate
 * to be wrong without failing:
 *
 * - **Fixed ports.** Three pairs of gates had picked the same one, so they
 *   could not run at the same time: one of them died with EADDRINUSE. Both
 *   ports are now whatever the system hands out.
 * - **A question that did not wait for its answer.** 24 of the 33 `evaluate`
 *   helpers did not await a promise, and handed back `{}` for one. A check
 *   written as `ok = await evaluate(...)` then passed on an empty object, which
 *   is truthy. `scripts/wiring-panel.mjs` shipped such a check in 8.9.0's first
 *   push. There is one `evaluate` now and it always waits.
 * - **A read taken before the page had finished.** A fixed `sleep` is a bet on
 *   how fast the machine is, and CI is slower than the machine the bet was made
 *   on. `until` and `settled` wait for the page instead, and
 *   `GATE_CPU_SLOWDOWN=4` slows the page's CPU so that a bet shows up here
 *   rather than on a pull request.
 *
 *   GATE_ROOT=<dir>         serve this build instead of dist/showcase/browser
 *   GATE_CPU_SLOWDOWN=<n>   throttle the page's CPU n times (1 = off); every
 *                           deadline below is given n times as long, because a
 *                           slowed page may be slow and may not be read early
 *   CHROME_BIN=<path>       the browser to drive
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync, spawn } from 'node:child_process';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/** How much slower than this machine the page's CPU is made to run, and how
 *  much longer `until`, `settled` and `clickBox` therefore wait before giving up. */
const SLOWDOWN = Math.max(1, Number(process.env.GATE_CPU_SLOWDOWN) || 1);

/**
 * Serve a build and start a browser on it.
 *
 * `root` is the gate's own way of being pointed at another build (an env
 * variable or an argument it has always taken); `GATE_ROOT` does the same for
 * every gate at once. `flags` are the Chrome switches the gate adds to the ones
 * every gate needs: its window size, whether scrollbars are drawn.
 */
export async function startGate({ root, flags = [] } = {}) {
  const ROOT = resolve(root ?? process.env.GATE_ROOT ?? 'dist/showcase/browser');
  if (!existsSync(join(ROOT, 'index.html'))) {
    console.error(`Missing ${join(ROOT, 'index.html')} — run: npx ng build showcase`);
    process.exit(1);
  }

  const server = createServer((req, res) => {
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    // Never serve outside the build: `/../../etc/passwd`, `%2e%2e%2f…`.
    let p = resolve(join(ROOT, rel));
    if (p !== ROOT && !p.startsWith(ROOT + sep)) {
      res.writeHead(403).end();
      return;
    }
    if (!existsSync(p) || statSync(p).isDirectory()) p = join(ROOT, 'index.html');
    res.setHeader('Content-Type', MIME[extname(p)] ?? 'application/octet-stream');
    createReadStream(p).pipe(res);
  });
  // Port 0, loopback only: the system picks a free one, and the build is never
  // on the LAN.
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const PORT = server.address().port;

  const chromeBin =
    process.env.CHROME_BIN ??
    ['google-chrome', 'google-chrome-stable', 'chromium-browser', 'chromium'].find((b) => {
      try {
        execSync(`command -v ${b}`, { stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    });
  if (!chromeBin) {
    console.error('No Chrome/Chromium binary found (set CHROME_BIN).');
    process.exit(1);
  }
  // Chrome clears its own scoped profile only when it exits by itself, and a
  // gate kills it. Hand it a directory we own and wait for it to be gone.
  const profileDir = mkdtempSync(join(tmpdir(), 'strct-gate-'));
  const dropProfile = () => {
    try {
      rmSync(profileDir, { recursive: true, force: true, maxRetries: 5 });
    } catch {
      /* best effort — a stray temp directory must not fail a gate */
    }
  };
  const chrome = spawn(
    chromeBin,
    [
      '--headless=new',
      `--user-data-dir=${profileDir}`,
      // 0: Chrome picks the port and writes it into its profile.
      '--remote-debugging-port=0',
      '--no-sandbox',
      '--disable-gpu',
      ...flags,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let exited = false;
  chrome.once('exit', () => (exited = true));
  async function closeChrome() {
    if (!exited) {
      const gone = new Promise((r) => chrome.once('exit', r));
      chrome.kill('SIGTERM');
      await Promise.race([gone, sleep(5000)]);
    }
    dropProfile();
  }
  // A throw on the way to closeChrome must not leave the browser or its
  // profile behind. SIGKILL skips the flush, so nothing re-creates it.
  process.on('exit', () => {
    chrome.kill('SIGKILL');
    dropProfile();
  });

  const portFile = join(profileDir, 'DevToolsActivePort');
  let CDP = 0;
  for (let i = 0; i < 300 && !CDP; i++) {
    if (exited) break;
    try {
      CDP = Number(readFileSync(portFile, 'utf8').split('\n')[0]) || 0;
    } catch {
      /* not written yet */
    }
    if (!CDP) await sleep(100);
  }
  if (!CDP) {
    console.error(
      `Chrome did not open a debugging port within 30s (${chromeBin}${exited ? ', and it has exited' : ''}).`,
    );
    process.exit(1);
  }

  /** The page target, once Chrome has one. */
  async function cdpTarget() {
    for (let i = 0; i < 120; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
        const page = list.find((t) => t.type === 'page');
        if (page) return page;
      } catch {
        /* retry until Chrome is up */
      }
      await sleep(250);
    }
    throw new Error(`Chrome never exposed a page target on port ${CDP}.`);
  }

  /**
   * A page in a window of its own, as a session. For a gate that reads several
   * pages side by side and needs each of them drawn.
   *
   * A tab opened beside another is hidden, and a hidden page is given no
   * frames: nothing animates, no ResizeObserver is delivered, and a wait for
   * the next frame never ends. Measured here with six of each: one of six
   * tabs drew, six of six windows did. A tab is enough for a gate that only
   * asks for computed styles and boxes, which are worked out on demand.
   */
  let browser;
  async function openWindow() {
    await cdpTarget();
    if (!browser) {
      const version = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json();
      browser = await connect(version.webSocketDebuggerUrl, { page: false });
    }
    const { targetId } = await browser.send('Target.createTarget', {
      url: 'about:blank',
      newWindow: true,
    });
    return connect(`ws://127.0.0.1:${CDP}/devtools/page/${targetId}`);
  }

  return { ROOT, PORT, CDP, server, chrome, closeChrome, dropProfile, cdpTarget, openWindow };
}

/**
 * A DevTools session on one target: `send` a command and get its result, `on`
 * for the events it emits.
 */
export async function connect(url, { page = true } = {}) {
  const ws = new WebSocket(url);
  const pending = new Map();
  const listeners = new Map();
  let i = 0;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method) {
      for (const fn of listeners.get(m.method) ?? []) fn(m.params);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++i;
      pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = () => rej(new Error(`Could not open a DevTools session on ${url}`));
  });
  // The slowdown is a page's: the browser itself has no CPU to throttle.
  if (page && SLOWDOWN > 1) await send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN });
  return { send, on, ws };
}

/**
 * Ask the page for a value. A promise is waited for: without that the answer to
 * an async question is `{}`, which is truthy, and a check built on it cannot
 * fail.
 */
export async function evaluate(send, expression) {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

/**
 * Wait until the page says yes, and hand back what it said. For "the grid has
 * rows" or "the dialog is open": a state the page reaches, at whatever speed
 * the machine has.
 */
export async function until(send, expression, { timeout = 15000, every = 50 } = {}) {
  timeout *= SLOWDOWN;
  const t0 = Date.now();
  for (;;) {
    const value = await evaluate(send, expression).catch(() => undefined);
    if (value) return value;
    if (Date.now() - t0 > timeout)
      throw new Error(`Not true within ${timeout}ms: ${expression.trim().slice(0, 160)}`);
    await sleep(every);
  }
}

/** Is a transition or a one-off animation still playing anywhere on the page?
 *  One that repeats for ever (a spinner, a pulse) is how the page rests. */
const MOVING = `document.getAnimations().some((a) =>
  (a.playState === 'running' || a.pending) &&
  Number.isFinite(Number(a.effect?.getComputedTiming().endTime ?? Infinity)))`;

/**
 * Wait until a reading stops changing, and hand back the reading. For a layout
 * that is corrected a frame or two after it is first drawn: this waits for it
 * to hold still, not for it to be right, so a value that settles wrong is read
 * as wrong and the check that follows still fails. `ready` says when a reading
 * is one at all (the grid is on the page), never what it should be.
 *
 * Still means two things, and the second is not optional on a slow machine:
 * the reading has not changed for `quiet` ms, and no transition is in flight.
 * A page that is starved of frames shows one value for longer than `quiet`
 * half way through a fade, and `scripts/wiring-compact.mjs` read a cable at
 * full strength that way. `motion: false` is for a page that never stops
 * animating on purpose.
 */
export async function settled(
  send,
  expression,
  { quiet = 300, timeout = 15000, every = 50, ready = () => true, motion = true } = {},
) {
  timeout *= SLOWDOWN;
  const t0 = Date.now();
  let last;
  let since = Date.now();
  let readings = 0;
  let moving = false;
  for (;;) {
    const now = JSON.stringify(await evaluate(send, expression).catch(() => undefined));
    moving = motion && !!(await evaluate(send, MOVING).catch(() => false));
    if (now !== last) {
      last = now;
      since = Date.now();
      readings++;
    } else if (
      now !== undefined &&
      !moving &&
      Date.now() - since >= quiet &&
      ready(JSON.parse(now))
    ) {
      return JSON.parse(now);
    }
    if (Date.now() - t0 > timeout) {
      // Which of the three it was is the first thing anyone reading a red run
      // needs: a page that never arrived, one that never stopped moving, or
      // one whose animation never ended.
      const still = Date.now() - since;
      throw new Error(
        (still < quiet
          ? `Never held still for ${quiet}ms within ${timeout}ms (${readings} different readings)`
          : moving
            ? `A transition was still playing after ${timeout}ms (the reading itself unchanged for ${still}ms)`
            : `Not ready within ${timeout}ms (unchanged for the last ${still}ms)`) +
          `: ${expression.trim().slice(0, 160)}`,
      );
    }
    await sleep(every);
  }
}

/**
 * Where to click an element: its box, once it has stopped moving and a click at
 * its centre would land on it. `element` is an expression for the element;
 * null when there is none.
 *
 * A box read straight after the viewport changes is where the element was a
 * frame ago. `scripts/combobox-multi.mjs` clicked there at 420px, hit a link in
 * the navigation that had not folded away yet, and left the page: 4 of 6 runs
 * with six gates going at once.
 */
export async function clickBox(send, element, { timeout = 10000 } = {}) {
  const expression = `(() => {
    const el = ${element};
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { left: r.left, top: r.top, w: r.width, h: r.height, hit: !!hit && (hit === el || el.contains(hit)) };
  })()`;
  const t0 = Date.now();
  for (;;) {
    const box = await settled(send, expression, { quiet: 150, timeout });
    if (!box || box.hit || Date.now() - t0 > timeout * SLOWDOWN) return box;
    await sleep(100);
  }
}
