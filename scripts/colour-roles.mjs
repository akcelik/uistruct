/**
 * The colour-role gate: the accent may not look like a verdict.
 *
 * A palette is free to choose its own accent, and for three releases each one
 * did — arctic a steel blue, ember a warm tan, sage a forest green. The status
 * roles are not free: green means it is fine, amber means look at it, red
 * means act. Nothing held the two apart, and in two of the three palettes they
 * collided.
 *
 * Measured on 7.31.0, in OKLab (ΔE below is the plain Euclidean distance in
 * OKLab, where ~0.02 is about one just-noticeable difference):
 *
 *   sage-dark     --acc #7aab90  ↔  --success #82aa82   ΔE 0.019   hue  15°
 *   sage-light    --acc #3f7355  ↔  --success #4c7a4f   ΔE 0.034   hue  12°
 *   ember-light   --acc #7d5e3f  ↔  --warning #7d6f30   ΔE 0.057   hue  31°
 *   ember-dark    --acc #c49a6c  ↔  --warning #bfae6a   ΔE 0.065   hue  27°
 *   arctic-dark   --acc #7b9ec8  ↔  --success #7da87e   ΔE 0.121   hue 108°
 *   arctic-light  --acc #4a6b8f  ↔  --success #4c7a4f   ΔE 0.123   hue 106°
 *
 * At ΔE 0.019 they are the same colour. On the sage dashboard the primary
 * button, the "98% OK" status dot and an unconfigured memory gauge were all
 * one green, so a reading with no verdict was drawn in the colour that means
 * the verdict is good. The library had already said this out loud once: the
 * `--chart-neutral` role of 7.31.0 exists because the empty half of a stacked
 * column is not a status and must not be painted like one.
 *
 * So the accents became monochrome — each palette's own hue at a chroma too
 * low to read as a colour, placed at the far end of the lightness range. The
 * palette's warmth survives in the tint and in the surfaces; the colour
 * vocabulary belongs to status and to data.
 *
 * The gate holds two numbers per scheme:
 *
 *   1. ΔE(--acc, --success | --warning | --critical) >= 0.12, the separation
 *      arctic already had and the only one of the three that was never
 *      misread.
 *   2. contrast(--acc, --bg-0 | --bg-1 | --bg-2) >= 4.5, the contract the
 *      token file already states for an app's own `[data-accent]`.
 *
 * It does not check the categorical chart slots. Those are deliberately close
 * to the status hues in places — a line chart's fifth series being green says
 * nothing about health, because a series is named by its legend and not by its
 * colour. The rule here is for the one mark that carries no label of its own.
 *
 * Usage: node scripts/colour-roles.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TOKENS = resolve('projects/strct/src/styles/_tokens.scss');

/** The separation arctic already had, and the bar every scheme now clears. */
const MIN_DE = 0.12;
/** The token file's own contract for an accent, on every surface it sits on. */
const MIN_CONTRAST = 4.5;

/** WCAG 1.4.11, for the accent line the header draws on its own dark surface. */
const MIN_GRAPHIC = 3;

const STATUS = ['--success', '--warning', '--critical'];
const SURFACE = ['--bg-0', '--bg-1', '--bg-2'];

const hex = (s) => {
  const m = /^#([0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
};
const lin = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** sRGB -> OKLab. */
function oklab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}
const deltaE = (p, q) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
const hueDeg = (c) => (Math.atan2(c.b, c.a) * 180) / Math.PI;
const hueGap = (p, q) => {
  const d = Math.abs(hueDeg(p) - hueDeg(q)) % 360;
  return d > 180 ? 360 - d : d;
};

const src = readFileSync(TOKENS, 'utf8');
const blocks = new Map();
const re = /\[data-palette='(\w+)'\]\[data-theme='(\w+)'\]\s*\{([\s\S]*?)\n\}/g;
for (let m; (m = re.exec(src)); ) {
  const vars = {};
  for (const line of m[3].split('\n')) {
    const v = /^\s*(--[\w-]+):\s*([^;]+);/.exec(line);
    if (v) vars[v[1]] = v[2].trim();
  }
  blocks.set(`${m[1]}-${m[2]}`, vars);
}

if (blocks.size !== 6) {
  console.error(`✗ expected six palette × theme blocks in _tokens.scss, found ${blocks.size}.`);
  process.exit(1);
}

const problems = [];
const rows = [];
for (const [scheme, vars] of blocks) {
  const acc = hex(vars['--acc'] ?? '');
  if (!acc) {
    problems.push(`${scheme}: --acc is missing or is not a six-digit hex`);
    continue;
  }
  let worstDe = Infinity;
  let worstName = '';
  let worstHue = 0;
  for (const role of STATUS) {
    const rgb = hex(vars[role] ?? '');
    if (!rgb) {
      problems.push(`${scheme}: ${role} is missing or is not a six-digit hex`);
      continue;
    }
    const de = deltaE(oklab(acc), oklab(rgb));
    if (de < worstDe) {
      worstDe = de;
      worstName = role;
      worstHue = hueGap(oklab(acc), oklab(rgb));
    }
    if (de < MIN_DE) {
      problems.push(
        `${scheme}: --acc ${vars['--acc']} reads as ${role} ${vars[role]} — ` +
          `ΔE ${de.toFixed(3)} (needs ${MIN_DE}), hue ${hueGap(oklab(acc), oklab(rgb)).toFixed(0)}°`,
      );
    }
  }
  let worstContrast = Infinity;
  let worstSurface = '';
  for (const surface of SURFACE) {
    const rgb = hex(vars[surface] ?? '');
    if (!rgb) {
      problems.push(`${scheme}: ${surface} is missing or is not a six-digit hex`);
      continue;
    }
    const c = contrast(acc, rgb);
    if (c < worstContrast) {
      worstContrast = c;
      worstSurface = surface;
    }
    if (c < MIN_CONTRAST) {
      problems.push(
        `${scheme}: --acc ${vars['--acc']} on ${surface} ${vars[surface]} is ` +
          `${c.toFixed(2)}:1 (needs ${MIN_CONTRAST}:1)`,
      );
    }
  }
  const accH = hex(vars['--acc-h'] ?? '');
  const hdr = hex(vars['--hdr'] ?? '');
  let headerContrast = 0;
  if (!accH) {
    problems.push(`${scheme}: --acc-h is missing or is not a six-digit hex`);
  } else if (!hdr) {
    problems.push(`${scheme}: --hdr is missing or is not a six-digit hex`);
  } else {
    headerContrast = contrast(accH, hdr);
    if (headerContrast < MIN_GRAPHIC) {
      problems.push(
        `${scheme}: --acc-h ${vars['--acc-h']} on --hdr ${vars['--hdr']} is ` +
          `${headerContrast.toFixed(2)}:1 (needs ${MIN_GRAPHIC}:1)`,
      );
    }
  }

  rows.push({
    scheme,
    acc: vars['--acc'],
    worstDe,
    worstName,
    worstHue,
    worstContrast,
    worstSurface,
    headerContrast,
  });
}

// A link is told apart from the text around it by its underline, not by its
// colour: the accent is 1.01-1.24:1 against the body text it sits in, so
// without the rule below a link in a paragraph would be invisible.
const BASE = resolve('projects/strct/src/styles/_base.scss');
const base = readFileSync(BASE, 'utf8');
const linkRule = /\na\s*\{([^}]*)\}/.exec(base);
if (!linkRule) {
  problems.push('_base.scss: no bare `a` rule — the link underline is not set anywhere');
} else if (!/text-decoration:\s*underline/.test(linkRule[1])) {
  problems.push(
    '_base.scss: `a` does not set `text-decoration: underline` — ' +
      'colour alone cannot carry a link (WCAG 1.4.1)',
  );
}

for (const r of rows) {
  console.log(
    `  ${r.scheme.padEnd(13)} ${r.acc}  nearest ${r.worstName.slice(2).padEnd(8)} ` +
      `ΔE ${r.worstDe.toFixed(3)}  hue ${String(Math.round(r.worstHue)).padStart(3)}°  ` +
      `${r.worstContrast.toFixed(2)}:1 on ${r.worstSurface}, ` +
      `${r.headerContrast.toFixed(2)}:1 on --hdr`,
  );
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} colour-role problem${problems.length === 1 ? '' : 's'}:\n`);
  for (const line of problems) console.error(`  ${line}`);
  console.error('');
  process.exit(1);
}

const tightest = rows.reduce((a, b) => (b.worstDe < a.worstDe ? b : a));
const dimmest = rows.reduce((a, b) => (b.worstContrast < a.worstContrast ? b : a));
const faintest = rows.reduce((a, b) => (b.headerContrast < a.headerContrast ? b : a));
console.log(
  `\n✓ in all six schemes the accent is no verdict: the closest it comes to a ` +
    `status is ΔE ${tightest.worstDe.toFixed(3)} (${tightest.scheme}, ` +
    `${tightest.worstName.slice(2)}), and the least contrast it has on a surface is ` +
    `${dimmest.worstContrast.toFixed(2)}:1 (${dimmest.scheme}, ${dimmest.worstSurface}). ` +
    `The header line clears 1.4.11 everywhere, at worst ` +
    `${faintest.headerContrast.toFixed(2)}:1 (${faintest.scheme}), and a link carries an underline.`,
);
