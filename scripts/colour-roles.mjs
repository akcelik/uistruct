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
 * And since 8.10 a third, because the verdicts have to be told from one
 * another as well as from the accent:
 *
 *   3. every pair of --success, --warning and --critical stays ΔE >= 20
 *      (CIE76, in CIELAB) once the colours have been put through a
 *      deuteranopia and a protanopia simulation (Machado, Oliveira and
 *      Fernandes 2009, severity 1.0), and each is >= 4.5:1 on --bg-1.
 *
 *   4. --t1, --t2 and --t3 are three tiers and not two: on --bg-1 each is at
 *      least 1.3x the contrast of the one below it. On 8.9.1 the second and
 *      third were 5.37 and 4.93:1 in arctic-dark (1.09x) and no further apart
 *      than 1.21x anywhere, so two tokens drew one grey and a label could not
 *      be told from the hint under it.
 *
 * Measured on 8.9.1, the pair that matters most was the one that failed.
 * Under deuteranopia --success and --critical were:
 *
 *   arctic-dark 5   arctic-light 4   ember-dark 5   ember-light 6
 *   sage-dark   7   sage-light   4            (43-53 with full colour vision)
 *
 * so on a datagrid the bar of a host at 86% and the bar of one at 44% were
 * the same olive, and a progress bar carries no word beside it to fall back
 * on. A badge does, which is why this was survivable and why it was not seen.
 *
 * And since 8.11 (FR-97), four places those rules had not reached:
 *
 *   5. a status colour is text, so each is >= 4.5:1 on --bg-0, --bg-1, --bg-2
 *      and --bg-3 and on its own 12% tint over --bg-1 — not on the card alone.
 *      On 8.10.0 the light greens and ambers were 4.35-4.49:1 on the page
 *      ground and in a field, and the dark reds 4.06-4.32:1 on their own
 *      tint, which is every critical badge.
 *   6. rule 4 holds under `prefers-contrast: more` as well, and no tier is
 *      weaker there than without the preference. On 8.10.0 the preference
 *      made --t2 stronger than --t1 in ember light and sage light (13.5
 *      against 11.1:1), because it raised two tiers in plain black and left
 *      the first in the palette's tinted ink.
 *   7. the accent the token file gives as its `[data-accent]` example passes
 *      what the file asks of an app's accent: 4.5:1 on --bg-0/1/2 and ΔE >= 20
 *      (CIE76) from each status colour, with full colour vision and under
 *      both simulations. The 8.10.0 example was a teal 3.7-10.7 from
 *      --success and 3.1:1 on the light page ground. The arithmetic is the
 *      one `strct-check-accent` ships, so an app is held to the same.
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
import { judgeAccent } from '../projects/strct/bin/colour.mjs';
import { resolveTokens } from './tokens.mjs';

const TOKENS = resolve('projects/strct/src/styles/_tokens.scss');

/** The separation arctic already had, and the bar every scheme now clears. */
const MIN_DE = 0.12;
/** The token file's own contract for an accent, on every surface it sits on. */
const MIN_CONTRAST = 4.5;

/** WCAG 1.4.11, for the accent line the header draws on its own dark surface. */
const MIN_GRAPHIC = 3;

/** A text tier is a tier when it is this many times the contrast of the next. */
const MIN_TIER_STEP = 1.3;
/** How far apart two verdicts must stay for an eye missing one cone type. */
const MIN_APART = 20;

const STATUS = ['--success', '--warning', '--critical'];
const PAIRS = [
  ['--success', '--critical'],
  ['--success', '--warning'],
  ['--warning', '--critical'],
];
const SURFACE = ['--bg-0', '--bg-1', '--bg-2'];
/** Where a status colour is read as text, besides its own tint. */
const STATUS_SURFACE = ['--bg-0', '--bg-1', '--bg-2', '--bg-3'];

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

/** A text token is an rgba ink over a surface: what is painted is the mix. */
const inkOn = (css, surface) => {
  const n = (css.match(/[\d.]+/g) ?? []).map(Number);
  if (n.length < 3) return null;
  const a = n[3] ?? 1;
  return [0, 1, 2].map((i) => n[i] * a + surface[i] * (1 - a));
};

/** sRGB -> CIELAB (D65), where the plain Euclidean distance is ΔE76. */
function cielab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (p, q) => {
  const [a, b] = [cielab(p), cielab(q)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};
/** What a colour becomes for an eye with one cone type missing: a matrix on
 *  linear RGB, from Machado, Oliveira and Fernandes (2009) at severity 1.0. */
const gamma = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const seenBy = (matrix) => (rgb) => {
  const c = rgb.map(lin);
  return matrix.map((row) =>
    gamma(Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))),
  );
};
const VISION = {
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

const src = readFileSync(TOKENS, 'utf8');
const resolved = resolveTokens(src);
/** scheme → its tokens as they resolve by default. */
const blocks = new Map(Object.entries(resolved).map(([scheme, modes]) => [scheme, modes.default]));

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

  // The verdicts against one another, for the two common colour-vision
  // deficiencies. A pair that is only red against green is one colour there.
  let closest = Infinity;
  let closestPair = '';
  for (const [kind, see] of Object.entries(VISION)) {
    for (const [a, b] of PAIRS) {
      const [p, q] = [hex(vars[a] ?? ''), hex(vars[b] ?? '')];
      if (!p || !q) continue;
      const d = apart(see(p), see(q));
      if (d < closest) {
        closest = d;
        closestPair = `${a.slice(2)}/${b.slice(2)}, ${kind}`;
      }
      if (d < MIN_APART) {
        problems.push(
          `${scheme}: ${a} ${vars[a]} and ${b} ${vars[b]} are ΔE ${d.toFixed(1)} apart under ` +
            `${kind} (needs ${MIN_APART}) — the two verdicts read as one colour`,
        );
      }
    }
  }
  const card = hex(vars['--bg-1'] ?? '');
  // A status colour as text: on every surface a word in it is read on, and on
  // its own tint, where every toned badge and alert body puts it.
  let statusWorst = Infinity;
  let statusWhere = '';
  for (const role of STATUS) {
    const rgb = hex(vars[role] ?? '');
    if (!rgb || !card) continue;
    const grounds = STATUS_SURFACE.map((name) => [name, hex(vars[name] ?? '')]);
    const tint = inkOn(vars[`${role}-bg`] ?? '', card);
    grounds.push([`its own tint ${vars[`${role}-bg`]} over --bg-1`, tint]);
    for (const [name, ground] of grounds) {
      if (!ground) {
        problems.push(`${scheme}: ${name} is missing, so ${role} could not be read on it`);
        continue;
      }
      const c = contrast(rgb, ground);
      if (c < statusWorst) {
        statusWorst = c;
        statusWhere = `${role.slice(2)} on ${name.split(' ').slice(0, 3).join(' ')}`;
      }
      if (c < MIN_CONTRAST) {
        problems.push(
          `${scheme}: ${role} ${vars[role]} on ${name} is ${c.toFixed(2)}:1 (needs ${MIN_CONTRAST}:1)`,
        );
      }
    }
  }

  // The text tiers, as contrast on the card they are mostly read on — by
  // default, and as the person who asked for more contrast gets them.
  const tiersOf = (tokens) =>
    ['--t1', '--t2', '--t3'].map((t) => {
      const ink = card && inkOn(tokens[t] ?? '', card);
      return ink ? contrast(ink, card) : 0;
    });
  const tiers = tiersOf(vars);
  const raised = tiersOf(resolved[scheme].moreContrast);
  for (const [label, set] of [
    ['', tiers],
    [' under prefers-contrast: more', raised],
  ]) {
    if (set.some((t) => !t)) {
      problems.push(
        `${scheme}: --t1, --t2 or --t3 is missing or is not an rgb()/rgba() colour${label}`,
      );
      continue;
    }
    for (const [i, name] of [
      [0, '--t1 over --t2'],
      [1, '--t2 over --t3'],
    ]) {
      const step = set[i] / set[i + 1];
      if (step < MIN_TIER_STEP) {
        problems.push(
          `${scheme}: ${name} is ${set[i].toFixed(2)}:1 against ${set[i + 1].toFixed(2)}:1 on ` +
            `--bg-1${label}, a step of ${step.toFixed(2)}x (needs ${MIN_TIER_STEP}x) — two tiers that read as one`,
        );
      }
    }
  }
  raised.forEach((c, i) => {
    if (c && tiers[i] && c < tiers[i]) {
      problems.push(
        `${scheme}: --t${i + 1} is ${c.toFixed(2)}:1 under prefers-contrast: more and ` +
          `${tiers[i].toFixed(2)}:1 without it — asking for more contrast gave less`,
      );
    }
  });

  rows.push({
    scheme,
    statusWorst,
    statusWhere,
    raised,
    tiers,
    closest,
    closestPair,
    acc: vars['--acc'],
    worstDe,
    worstName,
    worstHue,
    worstContrast,
    worstSurface,
    headerContrast,
  });
}

// The accent the token file teaches with, held to what the file asks of an
// app's: one value for the light themes and one for the dark.
const example = {
  light: /^\/\/\s+\[data-accent='\w+'\]\s*\{\s*--acc:\s*(#[0-9a-f]{6});/im.exec(src)?.[1],
  dark: /^\/\/\s+\[data-theme='dark'\]\s*\[data-accent='\w+'\]\s*\{\s*--acc:\s*(#[0-9a-f]{6});/im.exec(
    src,
  )?.[1],
};
let exampleWorst = { apart: Infinity, text: Infinity };
if (!example.light || !example.dark) {
  problems.push(
    '_tokens.scss: the [data-accent] example (a light value and a dark one) is not where it was',
  );
} else {
  for (const [scheme, modes] of Object.entries(resolved)) {
    const value = example[scheme.split('-')[1]];
    for (const row of judgeAccent(value, modes.default).rows) {
      if (row.needs === undefined) continue;
      exampleWorst[row.rule] = Math.min(exampleWorst[row.rule], row.value);
      if (row.value < row.needs) {
        problems.push(
          `${scheme}: the documented [data-accent] example ${value} — ${row.what} is ` +
            `${row.value.toFixed(2)} (needs ${row.needs}). The example teaches the collision it warns of.`,
        );
      }
    }
  }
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
      `${r.headerContrast.toFixed(2)}:1 on --hdr;  verdicts ΔE ${r.closest.toFixed(1)} apart at worst ` +
      `(${r.closestPair})`,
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
const nearest = rows.reduce((a, b) => (b.closest < a.closest ? b : a));
const stepOf = (r) => Math.min(r.tiers[0] / r.tiers[1], r.tiers[1] / r.tiers[2]);
const flattest = rows.reduce((a, b) => (stepOf(b) < stepOf(a) ? b : a));
const raisedStep = (r) => Math.min(r.raised[0] / r.raised[1], r.raised[1] / r.raised[2]);
const flattestRaised = rows.reduce((a, b) => (raisedStep(b) < raisedStep(a) ? b : a));
const faintestStatus = rows.reduce((a, b) => (b.statusWorst < a.statusWorst ? b : a));
console.log(
  `\n✓ in all six schemes the accent is no verdict: the closest it comes to a ` +
    `status is ΔE ${tightest.worstDe.toFixed(3)} (${tightest.scheme}, ` +
    `${tightest.worstName.slice(2)}), and the least contrast it has on a surface is ` +
    `${dimmest.worstContrast.toFixed(2)}:1 (${dimmest.scheme}, ${dimmest.worstSurface}). ` +
    `The header line clears 1.4.11 everywhere, at worst ` +
    `${faintest.headerContrast.toFixed(2)}:1 (${faintest.scheme}), and a link carries an underline. ` +
    `The three verdicts stay apart without full colour vision: at worst ΔE ` +
    `${nearest.closest.toFixed(1)} (${nearest.scheme}, ${nearest.closestPair}). The text tiers are ` +
    `three: the smallest step between two of them is ${stepOf(flattest).toFixed(2)}x ` +
    `(${flattest.scheme}, ${flattest.tiers.map((t) => t.toFixed(1)).join(' / ')}:1), and under ` +
    `prefers-contrast: more ${raisedStep(flattestRaised).toFixed(2)}x (${flattestRaised.scheme}, ` +
    `${flattestRaised.raised.map((t) => t.toFixed(1)).join(' / ')}:1) with no tier weaker than ` +
    `without it. A status colour is text on every surface: at worst ` +
    `${faintestStatus.statusWorst.toFixed(2)}:1 (${faintestStatus.scheme}, ${faintestStatus.statusWhere}). ` +
    `The documented [data-accent] example ${example.light} / ${example.dark} passes its own rules: ` +
    `at least ${exampleWorst.text.toFixed(2)}:1 on --bg-0/1/2 and ΔE ${exampleWorst.apart.toFixed(1)} from a status.`,
);
