/**
 * The colour arithmetic the library's own gates hold its tokens to, in the
 * form a consumer can run (FR-97-07). No dependencies.
 *
 * - contrast: WCAG 2.x relative luminance and contrast ratio.
 * - apart: ΔE (CIE76) in CIELAB, D65.
 * - VISION: what a colour becomes for an eye missing one cone type, by the
 *   matrices of Machado, Oliveira and Fernandes (2009) at severity 1.0.
 *
 * A colour here is `[r, g, b]` in 0-255, not necessarily whole numbers: a
 * translucent ink composited over a surface lands between two of them.
 */

/** `#rgb`, `#rrggbb`, `rgb(…)` or `rgba(…)` → `{ rgb, a }`, or null. */
export function parse(css) {
  const s = String(css).trim();
  let m = /^#([0-9a-f]{3})$/i.exec(s);
  if (m) return { rgb: [...m[1]].map((c) => parseInt(c + c, 16)), a: 1 };
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) return { rgb: [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)), a: 1 };
  m = /^rgba?\(([^)]+)\)$/i.exec(s);
  if (m) {
    const n = m[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number);
    if (n.length >= 3 && n.every(Number.isFinite)) return { rgb: n.slice(0, 3), a: n[3] ?? 1 };
  }
  return null;
}

/** What is painted when an ink with alpha lies on an opaque surface. */
export function over(ink, surface) {
  return [0, 1, 2].map((i) => ink.rgb[i] * ink.a + surface[i] * (1 - ink.a));
}

/** A CSS colour as it is seen on `surface`: composited when translucent. */
export function seenOn(css, surface) {
  const c = parse(css);
  return c ? over(c, surface) : null;
}

export const toHex = (rgb) =>
  '#' +
  rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

const lin = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const gamma = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export const luminance = (rgb) =>
  0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** sRGB → CIELAB (D65), where the plain Euclidean distance is ΔE76. */
export function cielab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function apart(p, q) {
  const [a, b] = [cielab(p), cielab(q)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const seenBy = (matrix) => (rgb) => {
  const c = rgb.map(lin);
  return matrix.map((row) =>
    gamma(Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))),
  );
};

export const VISION = {
  'full colour vision': (rgb) => rgb,
  deuteranopia: seenBy([
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ]),
  protanopia: seenBy([
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ]),
};

/** The least ΔE between two colours across full vision and both simulations. */
export function leastApart(p, q) {
  let least = Infinity;
  let under = '';
  for (const [kind, see] of Object.entries(VISION)) {
    const d = apart(see(p), see(q));
    if (d < least) [least, under] = [d, kind];
  }
  return { least, under };
}

/**
 * The numbers an accent and a status colour are held to. One list, read by
 * the library's gates and by `strct-check-accent`, so an app's accent and the
 * palettes' own are judged by the same arithmetic.
 */
export const RULES = {
  /** Text and marks, on every surface they are read on (WCAG 1.4.3). */
  text: 4.5,
  /** A line, a chip or a control's edge (WCAG 1.4.11). */
  graphic: 3,
  /** A focused edge against the resting one, when the edge is the only sign. */
  focusStep: 1.5,
  /** An accent against each status colour, and the statuses against each
   *  other: ΔE (CIE76), with and without the two simulations. */
  apart: 20,
  /** One text tier over the next, as a ratio of their contrasts. */
  tierStep: 1.3,
};

const STATUS = ['--success', '--warning', '--critical'];

/**
 * Hold one accent to the rules, in one scheme. `tokens` is that scheme's
 * resolved map from `styles/tokens.json`. Returns one row per number; a row
 * with `needs` fails when `value < needs`, a row without is a reading.
 */
export function judgeAccent(accentCss, tokens) {
  const accent = parse(accentCss);
  if (!accent || accent.a !== 1) throw new Error(`not an opaque colour: ${accentCss}`);
  const acc = accent.rgb;
  const rows = [];
  for (const surface of ['--bg-0', '--bg-1', '--bg-2']) {
    rows.push({
      rule: 'text',
      what: `contrast on ${surface}`,
      value: contrast(acc, parse(tokens[surface]).rgb),
      needs: RULES.text,
    });
  }
  for (const status of STATUS) {
    const { least, under } = leastApart(acc, parse(tokens[status]).rgb);
    rows.push({
      rule: 'apart',
      what: `ΔE from ${status} (${under})`,
      value: least,
      needs: RULES.apart,
    });
  }
  // Readings. The header is dark in both themes, so a light theme's accent is
  // not expected to reach 3:1 there: the header takes a second, lighter value
  // (--acc-h). And focus on a field is a second pixel of edge since 8.11, so
  // the accent no longer has to stand apart from the resting edge in lightness.
  rows.push({
    rule: 'reading',
    what: `contrast on --hdr (a line or a chip there wants ${RULES.graphic}:1, in --acc or in --acc-h)`,
    value: contrast(acc, parse(tokens['--hdr']).rgb),
  });
  const field = parse(tokens['--bg-3']).rgb;
  rows.push({
    rule: 'reading',
    what: 'focused edge against the resting edge of a field (--b-control over --bg-3)',
    value: contrast(acc, seenOn(tokens['--b-control'], field)),
  });
  return { rows, ok: rows.every((r) => r.needs === undefined || r.value >= r.needs) };
}
