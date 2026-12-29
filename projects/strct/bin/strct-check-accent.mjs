#!/usr/bin/env node
/**
 * Hold an app's own accent to the rules the library holds its palettes to.
 *
 *   npx strct-check-accent '#3f51a8' --light
 *   npx strct-check-accent '#8f9be8' --dark
 *   npx strct-check-accent '#3f51a8' --light --palette ember --more-contrast
 *
 * An app sets its accent on a `[data-accent]` subtree, usually one value for
 * the light theme and one for the dark. For each scheme asked for, this prints
 * and judges:
 *
 *   - its contrast on --bg-0, --bg-1 and --bg-2: at least 4.5:1, since it is
 *     the colour of text, links and check marks there;
 *   - its ΔE (CIE76) from --success, --warning and --critical, with full
 *     colour vision and under a deuteranopia and a protanopia simulation: at
 *     least 20, so a button is never the colour of a verdict;
 *
 * and prints two readings it does not judge: its contrast on the header, and
 * how far a focused field's edge would stand from the resting one.
 *
 * Exit status 0 when every scheme passes, 1 when one does not, 2 on misuse.
 * The values come from `styles/tokens.json` in this package.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { judgeAccent, parse } from './colour.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : (args[i + 1] ?? null);
};
const colour = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--palette');

if (!colour || flag('--help') || flag('-h') || !parse(colour)) {
  console.error(
    "usage: strct-check-accent '<#rrggbb>' [--light] [--dark] [--palette arctic,ember,sage] [--more-contrast] [--json]\n" +
      '  Without --light or --dark the colour is judged in both, which one value seldom passes:\n' +
      '  an accent is usually two values, one per theme.',
  );
  process.exit(2);
}

// In the package the styles sit beside bin/; in the repository, under src/.
const file = ['../styles/tokens.json', '../src/styles/tokens.json']
  .map((p) => resolve(here, p))
  .find(existsSync);
if (!file) {
  console.error('strct-check-accent: styles/tokens.json is not in this package.');
  process.exit(2);
}
const { schemes } = JSON.parse(readFileSync(file, 'utf8'));

const themes = ['light', 'dark'].filter(
  (t) => flag(`--${t}`) || (!flag('--light') && !flag('--dark')),
);
const palettes = (option('--palette') ?? 'arctic,ember,sage').split(',');
const mode = flag('--more-contrast') ? 'moreContrast' : 'default';

const report = [];
for (const [name, modes] of Object.entries(schemes)) {
  const [palette, theme] = name.split('-');
  if (!palettes.includes(palette) || !themes.includes(theme)) continue;
  report.push({ scheme: name, ...judgeAccent(colour, modes[mode]) });
}
if (!report.length) {
  console.error(`strct-check-accent: no scheme matches --palette ${palettes.join(',')}.`);
  process.exit(2);
}
const ok = report.every((r) => r.ok);

if (flag('--json')) {
  console.log(JSON.stringify({ colour, mode, ok, schemes: report }, null, 2));
} else {
  for (const r of report) {
    console.log(`\n${r.scheme}${mode === 'moreContrast' ? ' (prefers-contrast: more)' : ''}`);
    for (const row of r.rows) {
      const unit = row.rule === 'apart' ? '' : ':1';
      const mark = row.needs === undefined ? ' ' : row.value >= row.needs ? '✓' : '✗';
      const needs = row.needs === undefined ? '' : `  (needs ${row.needs}${unit})`;
      console.log(`  ${mark} ${(row.value.toFixed(2) + unit).padStart(8)}  ${row.what}${needs}`);
    }
  }
  const failed = report.filter((r) => !r.ok).map((r) => r.scheme);
  console.log(
    ok
      ? `\n✓ ${colour} holds in ${report.length} scheme${report.length === 1 ? '' : 's'}.`
      : `\n✗ ${colour} does not hold in ${failed.join(', ')}.`,
  );
}
process.exit(ok ? 0 : 1);
