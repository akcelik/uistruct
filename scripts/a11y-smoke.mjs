/**
 * A11y smoke: serves the built showcase, drives headless Chrome over raw CDP
 * (no puppeteer dependency — Node 22's built-in WebSocket), injects axe-core on
 * key routes and fails on serious/critical violations. Also saves a screenshot
 * per route (uploaded as CI artifacts for a visual paper trail).
 *
 * Usage: node scripts/a11y-smoke.mjs [distDir]
 */
import { createServer } from 'node:http';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync, spawn } from 'node:child_process';

const ROOT = resolve(process.argv[2] ?? 'dist/showcase/browser');
const PORT = 4173;
const ROUTES = [
  '/',
  '/foundations/theming',
  '/foundations/icons',
  // 8.1.0: three panels rendering the same two components under three label
  // regimes. A provider that changes an aria-label is exactly the kind of
  // change that can leave a control unnamed.
  '/foundations/labels',
  '/components/button',
  '/components/line',
  '/components/tree',
  '/components/datagrid',
  // BUG-49-05 shipped because this page was not covered: a custom element
  // between <dl> and its dt / dd is invalid, and axe says so.
  '/components/description-list',
  // FR-49-08 puts real heading elements inside cards and FR-49-01 makes list
  // rows wrap; both pages carry demos those changes touch.
  '/components/card',
  // FR-67-06 tints a warning and a critical surface on all three of these.
  // The card was already here; the alert's tint shipped in 7.0.0 with no axe
  // run over it at all, and the hero's arrives in 7.4.0. A tone is only worth
  // having if the words on it are still readable.
  '/components/alert',
  '/components/alert-bar',
  '/components/state-ribbon',
  '/components/hero',
  '/components/list',
  // FR-71-01: a diagram whose ports are buttons, whose cables are clickable
  // paths with no tab stop, and whose <svg> is aria-hidden inside a group
  // that is not — three ways to get ARIA wrong at once.
  '/components/wiring',
  // FR-72-01: a table carrying role="grid" with a roving tabindex over 108
  // gridcells, each named by a visually hidden sentence rather than a label.
  '/components/status-matrix',
  // FR-76-01: a role="note" band naming the environment, over a two-column
  // layout whose form is the page's only job.
  '/scenarios/sign-in',
  // 7.29.0 fixed three defects a popup inside a dialog had and gave this page
  // the demo that shows them: a multiple combobox and a dropdown inside a
  // modal. Every route above was added after a defect shipped on an uncovered
  // page, so a page built to carry a dialog, a listbox, chips and a menu at
  // once belongs here before the next one does. The context menu arrives for
  // the same reason: its fly-out became a click target in the same release,
  // and a menu is nothing but roles and expanded state.
  '/components/modal',
  '/components/contextmenu',
  '/components/time-range',
  '/scenarios/dashboard',
  // The wiring map inside a real screen: a segmented filter over it, a
  // two-sided reading table beside it, and a severity rail on both cards.
  '/scenarios/fabric',
];
const OUT = 'a11y-artifacts';
mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};
const server = createServer((req, res) => {
  // The request path is attacker-shaped: decode it safely and refuse anything
  // that resolves outside ROOT (`/../../etc/passwd`, `%2e%2e%2f…`).
  let rel;
  try {
    rel = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  let f = resolve(ROOT, `.${rel}`);
  if (f !== ROOT && !f.startsWith(ROOT + sep)) {
    res.writeHead(403);
    return res.end();
  }
  if (!existsSync(f) || statSync(f).isDirectory()) {
    if (extname(req.url)) {
      res.writeHead(404);
      return res.end();
    }
    f = join(ROOT, 'index.html'); // SPA fallback
  }
  res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
  createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1'); // loopback only — never expose the build on the LAN

const chromeBin =
  process.env.CHROME_BIN ??
  ['google-chrome', 'google-chrome-stable', 'chromium-browser', 'chromium'].find((c) => {
    try {
      execSync(`command -v ${c}`, { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  });
if (!chromeBin) {
  console.error('No Chrome/Chromium binary found (set CHROME_BIN).');
  process.exit(2);
}

// Chrome writes its profile into a scoped_dir under the user config directory
// and clears it only when it exits by itself. These scripts kill it, so every
// run used to leak a ~185MB profile. Hand it a directory we own, and wait for
// the process to be gone before removing it: a SIGTERMed Chrome keeps flushing
// for a moment and re-creates whatever is deleted underneath it.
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
// A throw on the way to closeChrome must not leave the profile behind either.
// SIGKILL skips the flush, so nothing is left running to re-create it.
process.on('exit', () => {
  chrome.kill('SIGKILL');
  dropProfile();
});

const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9222',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Chrome can take its time to open the port on a cold CI runner, so this waits
// on a deadline rather than a fixed number of tries — and says what went wrong,
// since a launch failure is not an accessibility finding. (The visual-regression
// script waits the same way, after the same flake.)
async function connect() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return new WebSocket(page.webSocketDebuggerUrl);
    } catch {
      /* chrome not up yet */
    }
    await sleep(250);
  }
  throw new Error(
    `CDP endpoint unavailable: Chrome did not answer on port 9222 within 30s. ` +
      `This is a launch failure, not an a11y finding — check the browser binary (${chromeBin}).`,
  );
}

const ws = await connect();
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const i = ++id;
    pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result);
    pending.delete(m.id);
  }
};
await send('Page.enable');
await send('Runtime.enable');

let failures = 0;
for (const route of ROUTES) {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  await sleep(2500);
  await send('Runtime.evaluate', { expression: axeSource });
  const { result } = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `axe.run(document, { resultTypes: ['violations'] }).then(r =>
      JSON.stringify(r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }))))`,
  });
  const violations = JSON.parse(result?.value ?? '[]');
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

  const slug = route === '/' ? '_home' : route.replaceAll('/', '_');
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${slug}.png`), Buffer.from(shot.data, 'base64'));
  writeFileSync(join(OUT, `${slug}.json`), JSON.stringify(violations, null, 2));

  console.log(
    `${serious.length ? '✗' : '✓'} ${route} — ${violations.length} finding(s), ${serious.length} serious/critical`,
  );
  for (const v of serious) console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodes} node(s))`);
  failures += serious.length;
}

// ── Accent-on-background contrast, all six schemes ────────────────────────
// `variant="link"` paints --acc text straight onto the page, with no border or
// fill to help it, so accent-on-background is a text contrast pair now.
const SCHEMES = ['arctic', 'ember', 'sage'].flatMap((palette) =>
  ['dark', 'light'].map((mode) => ({ palette, mode })),
);
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/button` });
await sleep(2500);
// The colour maths, shared by the two readings below.
const COLOUR_HELPERS = `
    // Tokens come as #rgb, #rrggbb(aa), rgb()/rgba() or color(srgb …) — all of
    // them, or the reading is silently wrong.
    const parse = (raw) => {
      const c = raw.trim();
      if (c.startsWith('#')) {
        const h = c.slice(1);
        const full =
          h.length === 3 || h.length === 4
            ? [...h].map((x) => x + x).join('')
            : h;
        const n = (i) => parseInt(full.slice(i, i + 2), 16);
        return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) / 255 : 1 };
      }
      // [0-9.] and not \\d: this source is a template literal, which eats the
      // backslash — the class became [d.] and every rgb() colour was
      // "unreadable". It never showed, because the tokens read here are hex.
      const m = c.match(/[0-9.]+/g);
      if (!m) throw new Error('unreadable colour: ' + raw);
      const v = m.map(Number);
      // color(srgb …) carries 0–1 components — what color-mix() serialises to,
      // and reading them as 0–255 would make every mix read almost black.
      if (c.startsWith('color(')) {
        return { r: v[0] * 255, g: v[1] * 255, b: v[2] * 255, a: v[3] ?? 1 };
      }
      return { r: v[0], g: v[1], b: v[2], a: v[3] ?? 1 };
    };
    // A translucent token is what you see over its ground, not its own value.
    const over = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    });
    const lum = ({ r, g, b }) =>
      [r, g, b]
        .map((v) => v / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
        .reduce((acc, c, i) => acc + [0.2126, 0.7152, 0.0722][i] * c, 0);
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
`;

const { result: contrastResult } = await send('Runtime.evaluate', {
  returnByValue: true,
  expression: `(() => {
    ${COLOUR_HELPERS}
    const root = document.documentElement;
    const before = [root.getAttribute('data-palette'), root.getAttribute('data-theme')];
    const out = [];
    for (const palette of ['arctic', 'ember', 'sage']) {
      for (const mode of ['dark', 'light']) {
        root.setAttribute('data-palette', palette);
        root.setAttribute('data-theme', mode);
        const cs = getComputedStyle(root);
        const bg = parse(cs.getPropertyValue('--bg-1'));
        // FR-49-17 put --success / --warning / --critical on --bg-1 as text,
        // the way --acc already was, so all four are gated the same way.
        for (const token of ['--acc', '--success', '--warning', '--critical']) {
          const fg = over(parse(cs.getPropertyValue(token)), bg);
          out.push({
            scheme: palette + '/' + mode,
            token,
            ratio: +ratio(fg, bg).toFixed(2),
          });
        }
        // FR-90-04: --chart-neutral is a FILL, not text — "what is left free"
        // beside "what arrives" — so its floor is WCAG 1.4.11's 3:1 for a
        // graphical object, not AA's 4.5 for text. It is computed per palette
        // and mode against that theme's --bg-1, so nothing but a gate keeps
        // the six values in step with the surfaces they are drawn on.
        {
          const fg = over(parse(cs.getPropertyValue('--chart-neutral')), bg);
          out.push({
            scheme: palette + '/' + mode,
            token: '--chart-neutral on --bg-1',
            ratio: +ratio(fg, bg).toFixed(2),
            kind: 'graphic',
          });
        }
        // BUG-58-04: the text tokens on every surface text is set on — the
        // pane (--bg-1), the page (--bg-2), a table cell (--bg-3) and a
        // hovered row (--bg-h). --t3 was 3.94 on a hovered row in sage dark
        // and under AA on a cell in four schemes; nothing measured it,
        // because the gate only ever read --bg-1.
        for (const surface of ['--bg-1', '--bg-2', '--bg-3', '--bg-h']) {
          const ground = parse(cs.getPropertyValue(surface));
          for (const token of ['--t1', '--t2', '--t3']) {
            const fg = over(parse(cs.getPropertyValue(token)), ground);
            out.push({
              scheme: palette + '/' + mode,
              token: token + ' on ' + surface,
              ratio: +ratio(fg, ground).toFixed(2),
            });
          }
        }
      }
    }
    if (before[0]) root.setAttribute('data-palette', before[0]); else root.removeAttribute('data-palette');
    if (before[1]) root.setAttribute('data-theme', before[1]); else root.removeAttribute('data-theme');
    return out;
  })()`,
});
// ── Secondary accents (FR-52-03) ──────────────────────────────────────────
// A product's accent is the app's to pick, and the library documents the
// subtree that carries it — so the same check that guards --acc runs on every
// [data-accent] the showcase declares, in all six schemes.
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/product-switcher` });
await sleep(2500);
const { result: accentResult } = await send('Runtime.evaluate', {
  returnByValue: true,
  expression: `(() => {
    ${COLOUR_HELPERS}
    const root = document.documentElement;
    const before = [root.getAttribute('data-palette'), root.getAttribute('data-theme')];
    const out = [];
    for (const palette of ['arctic', 'ember', 'sage']) {
      for (const mode of ['dark', 'light']) {
        root.setAttribute('data-palette', palette);
        root.setAttribute('data-theme', mode);
        for (const card of document.querySelectorAll('[data-accent]')) {
          const cs = getComputedStyle(card);
          const bg = parse(cs.backgroundColor);
          const fg = over(parse(cs.getPropertyValue('--acc')), bg);
          out.push({
            scheme: palette + '/' + mode,
            token: '--acc [data-accent="' + card.getAttribute('data-accent') + '"]',
            ratio: +ratio(fg, bg).toFixed(2),
          });
        }
      }
    }
    if (before[0]) root.setAttribute('data-palette', before[0]); else root.removeAttribute('data-palette');
    if (before[1]) root.setAttribute('data-theme', before[1]); else root.removeAttribute('data-theme');
    return out;
  })()`,
});

// ── Rendered pairs (BUG-58-17) ────────────────────────────────────────────
// A token can clear AA on its own and still fail where it is actually drawn:
// the tree's active row paints --acc-m over whatever surface the tree sits on,
// and the label was 4.49:1 over --bg-2. These read the element as the page
// draws it, over the ground it really has.
const PAIRS = [
  ['/components/tree', '.strct-tnode__row--active .strct-tnode__label', 'tree active row'],
];
const pairResults = [];
for (const [route, selector, name] of PAIRS) {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  await sleep(2500);
  const { result } = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      ${COLOUR_HELPERS}
      const root = document.documentElement;
      const before = [root.getAttribute('data-palette'), root.getAttribute('data-theme')];
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return [];
      const out = [];
      // The ground a translucent fill is painted on.
      const opaque = (node) => {
        for (let n = node; n; n = n.parentElement) {
          const c = parse(getComputedStyle(n).backgroundColor);
          if (c.a === 1) return c;
        }
        return parse(getComputedStyle(document.body).backgroundColor);
      };
      for (const palette of ['arctic', 'ember', 'sage']) {
        for (const mode of ['dark', 'light']) {
          root.setAttribute('data-palette', palette);
          root.setAttribute('data-theme', mode);
          const cs = getComputedStyle(el);
          const row = el.closest('.strct-tnode__row') || el.parentElement || el;
          const ground = over(parse(getComputedStyle(row).backgroundColor), opaque(row.parentElement || row));
          const fg = over(parse(cs.color), ground);
          out.push({ scheme: palette + '/' + mode, token: ${JSON.stringify(name)}, ratio: +ratio(fg, ground).toFixed(2) });
        }
      }
      if (before[0]) root.setAttribute('data-palette', before[0]); else root.removeAttribute('data-palette');
      if (before[1]) root.setAttribute('data-theme', before[1]); else root.removeAttribute('data-theme');
      return out;
    })()`,
  });
  pairResults.push(...(result?.value ?? []));
}

const contrasts = [
  ...(contrastResult?.value ?? []),
  ...(accentResult?.value ?? []),
  ...pairResults,
];
const AA = 4.5;
/** WCAG 1.4.11: a graphical object's floor, for the tokens that are fills. */
const GRAPHIC = 3;
const floorOf = (c) => (c.kind === 'graphic' ? GRAPHIC : AA);
const belowAA = contrasts.filter((c) => c.ratio < floorOf(c));
const worst = new Map();
for (const c of contrasts) {
  const seen = worst.get(c.token);
  if (!seen || c.ratio < seen.ratio) worst.set(c.token, c);
}
console.log(
  `\n${belowAA.length ? '✗' : '✓'} text contrast (worst of six schemes): ` +
    [...worst.values()].map((c) => `${c.token} ${c.ratio} (${c.scheme})`).join(' · '),
);
for (const c of belowAA)
  console.log(`   ✗ ${c.token} is ${c.ratio} in ${c.scheme} (floor ${floorOf(c)})`);
failures += belowAA.length;
if (!contrasts.length) {
  console.log('✗ contrast check produced no readings');
  failures += 1;
}
writeFileSync(join(OUT, '_contrast.json'), JSON.stringify(contrasts, null, 2));

await closeChrome();
server.close();
if (failures > 0) {
  console.error(
    `\n${failures} a11y failure(s) — serious/critical violations or contrast below AA.`,
  );
  process.exit(1);
}
console.log('\nA11y smoke passed.');
process.exit(0);
