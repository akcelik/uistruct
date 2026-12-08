/**
 * API conventions gate: the naming rules `docs/api-review.md` codified are
 * checked again on every push.
 *
 * That document is the 1.0 API freeze. It reviewed **327** signal-based
 * members across 65 components on 2026-07-17 and ended with a section headed
 * "Conventions (codified, enforced going forward)". Nothing enforced them.
 * By 7.29.0 the surface had grown to **963** members across 109 components —
 * close to three times what was reviewed — and the only thing holding the
 * conventions was whoever wrote the next component remembering them.
 *
 * They remembered: when this gate was first run, over 186 boolean inputs and
 * 72 outputs, it found four members with no documentation and nothing else.
 * That is the point of writing it now rather than after a drift — the rules
 * are cheap to keep and expensive to reinstate.
 *
 * What is checked, and why each one is a consumer-visible defect:
 *
 * 1. A boolean input carries `transform: booleanAttribute`. Without it
 *    `<strct-x flag>` binds the *string* `""`, which is falsy, so the bare
 *    attribute form silently does the opposite of what it says.
 * 2. No output is named `onSomething`. In Angular the `on` belongs to the
 *    binding, not the member: `(onClose)` reads as `onOnClose` to anyone
 *    skimming a template.
 * 3. No `model()` is verb-prefixed. A two-way member is the state itself
 *    (`open`, `checked`, `current`), never an instruction to change it.
 * 4. Every public member says what it is, unless it sits directly under
 *    another member covered by a shared comment. These lines become the
 *    `.d.ts`, so an undocumented one is a blank tooltip in every consumer's
 *    editor.
 *
 * Usage: node scripts/api-conventions.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve('projects/strct/src');
const MEMBER = /^(\s*)readonly ([A-Za-z0-9_]+) = (input|model|output)(\.required)?\s*[<(]/;
/** Verbs that would make a two-way member read as a command. */
const VERB_PREFIX =
  /^(set|get|do|make|toggle|show|hide|enable|disable|update|change|handle|open[A-Z]|close[A-Z])/;

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) out.push(p);
  }
  return out;
}

const problems = [];
let members = 0;
let booleans = 0;
let grouped = 0;

for (const file of sources(ROOT)) {
  const rel = relative('.', file);
  const src = readFileSync(file, 'utf8');
  const lines = src.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(MEMBER);
    if (!m) continue;
    const [, , name, kind] = m;
    members++;
    const at = `${rel}:${i + 1}`;

    // The whole declaration, however many lines it is spread over: an input
    // with an alias and a transform is routinely four lines long.
    let decl = lines[i];
    for (let j = i + 1; j < lines.length && !/;\s*$/.test(decl); j++) decl += '\n' + lines[j];

    // 1 — a boolean input must be settable as a bare attribute. The plain
    // form is `transform: booleanAttribute`, but three inputs here take more
    // than a boolean and still honour the bare form, each by a different
    // route, and all three are correct:
    //   • `transform: objectOrBoolean` — a named helper that ends in
    //     `booleanAttribute` (datagrid's `[pane]`, `[virtual]`);
    //   • an inline transform that calls `booleanAttribute` itself for the
    //     boolean half (hero's `[live]`, which also takes 'polite');
    //   • a declared accepted type that spells out `''`, which is what the
    //     bare attribute actually binds.
    // So the test is whether the declaration reaches `booleanAttribute` at
    // all, not how it is written.
    if (
      kind === 'input' &&
      /=\s*input(\.required)?\s*(<[\s\S]*?>)?\s*\(\s*(true|false)\b/.test(decl)
    ) {
      booleans++;
      const named = decl.match(/transform:\s*([A-Za-z_$][\w$]*)\s*[,}\n]/);
      const viaHelper = named
        ? new RegExp(`function ${named[1]}[\\s\\S]*?booleanAttribute`).test(src)
        : false;
      const viaBareType = /input\s*<[^(]*?''[^(]*?>/.test(decl);
      if (!/booleanAttribute/.test(decl) && !viaHelper && !viaBareType)
        problems.push(
          `${at}: boolean input "${name}" never reaches booleanAttribute, so the bare ` +
            `attribute form binds "" and reads as false`,
        );
    }

    // 2 — outputs are not `on`-prefixed.
    if (kind === 'output' && /^on[A-Z]/.test(name))
      problems.push(`${at}: output "${name}" is on-prefixed; name it for the event itself`);

    // 3 — a model is the state, not an instruction.
    if (kind === 'model' && VERB_PREFIX.test(name))
      problems.push(`${at}: model "${name}" is verb-prefixed; a two-way member is the state noun`);

    // 4 — documented, or part of a documented group.
    let j = i - 1;
    while (j >= 0 && lines[j].trim() === '') j--;
    const prev = (lines[j] ?? '').trim();
    const documented = prev.endsWith('*/') || prev.startsWith('//') || prev.startsWith('*');
    if (!documented) {
      // A group: this member follows another one directly, so the comment
      // above the first of them covers it (`/** Localizable strings. */`).
      if (MEMBER.test(lines[j] ?? '') || /^\}\);?$/.test(prev)) grouped++;
      else problems.push(`${at}: ${kind} "${name}" has no doc comment and no group to belong to`);
    }
  }
}

if (problems.length) {
  console.error(`✗ ${problems.length} API convention problem(s):`);
  for (const p of problems) console.error(`   ${p}`);
  process.exit(1);
}
console.log(
  `✓ ${members} public members obey docs/api-review.md ` +
    `(${booleans} boolean inputs transformed, ${grouped} in documented groups).`,
);
