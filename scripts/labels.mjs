/**
 * The accent is no verdict had a colour gate; app-wide text needs one too.
 *
 * Every string the library renders is an `@Input()`, so a screen could always
 * restate it — but until 8.1 none of it could be stated once, app-wide. The
 * fix routes every text input's default through `STRCT_LABELS`:
 *
 *   private readonly appText = strctLabels('pagination');
 *   readonly prevLabel = input(this.appText.prevLabel ?? 'Previous page');
 *
 * That is easy to add and easy to forget. The next text input someone writes
 * will be `input('Previous page')` unless something fails, so this gate holds
 * four things, all read out of the source:
 *
 *   1. No text input carries a bare English default. Every one of them reads
 *      `this.appText.<key> ?? '<English>'`.
 *   2. Every key a component reads exists in `StrctLabels`, under its own
 *      group. A typo is a silent no-op at runtime; here it is a failure.
 *   3. No key in `StrctLabels` is unread. The interface is the translator's
 *      whole list, so a stale key is a lie about what there is to translate.
 *   4. The five components that take their text as one `labels` object spread
 *      the provided group between their defaults and the instance's own, so
 *      the precedence is the same three rules everywhere.
 *
 * measured on 8.0.0: 327 problems — 159 bare defaults across 66 files, 162
 * keys nothing read, the 5 `labels`-object components, and datepicker's
 * `aria-label="Open calendar"`. On this tree: none.
 *
 * What it does NOT check: text the library prints straight into a template.
 * That is a different shape (no input to route) and 8.1 closed the three that
 * existed — datepicker's `aria-label="Open calendar"`, the `or` between the
 * file-drop labels, and the command palette's `Esc`. The narrow attribute
 * check below keeps the first kind from coming back.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';

const LIB = resolve('projects/strct/src/lib');
const LABELS = join(LIB, 'labels/labels.ts');

/** Input names that hold text a person reads, not a variant token. */
const TEXTY =
  /(Label|Labels|Text|Placeholder|Note|Title|Message|Hint|Caption|Legend|Summary|Description|Heading|Prefix|Suffix|Unit|Format)$|^(label|title|placeholder|text|hint|message|summary|description|heading|caption|legend)$/;

/** The five components whose text arrives as one object, not key by key. */
const BULK = [
  ['alert/alert-bar.ts', 'STRCT_ALERT_BAR_LABELS'],
  ['datagrid/datagrid.ts', 'DG_LABELS'],
  ['live-indicator/live-indicator.ts', 'DEFAULT_LABELS'],
  ['steps/steps.ts', 'STEP_LABELS'],
  ['window/window.ts', 'WINDOW_LABELS'],
];

const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.ts$/.test(e) && !/\.spec\.ts$/.test(e)) files.push(p);
  }
})(LIB);

/** Each `export class X { … }` body, so a key is matched to its own class. */
function classBodies(src) {
  const out = [];
  for (const m of src.matchAll(/export class \w+/g)) {
    const start = src.indexOf('{', m.index + m[0].length);
    if (start < 0) continue;
    let depth = 0;
    let i = start;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}' && --depth === 0) break;
    }
    out.push(src.slice(start, i));
  }
  return out;
}

/** Drop block comments and `//` lines, so doc examples never count as code. */
const code = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((l) => !/^\s*\/\//.test(l))
    .join('\n');

// --- the interface, as the translator sees it -------------------------------
const labelsSrc = code(readFileSync(LABELS, 'utf8'));
const iface = labelsSrc.match(/export interface StrctLabels \{([\s\S]*?)\n\}/);
if (!iface) {
  console.error('labels.ts: no StrctLabels interface — nothing to check against.');
  process.exit(1);
}
/**
 * group -> Set(string keys). A group is one of three shapes: a plain block of
 * keys, `Partial<StrctXLabels>` for a component that takes its text as one
 * object, or both — datagrid has the object plus an `emptyText` of its own.
 */
const declared = new Map();
for (const m of iface[1].matchAll(/^ {2}(\w+)\?: (?:Partial<\w+> & )?\{([\s\S]*?)^ {2}\};/gm)) {
  declared.set(m[1], new Set([...m[2].matchAll(/(\w+)\?: string;/g)].map((k) => k[1])));
}
const bulkGroups = new Set([...iface[1].matchAll(/^ {2}(\w+)\?: Partial</gm)].map((m) => m[1]));

// --- what the components actually read -------------------------------------
const problems = [];
const read = new Map();

for (const f of files) {
  if (f === LABELS) continue;
  const rel = relative(LIB, f);
  const src = code(readFileSync(f, 'utf8'));

  // 1. a text input must not carry a bare English default
  for (const m of src.matchAll(
    /readonly\s+(\w+)\s*=\s*input(?:<[^>]*>)?\(\s*(['"])([^'"]*)\2\s*\)/g,
  )) {
    const [, name, , def] = m;
    if (!TEXTY.test(name) || !/[A-Za-z]{2}/.test(def)) continue;
    problems.push(
      `${rel}: ${name} = input('${def}') — a bare default no app can set. Read it through strctLabels().`,
    );
  }

  // 2. every key read must be declared, under its own class's group. Two
  //    components in one file can both read `label`, so this is per class,
  //    not per file: chat.ts holds StrctChatThread and StrctChatComposer.
  for (const cls of classBodies(src)) {
    const group = (cls.match(/strctLabels\('(\w+)'\)/) ?? [])[1];
    if (!group) continue;
    if (!declared.has(group) && !bulkGroups.has(group)) {
      problems.push(`${rel}: strctLabels('${group}') — no such group in StrctLabels.`);
      continue;
    }
    for (const m of cls.matchAll(/this\.appText\.(\w+)\s*\?\?/g)) {
      const key = m[1];
      if (!declared.get(group)?.has(key)) {
        problems.push(`${rel}: this.appText.${key} is not a key of StrctLabels['${group}'].`);
      } else {
        (read.get(group) ?? read.set(group, new Set()).get(group)).add(key);
      }
    }
  }
}

// 3. no declared key goes unread
for (const [g, keys] of declared) {
  for (const k of keys) {
    if (!read.get(g)?.has(k))
      problems.push(`StrctLabels['${g}'].${k} is declared but no component reads it.`);
  }
}

// 4. the bulk five must spread the provided group
for (const [rel, constName] of BULK) {
  const src = code(readFileSync(join(LIB, rel), 'utf8'));
  const spread = new RegExp(
    `\\.\\.\\.${constName},\\s*\\.\\.\\.this\\.appText,\\s*\\.\\.\\.this\\.labels\\(\\)`,
  );
  if (!spread.test(src)) {
    problems.push(
      `${rel}: expected { ...${constName}, ...this.appText, ...this.labels() } — provided text must sit between the built-in defaults and the instance's own.`,
    );
  }
}

// 5. a template must not print a fixed name into aria-label / title / placeholder
for (const f of files) {
  const rel = relative(LIB, f);
  // Read the stripped source: a `template:` inside a doc comment is an
  //  example, and wizard.ts's `title="Create virtual machine"` is one.
  const src = code(readFileSync(f, 'utf8'));
  for (const t of src.matchAll(/template:\s*`([\s\S]*?)\n  `/g)) {
    for (const m of t[1].matchAll(/\s(aria-label|title|placeholder)="([A-Z][^"{}]{2,})"/g)) {
      problems.push(
        `${rel}: ${m[1]}="${m[2]}" is printed straight into the template — no input, so no app can translate it.`,
      );
    }
  }
}

const keyCount = [...declared.values()].reduce((a, s) => a + s.size, 0);
if (problems.length) {
  console.error(
    `\n${problems.length} problem${problems.length > 1 ? 's' : ''} with app-wide labels:\n`,
  );
  for (const p of problems) console.error(`  ${p}`);
  console.error('');
  process.exit(1);
}
console.log(
  `App-wide labels: ${keyCount} keys across ${declared.size} groups, plus ${bulkGroups.size} components whose text arrives as one object — every one of them provideStrctLabels() can set.`,
);
