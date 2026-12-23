/**
 * Visual regression gate: screenshots key showcase routes across theme schemes
 * in headless Chrome and compares them pixel-by-pixel against the committed
 * baselines in tests/visual/baseline/.
 *
 *   ng build showcase && node scripts/visual-regression.mjs           # compare
 *   ng build showcase && node scripts/visual-regression.mjs --update  # rebaseline
 *
 * Animations/transitions/carets are frozen for determinism. A page fails when
 * more than MAX_DIFF_RATIO of its pixels differ (anti-aliasing tolerance via
 * pixelmatch's threshold); diffs land in visual-artifacts/.
 */
import { createServer } from 'node:http';
import {
  existsSync,
  statSync,
  createReadStream,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = resolve('dist/showcase/browser');
const BASE_DIR = 'tests/visual/baseline';
const OUT_DIR = 'visual-artifacts';
const PORT = 4698;
const CDP = 9398;
const WIDTH = 1280;
const HEIGHT = 900;
/** Fail when more than this fraction of pixels differ. */
const MAX_DIFF_RATIO = 0.005;
/**
 * Mean per-channel drift, in levels out of 255, that still counts as the same
 * screenshot. A palette change moves every pixel a little and no pixel much,
 * so the pixel count above cannot see it; this can.
 */
const MAX_MEAN_DRIFT = 0.6;

const UPDATE = process.argv.includes('--update');

/**
 * [name, route, anchor?, prepare?, selector?] — the shot is the viewport at
 * the top of the page, or at `anchor` when one is given, for a case that
 * lives below the fold.
 *
 * `prepare` is a JS expression run before the shot, for a state the page does
 * not load in: a checked row, an open panel. `selector` crops the shot to one
 * element (padded, at 4x), because a 17px control is 0.002% of a 1280x900
 * page — far under any sane threshold, so a full-page shot can never see it
 * move. Both exist because a broken indeterminate checkbox shipped past a
 * gate that only ever saw whole pages at rest.
 */
const ROUTES = [
  ['home', '/'],
  ['button', '/components/button'],
  // BUG-76-03 / BUG-77-01: the two demos that carry them are below the fold,
  // so the page crop above never saw either — a primary painted --bg-3 by
  // `solid`, and a disabled primary with --inv ink on no fill at 1.06:1.
  ['button-variants', '/components/button', '#button', undefined, '#button'],
  ['button-solid', '/components/button', '#button-solid', undefined, '#button-solid'],
  ['datagrid', '/components/datagrid'],
  // FR-47-01: a progress bar inside a datagrid row — the case where the track
  // used to be the exact colour of the row behind it in the dark theme.
  ['datagrid-progress', '/components/datagrid', '#datagrid'],
  // FR-84: "nothing was found" beside "the read failed" beside "the last good
  // read, kept". Three states that used to be one, so the picture of all
  // three is what a redrawing has to survive.
  [
    'datagrid-error',
    '/components/datagrid',
    '#datagrid-error',
    undefined,
    '#datagrid-error .dg-wrap',
  ],
  // FR-84: an unread bar, a measured zero and a measured 91% in one shot —
  // the hatch is 6px tall, which no page crop can see.
  [
    'progress-unread',
    '/components/progress',
    '#progress-unread',
    undefined,
    '#progress-unread [data-pu="demo"]',
  ],
  ['line', '/components/line'],
  // BUG-59-04: a header row with a sortable and a plain column side by side.
  // The sortable ones draw their text inside a button, which resets the
  // header's uppercase and letter-spacing unless the rule inherits them.
  [
    'datagrid-header-mixed',
    '/components/datagrid',
    '#datagrid-virtual',
    undefined,
    // Scoped to the demo, or the first match is a grid far above the anchor.
    '#datagrid-virtual thead',
  ],
  // The badge itself: a dot and a word, beside the buttons it used to look
  // like (5.26.0). The crop is the demo row, so a change to its metrics shows.
  ['badge', '/components/badge', '#badge', undefined, '.doc__examples'],
  // FR-59-08: a topology — columns, edges, icons and a node that can be
  // walked to. The crop is the diagram, so a change to its geometry shows.
  ['flow-topology', '/components/flow', '#flow-topology', undefined, '#flow-topology strct-flow'],
  // FR-78-01: a threshold line on the track, over bare track and over a
  // stacked fill, at full width and inside a 120px cell.
  ['progress-markers', '/components/progress', '#progress-markers', undefined, '#progress-markers'],
  // FR-79-01/02: the two menu densities side by side, every line saying what
  // its section is set to. The crop is both menus, so the step and the
  // trailing cues on one line both show.
  [
    'settings-menu',
    '/components/section-menu',
    '#section-menu-settings .smd-demo',
    undefined,
    '#section-menu-settings .smd-demo',
  ],
  // FR-79-03: the compact settings rows beside the comfortable ones, with
  // the wide hint under the control it describes.
  [
    'settings-rows',
    '/components/field',
    '#field-compact .fc-demo',
    undefined,
    '#field-compact .fc-demo',
  ],
  // FR-81-01: the card behind a port, opened by resting on it. `prepare`
  // hovers the port the way the pointer would; the shot is taken after the
  // 300ms rest the card waits for.
  [
    'wiring-detail',
    '/components/wiring',
    '#wiring-detail .wiring-demo',
    `document.querySelector('[data-wd="map"] [data-wiring-port="slot3p1"]').dispatchEvent(new Event('pointerenter'))`,
    '#wiring-detail .wiring-demo',
  ],
  // FR-80-02 / BUG-80-01: one row of names over three hosts' rails, a rail
  // with its own names, and the pills whose active ring used to reach into
  // the neighbour beside it.
  [
    'steps-rail',
    '/components/steps',
    '#steps-rail .rail-demo',
    undefined,
    '#steps-rail .rail-demo',
  ],
  // FR-80-05: a rail whose skipped steps are neither done nor waiting.
  [
    'wizard-skipped',
    '/components/wizard',
    '#wizard-skipped .ws-demo',
    undefined,
    '#wizard-skipped .ws-demo',
  ],
  // BUG-80-03: three filled rows at the widths the bug was filed at, each
  // over the button its edges are supposed to meet, so a cell that stretches
  // shows. Two crops because one shot is 900px tall and the fixture is not.
  [
    'otp-fill',
    '/components/otp',
    '#otp-row [data-otp-group="fill"]',
    undefined,
    '#otp-row [data-otp-group="fill"]',
  ],
  // FR-80-06: the same row placed four ways in the same 420px field, and the
  // larger cell beside them.
  [
    'otp-place',
    '/components/otp',
    '#otp-row [data-otp-group="place"]',
    undefined,
    '#otp-row [data-otp-group="place"]',
  ],
  // FR-76-01: the sign-in page taken to the edges, with its environment
  // band across both columns and the art in a band of its own.
  ['sign-in', '/scenarios/sign-in', 'strct-login', undefined, 'strct-login'],
  // BUG-73-01: an edge that skips a column, routed around it. The crop is
  // the blast-radius drawing, where 140px of the critical line used to run
  // behind a member it does not end on.
  ['flow-blast', '/components/flow', '#flow-fanout', undefined, '#flow-fanout strct-flow'],
  // FR-72-01: six states, each a shape as well as a tone, and the two
  // absences that a numeric ramp cannot hold. The crop is the grid itself,
  // so a change to a mark shows.
  [
    'status-matrix',
    '/components/status-matrix',
    '#status-matrix strct-status-matrix',
    undefined,
    '#status-matrix strct-status-matrix',
  ],
  // FR-61-01 / FR-61-02: a mode the operator chose, in its own corner of the
  // icon, beside a health badge — at the tree's 16px, where the amber disc it
  // replaces was indistinguishable from "paused".
  // Both columns: the open tree is where the axes are drawn, and the closed
  // one is where a node's own marks sit beside its rollup (FR-82-01). The
  // crop used to be the first tree only, so the closed column was in no
  // baseline at all.
  ['tree-state', '/components/tree', '#tree-state', undefined, '#tree-state .ts-demo'],
  // FR-67-07: three alarm rows whose leading badges are 'Critical', 'Warning'
  // and 'Info'. Before 7.1 their titles started at x 395, 401 and 375 and
  // their times at 698, 697 and 714, and no baseline in this suite could see
  // it — every page it held either had no list or had one whose rows carried
  // leading markers of one width.
  ['list-alignment', '/components/list', '#list', undefined, '#list .strct-list'],
  // FR-68-01: one glyph at 16 / 20 / 24 / 32px. A stroke width is in user
  // units, so before 7.2 the default of 1.4 painted 1.4, 1.75, 2.1 and 2.8px
  // on those four — the same icon drawn with four pens. Nothing else in this
  // suite could see it: the change is thin and everywhere, so it moved 0.026%
  // of a page's pixels against a 0.5% threshold. Clipped to the row, it
  // moves 4%.
  ['icon-pen', '/foundations/icons', '#sizes', undefined, '#sizes .ig-sizes'],
  ['tree', '/components/tree'],
  // What a node says after its label: the quiet meta and the status tag, which
  // have to sit on the row without pushing the label out of it.
  ['tree-trailing', '/components/tree', '#tree-trailing', undefined, '.strct-tree'],
  // FR-83: a row nobody has read beside a healthy one, a reading that has
  // gone old beside a live alarm, and the same tree with every row out of
  // date. The ring, the receding and the caption are all a few pixels each,
  // so they get their own crop rather than a page shot.
  ['tree-integrity', '/components/tree', '#tree-integrity', undefined, '#tree-integrity .ts-demo'],
  // The detail pane's » button, which used to draw the same right-pointing
  // chevron whether the pane was shut or open. Two crops of the one grid: at
  // rest, and with the second row's pane open — the open shot holds both
  // states at once, the active row's « and every other row's ».
  ['detailpane-shut', '/components/detailpane', '#detailpane', undefined, '[data-dp="table"]'],
  [
    'detailpane-open',
    '/components/detailpane',
    '#detailpane',
    `document.querySelectorAll('[data-dp="table"] .strct-dg__detailbtn')[1].click()`,
    '[data-dp="table"]',
  ],
  // The select-all checkbox in its three states. The indeterminate one is the
  // reason this gate learned to prepare a state: its dash was squeezed to 3px
  // and pushed 5px off centre, and no screenshot of a page at rest showed it.
  [
    'datagrid-selectall',
    '/components/datagrid',
    '#datagrid',
    `(() => {
       const grid = [...document.querySelectorAll('strct-datagrid')]
         .find((g) => g.querySelector('thead strct-checkbox'));
       if (!grid) return;
       const boxes = [...grid.querySelectorAll('tbody strct-checkbox input')];
       boxes.filter((b) => b.checked).forEach((b) => b.click());
       boxes[0]?.click();
     })()`,
    'thead strct-checkbox',
  ],
  // A palette fed from four products: the headings, the tinted badges and the
  // tag that has to yield its room to the label before the label is cut.
  [
    'command-palette-sections',
    '/components/command-palette',
    undefined,
    `(() => {
       const btn = [...document.querySelectorAll('button')]
         .find((b) => /Search across products/.test(b.textContent || ''));
       btn?.click();
     })()`,
    '.strct-cmdp',
  ],
  // Which product you are in, and the health lines of the ones you can switch
  // to — with the platform after a divider.
  [
    'product-switcher',
    '/components/product-switcher',
    undefined,
    `(() => { document.querySelector('.strct-ps__chip')?.click(); })()`,
    '.strct-dd__menu',
  ],
  // Three products' own accents, each remapping --acc on its own subtree.
  ['product-accent', '/components/product-switcher', '#product-accent', undefined, '.pa-demo'],
  // A check run as an accordion: the result in the header, beside the title
  // but outside its button, and the tone rail on the leading edge.
  [
    'accordion-results',
    '/components/accordion',
    '#accordion-results',
    undefined,
    // The page holds several accordions; this is the one with results in it.
    '.strct-accordion:has(strct-badge)',
  ],
  // The two states a screenshot of a page at rest never shows: a grid whose
  // filter hides everything, and the banner that offers the rest of a set.
  [
    'datagrid-empty-filtered',
    '/components/datagrid',
    '#datagrid-filters',
    `(() => {
       const g = [...document.querySelectorAll('strct-datagrid')]
         .find((x) => x.querySelector('.strct-dg__toolbar input'));
       const input = g?.querySelector('.strct-dg__toolbar input');
       if (!input) return;
       const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
       set.call(input, 'zzzz');
       input.dispatchEvent(new Event('input', { bubbles: true }));
     })()`,
    // Scoped to its own demo. A bare `strct-datagrid:has(strct-empty-state)`
    // matches the FIRST such grid on the page, and 7.23.0 put two of them
    // above this one (#datagrid-error draws an empty state for "nothing
    // found" and another for "the read failed"), so the crop quietly moved
    // to a grid this case is not about.
    '#datagrid-filters strct-datagrid:has(strct-empty-state)',
  ],
  [
    'datagrid-bulk',
    '/components/datagrid',
    '#datagrid',
    `(() => {
       const g = [...document.querySelectorAll('strct-datagrid')]
         .find((x) => x.querySelector('thead strct-checkbox input'));
       g?.querySelector('thead strct-checkbox input')?.click();
     })()`,
    '.strct-dg__bulk',
  ],
  // A menu with named groups and a second line under a row's label.
  [
    'dropdown-groups',
    '/components/dropdown',
    undefined,
    `(() => {
       const demo = document.getElementById('dropdown-groups');
       const btn = [...(demo?.closest('section') ?? document).querySelectorAll('button')]
         .find((b) => /Products/.test(b.textContent || ''));
       btn?.click();
     })()`,
    '.strct-dd__menu',
  ],
  // FR-67-06: severity on a surface, not on a rail's hue. Nothing in this
  // suite held an alert, a card or a hero, so the 7.0 half of this item
  // shipped unseen by it and the other half could have too. Each crop is the
  // page's whole example section, so every tone is in one picture and a
  // regression in the quiet ones shows as well as in the loud ones.
  // BUG-70-01: four category labels under four bands, the fourth of which has
  // no bar. chart-bands.mjs measures the drift; this is the picture, because a
  // label can be centred and still be the wrong label or the wrong size.
  ['bar-categories', '/components/bar', '#bar-categories', undefined, '#bar-categories-chart'],
  // The inventory ladder, at the two sizes a tree row and a toolbar read it
  // at. `glyph-distinct.mjs` measures the distances and the lanes; this is
  // the picture, so a redrawing that still clears both cannot go unseen.
  [
    'glyph-inventory',
    '/foundations/icons',
    '#inventory-ladder',
    undefined,
    '#inventory-ladder .demo__stage',
  ],
  // The VM family at 14px and 24px, and again carrying state, so the kind
  // mark and the two badge corners are seen together. Six glyphs of a few
  // hundred pixels each: no page shot can see them move.
  ['glyph-vm-family', '/foundations/icons', '#vm-family', undefined, '#vm-family .demo__stage'],
  // FR-69-04: eleven glyphs whose job is to be told apart from the one beside
  // them. `glyph-distinct.mjs` measures that numerically at 14px; this is the
  // picture, so a redrawing that still clears the floor cannot go unseen.
  [
    'glyph-data-protection',
    '/foundations/icons',
    '#data-protection',
    undefined,
    // Scoped: a bare .ig-sizes matches the #sizes row first, which is what
    // icon-pen already crops.
    '#data-protection .ig-sizes',
  ],
  // FR-71-01: a wiring map is geometry measured from the DOM, so the only
  // thing that can contradict it is a picture — eight cables, four labels
  // placed from their own rendered size, and one selection isolating.
  // Scrolled to the map itself, not to the demo block: the block's
  // description is tall enough that the map's last card would fall past the
  // 900px the shot rasterises, and the crop would come back with a band of
  // nothing where HV-PRD-04's ports are.
  ['wiring', '/components/wiring', '#wiring strct-wiring', undefined, '#wiring strct-wiring'],
  [
    'wiring-tiers',
    '/components/wiring',
    '#wiring-tiers strct-wiring',
    undefined,
    '#wiring-tiers strct-wiring',
  ],
  [
    'wiring-compact',
    '/components/wiring',
    '#wiring-compact strct-wiring',
    undefined,
    '#wiring-compact strct-wiring',
  ],
  // FR-96: the patch panel HyperStruct's operators approved, plain and with
  // one of everything that goes wrong. `wiring-panel.mjs` measures it; this is
  // the picture it was approved as.
  [
    'wiring-panel',
    '/components/wiring',
    '#wiring-panel strct-wiring',
    undefined,
    '#wiring-panel strct-wiring',
  ],
  [
    'wiring-faceplate',
    '/components/wiring',
    '#wiring-faceplate strct-wiring',
    undefined,
    '#wiring-faceplate strct-wiring',
  ],
  ['fabric', '/scenarios/fabric'],
  ['alert-severity', '/components/alert', '#examples', undefined, '.doc__examples'],
  ['card-severity', '/components/card', '#examples', undefined, '.doc__examples'],
  ['hero-severity', '/components/hero', '#examples', undefined, '.doc__examples'],
];
/**
 * [name, palette, mode, wideOnly?] — arctic shoots every route; the other two
 * palettes shoot `WIDE` only.
 *
 * Until 8.0.0 every one of the 98 baselines was arctic, so ember and sage had
 * no pixel coverage at all — and the drift this file measures with
 * MAX_MEAN_DRIFT is exactly a palette drift. Shooting all six schemes against
 * all 49 cases would be 294 baselines and roughly three times the CI minute
 * of the whole gate, most of it re-proving layout that cannot differ by
 * palette. So the other four schemes shoot the cases where the palette is the
 * subject: the dashboard, the severity ladders and the charts.
 */
const WIDE = new Set([
  'alert-severity',
  'card-severity',
  'hero-severity',
  'bar-categories',
  'product-accent',
  'progress-markers',
  'button-solid',
]);
const SCHEMES = [
  ['arctic-dark', 'arctic', 'dark'],
  ['arctic-light', 'arctic', 'light'],
  ['ember-dark', 'ember', 'dark', true],
  ['ember-light', 'ember', 'light', true],
  ['sage-dark', 'sage', 'dark', true],
  ['sage-light', 'sage', 'light', true],
];

const unknownWide = [...WIDE].filter((n) => !ROUTES.some(([name]) => name === n));
if (unknownWide.length) {
  console.error(
    `✗ WIDE names no such case: ${unknownWide.join(', ')} — a typo here silently ` +
      `drops a palette's only coverage of it.`,
  );
  process.exit(1);
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

if (!existsSync(ROOT)) {
  console.error(`Missing ${ROOT} — run: npx ng build showcase`);
  process.exit(1);
}
mkdirSync(BASE_DIR, { recursive: true });
mkdirSync(OUT_DIR, { recursive: true });

const server = createServer((req, res) => {
  // The request path is attacker-shaped: decode it safely and refuse anything
  // that resolves outside ROOT (`/../../etc/passwd`, `%2e%2e%2f…`).
  let rel;
  try {
    rel = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.statusCode = 400;
    return res.end();
  }
  let p = resolve(ROOT, `.${rel}`);
  if (p !== ROOT && !p.startsWith(ROOT + sep)) {
    res.statusCode = 403;
    return res.end();
  }
  if (!existsSync(p) || statSync(p).isDirectory()) p = join(ROOT, 'index.html');
  res.setHeader('Content-Type', MIME[extname(p)] ?? 'application/octet-stream');
  createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1'); // loopback only — never expose the build on the LAN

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
    `--remote-debugging-port=${CDP}`,
    '--no-sandbox',
    '--disable-gpu',
    '--force-device-scale-factor=1',
    '--hide-scrollbars',
    `--window-size=${WIDTH},${HEIGHT}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for Chrome's DevTools endpoint. The budget is 30s, not the 10s this
 * used to allow: a cold CI runner regularly needs longer, and when it did the
 * gate failed before it had compared a single pixel — four times, once on a
 * main build. A slow start is not a visual regression, so it must not read as
 * one.
 */
/** Mean absolute per-channel difference between two RGBA buffers, in levels. */
function meanDrift(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i += 4) {
    total += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  }
  return total / ((a.length / 4) * 3);
}

async function cdpTarget() {
  const deadline = Date.now() + 30_000;
  for (let i = 0; Date.now() < deadline; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {
      /* retry until Chrome is up */
    }
    await sleep(200);
  }
  throw new Error(
    `CDP endpoint unavailable: Chrome did not answer on port ${CDP} within 30s. ` +
      `This is a launch failure, not a visual difference — check the browser binary (${chromeBin}).`,
  );
}

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const i = ++id;
      pending.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  return new Promise((resolve) => (ws.onopen = () => resolve({ send })));
}

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  // Freeze motion + carets before any app code runs; pin the scheme via the
  // theme service's own storage keys.
  let failures = 0;
  const rows = [];
  let pinned = null;
  for (const [schemeName, palette, mode, wideOnly] of SCHEMES) {
    // One scheme at a time: these scripts share the page's global scope and
    // every one of them runs on every new document, so the second scheme's
    // script used to redeclare `const s`, throw, and never reach its own
    // localStorage lines — every "light" shot was the dark theme again, and
    // the two baselines were byte-identical. Remove the last one, and keep
    // the body inside an IIFE so nothing leaks into the page's scope.
    if (pinned) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: pinned });
    const added = await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        (() => {
          localStorage.setItem('strct-palette', '${palette}');
          localStorage.setItem('strct-theme', '${mode}');
          const s = document.createElement('style');
          s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';
          document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s));
        })();
      `,
    });
    pinned = added?.identifier ?? null;
    for (const [routeName, route, anchor, prepare, selector] of ROUTES) {
      if (wideOnly && !WIDE.has(routeName)) continue;
      const name = `${routeName}--${schemeName}`;
      await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
      await sleep(2600);
      await send('Runtime.evaluate', {
        expression: anchor
          ? `(() => { const el = document.querySelector('${anchor}'); if (el) el.scrollIntoView({ block: 'start' }); })()`
          : 'window.scrollTo(0,0)',
      });
      if (prepare) {
        await send('Runtime.evaluate', { expression: prepare });
        await sleep(400);
      }
      await sleep(300);
      // Settle the scroll again right before the shot: the app's own
      // scroll handling can land after the anchor step, and a route
      // captured 56px higher one run and lower the next is not a baseline.
      await send('Runtime.evaluate', {
        expression: anchor
          ? `(() => { const el = document.querySelector('${anchor}');
               if (el) window.scrollTo(0, Math.round(el.getBoundingClientRect().top + scrollY)); })()`
          : 'window.scrollTo(0,0)',
      });
      await sleep(250);
      let clip = { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 };
      if (selector) {
        const { result } = await send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const el = document.querySelector('${selector}');
            if (!el) return null;
            const b = el.getBoundingClientRect();
            const p = 6;
            // captureScreenshot's clip is in DOCUMENT coordinates; a rect is
            // viewport-relative. On a route with an anchor the page is
            // scrolled, and without the offset the crop lands that many
            // pixels above the element — a different picture entirely.
            return { x: Math.round(b.x + scrollX) - p, y: Math.round(b.y + scrollY) - p,
                     width: Math.round(b.width) + p * 2, height: Math.round(b.height) + p * 2 };
          })()`,
        });
        if (!result?.value) {
          rows.push([name, `FAIL ${selector} not found`]);
          failures += 1;
          continue;
        }
        clip = { ...result.value, scale: 4 };
      }
      const shot = await send('Page.captureScreenshot', { format: 'png', clip });
      const current = Buffer.from(shot.data, 'base64');
      const basePath = join(BASE_DIR, `${name}.png`);
      if (UPDATE || !existsSync(basePath)) {
        writeFileSync(basePath, current);
        rows.push([
          name,
          existsSync(basePath) && !UPDATE ? 'baseline created' : 'baseline updated',
        ]);
        continue;
      }
      const a = PNG.sync.read(readFileSync(basePath));
      const b = PNG.sync.read(current);
      if (a.width !== b.width || a.height !== b.height) {
        rows.push([name, `FAIL size ${a.width}x${a.height} → ${b.width}x${b.height}`]);
        failures++;
        writeFileSync(join(OUT_DIR, `${name}.current.png`), current);
        continue;
      }
      const diff = new PNG({ width: a.width, height: a.height });
      const differing = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.15,
      });
      const ratio = differing / (a.width * a.height);
      // pixelmatch's threshold tolerates antialiasing, which also makes it
      // blind to a palette shift: a few levels per channel across the whole
      // page counts as zero differing pixels. The mean drift catches exactly
      // that, and is unmoved by text rendering.
      const drift = meanDrift(a.data, b.data);
      const failedPixels = ratio > MAX_DIFF_RATIO;
      const failedDrift = drift > MAX_MEAN_DRIFT;
      if (failedPixels || failedDrift) {
        failures++;
        writeFileSync(join(OUT_DIR, `${name}.current.png`), current);
        writeFileSync(join(OUT_DIR, `${name}.diff.png`), PNG.sync.write(diff));
        rows.push([
          name,
          failedPixels
            ? `FAIL ${(ratio * 100).toFixed(2)}% pixels differ`
            : `FAIL mean colour drift ${drift.toFixed(2)}/255 (surfaces moved)`,
        ]);
      } else {
        rows.push([name, `ok (${(ratio * 100).toFixed(3)}%, drift ${drift.toFixed(2)})`]);
      }
    }
  }
  console.log('\nVisual regression — ' + (UPDATE ? 'baseline update' : 'compare'));
  console.log('─'.repeat(56));
  for (const [n, s] of rows) console.log(`${n.padEnd(28)} ${s}`);
  console.log('─'.repeat(56));
  if (failures) {
    console.error(`${failures} page(s) differ — inspect ${OUT_DIR}/*.diff.png`);
    process.exitCode = 1;
  } else {
    console.log(UPDATE ? 'Baselines written.' : 'All pages match the baselines.');
  }
} finally {
  await closeChrome();
  server.close();
}
