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

/** Focus the first live control of each kind of box and read what changes. */
const FOCUS = (wanted) => `(async () => {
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
  const look = (box) => { const cs = getComputedStyle(box); return { border: cs.borderTopColor, shadow: cs.boxShadow, outline: cs.outlineStyle === 'none' ? 'none' : cs.outlineWidth + ' ' + cs.outlineColor, fill: cs.backgroundColor }; };
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll(${JSON.stringify(CONTROLS)})) {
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
    out.push({ kind, held, step, edge: rest.border !== focused.border, ring: rest.shadow !== focused.shadow, outline: rest.outline !== focused.outline });
  }
  return out;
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
          if (!f.edge && !f.ring && !f.outline)
            failures.push(`${where}: focus changes nothing about ${f.kind}`);
          else if (f.edge && !f.ring && !f.outline && f.step < MIN_FOCUS_STEP)
            failures.push(
              `${where}: the only sign of focus on ${f.kind} is an edge ${f.step.toFixed(2)}:1 from the resting one, under ${MIN_FOCUS_STEP}:1`,
            );
        }
      }
    }
  }),
);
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
    `and focus still shows on all ${focusSeen.size - unfocused.length} kinds of box.`,
);
