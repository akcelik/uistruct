/**
 * Every control a person types into or ticks has a boundary that can be found.
 *
 * WCAG 1.4.11 asks 3:1 of the line that says where a control is. Up to 8.9
 * nothing at rest had one: a text field drew no border and its fill stood
 * 1.10-1.24:1 from the card behind it, and an unticked checkbox, a radio and a
 * switch's track were drawn in the strongest divider colour, 1.4-1.7:1. They
 * were found by people who already knew where to look.
 *
 * 8.10 gives those boxes an edge in `--b-control`. This gate walks every page
 * of the docs site in all six schemes and reads, for every form control it
 * finds, the box that draws it:
 *
 *   boundary  the box's edge is at least 3:1 against what is inside it and
 *             what is around it — or, for a box that is filled in (a ticked
 *             checkbox, a switch that is on), its fill is 3:1 against what is
 *             around it. All four sides are read; the weakest one counts.
 *   known     every control maps to a box this gate knows how to read. A new
 *             kind of control fails until it is given a row in BOXES, or a
 *             row in EXEMPT that says why it has none.
 *   focus     focus still shows on a box that now has an edge at rest: its
 *             edge, ring or outline changes, and where the edge colour is the
 *             only thing that changes, the focused edge is at least 1.5:1 from
 *             the resting one. `--acc50` over a field is the same grey as
 *             `--b-control`, which is why those rules moved to `--acc`.
 *
 * And since 8.11 (FR-97), three things an edge at rest made necessary:
 *
 *   accent    focus shows under an app's own accent too. The docs site has a
 *             card that sets `--acc` through `[data-accent]`, and the controls
 *             in it are focused in all six schemes. A translucent halo is not
 *             counted as a sign any more: the focused box has to gain an
 *             outline, a solid ring or a second pixel of edge, or its edge has
 *             to stand 1.5:1 from the resting one. An accent that is 4.5:1 on
 *             the surfaces is, in a light theme, 1.13-1.49:1 from `--b-control`.
 *   invalid   an invalid field differs from a valid one at rest by 1.5:1 in
 *             the edge or by its shape. In the dark themes the two edges had
 *             the same lightness: 1.16-1.28:1, red against grey and no more.
 *   chevron   the mark that tells a native select from a text field is drawn
 *             in a token and is 3:1 on the field's fill at rest, focused and
 *             disabled. It was a picture with a fixed #888: 2.83-2.86:1 in the
 *             light themes.
 *
 * A disabled control is not read: WCAG exempts it, and it is dimmed on purpose.
 * A control that is dimmed without being disabled is reported.
 *
 * A gate that measures nothing passes too. So before the walk it weakens one
 * field's edge and adds one control it has no row for, and has to catch both.
 *
 *   ng build showcase && node scripts/control-boundary.mjs
 */
import { startGate, evaluate, settled } from './lib/browser.mjs';
import { showcaseRoutes } from './lib/routes.mjs';

const { PORT, server, closeChrome, openWindow } = await startGate({
  flags: ['--hide-scrollbars', '--window-size=1440,900'],
});
const WINDOWS = 6;
const ROUTES = showcaseRoutes();
const MIN_BOUNDARY = 3;
const MIN_FOCUS_STEP = 1.5;
const PALETTES = [
  ['arctic', 'dark'],
  ['arctic', 'light'],
  ['ember', 'dark'],
  ['ember', 'light'],
  ['sage', 'dark'],
  ['sage', 'light'],
];

/**
 * Where each control's boundary is drawn. The first row whose `control`
 * matches wins, so the particular comes before the general.
 *
 *   self          the control is its own box
 *   next:<sel>    a hidden native input, drawn by the sibling after it
 *   closest:<sel> a bare input inside the box that wears the skin
 */
const BOXES = [
  // A field with a unit before or after its value: one box holds both, and the
  // input inside gives its own up.
  [
    '.strct-field--prefix .strct-control, .strct-field--suffix .strct-control',
    'closest:.strct-field__control',
  ],
  ['.strct-cb__native', 'next:.strct-cb__box'],
  ['.strct-rb__native', 'next:.strct-rb__dot'],
  ['.strct-tg__native', 'next:.strct-tg__track'],
  ['.strct-file__native', 'closest:.strct-file__zone'],
  ['.strct-sb__input', 'closest:.strct-sb'],
  ['.strct-chips__input', 'closest:.strct-chips'],
  ['.strct-composer__input', 'closest:.strct-composer__box'],
  ['.strct-cbx__input--bare', 'closest:.strct-cbx__field--multi'],
  // The date and the two time selects of a datetime picker share one field.
  ['.strct-dtp__field .strct-dp__input', 'closest:.strct-dtp__field'],
  ['.strct-otp__box', 'self'],
  ['.strct-dtp__time', 'self'],
  ['.strct-tr__input', 'self'],
  ['.strct-dg__filterinput', 'self'],
  ['.strct-dg__editinput', 'self'],
  ['.strct-control', 'self'],
  // The docs site's own search over the icon set.
  ['.ig-search', 'self'],
];

/**
 * Controls that are not a box with an edge, and why this gate does not ask
 * one of them. Each is a claim somebody can disagree with, so each is written
 * down rather than skipped.
 */
const EXEMPT = [
  [
    'input[type=range]',
    'a slider is a track and a thumb, not a box; the thumb is the accent colour',
  ],
  ['[role=slider]', 'a knob is an arc and a pointer, not a box'],
  ['.strct-seg [role=radio], .strct-seg__opt', 'a segment is told apart by its fill and weight'],
  ['.strct-rating [role=radio], .strct-rate [role=radio]', 'a rating is a row of glyphs'],
  ['.strct-dg__radio', 'the native radio: the browser draws it, in the page colour scheme'],
  ['.strct-cmdp__input', 'the palette is the box: one field in a floating panel of its own'],
];

/** Everything that takes a value from a person. */
const CONTROLS = [
  'input:not([type=hidden])',
  'textarea',
  'select',
  '[role=combobox]',
  '[role=checkbox]',
  '[role=radio]',
  '[role=switch]',
  '[role=textbox]',
  '[role=searchbox]',
  '[role=spinbutton]',
  '[role=slider]',
  '[contenteditable]:not([contenteditable=false])',
].join(', ');

/** Runs in the page. Returns one row per control that is drawn. */
const READ = `(() => {
  const BOXES = ${JSON.stringify(BOXES)};
  const EXEMPT = ${JSON.stringify(EXEMPT.map(([sel]) => sel))};
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const cr = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const parse = (css) => {
    const m = (css.match(/-?[\\d.]+(e-?\\d+)?/g) ?? []).map(Number);
    if (css.startsWith('color(srgb')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
  };
  const over = (c, bg) => bg.map((v, i) => v + c[3] * (c[i] - v));
  /** What is painted behind an element: its ancestors' fills, down to an opaque one. */
  const behind = (el) => {
    const stack = [];
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; }
    }
    let base = [255, 255, 255];
    for (const c of stack.reverse()) base = over(c, base);
    return base;
  };
  /** The opacity an element is finally drawn at. */
  const dimmed = (el) => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; };
  const boxOf = (el) => {
    for (const [control, where] of BOXES) {
      if (!el.matches(control)) continue;
      const [how, sel] = where.split(/:(.*)/);
      if (how === 'self') return el;
      if (how === 'closest') return el.closest(sel);
      if (how === 'next') { for (let n = el.nextElementSibling; n; n = n.nextElementSibling) if (n.matches(sel)) return n; return null; }
    }
    return undefined;
  };
  const name = (el) => (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/)[0] : el.tagName.toLowerCase());
  const rows = [];
  for (const el of document.querySelectorAll(${JSON.stringify(CONTROLS)})) {
    const kind = (el.getAttribute('role') ?? el.tagName.toLowerCase()) + (el.tagName === 'INPUT' ? ':' + el.type : '');
    if (EXEMPT.some((sel) => el.matches(sel))) { rows.push({ kind, exempt: EXEMPT.find((sel) => el.matches(sel)) }); continue; }
    const box = boxOf(el);
    if (box === undefined) {
      // Not drawn, not a control anyone can reach: nothing to ask of it.
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      rows.push({ kind, unknown: name(el) + (el.parentElement ? ' in ' + name(el.parentElement) : '') });
      continue;
    }
    if (!box) { rows.push({ kind, unknown: name(el) + ' (its box is missing)' }); continue; }
    if (!box.checkVisibility({ checkVisibilityCSS: true })) continue;
    const r = box.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const off = el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true' || !!el.closest('[aria-disabled=true], [inert]');
    if (off) { rows.push({ kind, box: name(box), off: true }); continue; }
    const cs = getComputedStyle(box);
    const ground = behind(box);
    const fill = over(parse(cs.backgroundColor), ground);
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => {
      const c = parse(cs['border' + s + 'Color']);
      if (!(parseFloat(cs['border' + s + 'Width']) > 0) || cs['border' + s + 'Style'] === 'none' || c[3] === 0) return 1;
      const edge = over(c, fill);
      return Math.min(cr(edge, ground), cr(edge, fill));
    });
    const boundary = Math.max(Math.min(...sides), cr(fill, ground));
    rows.push({ kind, box: name(box), boundary, dim: dimmed(box), border: cs.borderTopColor, fill: cs.backgroundColor });
  }
  return rows;
})()`;

/**
 * What a box looks like, with its shadow read as what it draws: `inset` is the
 * widest solid layer drawn inside the edge (a second pixel of it), `ring` the
 * widest solid layer drawn outside. A translucent layer is a halo and counts
 * as neither — 18% of an accent over a page is not a line anybody can find.
 */
const LOOK = `const look = (box) => {
    const cs = getComputedStyle(box);
    let inset = 0, ring = 0;
    for (const layer of cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\\))/)) {
      const colour = /(rgba?\\([^)]*\\)|color\\([^)]*\\))/.exec(layer)?.[0] ?? '';
      const alpha = colour ? parse(colour)[3] : 0;
      const px = (layer.replace(colour, '').match(/-?[\\d.]+px/g) ?? []).map(parseFloat);
      const [, , blur = 0, spread = 0] = px;
      if (alpha < 0.9 || blur > 0 || spread <= 0) continue;
      if (/inset/.test(layer)) inset = Math.max(inset, spread); else ring = Math.max(ring, spread);
    }
    return { border: cs.borderTopColor, shadow: cs.boxShadow, inset, ring, outline: cs.outlineStyle === 'none' ? 'none' : cs.outlineWidth + ' ' + cs.outlineColor, fill: cs.backgroundColor };
  };`;

/** Focus the first live control of each kind of box and read what changes. */
const FOCUS = (wanted, scope = '') => `(async () => {
  const scope = ${JSON.stringify(scope)};
  const BOXES = ${JSON.stringify(BOXES)};
  const wanted = new Set(${JSON.stringify(wanted)});
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const cr = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const parse = (css) => {
    const m = (css.match(/-?[\\d.]+(e-?\\d+)?/g) ?? []).map(Number);
    if (css.startsWith('color(srgb')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
  };
  const over = (c, bg) => bg.map((v, i) => v + c[3] * (c[i] - v));
  const behind = (el) => {
    const stack = [];
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; }
    }
    let base = [255, 255, 255];
    for (const c of stack.reverse()) base = over(c, base);
    return base;
  };
  const boxOf = (el) => {
    for (const [control, where] of BOXES) {
      if (!el.matches(control)) continue;
      const [how, sel] = where.split(/:(.*)/);
      if (how === 'self') return el;
      if (how === 'closest') return el.closest(sel);
      if (how === 'next') { for (let n = el.nextElementSibling; n; n = n.nextElementSibling) if (n.matches(sel)) return n; return null; }
    }
    return null;
  };
  const name = (el) => '.' + el.className.trim().split(/\\s+/)[0];
  ${LOOK}
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(${JSON.stringify(CONTROLS)})) {
    if (scope && !el.closest(scope)) continue;
    const box = boxOf(el);
    if (!box || typeof box.className !== 'string' || !box.checkVisibility({ checkVisibilityCSS: true })) continue;
    const kind = name(box);
    if (!wanted.has(kind) || seen.has(kind)) continue;
    if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true' || el.closest('[aria-disabled=true], [inert]')) continue;
    if (el.matches(':checked') || el.getAttribute('aria-invalid') === 'true' || document.activeElement === el) continue;
    seen.add(kind);
    const rest = look(box);
    el.focus({ preventScroll: true });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const held = document.activeElement === el;
    const focused = look(box);
    const ground = behind(box);
    const paint = (l) => { const fill = over(parse(l.fill), ground); return over(parse(l.border), fill); };
    const step = cr(paint(rest), paint(focused));
    el.blur();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    out.push({ kind, held, step, edge: rest.border !== focused.border, halo: rest.shadow !== focused.shadow, ring: focused.ring > rest.ring, thicker: focused.inset > rest.inset, outline: rest.outline !== focused.outline });
  }
  return out;
})()`;

/** Take one field as it rests, mark it invalid, and read what changed. */
const INVALID = `(async () => {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const cr = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const parse = (css) => {
    const m = (css.match(/-?[\\d.]+(e-?\\d+)?/g) ?? []).map(Number);
    if (css.startsWith('color(srgb')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
  };
  const over = (c, bg) => bg.map((v, i) => v + c[3] * (c[i] - v));
  const behind = (el) => {
    const stack = [];
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; }
    }
    let base = [255, 255, 255];
    for (const c of stack.reverse()) base = over(c, base);
    return base;
  };
  ${LOOK}
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  const read = async (kind, box, mark, unmark) => {
    const ground = behind(box);
    const paint = (l) => { const fill = over(parse(l.fill), ground); return over(parse(l.border), fill); };
    const rest = look(box);
    mark();
    await frame();
    const bad = look(box);
    unmark();
    await frame();
    out.push({ kind, step: cr(paint(rest), paint(bad)), thicker: bad.inset > rest.inset, changed: rest.border !== bad.border });
  };
  const bare = [...document.querySelectorAll('main input.strct-control:not(:disabled)')].find(
    (el) => !el.closest('.strct-field--prefix, .strct-field--suffix') && el.getAttribute('aria-invalid') !== 'true');
  if (bare) await read('.strct-control', bare, () => bare.setAttribute('aria-invalid', 'true'), () => bare.removeAttribute('aria-invalid'));
  const boxed = [...document.querySelectorAll('main .strct-field--prefix, main .strct-field--suffix')].find(
    (el) => !el.classList.contains('strct-field--invalid') && el.querySelector('.strct-field__control'));
  if (boxed) await read('.strct-field__control', boxed.querySelector('.strct-field__control'),
    () => boxed.classList.add('strct-field--invalid'), () => boxed.classList.remove('strct-field--invalid'));
  return out;
})()`;

/** The chevron of a native select, against each fill the select can have. */
const CHEVRON = `(() => {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const cr = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const parse = (css) => {
    const m = (css.match(/-?[\\d.]+(e-?\\d+)?/g) ?? []).map(Number);
    if (css.startsWith('color(srgb')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
  };
  const over = (c, bg) => bg.map((v, i) => v + c[3] * (c[i] - v));
  const el = document.querySelector('main select.strct-control:not(:disabled)');
  if (!el) return null;
  const cs = getComputedStyle(el);
  // A probe resolves the token to a colour the way the gradient does.
  const probe = document.createElement('span');
  // The token is declared on the select, so its resolved value is read there.
  probe.style.color = cs.getPropertyValue('--strct-select-ink').trim() || 'transparent';
  el.parentElement.append(probe);
  const ink = parse(getComputedStyle(probe).color);
  const root = getComputedStyle(document.documentElement);
  const token = (name) => { probe.style.color = 'var(' + name + ')'; return parse(getComputedStyle(probe).color).slice(0, 3); };
  const fills = { 'at rest (--bg-3)': token('--bg-3'), 'focused (--bg-1)': token('--bg-1'), 'disabled (--bg-2)': token('--bg-2') };
  probe.remove();
  return {
    image: cs.backgroundImage,
    declared: cs.getPropertyValue('--strct-select-ink').trim() !== '',
    on: Object.entries(fills).map(([where, fill]) => ({ where, ratio: cr(over(ink, fill), fill) })),
  };
})()`;

const failures = [];
/** box class → { n, worst, where } */
const boxes = new Map();
const exempt = new Map();
let read = 0;
let disabled = 0;
const blank = [];
const focusSeen = new Map();
const focusClaimed = new Set();

/** What is wrong with how a box shows focus, or nothing. */
const focusProblem = (f) => {
  if (!f.edge && !f.halo && !f.outline) return `focus changes nothing about ${f.kind}`;
  if (f.outline || f.ring || f.thicker || f.step >= MIN_FOCUS_STEP) return null;
  return (
    `the only sign of focus on ${f.kind} is an edge ${f.step.toFixed(2)}:1 from the resting one` +
    `${f.halo ? ' and a translucent halo' : ''}, under ${MIN_FOCUS_STEP}:1`
  );
};

const open = async () => {
  const { send } = await openWindow();
  await send('Page.enable');
  await send('Runtime.enable');
  // A headless page has no document focus without this, and :focus matches
  // nothing however an element is focused.
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  return send;
};

const visit = async (send, route) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  const drawn = await settled(
    send,
    `location.pathname === ${JSON.stringify(route)} && document.readyState === 'complete'
       ? document.querySelectorAll('app-root *').length : -1`,
    { quiet: 400, ready: (n) => n > 40 },
  ).catch(() => -1);
  if (drawn <= 40) {
    blank.push(route);
    return false;
  }
  // A resting value is what is asked for, so nothing is read half-way through
  // the 0.14s a colour takes to arrive after the scheme changes.
  await evaluate(
    send,
    `(document.head.insertAdjacentHTML('beforeend', '<style>*, *::before, *::after { transition: none !important; animation: none !important; }</style>'), 1)`,
  );
  return true;
};
const wear = (send, palette, theme) =>
  evaluate(
    send,
    `(document.documentElement.setAttribute('data-palette', ${JSON.stringify(palette)}),
      document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)}),
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1)))))`,
  );

const tabs = await Promise.all(Array.from({ length: WINDOWS }, open));

// ── The gate catches a weak edge and an unknown control before it is trusted ──
let hears = false;
{
  const send = tabs[0];
  await visit(send, '/components/input');
  await wear(send, 'arctic', 'light');
  await evaluate(
    send,
    `(() => {
      const field = document.querySelector('main .strct-control:not(:disabled)');
      field.id = 'control-boundary-weak';
      field.style.borderColor = 'var(--b3)';
      field.insertAdjacentHTML('afterend', '<input class="control-boundary-stranger" style="display:block;width:120px;height:24px">');
      return 1;
    })()`,
  );
  const rows = await evaluate(send, READ);
  const weak = rows.some((r) => r.box === '.strct-control' && r.boundary < MIN_BOUNDARY);
  const stranger = rows.some((r) => r.unknown?.startsWith('.control-boundary-stranger'));
  hears = weak && stranger;
  if (!hears)
    failures.push(
      `the gate did not catch its own controls (weak edge: ${weak}, unknown control: ${stranger})`,
    );
}

// ── Every page, in every scheme ──────────────────────────────────
const queue = [...ROUTES];
await Promise.all(
  tabs.map(async (send) => {
    for (let route = queue.shift(); route; route = queue.shift()) {
      if (!(await visit(send, route))) continue;
      for (const [palette, theme] of PALETTES) {
        await wear(send, palette, theme);
        const where = `${route} in ${palette}/${theme}`;
        const rows = await evaluate(send, READ);
        for (const r of rows) {
          if (r.exempt) {
            exempt.set(r.exempt, (exempt.get(r.exempt) ?? 0) + 1);
            continue;
          }
          if (r.unknown) {
            failures.push(
              `${where}: a ${r.kind} this gate does not know how to read (${r.unknown})`,
            );
            continue;
          }
          if (r.off) {
            disabled++;
            continue;
          }
          read++;
          const row = boxes.get(r.box) ?? { n: 0, worst: Infinity, where: '' };
          row.n++;
          if (r.boundary < row.worst) {
            row.worst = r.boundary;
            row.where = where;
          }
          boxes.set(r.box, row);
          if (r.dim < 0.99)
            failures.push(
              `${where}: a ${r.kind} (${r.box}) is drawn at ${r.dim.toFixed(2)} opacity without being disabled`,
            );
          else if (r.boundary < MIN_BOUNDARY)
            failures.push(
              `${where}: a ${r.kind} (${r.box}) has a boundary of ${r.boundary.toFixed(2)}:1, under ${MIN_BOUNDARY}:1 (edge ${r.border}, fill ${r.fill})`,
            );
        }
        // Focus is read once per kind of box, on the first page that has one,
        // in all six schemes.
        const kinds = [...new Set(rows.filter((r) => r.box && !r.off).map((r) => r.box))];
        const mine = kinds.filter((k) => {
          const owner = focusClaimed.has(k) ? focusSeen.get(k)?.route : null;
          if (owner === route) return true;
          if (focusClaimed.has(k)) return false;
          focusClaimed.add(k);
          focusSeen.set(k, { route, n: 0 });
          return true;
        });
        if (!mine.length) continue;
        for (const f of await evaluate(send, FOCUS(mine))) {
          focusSeen.get(f.kind).n++;
          if (!f.held) continue;
          const problem = focusProblem(f);
          if (problem) failures.push(`${where}: ${problem}`);
        }
      }
    }
  }),
);

// ── Focus under an app's own accent, an invalid field, a select's chevron ──
const ACCENT_ROUTE = '/components/product-switcher';
const accentKinds = new Set();
const invalidKinds = new Set();
let accentFocused = 0;
let chevronWorst = Infinity;
let invalidWorst = Infinity;
{
  const send = tabs[0];
  const kinds = BOXES.map(([, where]) => where)
    .concat(BOXES.map(([control]) => control))
    .flatMap((s) => s.split(',').map((x) => x.replace(/^\w+:/, '').trim()))
    .filter((s) => /^\.[\w-]+$/.test(s));
  if (await visit(send, ACCENT_ROUTE)) {
    for (const [palette, theme] of PALETTES) {
      await wear(send, palette, theme);
      const rows = await evaluate(send, FOCUS(kinds, '[data-accent]'));
      for (const f of rows) {
        if (!f.held) continue;
        accentFocused++;
        accentKinds.add(f.kind);
        const problem = focusProblem(f);
        if (problem)
          failures.push(`${ACCENT_ROUTE} in ${palette}/${theme}, under [data-accent]: ${problem}`);
      }
    }
  }
  for (const kind of ['.strct-control', '.strct-cb__box'])
    if (!accentKinds.has(kind))
      failures.push(
        `${ACCENT_ROUTE}: no ${kind} was focused inside [data-accent] — the page that shows a foreign accent has lost its controls`,
      );

  if (await visit(send, '/components/field')) {
    for (const [palette, theme] of PALETTES) {
      await wear(send, palette, theme);
      for (const r of await evaluate(send, INVALID)) {
        invalidKinds.add(r.kind);
        invalidWorst = Math.min(invalidWorst, r.step);
        if (!r.changed)
          failures.push(
            `/components/field in ${palette}/${theme}: marking ${r.kind} invalid changes nothing`,
          );
        else if (!r.thicker && r.step < MIN_FOCUS_STEP)
          failures.push(
            `/components/field in ${palette}/${theme}: an invalid ${r.kind} differs from a valid one only by an edge ${r.step.toFixed(2)}:1 away, under ${MIN_FOCUS_STEP}:1 — hue alone`,
          );
      }
    }
  }
  for (const kind of ['.strct-control', '.strct-field__control'])
    if (!invalidKinds.has(kind))
      failures.push(`/components/field: no resting ${kind} to mark invalid`);

  if (await visit(send, '/components/native-select')) {
    for (const [palette, theme] of PALETTES) {
      await wear(send, palette, theme);
      const c = await evaluate(send, CHEVRON);
      if (!c) {
        failures.push('/components/native-select: no native select to read the chevron of');
        break;
      }
      if (!c.declared || !/gradient/.test(c.image) || /url\(/.test(c.image))
        failures.push(
          `/components/native-select in ${palette}/${theme}: the select's chevron is not drawn from a token (${c.image.slice(0, 60)})`,
        );
      for (const { where, ratio } of c.on) {
        chevronWorst = Math.min(chevronWorst, ratio);
        if (ratio < MIN_BOUNDARY)
          failures.push(
            `/components/native-select in ${palette}/${theme}: the select's chevron is ${ratio.toFixed(2)}:1 ${where}, under ${MIN_BOUNDARY}:1`,
          );
      }
    }
  }
}
await closeChrome();
server.close();

if (blank.length) failures.push(`${blank.length} page(s) never drew: ${blank.join(', ')}`);
if (read < 500)
  failures.push(`only ${read} controls were read — the walk did not see the site it was built for`);
const unfocused = [...focusSeen].filter(([, v]) => v.n === 0).map(([k]) => k);

const table = [...boxes].sort((a, b) => a[1].worst - b[1].worst);
for (const [box, row] of table)
  console.log(
    `  ${box.padEnd(26)} ${String(row.n).padStart(5)} read   weakest ${row.worst.toFixed(2)}:1   ${row.where}`,
  );
for (const [sel, why] of EXEMPT)
  console.log(`  exempt ${String(exempt.get(sel) ?? 0).padStart(4)}  ${sel} — ${why}`);
if (unfocused.length)
  console.log(`  focus not read (no resting, live example): ${unfocused.join(', ')}`);

if (failures.length) {
  const shown = failures.slice(0, 60);
  console.error(`\n✗ ${failures.length} control boundary problem(s):`);
  for (const f of shown) console.error(`  - ${f}`);
  if (failures.length > shown.length)
    console.error(`  … and ${failures.length - shown.length} more`);
  process.exit(1);
}
console.log(
  `\n✓ ${read} controls on ${ROUTES.length} pages in ${PALETTES.length} schemes: every one has a boundary of at least ` +
    `${MIN_BOUNDARY}:1 (weakest ${table[0][1].worst.toFixed(2)}:1, ${table[0][0]}), ${disabled} disabled ones were not asked, ` +
    `and focus still shows on all ${focusSeen.size - unfocused.length} kinds of box. Under an app's own accent ` +
    `${accentFocused} focused controls of ${accentKinds.size} kinds show it by more than the edge's colour. An invalid ` +
    `field gains a second pixel of edge (the colour alone moves it ${invalidWorst.toFixed(2)}:1 at worst), and a ` +
    `select's chevron is at least ${chevronWorst.toFixed(2)}:1 on its fill.`,
);
