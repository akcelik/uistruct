/**
 * A fly-out inside a menu opens because someone asked for it.
 *
 * Until 7.29.0 a parent entry opened its fly-out on `mouseenter` and closed it
 * on `mouseleave`. Nobody had to ask: crossing the row on the way to the entry
 * below it was enough, and the panel then vanished when the pointer moved on.
 * So the one entry in the menu that needed a decision was the only one that
 * acted on a pointer merely passing over it, and `aria-expanded` flipped twice
 * for a reader who never wanted the panel.
 *
 * The rest of this menu opens on a click. The fly-out now does too, and the
 * pointer's only job is to mark the row it is on.
 *
 * None of that can be asked of jsdom: `mouseenter` there is a dispatched
 * object, and what matters is what Chrome does with a real pointer crossing a
 * real row — whether the panel appears, whether the mark follows the pointer
 * anyway, whether an open panel survives the pointer leaving, and where the
 * panel lands when it does open. So it is asked of a browser, with real mouse
 * and key events, on the docs site's own right-click demo.
 *
 *   ng build showcase && node scripts/menu-flyout.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4726;
const CDP = 9426;

if (!existsSync(ROOT)) {
  console.error(`Missing ${ROOT} — run: npx ng build showcase`);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  let p = resolve(join(ROOT, rel));
  if (p !== ROOT && !p.startsWith(ROOT + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (!existsSync(p) || statSync(p).isDirectory()) p = join(ROOT, 'index.html');
  res.setHeader('Content-Type', MIME[extname(p)] ?? 'application/octet-stream');
  createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1'); // loopback only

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
// Chrome clears its own scoped profile only when it exits by itself, and this
// script kills it. Hand it a directory we own and wait for it to be gone.
const profileDir = mkdtempSync(join(tmpdir(), 'strct-gate-'));
const dropProfile = () => {
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    /* best effort — a stray temp directory must not fail a gate */
  }
};
async function closeChrome() {
  const gone = new Promise((r) => chrome.once('exit', r));
  chrome.kill('SIGTERM');
  await Promise.race([gone, sleep(5000)]);
  dropProfile();
}
process.on('exit', () => {
  chrome.kill('SIGKILL');
  dropProfile();
});

const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${CDP}`,
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1600,1400',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  throw new Error('Chrome never exposed a page target.');
}

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let i = 0;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++i;
      pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  return new Promise((res) => (ws.onopen = () => res({ send })));
}

async function evaluate(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

/**
 * The menu as it stands: the top panel's own entries (never the fly-out's),
 * each one's mark and what it tells assistive tech, plus the fly-out if there
 * is one and where it sits relative to the menu that owns it.
 */
const STATE = `(() => {
  const host = document.querySelector('.strct-menu-host:not(.strct-menu__subpanel)');
  if (!host) return { open: false };
  const box = (el) => {
    const b = el.getBoundingClientRect();
    return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1),
             left: +b.left.toFixed(1), right: +b.right.toFixed(1), top: +b.top.toFixed(1), bottom: +b.bottom.toFixed(1) };
  };
  const rows = [...host.querySelectorAll(':scope > .strct-menu > .strct-menu__wrap > .strct-menu__item')].map((b) => ({
    label: (b.querySelector('.strct-menu__label')?.textContent ?? '').trim(),
    active: b.classList.contains('strct-menu__item--active'),
    haspopup: b.getAttribute('aria-haspopup'),
    expanded: b.getAttribute('aria-expanded'),
    focused: b === document.activeElement,
    box: box(b),
  }));
  const sub = host.querySelector('.strct-menu__subpanel');
  return {
    open: true,
    rows,
    box: box(host),
    sub: sub
      ? {
          box: box(sub),
          entries: [...sub.querySelectorAll('.strct-menu__item')].map((b) =>
            (b.querySelector('.strct-menu__label')?.textContent ?? '').trim(),
          ),
        }
      : null,
    echo: (document.querySelector('.ctx-echo')?.textContent ?? '').trim(),
  };
})()`;

const checks = [];
const problems = [];
const check = (ok, line) => {
  checks.push(ok);
  if (!ok) problems.push(line);
};
let seen = 0;
/**
 * One line per step, marked by what the checks in that step did. A gate that
 * throws on the first failure cannot say how much else broke, which is the
 * one thing a teeth test needs from it.
 */
const note = (line) => {
  const ok = problems.length === seen;
  seen = problems.length;
  console.log(`${ok ? '✓' : '✗'} ${line}`);
};
let up = false;

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  up = true;

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1500,
    height: 1100,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/contextmenu` });
  for (let i = 0; i < 80; i++) {
    if (await evaluate(send, `!!document.querySelector('.ctx-target')`)) break;
    await sleep(250);
  }
  await evaluate(
    send,
    `document.querySelector('.ctx-target').scrollIntoView({ block: 'center' })`,
  );
  await sleep(400);

  const read = () => evaluate(send, STATE);
  const at = async (type, x, y, button = 'none', clickCount = 0) =>
    send('Input.dispatchMouseEvent', { type, x, y, button, clickCount });
  const move = async (box) => {
    await at('mouseMoved', Math.round(box.left + box.w / 2), Math.round(box.top + box.h / 2));
    await sleep(220);
    return read();
  };
  const press = async (box, button = 'left') => {
    const x = Math.round(box.left + box.w / 2);
    const y = Math.round(box.top + box.h / 2);
    await at('mousePressed', x, y, button, 1);
    await at('mouseReleased', x, y, button, 1);
    await sleep(260);
    return read();
  };
  const key = async (k, code, vk) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
    await sleep(220);
    return read();
  };
  const row = (s, label) => s.rows.find((r) => r.label === label);
  /** Right-click the demo panel, which is how this menu is opened at all. */
  const openMenu = async () => {
    const t = await evaluate(
      send,
      `(() => { const b = document.querySelector('.ctx-target').getBoundingClientRect();
         return { left: b.left, top: b.top, w: b.width, h: b.height }; })()`,
    );
    await press({ left: t.left, top: t.top, w: t.w, h: t.h }, 'right');
    return read();
  };

  // ── The menu opens at all, and the parent says it has a fly-out ──
  let s = await openMenu();
  check(s.open, 'a right-click on the demo panel opened no menu — the gate cannot ask anything');
  if (!s.open) throw new Error('no menu');
  const parent = row(s, 'Power');
  check(!!parent, `the demo menu has no "Power" entry (got: ${s.rows.map((r) => r.label).join(', ')})`);
  check(
    parent?.haspopup === 'menu' && parent?.expanded === 'false',
    `the parent entry says aria-haspopup=${parent?.haspopup} aria-expanded=${parent?.expanded}, ` +
      `expected menu / false`,
  );
  check(s.sub === null, 'a fly-out was already open before anything was pointed at or clicked');

  // ── A real pointer crossing the parent opens nothing ──
  s = await move(parent.box);
  const hovered = row(s, 'Power');
  check(
    s.sub === null,
    'the pointer crossed the parent entry and a fly-out opened — nobody asked for it',
  );
  check(
    hovered?.expanded === 'false',
    `aria-expanded went to ${hovered?.expanded} on a pointer that only passed over the row`,
  );
  check(
    hovered?.active === true,
    'the pointer did not mark the row it is on — marking is the pointer\'s one job here',
  );
  note(
    `pointer: crossing "Power" leaves the fly-out shut (aria-expanded=${hovered?.expanded}) ` +
      `and marks the row (--active=${hovered?.active})`,
  );

  // ── A click opens it ──
  s = await press(parent.box);
  const clicked = row(s, 'Power');
  check(s.sub !== null, 'a click on the parent entry did not open its fly-out');
  check(
    clicked?.expanded === 'true',
    `the open fly-out's parent says aria-expanded=${clicked?.expanded}`,
  );
  check(
    (s.sub?.entries ?? []).join(',') === 'Power on,Power off,Restart',
    `the fly-out holds ${JSON.stringify(s.sub?.entries)}`,
  );
  // Where it lands: beside the menu, not over it. The claim the comments make
  // about this behaviour has to be the one the browser shows.
  // Where it lands, measured, because the reason the comments in menu.ts give
  // for this change has to be the one the browser shows. It opens to the SIDE:
  // it covers no entry of its own menu, and what it does cover is the page
  // beside the menu — which is why it opening unasked was worth fixing.
  const overlap = s.sub
    ? Math.max(0, Math.min(s.sub.box.right, s.box.right) - Math.max(s.sub.box.left, s.box.left))
    : -1;
  check(
    overlap >= 0 && overlap <= 4,
    `the fly-out spans x ${s.sub?.box.left}–${s.sub?.box.right} against a menu spanning ` +
      `${s.box.left}–${s.box.right}: ${overlap}px of overlap, so it sits over its own menu ` +
      `rather than beside it`,
  );
  check(
    !!s.sub && s.sub.box.left > s.box.left,
    'the fly-out does not open to the side of the menu at all',
  );
  note(
    s.sub
      ? `click: the fly-out opens with ${s.sub.entries.length} entries beside the menu — ` +
          `menu x ${s.box.left}–${s.box.right} (${s.box.w}px), panel x ${s.sub.box.left}–` +
          `${s.sub.box.right}, ${overlap}px of overlap, panel top ${s.sub.box.top} against the ` +
          `parent row's ${clicked?.box.top}: it covers the page beside the menu, not the menu`
      : `click: no fly-out to measure — the click left none open`,
  );

  // ── It stays open when the pointer moves away, and the mark follows ──
  const other = row(s, 'Delete');
  s = await move(other.box);
  check(
    s.sub !== null,
    'the fly-out shut when the pointer left its parent — reading it meant not moving the pointer',
  );
  check(
    row(s, 'Power')?.expanded === 'true',
    'the parent stopped saying it was expanded while its fly-out was still on screen',
  );
  check(row(s, 'Delete')?.active === true, 'the mark did not follow the pointer to another entry');
  note(
    `it stays: the pointer moved to "Delete" (marked=${row(s, 'Delete')?.active}) and the ` +
      `fly-out is ${s.sub ? 'still open' : 'gone'} (Power aria-expanded=` +
      `${row(s, 'Power')?.expanded})`,
  );

  // ── The same click shuts it ──
  s = await press(row(s, 'Power').box);
  check(s.sub === null, 'a second click on the parent did not shut its fly-out');
  check(row(s, 'Power')?.expanded === 'false', 'the parent kept saying expanded after the fly-out shut');
  note(`toggle: a second click leaves the fly-out ${s.sub ? 'open' : 'shut'}`);

  // ── The keyboard is untouched: → opens, ← shuts ──
  s = await key('ArrowDown', 'ArrowDown', 40);
  for (let i = 0; i < 6 && row(s, 'Power')?.focused !== true; i++) {
    s = await key('ArrowDown', 'ArrowDown', 40);
  }
  check(row(s, 'Power')?.focused === true, 'ArrowDown never reached the parent entry');
  s = await key('ArrowRight', 'ArrowRight', 39);
  check(s.sub !== null, '→ on the parent entry no longer opens the fly-out');
  s = await key('ArrowLeft', 'ArrowLeft', 37);
  check(s.sub === null, '← no longer shuts the fly-out');
  note('keyboard: → opens and ← shuts, as before');

  // ── A pick inside the fly-out still picks, and the menu goes ──
  s = await press(row(s, 'Power').box);
  check(s.sub !== null, 'the fly-out would not open for the pick');
  const entry = await evaluate(
    send,
    `(() => { const el = [...document.querySelectorAll('.strct-menu__subpanel .strct-menu__item')]
         .find((x) => x.textContent.trim() === 'Power off');
       if (!el) return null;
       const b = el.getBoundingClientRect();
       return { left: b.left, top: b.top, w: b.width, h: b.height }; })()`,
  );
  check(entry !== null, 'there was no "Power off" entry on screen to pick');
  if (entry) s = await press(entry);
  check(s.open === false, 'the menu stayed open after an entry inside the fly-out was picked');
  const echo = await evaluate(
    send,
    `(document.querySelector('.ctx-echo')?.textContent ?? '').trim()`,
  );
  check(
    /Power off/.test(echo),
    `the demo reports "${echo}" after picking "Power off" inside the fly-out`,
  );
  note(`pick: the entry reported "${echo}" and the menu is ${s.open ? 'still open' : 'closed'}`);
} finally {
  if (up) {
    try {
      await closeChrome();
    } catch {
      chrome.kill('SIGKILL');
      dropProfile();
    }
  }
  server.close();
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks.length} menu-flyout checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} menu-flyout checks passed.`);
