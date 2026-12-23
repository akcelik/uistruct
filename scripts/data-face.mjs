/**
 * FR-94-01, FR-94-02: one switch for the data's typeface, and it leaves code
 * blocks alone.
 *
 * `--mono` used to mean two things, code and readings, so an app could only
 * turn both off or keep both. Readings now read `--font-data`, which starts
 * as `--mono`. This walks every component page and every screen of the docs
 * site twice, as shipped and with `--font-data: var(--font)` on :root, and
 * reads the computed face of every element both times:
 *
 *   - as shipped, every reading still has the monospace face;
 *   - switched, nothing outside a code block has it, and nothing inside a
 *     code block changed;
 *   - the surfaces whose digits line up ask for tabular figures. Whether they
 *     get them is the face's business and is printed, not asserted: the DM
 *     Sans shipped here has no `tnum`, so in it the rule changes nothing;
 *   - an exported chart's labels carry the faces its screen shows.
 *
 * A surface that only appears after an action (a picked file's size) is not on
 * a page at rest, so the source is read too: the only rules in the library
 * that may name `--mono` are the ones listed in CODE.
 *
 *   node scripts/data-face.mjs
 */
import { createServer } from 'node:http';
import {
  createReadStream,
  existsSync,
  statSync,
  mkdtempSync,
  rmSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve(process.env.DATA_FACE_ROOT ?? 'dist/showcase/browser');
const PORT = Number(process.env.DATA_FACE_PORT ?? 4713);
const CDP = PORT + 4700;
/** Tabs reading pages side by side; each page is its own document. */
const TABS = 6;
const LIB = 'projects/strct/src';

/** Every rule in the library that may read --mono: the code surfaces. */
const CODE = [
  '.strct-code__lang',
  '.strct-code__pre',
  '.strct-diff__lang',
  '.strct-diff__skip',
  '.strct-diff__stat',
  '.strct-diff__table',
  '.strct-lv__line',
  'pre code',
];
/** Readings whose digits line up, so they must in a proportional face too. */
const ALIGNED = [
  '.strct-chart__ytick',
  '.strct-otp__box',
  '.strct-file__size',
  '.strct-range__value',
  '.strct-cp__hex',
  '.strct-cp__value',
  '.strct-wiz__pcount',
  '.strct-alertbar__pos',
  '.strct-heatmap__label--col',
  '.strct-dg td.strct-dg__cell--mono',
  '.strct-desc--mono .strct-desc__value',
  '.strct-tag--mono',
  '.strct-change--mono',
  '.strct-control--mono',
  '.strct-mono',
];

const registry = readFileSync('projects/showcase/src/app/docs/registry.ts', 'utf8');
const ROUTES = [
  '/',
  ...[
    ...readFileSync('projects/showcase/src/app/app.routes.ts', 'utf8').matchAll(
      /path: '([^':*]+)'/g,
    ),
  ]
    .map((m) => `/${m[1]}`)
    .filter((p) => p !== '/scenarios'),
  ...[...registry.matchAll(/^ {8}id: '([a-z0-9-]+)',$/gm)].map((m) => `/components/${m[1]}`),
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
  // 129 full loads of one site: let the tabs share what they already have.
  res.setHeader('Cache-Control', 'max-age=600');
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
    '--window-size=1440,900',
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

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  if (!ok) console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
};

// ── The source: who may name --mono ──────────────────────────────
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const readers = [];
for (const f of walk(LIB)) {
  if (!/\.(ts|css|scss)$/.test(f) || f.endsWith('.spec.ts')) continue;
  const css = readFileSync(f, 'utf8');
  for (const m of css.matchAll(/([^{};`/]+)\{[^{}]*font-family:\s*var\(--mono\)/g))
    readers.push(m[1].trim().split('\n').pop().trim());
}
check(
  'the only rules in the library that name --mono are the code surfaces',
  JSON.stringify([...new Set(readers)].sort()) === JSON.stringify([...CODE].sort()),
  [...new Set(readers)].filter((r) => !CODE.includes(r)).join(', ') || `${readers.length} readers`,
);

/** Every element's face, split by whether a code block holds it. */
const READ = `(() => {
  const mono = (f) => /mono/i.test(f);
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
  const out = { outside: [], inside: [], faces: [], digits: {} };
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('script, style')) continue;
    const f = getComputedStyle(el).fontFamily;
    out.faces.push(name(el) + ' | ' + f);
    if (el.closest('strct-code, strct-diff, strct-log-viewer, pre')) out.inside.push(name(el) + ' | ' + f);
    // The one sample that exists to show the --mono token itself.
    else if (mono(f) && !/var\\(--mono\\)/.test(el.getAttribute('style') ?? '')) out.outside.push(name(el));
  }
  for (const sel of ${JSON.stringify(ALIGNED)}) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const cs = getComputedStyle(el);
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;letter-spacing:0';
    probe.style.fontFamily = cs.fontFamily;
    probe.style.fontSize = '40px';
    probe.style.fontWeight = cs.fontWeight;
    probe.style.fontVariantNumeric = cs.fontVariantNumeric;
    document.body.append(probe);
    const w = [...'0123456789'].map((d) => { probe.textContent = d.repeat(10); return probe.getBoundingClientRect().width; });
    probe.style.fontVariantNumeric = 'normal';
    const n = [...'0123456789'].map((d) => { probe.textContent = d.repeat(10); return probe.getBoundingClientRect().width; });
    probe.remove();
    out.digits[sel] = { asks: cs.fontVariantNumeric, spread: Math.max(...w) - Math.min(...w), bare: Math.max(...n) - Math.min(...n) };
  }
  return out;
})()`;

const SWITCH = `document.documentElement.style.setProperty('--font-data', 'var(--font)')`;
const UNSWITCH = `document.documentElement.style.removeProperty('--font-data')`;

await cdpTarget();
const open = async () => {
  const t = await (
    await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })
  ).json();
  const { send } = await connect(t.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  return send;
};
/** Pages that never settled; a gate that read them half-drawn proved nothing. */
const unsettled = [];
const goto = async (send, route) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  // A page is read once its lazy examples are in and it has stopped growing:
  // a count that merely repeats once is a page still waiting for its chunk.
  let last = -1;
  let still = 0;
  for (let i = 0; i < 200; i++) {
    await sleep(50);
    const n = await evaluate(
      send,
      `(() => {
        if (location.pathname !== ${JSON.stringify(route)} || document.readyState !== 'complete') return -1;
        const ex = document.querySelector('#examples');
        if (location.pathname.startsWith('/components/') && !(ex && ex.querySelector('app-demo'))) return -1;
        return document.querySelectorAll('app-root *').length;
      })()`,
    );
    still = n > 40 && n === last ? still + 1 : 0;
    if (still === 5) return;
    last = n;
  }
  unsettled.push(route);
};

const dump = {};
const digits = {};
let elements = 0;
let shippedMono = 0;
const readRoute = async (send, route) => {
  await goto(send, route);
  const shipped = await evaluate(send, READ);
  await evaluate(send, SWITCH);
  await sleep(50);
  const switched = await evaluate(send, READ);
  await evaluate(send, UNSWITCH);
  dump[route] = shipped.faces;
  elements += shipped.faces.length;
  shippedMono += shipped.outside.length;
  check(
    `${route}: switched, nothing outside a code block is monospace`,
    switched.outside.length === 0 && shipped.faces.length > 40,
    `${switched.outside.length} of ${switched.faces.length}: ${[...new Set(switched.outside)].slice(0, 4).join(', ')}`,
  );
  const moved = shipped.inside.filter((x, i) => x !== switched.inside[i]);
  check(
    `${route}: switched, no code block changed face`,
    moved.length === 0,
    `${moved.length} of ${shipped.inside.length}: ${moved.slice(0, 3).join(', ')}`,
  );
  for (const [sel, d] of Object.entries(switched.digits)) digits[sel] ??= d;
};
const queue = [...ROUTES];
const tabs = await Promise.all(Array.from({ length: TABS }, open));
await Promise.all(
  tabs.map(async (send) => {
    for (let route = queue.shift(); route; route = queue.shift()) await readRoute(send, route);
  }),
);
if (process.env.DATA_FACE_DUMP) writeFileSync(process.env.DATA_FACE_DUMP, JSON.stringify(dump));
check('as shipped, the readings are still monospace', shippedMono > 100, `${shippedMono}`);

console.log('\n  Digit widths, switched (spread of ten digits x10 at 40px, px)');
for (const sel of ALIGNED) {
  const d = digits[sel];
  if (!d) {
    console.log(`  ${sel.padEnd(40)} not on a page at rest`);
    continue;
  }
  console.log(
    `  ${sel.padEnd(40)} ${d.spread.toFixed(2).padStart(7)}   without tabular-nums ${d.bare.toFixed(2)}`,
  );
  check(`${sel} asks for tabular figures`, d.asks === 'tabular-nums', d.asks);
}
for (const sel of ['.strct-chart__ytick', '.strct-otp__box', '.strct-range__value'])
  check(`${sel} was really on a page`, !!digits[sel]);
check('every page settled before it was read', unsettled.length === 0, unsettled.join(', '));

// ── The export: caught as the chart hands it over ────────────────
const send = tabs[0];
await goto(send, '/components/line');
for (const [state, js] of [
  ['as shipped', UNSWITCH],
  ['switched', SWITCH],
]) {
  await evaluate(send, js);
  const r = await evaluate(
    send,
    `(() => {
      const demo = document.querySelector('#line-zoom') ?? document.querySelector('[anchor="line-zoom"]');
      const real = XMLSerializer.prototype.serializeToString;
      let svg = '';
      XMLSerializer.prototype.serializeToString = function (n) { return (svg = real.call(this, n)); };
      const chart = [...document.querySelectorAll('strct-chart')].find((c) => demo.contains(c));
      demo.querySelector('button[strct-button]').click();
      XMLSerializer.prototype.serializeToString = real;
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      const faces = (a) => [...new Set([...doc.querySelectorAll('text[text-anchor="' + a + '"]')].map((t) => t.getAttribute('font-family')))];
      return {
        y: faces('end'),
        x: faces('middle'),
        screenY: getComputedStyle(chart.querySelector('.strct-chart__ytick')).fontFamily,
        screenX: getComputedStyle(chart.querySelector('.strct-chart__labels span')).fontFamily,
      };
    })()`,
  );
  console.log(
    `\n  export, ${state}: y ${r.y.join(' / ')}\n${' '.repeat(12 + state.length)}x ${r.x.join(' / ')}`,
  );
  check(
    `${state}, exported y labels wear the screen's face`,
    r.y.length === 1 && r.y[0] === r.screenY,
    `${r.y} vs ${r.screenY}`,
  );
  check(
    `${state}, exported x labels wear the screen's face`,
    r.x.length === 1 && r.x[0] === r.screenX,
    `${r.x} vs ${r.screenX}`,
  );
}

console.log(
  `\n  ${ROUTES.length} pages, ${elements} elements, ${shippedMono} monospace readings as shipped.`,
);
await closeChrome();
server.close();
const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error(`\n✗ ${failed.length} of ${checks.length} data-face checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} data-face checks passed.`);
process.exit(0);
