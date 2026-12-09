/**
 * FR-90-02 / FR-90-03: every column is a target of its own, and the ring that
 * says which column is picked stays visible in both modes.
 *
 * Two claims the specs cannot reach. The first is a hit area. A column is a
 * fraction of its slot wide and can be 2px tall, so what makes it pointable is
 * the slot, top to bottom — and the component works that out from a real
 * `getBoundingClientRect`, which a unit test does not have (`idxAt` returns
 * null there). So this walks the 64-column chart with the keyboard first, to
 * learn which slot and which name the component gives each index, and then
 * points at each of those slots at three heights and demands the same name
 * back. Hover, keyboard and the slot geometry have to agree 64 times.
 *
 * The second is colour. A 2px accent outline has to read against the surface
 * behind it in light and in dark, so the ring is picked with the keyboard in
 * both modes and its contrast is measured off the rendered page.
 *
 *   node scripts/bar-interaction.mjs
 */
import { createServer } from 'node:http';
import {
  createReadStream,
  existsSync,
  statSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4731;
const CDP = 9431;
const ROUTE = '/components/bar';
/** The ask's own floor for an outline against the surface behind it. */
const RING_FLOOR = 3;
/** What the product allows, and so what the composition has to survive. */
const COLUMNS = 64;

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

const profileDir = mkdtempSync(join(tmpdir(), 'strct-gate-'));
const dropProfile = () => {
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    /* best effort — a stray temp directory must not fail a gate */
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${CDP}`,
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1400,1000',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
process.on('exit', () => {
  chrome.kill('SIGKILL');
  dropProfile();
});
async function closeChrome() {
  const gone = new Promise((r) => chrome.once('exit', r));
  chrome.kill('SIGTERM');
  await Promise.race([gone, sleep(5000)]);
  dropProfile();
}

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
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

/**
 * Two frames and a beat. A signal set by a dispatched event is rendered on
 * Angular's next frame, and reading in the same frame returns the old drawing.
 */
const SETTLE = `await new Promise((r) =>
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 16))));`;

const problems = [];
const report = {};
let chrome_ok = false;

try {
  const target = await cdpTarget();
  chrome_ok = true;
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${ROUTE}` });
  for (let i = 0; i < 80; i++) {
    if (await evaluate(send, `!!document.querySelector('#bar-dense-chart .strct-chart__bar--seg')`))
      break;
    await sleep(250);
  }

  // ── FR-90-02: 64 slots, each one a target of its own ────────────────────
  const hit = await evaluate(
    send,
    `(async () => {
       const svg = document.querySelector('#bar-dense-chart strct-chart svg');
       if (!svg) return { error: 'the 64-column bar demo is not on the page' };
       const box = svg.getBoundingClientRect();
       const vb = svg.viewBox.baseVal;
       const scale = box.width / vb.width;
       const columns = new Set(
         [...svg.querySelectorAll('.strct-chart__bar--seg')].map((r) => r.getAttribute('x')),
       ).size;
       const key = (k) => {
         svg.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
       };
       const read = () => {
         const lift = svg.querySelector('.strct-chart__lift');
         const tip = document.querySelector('#bar-dense-chart .strct-chart__tip-l');
         return lift
           ? {
               x: parseFloat(lift.getAttribute('x')),
               w: parseFloat(lift.getAttribute('width')),
               y: parseFloat(lift.getAttribute('y')),
               h: parseFloat(lift.getAttribute('height')),
               label: tip ? tip.textContent.trim() : null,
             }
           : null;
       };

       // What the keyboard says each index is: the slot it lifts and the name
       // the tooltip gives it.
       svg.focus();
       key('Home');
       ${SETTLE}
       const walk = [];
       for (let i = 0; i < columns; i++) {
         walk.push(read());
         key('ArrowRight');
         ${SETTLE}
       }
       if (walk.some((w) => w === null)) return { error: 'the keyboard walk lifted nothing' };

       // Now point at each of those slots, at three heights, and see whether
       // the pointer lands on the same column the keyboard did.
       const misses = [];
       for (let i = 0; i < walk.length; i++) {
         const w = walk[i];
         const cx = box.left + (w.x + w.w / 2) * scale;
         for (const [where, vy] of [
           ['top', w.y + 2],
           ['middle', w.y + w.h / 2],
           ['floor', w.y + w.h - 2],
         ]) {
           svg.dispatchEvent(
             new PointerEvent('pointermove', {
               clientX: cx,
               clientY: box.top + vy * (box.height / vb.height),
               bubbles: true,
             }),
           );
           ${SETTLE}
           const got = read();
           if (!got || got.label !== w.label || Math.abs(got.x - w.x) > 0.5)
             misses.push({
               i,
               where,
               want: w.label,
               got: got ? got.label : null,
               drift: got ? +(got.x - w.x).toFixed(1) : null,
             });
         }
       }
       return {
         columns,
         slot: walk[0].w,
         unitPx: scale,
         widthPx: box.width,
         names: walk.map((w) => w.label),
         steps: walk.slice(1).map((w, i) => +(w.x - walk[i].x).toFixed(3)),
         misses,
       };
     })()`,
  );

  if (hit.error) problems.push(hit.error);
  else {
    const named = new Set(hit.names.filter(Boolean));
    const step = hit.steps[0];
    report.hit = {
      columns: hit.columns,
      widthPx: Math.round(hit.widthPx),
      slotPx: +(hit.slot * hit.unitPx).toFixed(2),
      distinctNames: named.size,
      misses: hit.misses.length,
    };
    console.log(
      `  hit area    ${hit.columns} columns in ${Math.round(hit.widthPx)}px — ` +
        `slot ${hit.slot.toFixed(2)} units, ${named.size} distinct names, ` +
        `${hit.columns * 3 - hit.misses.length}/${hit.columns * 3} pointer reads agree with the keyboard`,
    );
    if (hit.columns !== COLUMNS)
      problems.push(`the dense demo draws ${hit.columns} columns; the ask is ${COLUMNS}`);
    if (named.size !== hit.columns)
      problems.push(
        `${hit.columns} columns but only ${named.size} distinct names in the tooltip — ` +
          `a column the pointer cannot name is not its own target`,
      );
    if (hit.steps.some((s) => Math.abs(s - step) > 0.01))
      problems.push(
        `the slots are not evenly spaced (${Math.min(...hit.steps)}…${Math.max(...hit.steps)})`,
      );
    for (const m of hit.misses.slice(0, 8))
      problems.push(
        `pointing at column ${m.i} (${m.want}) near the slot's ${m.where} gave ` +
          `${m.got === null ? 'nothing' : '"' + m.got + '"'}` +
          (m.drift ? ` (${m.drift} units off)` : ''),
      );
    if (hit.misses.length > 8)
      problems.push(`…and ${hit.misses.length - 8} more pointer reads that missed their column`);
  }

  // ── FR-90-03: the ring, in both modes ───────────────────────────────────
  const root = await evaluate(send, `document.documentElement.getAttribute('data-theme')`);
  for (const mode of ['dark', 'light']) {
    const ring = await evaluate(
      send,
      `(async () => {
         document.documentElement.setAttribute('data-theme', ${JSON.stringify(mode)});
         const svg = document.querySelector('#bar-capacity-chart strct-chart svg');
         if (!svg) return { error: 'the capacity bar demo is not on the page' };
         svg.focus();
         // Escape first: picking the same column twice clears the choice, so
         // the second mode has to start from nothing picked.
         svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
         ${SETTLE}
         svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
         ${SETTLE}
         svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
         ${SETTLE}
         const r = svg.querySelector('.strct-chart__ring');
         if (!r) return { error: 'Enter picked no column in ' + ${JSON.stringify(mode)} };
         // The surface behind the ring: the nearest painted ancestor, since the
         // chart itself draws no background.
         let surface = null;
         for (let el = svg; el; el = el.parentElement) {
           const bg = getComputedStyle(el).backgroundColor;
           const a = (bg.match(/[\\d.]+/g) ?? [])[3];
           if (bg && bg !== 'transparent' && a !== '0') {
             surface = { color: bg, from: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '') };
             break;
           }
         }
         const cs = getComputedStyle(r);
         return {
           stroke: cs.stroke,
           width: cs.strokeWidth,
           fill: cs.fill,
           surface,
           picked: document.querySelector('#bar-capacity-chart + .chart-note')?.textContent?.trim() ?? null,
         };
       })()`,
    );
    if (ring.error) {
      problems.push(ring.error);
      continue;
    }
    if (!ring.surface) {
      problems.push(`nothing paints a background behind the ring in ${mode}`);
      continue;
    }
    const parse = (c) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    const lum = (c) => {
      const [r, g, b] = parse(c).map(lin);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [hi, lo] = [lum(ring.stroke), lum(ring.surface.color)].sort((a, b) => b - a);
    const against = (hi + 0.05) / (lo + 0.05);
    report[mode] = {
      stroke: ring.stroke,
      width: ring.width,
      surface: ring.surface.color,
      contrast: +against.toFixed(2),
    };
    console.log(
      `  ring ${mode.padEnd(5)}  ${ring.stroke} at ${ring.width} on ${ring.surface.color} ` +
        `(${ring.surface.from}) — ${against.toFixed(2)}:1`,
    );
    if (ring.fill !== 'none')
      problems.push(`the ring is filled (${ring.fill}) in ${mode}; it has to be an outline`);
    if (parseFloat(ring.width) < 2)
      problems.push(`the ring is ${ring.width} in ${mode}; the ask is 2px`);
    if (against < RING_FLOOR)
      problems.push(
        `the ring is ${against.toFixed(2)}:1 against the surface in ${mode}, under ${RING_FLOOR}:1 — ` +
          `a choice nobody can see is not a choice`,
      );
  }
  await evaluate(
    send,
    root
      ? `document.documentElement.setAttribute('data-theme', ${JSON.stringify(root)})`
      : `document.documentElement.removeAttribute('data-theme')`,
  );

  // ── FR-90-05: two threshold labels, 11px of line between them ───────────
  const thr = await evaluate(
    send,
    `(async () => {
       const host = document.querySelector('#bar-capacity-chart');
       const svg = host?.querySelector('strct-chart svg');
       if (!svg) return { error: 'the capacity bar demo is not on the page' };
       const box = svg.getBoundingClientRect();
       const unit = box.height / svg.viewBox.baseVal.height;
       const lines = [...svg.querySelectorAll('.strct-chart__threshold')].map((l) =>
         parseFloat(l.getAttribute('y1')),
       );
       const labels = [...host.querySelectorAll('.strct-chart__thr')].map((el) => {
         const r = el.getBoundingClientRect();
         return { text: el.textContent.trim(), top: r.top - box.top, bottom: r.bottom - box.top, h: r.height };
       });
       return { lines: lines.sort((a, b) => a - b), labels, unit, plotH: box.height };
     })()`,
  );
  if (thr.error) problems.push(thr.error);
  else if (thr.lines.length < 2 || thr.labels.length < 2)
    problems.push(
      `the capacity demo draws ${thr.lines.length} threshold lines and ${thr.labels.length} labels; ` +
        `this measures two of each`,
    );
  else {
    const [a, b] = thr.labels.sort((p, q) => p.top - q.top);
    const lineGap = (thr.lines[1] - thr.lines[0]) * thr.unit;
    const overlap = a.bottom - b.top;
    report.thresholds = {
      lineGapPx: +lineGap.toFixed(2),
      labelHeightPx: +a.h.toFixed(2),
      overlapPx: +overlap.toFixed(2),
      labels: [a.text, b.text],
    };
    console.log(
      `  thresholds  lines ${lineGap.toFixed(1)}px apart, labels ${a.h.toFixed(1)}px tall — ` +
        `overlap ${overlap.toFixed(1)}px ("${a.text}" over "${b.text}")`,
    );
    if (lineGap >= a.h)
      problems.push(
        `the two thresholds are ${lineGap.toFixed(1)}px apart and a label is ${a.h.toFixed(1)}px tall, ` +
          `so this is not the crowded case the ask is about`,
      );
    if (overlap > 0)
      problems.push(
        `the threshold labels overlap by ${overlap.toFixed(1)}px — ` +
          `on a capacity card the label is the VM's name, so an unreadable one hides which VM is stranded`,
      );
    for (const l of [a, b])
      if (l.top < 0 || l.bottom > thr.plotH)
        problems.push(
          `the label "${l.text}" is outside the plot (${l.top.toFixed(1)}…${l.bottom.toFixed(1)} of ${thr.plotH.toFixed(0)}px)`,
        );
  }

  writeFileSync('bar-interaction.json', JSON.stringify(report, null, 2));
} finally {
  if (chrome_ok) await closeChrome();
  else {
    chrome.kill('SIGTERM');
    await sleep(500);
    dropProfile();
  }
  server.close();
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('\n✓ 64 columns, each its own target; the ring reads in both modes.');
