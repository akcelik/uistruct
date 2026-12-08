/**
 * FR-88-01: a gap in a sparkline is a gap on screen, and a lone reading is a dot.
 *
 * The specs can see the DOM — two polylines instead of one, a run of one point
 * written `"70,29 70,29"` — but the DOM is not the claim. The claim is what a
 * reader sees, and two of this feature's pixels come from CSS the specs never
 * touch: `stroke-linecap: round` is the whole reason a repeated point paints at
 * all (a one-point polyline paints nothing, and a `<circle>` would arrive as an
 * ellipse under `preserveAspectRatio="none"`), and `vector-effect:
 * non-scaling-stroke` is what gives it a width. Change either and every spec
 * still passes while the lone reading disappears.
 *
 * So this reads pixels off the shipped page. The ink mask is the difference
 * between the sparkline rendered and the same frame with its SVG hidden, which
 * makes the measurement independent of theme and of whatever the card behind it
 * is painted with.
 *
 * Two assertions, both of them things the old "null is 0" code got wrong:
 *   · Disk I/O — [48, 55, null, null, 61, 58, 64, null, 70] — has no ink in
 *     either gap. Reading null as 0 drew a line down to the floor and back,
 *     which is a dip: an outage that looks like a measurement.
 *   · IOPS — one reading in seven — paints ink, and paints it only around the
 *     one sample's own column.
 *
 *   node scripts/sparkline-gaps.mjs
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
import { PNG } from 'pngjs';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4729;
const CDP = 9429;
const ROUTE = '/components/sparkline';
const SCALE = 2;

/**
 * What must be empty, and what must be inked, in viewBox x units (0..100) so
 * the windows are read off the data rather than off a pixel width.
 *
 * The windows stop short of the readings that bound them, because a round line
 * cap puts half a stroke width past its own point and antialiasing puts a
 * little more: INSET is that clearance, in x units at this width — a stroke is
 * ~1.5px of a 140px box, so 2 units is comfortably over half of it.
 */
const INSET = 2;
const TARGETS = [
  {
    label: 'Disk I/O',
    // 9 readings → a step of 12.5. Gaps at indices 2–3 and 7.
    empty: [
      [1 * 12.5 + INSET, 4 * 12.5 - INSET],
      [6 * 12.5 + INSET, 8 * 12.5 - INSET],
    ],
    // The runs on either side must actually be there, or "no ink in the gap"
    // is satisfied by a sparkline that drew nothing at all.
    inked: [
      [0, 1 * 12.5],
      [4 * 12.5, 6 * 12.5],
    ],
  },
  {
    label: 'IOPS',
    // 7 readings, one of them real, at index 3 → the middle, x = 50.
    inked: [[50 - INSET, 50 + INSET]],
    empty: [
      [0, 50 - 3 * INSET],
      [50 + 3 * INSET, 100],
    ],
  },
];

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
    `--force-device-scale-factor=${SCALE}`,
    '--window-size=1280,900',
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

/** The sparkline's box on the page, and a handle the next calls can reuse. */
async function locate(send, label) {
  return evaluate(
    send,
    `(() => {
       const row = [...document.querySelectorAll('.spark-row')].find(
         (r) => r.querySelector('.spark-lbl')?.textContent?.trim() === ${JSON.stringify(label)},
       );
       const svg = row?.querySelector('svg');
       if (!svg) return null;
       window.__gateSvg = svg;
       const b = svg.getBoundingClientRect();
       return { x: b.x, y: b.y, width: b.width, height: b.height };
     })()`,
  );
}

async function shoot(send, box) {
  // Let the frame the last style change asked for actually land: without this
  // both captures come back identical and every window reads as empty.
  await evaluate(
    send,
    `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`,
  );
  await sleep(120);
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: SCALE },
  });
  return PNG.sync.read(Buffer.from(data, 'base64'));
}

/**
 * Ink per pixel column: how many pixels in that column differ from the same
 * frame with the SVG hidden. Difference, not darkness, so the card behind it
 * and the theme on it are both out of the measurement.
 */
function inkColumns(drawn, blank) {
  const cols = new Array(drawn.width).fill(0);
  for (let y = 0; y < drawn.height; y++) {
    for (let x = 0; x < drawn.width; x++) {
      const i = (y * drawn.width + x) * 4;
      const d =
        Math.abs(drawn.data[i] - blank.data[i]) +
        Math.abs(drawn.data[i + 1] - blank.data[i + 1]) +
        Math.abs(drawn.data[i + 2] - blank.data[i + 2]);
      if (d > 24) cols[x]++;
    }
  }
  return cols;
}

const problems = [];
const report = [];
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
  await sleep(2500);

  for (const t of TARGETS) {
    const box = await locate(send, t.label);
    if (!box) {
      problems.push(`no sparkline on ${ROUTE} labelled "${t.label}"`);
      continue;
    }
    const drawn = await shoot(send, box);
    await evaluate(send, `(window.__gateSvg.style.visibility = 'hidden'), true`);
    const blank = await shoot(send, box);
    await evaluate(send, `(window.__gateSvg.style.visibility = ''), true`);

    const cols = inkColumns(drawn, blank);
    // viewBox x unit → pixel column in the capture.
    const px = (unit) => Math.round((unit / 100) * cols.length);
    const sum = (from, to) => cols.slice(Math.max(0, px(from)), px(to)).reduce((a, b) => a + b, 0);

    for (const [from, to] of t.empty) {
      const ink = sum(from, to);
      report.push({ label: t.label, window: [from, to], want: 'empty', ink });
      if (ink > 0)
        problems.push(
          `${t.label}: ${ink} inked pixel(s) between x=${from} and x=${to}, where the series has no reading — ` +
            `a gap drawn through is an outage that reads as a measurement`,
        );
    }
    for (const [from, to] of t.inked) {
      const ink = sum(from, to);
      report.push({ label: t.label, window: [from, to], want: 'inked', ink });
      if (ink === 0)
        problems.push(
          `${t.label}: nothing painted between x=${from} and x=${to}, where the series has readings — ` +
            `a lone reading needs stroke-linecap: round to paint at all`,
        );
    }
    console.log(
      `  ${t.label.padEnd(10)} ${cols.reduce((a, b) => a + b, 0)} inked px across ${cols.length} columns`,
    );
  }

  writeFileSync('sparkline-gaps.json', JSON.stringify({ route: ROUTE, report }, null, 2));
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
console.log('\n✓ gaps paint nothing, and a lone reading paints a dot.');
