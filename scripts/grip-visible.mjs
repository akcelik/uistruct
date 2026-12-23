/**
 * A handle can be seen before the pointer finds it.
 *
 * Three things in the library are dragged, and up to 8.9 each kept that to
 * itself until the pointer was already on it:
 *
 *   resize   a column's resize handle was 4px wide and transparent. Now it is
 *            9px to aim at and draws a 1px rule at rest, on the edge of every
 *            column that can be resized and of no other. Under the pointer the
 *            rule runs the header's height, 3px, in the accent.
 *   reorder  a header that can be dragged to another place said so with the
 *            cursor alone. Now it shows six dots in its leading padding on
 *            hover and on focus — and always where there is no hover — and
 *            the label does not move when they arrive.
 *   split    a splitter's grip was a 1.5px hairline in --b2, 1.2-1.4:1 from
 *            the panes. Now it is a 4 x 32px pill at 3:1 or better.
 *
 * The pointer is a real one (Input.dispatchMouseEvent), because :hover is the
 * claim, and every colour is read in all six schemes.
 *
 *   ng build showcase && node scripts/grip-visible.mjs
 */
import { startGate, evaluate, settled, until } from './lib/browser.mjs';

// A headless browser has no pointing device, so to it every screen is one that
// cannot hover: `(hover: none)` matched, and the mark that is only for such a
// screen was read as the resting state. Measured, not assumed — and
// Emulation.setEmulatedMedia does not take `hover`. These settings give the
// browser a mouse; touch emulation takes it away again further down.
const { PORT, server, closeChrome, openWindow } = await startGate({
  flags: [
    '--hide-scrollbars',
    '--window-size=1440,900',
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
  ],
});
const PALETTES = [
  ['arctic', 'dark'],
  ['arctic', 'light'],
  ['ember', 'dark'],
  ['ember', 'light'],
  ['sage', 'dark'],
  ['sage', 'light'],
];
const HIT = 9;
const RULE_SEEN = 1.3;
const GRIP_SEEN = 3;

const failures = [];
let checks = 0;
const check = (ok, line) => {
  checks++;
  if (!ok) failures.push(line);
};

const { send } = await openWindow();
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

const open = async (route, ready) => {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  await settled(
    send,
    `location.pathname === ${JSON.stringify(route)} ? document.querySelectorAll(${JSON.stringify(ready)}).length : 0`,
    { quiet: 400, ready: (n) => n > 0 },
  );
};
const wear = (palette, theme) =>
  settled(
    send,
    `(document.documentElement.setAttribute('data-palette', ${JSON.stringify(palette)}),
      document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)}),
      getComputedStyle(document.documentElement).getPropertyValue('--bg-1').trim() + getComputedStyle(document.body).color)`,
    { quiet: 200 },
  );
const pointer = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });

/** Colour helpers, in the page: what is painted, and how far apart two paints are. */
const PAINT = `
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (p) => 0.2126 * lin(p[0]) + 0.7152 * lin(p[1]) + 0.0722 * lin(p[2]);
  const cr = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const parse = (css) => {
    const m = (css.match(/-?[\\d.]+(e-?\\d+)?/g) ?? []).map(Number);
    if (css.startsWith('color(srgb')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
    return [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1];
  };
  const over = (c, bg) => bg.map((v, i) => v + c[3] * (c[i] - v));
  const ground = (el) => {
    const stack = [];
    for (let n = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; }
    }
    let base = [255, 255, 255];
    for (const c of stack.reverse()) base = over(c, base);
    return base;
  };`;

// ── resize ───────────────────────────────────────────────────────
await open('/scenarios/inventory', 'strct-datagrid thead .strct-dg__resize');
const RESIZE = `(() => { ${PAINT}
  const handles = [...document.querySelectorAll('strct-datagrid thead .strct-dg__resize')];
  const all = [...document.querySelectorAll('strct-datagrid thead th')];
  return {
    resizable: handles.length,
    headers: all.length,
    rows: handles.map((h) => {
      const th = h.closest('th');
      const r = h.getBoundingClientRect();
      const rule = getComputedStyle(h, '::after');
      const behind = ground(th);
      const drawn = rule.content !== 'none';
      return {
        col: th.dataset.col,
        hit: r.width,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        tall: r.height,
        drawn,
        width: drawn ? parseFloat(rule.width) : 0,
        height: drawn ? parseFloat(rule.height) : 0,
        seen: drawn ? cr(over(parse(rule.backgroundColor), behind), behind) : 1,
        colour: drawn ? rule.backgroundColor : '',
        cursor: getComputedStyle(h).cursor,
      };
    }),
    accent: (() => { const p = document.createElement('i'); p.style.color = 'var(--acc)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; })(),
  };
})()`;
for (const [palette, theme] of PALETTES) {
  await wear(palette, theme);
  await pointer(5, 5);
  const where = `${palette}/${theme}`;
  const rest = await evaluate(send, RESIZE);
  check(
    rest.resizable > 2 && rest.resizable < rest.headers,
    `${where}: ${rest.resizable} of ${rest.headers} headers carry a handle — this page was chosen because some do and some do not`,
  );
  for (const h of rest.rows) {
    check(
      h.hit >= HIT,
      `${where}: the ${h.col} handle is ${h.hit}px wide to aim at, under ${HIT}px`,
    );
    check(
      h.drawn && h.width === 1 && h.height > 8 && h.height < h.tall,
      `${where}: the ${h.col} handle draws ${h.drawn ? `${h.width} x ${h.height}px` : 'nothing'} at rest — a 1px rule, shorter than the header, is what marks the edge`,
    );
    check(
      h.seen >= RULE_SEEN,
      `${where}: the ${h.col} handle's rule is ${h.seen.toFixed(2)}:1 from the header, under ${RULE_SEEN}:1`,
    );
  }
  const first = rest.rows[0];
  await pointer(first.x, first.y);
  const hovered = await until(
    send,
    `(() => { const r = (${RESIZE}).rows[0]; return r.width === 3 ? r : null; })()`,
    { timeout: 3000 },
  ).catch(() => null);
  check(
    hovered && hovered.height === hovered.tall && hovered.colour === rest.accent,
    `${where}: under the pointer the ${first.col} handle's rule is ${hovered ? `${hovered.width} x ${hovered.height}px in ${hovered.colour}` : 'unchanged'} — it should run the header's ${first.tall}px, 3px wide, in the accent (${rest.accent})`,
  );
  check(
    first.cursor === 'col-resize',
    `${where}: the handle's cursor is ${first.cursor}, not col-resize`,
  );
}
await pointer(5, 5);

// ── reorder ──────────────────────────────────────────────────────
await open('/components/datagrid', 'strct-datagrid thead th[draggable="true"]');
const HEADER = `(() => { ${PAINT}
  const th = document.querySelector('strct-datagrid thead th[draggable="true"]:nth-of-type(2)') ?? document.querySelector('strct-datagrid thead th[draggable="true"]');
  th.scrollIntoView({ block: 'center' });
  const mark = getComputedStyle(th, '::before');
  const label = th.querySelector('.strct-dg__hd') ?? th.firstElementChild;
  const r = th.getBoundingClientRect();
  const l = label.getBoundingClientRect();
  const rtl = getComputedStyle(th).direction === 'rtl';
  return {
    drawn: mark.content !== 'none',
    opacity: Number(mark.opacity),
    width: parseFloat(mark.width),
    // where the dots end, and where the label starts, from the header's leading edge
    marksEnd: parseFloat(rtl ? mark.right : mark.left) + parseFloat(mark.width),
    labelAt: rtl ? r.right - l.right : l.left - r.left,
    labelX: l.left,
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
  };
})()`;
{
  await wear('arctic', 'light');
  await pointer(5, 5);
  const canHover = await evaluate(send, `matchMedia('(hover: hover)').matches`);
  check(canHover, 'the browser was not given a mouse, so nothing here is about hover');
  const rest = await settled(send, HEADER, { quiet: 250 });
  check(rest.drawn, 'a header that can be dragged draws no mark to say so');
  check(
    rest.opacity === 0,
    `at rest the drag mark is at opacity ${rest.opacity} — it is for the header the pointer is on`,
  );
  check(
    rest.marksEnd <= rest.labelAt,
    `the drag mark ends ${rest.marksEnd}px into the header and the label starts at ${rest.labelAt}px — they overlap`,
  );
  await pointer(rest.x, rest.y);
  const hovered = await until(
    send,
    `(() => { const h = ${HEADER}; return h.opacity === 1 ? h : null; })()`,
    { timeout: 3000 },
  ).catch(() => null);
  check(!!hovered, 'the drag mark does not show when the pointer is on the header');
  check(
    hovered && hovered.labelX === rest.labelX,
    `the label moves ${hovered ? hovered.labelX - rest.labelX : '?'}px when the drag mark arrives`,
  );
  await pointer(5, 5);
  // A screen that cannot hover has nothing to wait for.
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const cannotHover = await until(send, `matchMedia('(hover: none)').matches`, {
    timeout: 3000,
  }).catch(() => false);
  check(cannotHover, 'touch emulation did not take the mouse away');
  const touch = await settled(send, HEADER, { quiet: 250 });
  check(
    touch.opacity === 1,
    `where there is no hover the drag mark is at opacity ${touch.opacity} — it has to be there all the time`,
  );
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
}

// ── split ────────────────────────────────────────────────────────
await open('/components/splitter', '.strct-split__grip');
// The docs page has no row splitter. The class its `vertical` input sets is
// put on the last one here, so that the rule for that orientation is read too.
await evaluate(
  send,
  `([...document.querySelectorAll('.strct-split')].at(-1).classList.add('strct-split--vertical'), 1)`,
);
const GRIPS = `(() => { ${PAINT}
  return [...document.querySelectorAll('.strct-split__grip')].map((g) => {
    const r = g.getBoundingClientRect();
    const behind = ground(g.parentElement);
    return {
      vertical: !!g.closest('.strct-split--vertical') && g.closest('.strct-split') === g.closest('.strct-split--vertical'),
      w: r.width,
      h: r.height,
      seen: cr(over(parse(getComputedStyle(g).backgroundColor), behind), behind),
    };
  });
})()`;
for (const [palette, theme] of PALETTES) {
  await wear(palette, theme);
  const where = `${palette}/${theme}`;
  const grips = await evaluate(send, GRIPS);
  check(
    grips.some((g) => g.vertical) && grips.some((g) => !g.vertical),
    `${where}: ${grips.length} grip(s) were read and not both orientations`,
  );
  for (const g of grips) {
    const [across, along] = g.vertical ? [g.h, g.w] : [g.w, g.h];
    check(
      across === 4 && along === 32,
      `${where}: a ${g.vertical ? 'row' : 'column'} splitter's grip is ${g.w} x ${g.h}px, not a 4 x 32px pill`,
    );
    check(
      g.seen >= GRIP_SEEN,
      `${where}: a splitter's grip is ${g.seen.toFixed(2)}:1 from the gutter, under ${GRIP_SEEN}:1`,
    );
  }
}

await closeChrome();
server.close();

if (failures.length) {
  console.error(`✗ ${failures.length} of ${checks} handle checks failed:`);
  for (const f of failures.slice(0, 40)) console.error(`  - ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
console.log(
  `✓ ${checks} checks in ${PALETTES.length} schemes: a column's edge shows where it can be dragged, ` +
    `a header that can be moved says so without shifting its label, and a splitter's grip can be found.`,
);
