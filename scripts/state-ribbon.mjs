/**
 * Whether a state ribbon is built into the frame or laid across it.
 *
 * The thing it replaces was an alert: event vocabulary (assertive, 12 per
 * cent tone, exclamation in a circle) used for a condition that persists and
 * that the reader cannot act on. It was also inset 16px inside a frame that
 * is not inset, and drawn over an icon rail, a panel and the content column
 * without acknowledging any of them — a fourth band the layout never
 * declared. "Looks integrated" is the whole requirement, and it is the kind
 * of claim that is easy to assert and easy to get wrong, so none of it is
 * read off the template:
 *
 *   - full bleed: the ribbon's edges are the frame's edges, to the pixel;
 *   - ONE rule: the ribbon draws no top border, and the line the header
 *     already paints is the one carrying the tone;
 *   - its dividers land on the body's OWN column edges — then the panel is
 *     narrowed with a real click and they must still land on them, which is
 *     the difference between alignment that is measured and alignment that
 *     was typed in twice;
 *   - its words start on the content column, under the page title;
 *   - the tone the frame shows is the tone the ribbon was given;
 *   - and both lines of text clear 4.5:1 on the surface they actually sit
 *     on, with the tint composited down to the page first — a 7 per cent
 *     layer read as opaque gives a figure that is not on screen.
 *
 * All of it over six palettes: a frame that holds in arctic dark and comes
 * apart in ember light has not held.
 *
 *   node scripts/state-ribbon.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4725;
const CDP = 9425;
/** WCAG 2.1 1.4.3 — body text. */
const AA_TEXT = 4.5;
/** Alignment is exact or it is not alignment. One pixel for sub-pixel layout. */
const SLOP = 1;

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
 * Colour helpers, injected into the page.
 *
 * `surfaceOf` is the one that matters. This library layers a severity tone as
 * `linear-gradient(var(--tone-bg), var(--tone-bg))` on top of the alert's own
 * `--bg-1`, and those tones are 12 per cent alpha. Reading `backgroundColor`
 * alone misses the tone entirely; reading the tone as if it were opaque
 * reports a contrast that does not exist on screen. So every ancestor's
 * background colour AND flat gradient are composited down to the page before
 * anything is measured.
 */
const HELPERS = `
  const parse = (c) => {
    const s = String(c);
    // Chrome serialises color-mix() as color(srgb r g b / a). The rgb() regex
    // walks straight past it, which silently drops the tint and takes every
    // reading against the bare surface instead of the one on screen.
    const srgb = s.match(/color\\(srgb\\s+([-\\d.eE]+)\\s+([-\\d.eE]+)\\s+([-\\d.eE]+)(?:\\s*\\/\\s*([-\\d.eE%]+))?\\)/);
    if (srgb) {
      const a = srgb[4] == null ? 1
        : srgb[4].endsWith('%') ? parseFloat(srgb[4]) / 100 : parseFloat(srgb[4]);
      return { r: +srgb[1] * 255, g: +srgb[2] * 255, b: +srgb[3] * 255, a };
    }
    const m = s.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(',').map((v) => parseFloat(v));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const L1 = lum(a), L2 = lum(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };
  const surfaceOf = (el) => {
    const chain = [];
    for (let n = el; n; n = n.parentElement) chain.push(n);
    chain.reverse();
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (const n of chain) {
      const cs = getComputedStyle(n);
      const bc = parse(cs.backgroundColor);
      if (bc && bc.a > 0) base = bc.a === 1 ? bc : over(bc, base);
      const gi = cs.backgroundImage;
      const g = gi && gi !== 'none' ? parse(gi) : null;
      if (g && g.a > 0) base = over(g, base);
    }
    return base;
  };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
`;
/**
 * The frame and the strip on it, in one reading, so nothing can shift
 * between two measurements.
 */
const FRAME = `(() => {
  ${HELPERS}
  const box = (el) => {
    const b = el.getBoundingClientRect();
    return {
      l: +b.left.toFixed(2), r: +b.right.toFixed(2),
      t: +b.top.toFixed(2), b: +b.bottom.toFixed(2),
      w: +b.width.toFixed(2), h: +b.height.toFixed(2),
    };
  };
  const sec = document.querySelector('#state-ribbon');
  if (!sec) return { missing: 'section' };
  const shell = sec.querySelector('strct-shell');
  const ribbon = sec.querySelector('strct-state-ribbon');
  const header = sec.querySelector('strct-header');
  const main = shell && shell.querySelector('.strct-shell__main');
  if (!shell || !ribbon || !header || !main) return { missing: 'frame' };

  const rcs = getComputedStyle(ribbon);
  const hcs = getComputedStyle(header);
  const root = getComputedStyle(document.documentElement);
  const onSurface = (el) => {
    const surface = surfaceOf(el);
    const colour = parse(getComputedStyle(el).color);
    // --t1/--t2 are alpha over the surface, not opaque inks. Composite the
    // text too, or a 0.52 black reads as pure black and the figure is fiction.
    return +ratio(over(colour, surface), surface).toFixed(2);
  };
  const state = ribbon.querySelector('.strct-ribbon__state');
  const detail = ribbon.querySelector('.strct-ribbon__detail');
  const bodyEl = ribbon.querySelector('.strct-ribbon__body');
  const title = sec.querySelector('.rf-content h3');
  const regions = [...main.children].map((el) => ({
    name: (el.className || el.tagName).toString().trim().split(/\\s+/)[0],
    ...box(el),
    grow: getComputedStyle(el).flexGrow,
  }));

  return {
    shell: box(shell),
    ribbon: box(ribbon),
    header: box(header),
    regions,
    leads: [...ribbon.querySelectorAll('.strct-ribbon__lead')].map(box),
    bodyLeft: box(bodyEl).l,
    titleLeft: title ? box(title).l : null,
    borderTop: rcs.borderTopWidth,
    railShadow: hcs.boxShadow,
    railVar: header.style.getPropertyValue('--strct-header-accent').trim(),
    tones: {
      critical: root.getPropertyValue('--critical').trim(),
      warning: root.getPropertyValue('--warning').trim(),
      success: root.getPropertyValue('--success').trim(),
      acc: root.getPropertyValue('--acc').trim(),
    },
    surface: hex(surfaceOf(ribbon)),
    stateText: state ? state.textContent.trim() : null,
    stateOn: state ? onSurface(state) : null,
    detailOn: detail ? onSurface(detail) : null,
    rawTint: rcs.getPropertyValue('--strct-ribbon-tint').trim(),
    rawBgImage: rcs.backgroundImage,
    rawBgColor: rcs.backgroundColor,
    inkState: state ? getComputedStyle(state).color : null,
    inkDetail: detail ? getComputedStyle(detail).color : null,
    role: ribbon.getAttribute('role'),
    label: ribbon.getAttribute('aria-label'),
    live: ribbon.getAttribute('aria-live'),
    liveInside: ribbon.querySelectorAll('[aria-live]').length,
  };
})()`;

/** Whether the strip gives way by wrapping rather than by cutting. */
const FIT = `(() => {
  const sec = document.querySelector('#state-ribbon');
  const ribbon = sec && sec.querySelector('strct-state-ribbon');
  const shell = sec && sec.querySelector('strct-shell');
  if (!ribbon) return { missing: 'ribbon' };
  const box = ribbon.getBoundingClientRect();
  const parts = [...ribbon.querySelectorAll('.strct-ribbon__body > *')];
  return {
    height: +box.height.toFixed(2),
    frameWidth: shell ? +shell.getBoundingClientRect().width.toFixed(2) : null,
    overflowX: Math.max(0, ribbon.scrollWidth - ribbon.clientWidth),
    children: parts.length,
    clipped: parts.filter((p) => {
      const b = p.getBoundingClientRect();
      return b.bottom > box.bottom + 1 || b.right > box.right + 1;
    }).length,
  };
})()`;

/** One alert on the alert page, for scale. */
const ONE_ALERT = `(() => {
  const a = document.querySelector('#alert .strct-alert');
  if (!a) return { missing: 'alert' };
  const cs = getComputedStyle(a);
  return {
    h: +a.getBoundingClientRect().height.toFixed(2),
    inset: cs.marginInlineStart,
    radius: cs.borderTopLeftRadius,
  };
})()`;

const problems = [];
let checks = 0;
const check = (ok, line) => {
  checks++;
  if (!ok) problems.push(line);
};
/** The colour inside a `rgb(...) 0px -3px 0px 0px inset` box-shadow. */
const shadowColour = (s) => (String(s).match(/rgba?\([^)]+\)/) ?? [null])[0];

const PALETTES = [
  ['arctic', 'light'],
  ['arctic', 'dark'],
  ['ember', 'light'],
  ['ember', 'dark'],
  ['sage', 'light'],
  ['sage', 'dark'],
];

let up = false;
try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  up = true;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1600,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const open = async (route, ready) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
    for (let i = 0; i < 120; i++) {
      if (await evaluate(send, `!!document.querySelector(${JSON.stringify(ready)})`)) break;
      await sleep(200);
    }
    await sleep(400);
  };
  const wear = async (palette, theme) => {
    await evaluate(
      send,
      `document.documentElement.setAttribute('data-palette', ${JSON.stringify(palette)}),
       document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)})`,
    );
    await sleep(220);
  };
  /** A real mouse press, so a click a parent swallows still fails. */
  const clickText = async (text) => {
    const at = await evaluate(
      send,
      `(() => {
        const el = [...document.querySelectorAll('#state-ribbon button')]
          .find((b) => b.textContent.trim() === ${JSON.stringify(text)});
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
      })()`,
    );
    if (!at) throw new Error(`no button reading "${text}"`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', {
        type, x: at.x, y: at.y, button: 'left', clickCount: 1,
      });
    }
    await sleep(380);
  };
  const near = (a, b) => Math.abs(a - b) <= SLOP;

  // ── the harness checks itself ────────────────────────────────────────
  // Six palettes over one loaded page is fast, and a fast green is worth
  // distrusting: if the attribute swap stopped working every reading below
  // would be one palette six times and say nothing.
  await open('/components/state-ribbon', '#state-ribbon strct-state-ribbon');
  const grounds = new Set();
  for (const [palette, theme] of PALETTES) {
    await wear(palette, theme);
    grounds.add(
      await evaluate(
        send,
        `getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() + '/' +
         getComputedStyle(document.body).backgroundColor`,
      ),
    );
  }
  check(
    grounds.size === PALETTES.length,
    `the palette swap moves the tokens — ${grounds.size} distinct accent/ground pairs over ${PALETTES.length} schemes`,
  );
  console.log(`✓ harness: ${grounds.size} distinct accent/ground pairs over ${PALETTES.length} schemes`);

  await wear('arctic', 'dark');
  const f0 = await evaluate(send, FRAME);
  check(!f0.missing, `the demo frame is there — ${f0.missing ?? 'it is'}`);
  if (f0.missing) throw new Error(`frame missing: ${f0.missing}`);

  // ── 1. full bleed ────────────────────────────────────────────────────
  check(
    near(f0.ribbon.l, f0.shell.l) && near(f0.ribbon.r, f0.shell.r),
    `the ribbon is full bleed — ${f0.ribbon.l}–${f0.ribbon.r} against the frame's ${f0.shell.l}–${f0.shell.r}`,
  );
  console.log(
    `✓ bleed: ribbon ${f0.ribbon.l}–${f0.ribbon.r}px, frame ${f0.shell.l}–${f0.shell.r}px ` +
      `(the banner it replaces was inset 16px on a frame that is not)`,
  );

  // ── 2. one rule, and it is the frame's own ───────────────────────────
  check(
    f0.borderTop === '0px',
    `the ribbon draws no rule of its own — border-top ${f0.borderTop}`,
  );
  const rail0 = shadowColour(f0.railShadow);
  check(
    f0.railVar === 'var(--critical)',
    `the ribbon hands its tone up to the frame — --strct-header-accent is "${f0.railVar}"`,
  );
  console.log(`✓ one rule: ribbon border-top ${f0.borderTop}, the header's rail ${rail0}`);

  // ── 3. the dividers sit on the body's own column edges ───────────────
  const fixedRegions = f0.regions.filter((r) => parseFloat(r.grow) === 0);
  check(
    f0.leads.length === fixedRegions.length && f0.leads.length > 0,
    `one divider per fixed region — ${f0.leads.length} dividers, ${fixedRegions.length} fixed regions ` +
      `(${f0.regions.map((r) => `${r.name}:${r.w}px/grow ${r.grow}`).join(', ')})`,
  );
  for (let i = 0; i < Math.min(f0.leads.length, fixedRegions.length); i++) {
    check(
      near(f0.leads[i].r, fixedRegions[i].r),
      `divider ${i + 1} lands on ${fixedRegions[i].name}'s edge — ${f0.leads[i].r}px against ${fixedRegions[i].r}px`,
    );
  }
  console.log(
    `✓ edges: ${f0.leads.map((l, i) => `${fixedRegions[i]?.name ?? '?'} ${l.r}px=${fixedRegions[i]?.r}px`).join(', ')}`,
  );

  // ── 4. the words start on the content column, under the title ────────
  const content = f0.regions.find((r) => parseFloat(r.grow) > 0);
  check(
    content != null && near(f0.bodyLeft, content.l),
    `the words start on the content column — body at ${f0.bodyLeft}px, column at ${content?.l}px`,
  );
  check(
    f0.titleLeft != null && near(f0.bodyLeft + 16, f0.titleLeft),
    `and under the page title — ribbon text at ${f0.bodyLeft + 16}px, title at ${f0.titleLeft}px ` +
      `(the app states its gutter with --strct-ribbon-gutter)`,
  );
  console.log(`✓ gutter: ribbon text ${f0.bodyLeft + 16}px, page title ${f0.titleLeft}px`);

  // ── 5. the alignment is read, not typed twice ────────────────────────
  // The one check that separates this from a ribbon with the widths baked
  // in: narrow the panel and the divider must go with it.
  const before = f0.leads.map((l) => l.r);
  await clickText('Narrow the panel');
  const f1 = await evaluate(send, FRAME);
  const narrowed = f1.regions.filter((r) => parseFloat(r.grow) === 0);
  check(
    f1.leads.length === narrowed.length,
    `the dividers survive a resize — ${f1.leads.length} against ${narrowed.length} regions`,
  );
  let moved = false;
  for (let i = 0; i < Math.min(f1.leads.length, narrowed.length); i++) {
    if (!near(f1.leads[i].r, before[i])) moved = true;
    check(
      near(f1.leads[i].r, narrowed[i].r),
      `after the resize divider ${i + 1} still lands on ${narrowed[i].name} — ${f1.leads[i].r}px against ${narrowed[i].r}px`,
    );
  }
  check(
    moved,
    `the resize actually moved something — dividers ${before.join('/')} then ${f1.leads.map((l) => l.r).join('/')}`,
  );
  check(
    near(f1.bodyLeft, (f1.regions.find((r) => parseFloat(r.grow) > 0) ?? {}).l ?? -1),
    `and the words moved with the column — body at ${f1.bodyLeft}px`,
  );
  console.log(
    `✓ followed: panel ${before.join('/')}px → ${f1.leads.map((l) => l.r).join('/')}px, ` +
      `still on the frame's edges`,
  );
  await clickText('Widen the panel');

  // ── 6. the tone the frame shows is the tone it was given ─────────────
  await clickText('Degraded');
  const warn = await evaluate(send, FRAME);
  check(
    warn.railVar === 'var(--warning)',
    `a change of state turns the frame's rail — --strct-header-accent is "${warn.railVar}"`,
  );
  await clickText('Live again');
  const ok = await evaluate(send, FRAME);
  check(
    ok.railVar === 'var(--success)',
    `and again when it clears — --strct-header-accent is "${ok.railVar}"`,
  );
  await clickText('Not answering');

  // ── 7. not a live region, and not nesting one ────────────────────────
  check(
    f0.role === 'group' && !f0.live,
    `the ribbon is a named group, not a live region — role="${f0.role}", aria-live="${f0.live}", label "${f0.label}"`,
  );

  // ── 8. it gives way by wrapping, never by clipping ───────────────────
  // Height is not the claim here — the frame has room, and the ask was that
  // the strip look built in, not that it be small. What IS a claim is that a
  // permanent piece of chrome never cuts off its own message.
  await open('/components/alert', '#alert .strct-alert');
  await wear('arctic', 'dark');
  const one = await evaluate(send, ONE_ALERT);
  check(!one.missing, `the alert demo is there — ${one.missing ?? 'it is'}`);

  await open('/components/state-ribbon', '#state-ribbon strct-state-ribbon');
  await wear('arctic', 'dark');
  const roomy = await evaluate(send, FIT);
  check(roomy.overflowX === 0, `nothing spills sideways — ${roomy.overflowX}px of overflow`);
  check(
    roomy.clipped === 0,
    `and nothing is cut off — ${roomy.clipped} of ${roomy.children} parts outside the box`,
  );

  // Narrowing the viewport does not reach this demo — the docs column holds
  // its width — so the frame itself is squeezed, which is the thing under
  // test anyway.
  await evaluate(
    send,
    `document.querySelector('#state-ribbon .rf').style.width = '330px'`,
  );
  await sleep(500);
  const tight = await evaluate(send, FIT);
  check(
    tight.overflowX === 0 && tight.clipped === 0,
    `squeezed, it wraps instead of clipping — ${tight.overflowX}px sideways, ${tight.clipped} parts cut`,
  );
  check(
    tight.frameWidth < roomy.frameWidth,
    `the squeeze actually squeezed — ${roomy.frameWidth}px then ${tight.frameWidth}px of frame`,
  );
  check(
    tight.height > roomy.height,
    `and it gave way by growing, not by hiding — ${roomy.height}px then ${tight.height}px`,
  );
  await evaluate(send, `document.querySelector('#state-ribbon .rf').style.width = ''`);
  await sleep(400);
  console.log(
    `✓ fit: ${roomy.height}px in a ${roomy.frameWidth}px frame, ${tight.height}px in a ${tight.frameWidth}px one ` +
      `— no clipping either way (one alert, for scale, is ${one.h}px)`,
  );

  // ── 9. both lines read, on the surface they actually sit on ──────────
  const readings = [];
  for (const [palette, theme] of PALETTES) {
    await wear(palette, theme);
    const f = await evaluate(send, FRAME);
    readings.push({ scheme: `${palette}/${theme}`, surface: f.surface, state: f.stateOn, detail: f.detailOn });
    check(
      f.stateOn >= AA_TEXT,
      `${palette}/${theme}: the state reads — ${f.stateOn}:1 on ${f.surface}, floor ${AA_TEXT}`,
    );
    check(
      f.detailOn >= AA_TEXT,
      `${palette}/${theme}: the detail reads — ${f.detailOn}:1 on ${f.surface}, floor ${AA_TEXT}`,
    );
    check(
      f.borderTop === '0px' && f.railVar === 'var(--critical)',
      `${palette}/${theme}: still one rule, still the frame's — border-top ${f.borderTop}, rail "${f.railVar}"`,
    );
    const fixed = f.regions.filter((r) => parseFloat(r.grow) === 0);
    const aligned = f.leads.every((l, i) => fixed[i] && near(l.r, fixed[i].r));
    check(aligned, `${palette}/${theme}: the dividers hold — ${f.leads.map((l) => l.r).join('/')} against ${fixed.map((r) => r.r).join('/')}`);
  }
  const weakest = readings.reduce((a, b) => (Math.min(b.state, b.detail) < Math.min(a.state, a.detail) ? b : a));
  console.log(
    `✓ contrast: ${readings.length * 2} readings, tints composited first; weakest ` +
      `${Math.min(weakest.state, weakest.detail)}:1 (${weakest.scheme}, surface ${weakest.surface}), floor ${AA_TEXT}`,
  );
  for (const r of readings) {
    console.log(`    ${r.scheme.padEnd(14)} surface ${r.surface}  state ${r.state}:1  detail ${r.detail}:1`);
  }

  await wear('arctic', 'light');
} catch (err) {
  check(false, `the gate ran — ${String(err)}`);
} finally {
  if (up) await closeChrome();
  else {
    chrome.kill('SIGKILL');
    dropProfile();
  }
  server.close();
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks} state-ribbon checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks} state-ribbon checks passed.`);
