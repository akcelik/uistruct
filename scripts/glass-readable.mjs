/**
 * FR-93-01: a glass meant to be read through.
 *
 * The library's glass blurs by 10px over a 38% black wash. That is right for a
 * glass meant to HIDE what is behind it while a question is answered, and
 * wrong for a modal that stands for a state of the whole app: HyperStruct
 * puts its whole interface behind glass while the appliance does not answer,
 * and the values behind the glass are the last ones it read — exactly what the
 * operator still needs while they wait.
 *
 * So the acceptance is "13px text behind the glass stays readable", and this
 * reads the pixels. It has to: a backdrop-filter composites in the compositor,
 * and no computed style reports what it did. The same region of the same page
 * is shot three times — with no glass, through the light one and through the
 * frosted one — and the text's own contrast is taken from the composited
 * pixels each time, in all six schemes the library has.
 *
 * (The filed report says four palettes. The library has three, each in two
 * themes; all six are read here.)
 *
 *   node scripts/glass-readable.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { PNG } from 'pngjs';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4712;
const CDP = 9412;
const ROUTE = '/scenarios/glass-pane';
/** Every scheme the library has: three palettes, two themes each. */
const SCHEMES = [
  ['arctic-dark', 'arctic', 'dark'],
  ['arctic-light', 'arctic', 'light'],
  ['ember-dark', 'ember', 'dark'],
  ['ember-light', 'ember', 'light'],
  ['sage-dark', 'sage', 'dark'],
  ['sage-light', 'sage', 'light'],
];
/**
 * The boundary, calibrated on the filed report's own A/B rather than invented
 * here. HyperStruct looked at four recipes on its test appliance and wrote
 * down which were readable: `blur(4px) brightness(.8)` was not ("13px text not
 * readable"), `blur(1.5px) brightness(.92)` was, in both themes. So this gate
 * measures the rejected recipe too, through the same pipeline and on the same
 * page, and the floor has to separate the two. Every number below was read,
 * not chosen: see the table the run prints.
 */
const OVER_REJECTED = 2;
const OVER_FROSTED = 3;
/** The recipe the report rejected by eye — this gate's calibration point. */
const REJECTED = 'blur(4px) brightness(0.8)';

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

/**
 * The contrast the text still has, taken from the composited pixels.
 *
 * Text is a minority of the pixels in a block of it, so the darkest and
 * lightest few per cent are the strokes and the ground; the percentiles pick
 * them without being thrown by one antialiased outlier. This is the quantity a
 * blur destroys, which is why it is the one read here rather than the token
 * colours, which a backdrop-filter never touches.
 */
function readGlass(pngBuffer) {
  const img = PNG.sync.read(pngBuffer);
  const toLinear = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const w = img.width;
  const lums = new Float64Array(w * img.height);
  for (let i = 0, p = 0; i < img.data.length; i += 4, p++) {
    const r = toLinear(img.data[i] / 255);
    const g = toLinear(img.data[i + 1] / 255);
    const b = toLinear(img.data[i + 2] / 255);
    lums[p] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  // Stroke detail: the mean step between horizontally neighbouring pixels.
  // A blur is a low-pass filter and this is the band it takes away, so it is
  // the quantity that says whether the letterforms survived — which is what
  // "readable" means for text seen through glass. A contrast ratio is defined
  // for a solid colour on a solid colour and says much less here.
  let steps = 0;
  let n = 0;
  for (let y = 0; y < img.height; y++)
    for (let x = 1; x < w; x++) {
      steps += Math.abs(lums[y * w + x] - lums[y * w + x - 1]);
      n++;
    }
  const sorted = Float64Array.from(lums).sort();
  const at = (q) =>
    sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
  return {
    contrast: (at(0.98) + 0.05) / (at(0.02) + 0.05),
    detail: n ? steps / n : 0,
  };
}

/** Click a control that the overlay is covering: the event goes to the element. */
const clickIt = (id) =>
  `(() => { const b = document.getElementById('${id}'); if (!b) return false; b.click(); return true; })()`;

const READ_GLASS = `(() => {
  const overlay = document.querySelector('.strct-modal__overlay');
  const dialog = document.querySelector('.strct-modal__dialog');
  if (!overlay || !dialog) return null;
  const before = getComputedStyle(overlay, '::before');
  return {
    light: overlay.classList.contains('strct-modal__overlay--glass-light'),
    glass: overlay.classList.contains('strct-modal__overlay--glass'),
    capsule: dialog.classList.contains('strct-modal__dialog--capsule'),
    radius: getComputedStyle(dialog).borderTopLeftRadius,
    borderWidth: getComputedStyle(dialog).borderTopWidth,
    filter: getComputedStyle(overlay).backdropFilter,
    // The sheen and the rim: a gradient across the sheet and an inset line at
    // each edge. Read off the pseudo-element, which is where they live.
    sheen: before.backgroundImage,
    rim: before.boxShadow,
    beforeAnimation: before.animationName,
    overlayAnimation: getComputedStyle(overlay).animationName,
    closeButtons: document.querySelectorAll('.strct-modal__close').length,
  };
})()`;

/**
 * The clip for the text behind the glass, in document coordinates — plus
 * whether the panel is anywhere near it.
 *
 * It was, the first time: the showcase shell puts a rail before the content,
 * which pushed the readings into the middle of the window and under the
 * centred capsule, so half the crop was the panel's own surface and its own
 * text, read as if it had come through the glass. Every number this gate
 * prints depends on those two rectangles being disjoint, so it is checked
 * rather than assumed.
 */
const CLIP = `(() => {
  const el = document.getElementById('behind-text');
  if (!el) return null;
  const b = el.getBoundingClientRect();
  const panel = document.querySelector('.strct-modal__dialog');
  const p = panel ? panel.getBoundingClientRect() : null;
  const overlaps = !!p && b.left < p.right && p.left < b.right && b.top < p.bottom && p.top < b.bottom;
  return { x: Math.round(b.x + scrollX), y: Math.round(b.y + scrollY),
           width: Math.round(b.width), height: Math.round(b.height),
           overlaps, panel: p ? [Math.round(p.left), Math.round(p.right)] : null,
           text: [Math.round(b.left), Math.round(b.right)] };
})()`;

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });
let up = false;
/** Every reading, so the two strengths can be compared across schemes at the end. */
const readings = [];

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  up = true;
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  let pinned = null;
  for (const [schemeName, palette, mode] of SCHEMES) {
    // One scheme at a time, and the previous script removed first: these all
    // share the page's global scope, and a second `const` of the same name
    // throws before reaching its own localStorage lines.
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

    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${ROUTE}` });
    for (let i = 0; i < 120; i++) {
      if (await evaluate(send, `!!document.getElementById('behind-text')`)) break;
      await sleep(200);
    }
    await sleep(600);

    // Open the glass first, so the panel exists and the crop can be checked
    // against it before a single pixel is read.
    await evaluate(send, clickIt('glass-light'));
    await sleep(500);
    const clip = await evaluate(send, CLIP);
    check(
      `${schemeName}: the text behind the glass is on the page`,
      !!clip && clip.width > 100 && clip.height > 60,
      clip ? `${clip.width}x${clip.height}px of 13px readings` : 'not rendered',
    );
    if (!clip) break;
    check(
      `${schemeName}: the crop is glass, not panel`,
      clip.overlaps === false,
      `text x ${clip.text?.join('–')}, panel x ${clip.panel?.join('–') ?? 'none'}`,
    );
    if (clip.overlaps) break;

    const shoot = async () => {
      const shot = await send('Page.captureScreenshot', {
        format: 'png',
        clip: { ...clip, scale: 1 },
      });
      return readGlass(Buffer.from(shot.data, 'base64'));
    };
    /** Force a recipe onto the overlay — for the report's rejected one. */
    const force = async (filter) => {
      await evaluate(
        send,
        `(() => { document.querySelector('.strct-modal__overlay').style.backdropFilter = '${filter}'; return true; })()`,
      );
      await sleep(500);
      return shoot();
    };

    // 1. No glass: the number everything else is a share of.
    await evaluate(send, clickIt('glass-none'));
    await sleep(400);
    const bare = await shoot();

    // 2. Through the light glass, as shipped.
    await evaluate(send, clickIt('glass-light'));
    await sleep(500);
    const lightGlass = await evaluate(send, READ_GLASS);
    const light = await shoot();
    // 3. ...and through the recipe the report rejected by eye, on the same
    //    page, in the same scheme, read the same way.
    const rejected = await force(REJECTED);

    // 4. Through the frosted one, as shipped.
    await evaluate(send, clickIt('glass-frosted'));
    await sleep(500);
    const frostedGlass = await evaluate(send, READ_GLASS);
    const frosted = await shoot();

    const share = (r) => (bare.detail ? r.detail / bare.detail : 0);
    readings.push({
      schemeName,
      bare,
      light,
      rejected,
      frosted,
      keptLight: share(light),
      keptRejected: share(rejected),
      keptFrosted: share(frosted),
    });

    // No absolute floor is asserted, and none would mean anything: a 1.5px
    // Gaussian over 1px strokes takes most of the high band however readable
    // the result is, so a fixed share would be a number fitted to this code.
    // What carries meaning is where the shipped glass sits between the two
    // recipes the report judged by eye.
    check(
      `${schemeName}: the light glass keeps well more than the recipe the report rejected`,
      share(light) >= share(rejected) * OVER_REJECTED,
      `${(share(light) * 100).toFixed(1)}% against ${(share(rejected) * 100).toFixed(1)}% for ${REJECTED} — ${(share(light) / share(rejected)).toFixed(1)}x, bar ${OVER_REJECTED}x`,
    );
    check(
      `${schemeName}: and well more than the frosted glass, which is meant to hide`,
      share(light) >= share(frosted) * OVER_FROSTED,
      `${(share(light) * 100).toFixed(1)}% against ${(share(frosted) * 100).toFixed(1)}% — ${(share(light) / share(frosted)).toFixed(1)}x, bar ${OVER_FROSTED}x`,
    );
    // Without this the gate would pass on a browser that applied no filter at
    // all, where every reading is the same number.
    check(
      `${schemeName}: the two strengths are not the same glass`,
      light.contrast > frosted.contrast * 1.15 && share(light) > share(frosted) * 1.5,
      `light ${light.contrast.toFixed(2)}:1 / ${(share(light) * 100).toFixed(0)}% against frosted ${frosted.contrast.toFixed(2)}:1 / ${(share(frosted) * 100).toFixed(0)}%`,
    );
    check(
      `${schemeName}: the light glass is the light one`,
      !!lightGlass?.light && !frostedGlass?.light && /blur\(1\.5px\)/.test(lightGlass.filter),
      `light: ${lightGlass?.filter ?? 'none'}`,
    );

    // The sheen and the rim, on both strengths.
    for (const [what, g] of [
      ['light', lightGlass],
      ['frosted', frostedGlass],
    ]) {
      check(
        `${schemeName}: the ${what} glass carries a sheen across it`,
        !!g && g.sheen.includes('gradient'),
        g ? g.sheen.slice(0, 68) : 'no overlay',
      );
      check(
        `${schemeName}: the ${what} glass catches the light on its edge`,
        !!g && /inset/.test(g.rim) && g.rim.split('inset').length - 1 >= 2,
        g ? g.rim.slice(0, 68) : 'no overlay',
      );
      // Nothing in the glass moves, so reduced motion has nothing to take.
      check(
        `${schemeName}: nothing in the ${what} glass is animated`,
        !!g && g.beforeAnimation === 'none',
        g ? `::before animation-name: ${g.beforeAnimation}` : 'no overlay',
      );
    }

    // The capsule, and the close button that must not be there.
    check(
      `${schemeName}: the panel is a capsule, not a bordered dialog`,
      frostedGlass?.capsule === true &&
        frostedGlass.radius === '26px' &&
        parseFloat(frostedGlass.borderWidth) === 0,
      `radius ${frostedGlass?.radius}, border ${frostedGlass?.borderWidth}`,
    );
    check(
      `${schemeName}: a modal the person may not close draws no close button`,
      frostedGlass?.closeButtons === 0,
      `${frostedGlass?.closeButtons} close buttons in the document`,
    );
  }

  // Everywhere, not on average: one scheme that failed would be a scheme an
  // operator reads through.
  //
  // Compared WITHIN each scheme and never across them. A dark theme keeps
  // about 7% of the stroke detail through this glass and a light one about
  // 21% — light text on a near-black wash compresses much harder, which is
  // the same asymmetry the report hit when 1.5px over brightness(.8) left its
  // 11px grey text weak in dark and brightness(.92) fixed it. So the worst
  // light-theme reading sits below the best dark-theme one for every recipe,
  // and a min-against-max across schemes compares a dark glass with a light
  // one and means nothing.
  const ratios = readings.map((r) => ({
    scheme: r.schemeName,
    overRejected: r.keptRejected ? r.keptLight / r.keptRejected : 0,
    overFrosted: r.keptFrosted ? r.keptLight / r.keptFrosted : 0,
  }));
  const worst = (k) => ratios.reduce((a, b) => (b[k] < a[k] ? b : a));
  const wr = worst('overRejected');
  const wf = worst('overFrosted');
  check(
    'in every scheme the light glass keeps multiples of what the rejected recipe does',
    readings.length === SCHEMES.length && wr.overRejected >= OVER_REJECTED,
    `worst scheme ${wr.scheme} at ${wr.overRejected.toFixed(1)}x, bar ${OVER_REJECTED}x`,
  );
  check(
    'and multiples of what the frosted glass does',
    readings.length === SCHEMES.length && wf.overFrosted >= OVER_FROSTED,
    `worst scheme ${wf.scheme} at ${wf.overFrosted.toFixed(1)}x, bar ${OVER_FROSTED}x`,
  );
} finally {
  if (up) await closeChrome();
  else {
    chrome.kill('SIGTERM');
    await sleep(500);
    dropProfile();
  }
  server.close();
}

for (const c of checks) console.log(`${c.pass ? '✓' : '✗'} ${c.name}\n    ${c.detail}`);
if (readings.length) {
  console.log('\n  Stroke detail kept, as a share of the same text with no glass over it.');
  console.log('  scheme          no glass   light   rejected 4px   frosted');
  for (const r of readings)
    console.log(
      `  ${r.schemeName.padEnd(14)} ${r.bare.detail.toFixed(4)}  ` +
        `${((r.keptLight * 100).toFixed(1) + '%').padStart(6)}  ` +
        `${((r.keptRejected * 100).toFixed(1) + '%').padStart(12)}  ` +
        `${((r.keptFrosted * 100).toFixed(1) + '%').padStart(8)}`,
    );
  console.log('\n  Peak contrast in the same crop (a weaker reading, printed for the record).');
  console.log('  scheme          no glass      light     frosted');
  for (const r of readings)
    console.log(
      `  ${r.schemeName.padEnd(14)} ${r.bare.contrast.toFixed(2).padStart(7)}:1 ` +
        `${r.light.contrast.toFixed(2).padStart(8)}:1 ${r.frosted.contrast.toFixed(2).padStart(8)}:1`,
    );
}
const failed = checks.filter((c) => !c.pass);
if (failed.length) {
  console.error(`\n${failed.length} of ${checks.length} glass-readable checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} glass-readable checks passed.`);
