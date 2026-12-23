/**
 * Coverage gate for the gates: a check that exists and runs nowhere is not a
 * check, and a measured claim citing one is not measured.
 *
 * Twenty-six gates in `scripts/` read this library in a real browser, and the
 * component pages print the readings with the gate that took each one —
 * `scripts/state-ribbon.mjs`, v7.27.0. That citation is the whole value of
 * the Measured section: it says the number came from somewhere and tells the
 * reader where to go and re-run it.
 *
 * On 2026-12-01 two of those gates were invoked by no workflow. `alert-stack`
 * (89 checks) shipped with 7.26.0 and `state-ribbon` (48 checks) with 7.27.0;
 * both were written, both passed, both were then wired into nothing. Between
 * them they backed **eight** claims on the public docs site. `check-docs.mjs`
 * already refuses a citation to a gate that does not *exist* — the file was
 * there, so nothing complained. Existing is not running.
 *
 * This gate closes that, statically and in a second:
 *
 *   1. every gate a measured fact cites is invoked by a workflow;
 *   2. every script in `scripts/` is either invoked by a workflow or named in
 *      `NOT_RUN` below, with the reason it is not a check;
 *   3. `NOT_RUN` has no dead entries;
 *   4. `GATE_COUNT` — the figure the landing page publishes — equals the
 *      number of scripts a workflow invokes;
 *   5. the README's "N components · M icons" line says what the registry and
 *      the icon set say. It read "104 components · 185 icons" against 106 and
 *      196 — the showcase derives both figures and cannot be wrong, but the
 *      README re-types them in prose, which is where they went stale.
 *
 * (4) is what keeps this honest. The published number is not a count of gates
 * written, it is a count of gates *run*, so a gate added without being wired
 * in cannot be added to the total either.
 *
 * Usage: node scripts/gate-coverage.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SCRIPTS = resolve('scripts');
const WORKFLOWS = resolve('.github/workflows');
const REGISTRY = resolve('projects/showcase/src/app/docs/registry.ts');
const COUNTS = resolve('projects/showcase/src/app/docs/self-counts.ts');
const ICONS = resolve('projects/strct/src/lib/icon/icon.ts');
const README = resolve('README.md');

/**
 * Scripts that are deliberately not run here, and why. This list may only
 * shrink: a new gate that nobody wired in has to be wired in, not listed.
 */
const NOT_RUN = {
  'migrate-6':
    'a codemod shipped for consumers (the 6.0 datagrid inputs), run by them and not by us',
};

const problems = [];
let checks = 0;
const check = (ok, line) => {
  checks++;
  if (!ok) problems.push(line);
};

/**
 * Workflow text with full-line comments removed, so a script named only in a
 * comment does not read as a script that runs.
 */
const workflowText = readdirSync(WORKFLOWS)
  .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
  .map((f) =>
    readFileSync(join(WORKFLOWS, f), 'utf8')
      .split('\n')
      .filter((l) => !/^\s*#/.test(l))
      .join('\n'),
  )
  .join('\n');

const scripts = readdirSync(SCRIPTS)
  .filter((f) => f.endsWith('.mjs'))
  .map((f) => f.slice(0, -4))
  .sort();
const runs = (name) => workflowText.includes(`scripts/${name}.mjs`);
const run = scripts.filter(runs);

// 1. Every citation on the docs site points at a gate that runs.
const { ALL_COMPONENTS, COMPONENT_COUNT } = await import(REGISTRY);
const cited = new Map();
for (const c of ALL_COMPONENTS)
  for (const m of c.measured ?? []) cited.set(m.gate, (cited.get(m.gate) ?? 0) + 1);
for (const [gate, n] of [...cited].sort()) {
  check(
    runs(gate),
    `${n} measured claim(s) cite scripts/${gate}.mjs, which no workflow runs — ` +
      `the page says where the number came from and nothing goes back there`,
  );
}

// 2 and 3. Every script is accounted for, and the exemptions are all live.
for (const name of scripts) {
  if (runs(name)) continue;
  check(
    name in NOT_RUN,
    `scripts/${name}.mjs is run by no workflow and is not in NOT_RUN — ` +
      `wire it into .github/workflows/ci.yml, or say there why it is not a check`,
  );
}
for (const name of Object.keys(NOT_RUN)) {
  check(scripts.includes(name), `NOT_RUN names scripts/${name}.mjs, which does not exist`);
  check(!runs(name), `NOT_RUN names scripts/${name}.mjs, but a workflow runs it — drop the entry`);
}

// 5. The README's prose copy of two figures the app derives.
// `icon.ts` cannot be imported here — it holds an Angular component, and Node
// strips types but not decorators — so the groups are counted from the source.
// A parse that finds no groups at all fails rather than reporting zero.
const iconSource = readFileSync(ICONS, 'utf8');
const groupBlock = iconSource.slice(
  iconSource.indexOf('export const STRCT_ICON_GROUPS'),
  iconSource.indexOf('export const', iconSource.indexOf('export const STRCT_ICON_GROUPS') + 10),
);
const groups = [...groupBlock.matchAll(/names: \[([\s\S]*?)\]/g)];
const iconCount = groups.reduce((n, g) => n + (g[1].match(/'[^']+'/g) ?? []).length, 0);
check(
  groups.length > 0 && iconCount > 0,
  `found ${groups.length} icon group(s) and ${iconCount} names in ` +
    `projects/strct/src/lib/icon/icon.ts — STRCT_ICON_GROUPS has changed shape and ` +
    `this count no longer reads it`,
);

const readmeLines = readFileSync(README, 'utf8').split('\n');
const factLine = readmeLines.findIndex((l) => /\d+ components ·/.test(l));
check(factLine >= 0, 'README.md has no "N components · M icons" line');
if (factLine >= 0) {
  const line = readmeLines[factLine];
  check(
    line.includes(`${COMPONENT_COUNT} components`),
    `README.md says "${(line.match(/\d+ components/) ?? ['?'])[0]}" and the registry has ` +
      `${COMPONENT_COUNT}`,
  );
  check(
    line.includes(`${iconCount} icons`),
    `README.md says "${(line.match(/\d+ icons/) ?? ['?'])[0]}" and the icon set has ${iconCount}`,
  );
}
// One copy of each figure, in the line above. A stale count reads exactly as
// true as a fresh one, so the only safe number of hand-typed copies is one.
const strays = readmeLines
  .map((l, i) => [i, l])
  .filter(([i, l]) => i !== factLine && /\b\d+ (components|icons)\b/.test(l));
for (const [i, l] of strays)
  check(false, `README.md:${i + 1} types a count of its own: "${l.trim()}"`);

// 4. The figure the landing page publishes is the number that run.
const { GATE_COUNT } = await import(COUNTS);
check(
  GATE_COUNT === run.length,
  `the landing page publishes GATE_COUNT = ${GATE_COUNT} measurement gates, ` +
    `and ${run.length} run — set GATE_COUNT in ` +
    `projects/showcase/src/app/docs/self-counts.ts to ${run.length}`,
);

// 6. One failure does not hide the next. A step is skipped when an earlier one
// in its job fails, and a skipped gate reports nothing: on 2026-12-23 a pull
// request had two failing gates, and the second showed only after the first
// was fixed and ten more minutes had passed. So in any job, every gate after
// the first runs unless the run was cancelled. The job fails all the same.
const ciLines = readFileSync(join(WORKFLOWS, 'ci.yml'), 'utf8')
  .split('\n')
  .filter((l) => !/^\s*#/.test(l));
let job = '';
let step = null;
const stepsOf = new Map();
for (const l of ciLines) {
  const j = /^ {2}([a-z0-9-]+):\s*$/.exec(l);
  if (j) {
    job = j[1];
    step = null;
  } else if (/^ {6}- /.test(l)) {
    step = [l];
    stepsOf.set(job, [...(stepsOf.get(job) ?? []), step]);
  } else if (step) step.push(l);
}
let guarded = 0;
for (const [name, steps] of stepsOf) {
  const gates = steps.map((s) => s.join('\n')).filter((s) => /scripts\/[a-z0-9-]+\.mjs/.test(s));
  for (const text of gates.slice(1)) {
    guarded++;
    check(
      /^\s+if: .*!cancelled\(\)/m.test(text),
      `ci.yml, job ${name}: the step that runs ${/scripts\/[a-z0-9-]+\.mjs/.exec(text)[0]} is skipped ` +
        `when an earlier gate fails — give it \`if: \${{ !cancelled() && … }}\` so one run ` +
        `shows every failure`,
    );
  }
}
check(guarded > 0, 'found no gate steps in ci.yml — the workflow has changed shape');

// 7. A browser gate starts through scripts/lib/browser.mjs. Each of the 34 used
// to carry its own server, launcher and `evaluate`, and the copies had drifted:
// three pairs on the same port, and 24 `evaluate`s that answered `{}` for a
// promise, which a check then read as a yes.
for (const name of scripts) {
  // This file names the three things it looks for.
  if (name === 'gate-coverage') continue;
  const source = readFileSync(join(SCRIPTS, `${name}.mjs`), 'utf8');
  check(
    !/remote-debugging-port|createServer\(|function evaluate\(/.test(source),
    `scripts/${name}.mjs starts its own browser, server or \`evaluate\` — ` +
      `take them from scripts/lib/browser.mjs, which waits for promises and picks free ports`,
  );
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks} gate-coverage checks failed.`);
  process.exit(1);
}
console.log(
  `✓ ${COMPONENT_COUNT} components and ${iconCount} icons, as the README says; ` +
    `${run.length} gate scripts, every one of them run by a workflow; ` +
    `${cited.size} cited by ${[...cited.values()].reduce((a, b) => a + b, 0)} measured claims; ` +
    `${Object.keys(NOT_RUN).length} script deliberately not run (${Object.keys(NOT_RUN).join(', ')}).`,
);
console.log(`  ${checks} checks passed.`);
