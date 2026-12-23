/**
 * Docs integrity gate: the showcase registry must describe the library that
 * actually ships.
 *
 * - every component id is unique (it is a route: /components/:id);
 * - every name in a page's `importNames` is exported from the package's
 *   public API — the import line on each docs page is copied verbatim into
 *   consumers' code, so a stale name there is a compile error for them
 *   (6.0.1 found `StrctContextMenu` still listed after 6.0 removed it).
 *
 * - every published count of the a11y gate's routes matches how many routes
 *   that gate actually visits. Two documents state the figure in prose, and
 *   on 2026-12-08 both were wrong at once: `docs/performance.md` said 21
 *   against 20 real routes, and `CONTRIBUTING.md` still said 12 — the
 *   7.28.0 pass that corrected the first number never saw the second. The
 *   site's spec and gate counts are each held by a gate for exactly this
 *   reason; this one was not.
 *
 * - the workspace root's version matches the library's. The root package is
 *   private and nothing reads its version, which is how it sat at 7.13.0
 *   while the package published 7.29.0 — sixteen minor releases apart, and
 *   the first number anyone cloning the repository sees.
 *
 * Reads `projects/strct/src/public-api.ts`, follows its `export *` chain and
 * collects every exported declaration name (classes, interfaces, types,
 * consts, functions, enums, and `export { … }` lists). The registry is loaded
 * as TypeScript through Node's type stripping (Node ≥ 22.18).
 *
 * Usage: node scripts/check-docs.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const PUBLIC_API = resolve('projects/strct/src/public-api.ts');
const REGISTRY = resolve('projects/showcase/src/app/docs/registry.ts');

/** Every name the package exports, following `export * from` recursively. */
function exportedNames(file, seen = new Set()) {
  const names = new Set();
  if (seen.has(file)) return names;
  seen.add(file);
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/^export \* from '(.+?)';/gm)) {
    let target = resolve(dirname(file), m[1]);
    if (!target.endsWith('.ts')) target += '.ts';
    if (!existsSync(target)) throw new Error(`${file}: export * from '${m[1]}' does not resolve`);
    for (const n of exportedNames(target, seen)) names.add(n);
  }
  const decl =
    /^export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|interface|type|const|let|var|function\*?|enum)\s+([A-Za-z_$][\w$]*)/gm;
  for (const m of src.matchAll(decl)) names.add(m[1]);
  for (const m of src.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (name) names.add(name.replace(/^type\s+/, ''));
    }
  }
  return names;
}

const api = exportedNames(PUBLIC_API);
const { ALL_COMPONENTS } = await import(REGISTRY);

const problems = [];
const ids = new Map();
for (const c of ALL_COMPONENTS) {
  if (ids.has(c.id)) problems.push(`duplicate id "${c.id}" (${ids.get(c.id)} and ${c.title})`);
  ids.set(c.id, c.title);
  for (const name of c.importNames) {
    if (!api.has(name))
      problems.push(`${c.id}: importNames lists "${name}", which the package does not export`);
  }
  // A measured fact cites the gate that took it. A citation to a gate that
  // no longer exists is worse than no citation: the page still shows the
  // number, and nothing says where to go and re-run it.
  for (const m of c.measured ?? []) {
    if (!existsSync(join('scripts', `${m.gate}.mjs`)))
      problems.push(`${c.id}: a measured fact cites scripts/${m.gate}.mjs, which does not exist`);
    if (!/^\d+\.\d+\.\d+$/.test(m.since))
      problems.push(`${c.id}: a measured fact has no release ("${m.since}")`);
  }
}

/**
 * How many routes the a11y gate actually visits. Parsed rather than imported:
 * importing the gate would launch Chrome.
 */
function a11yRouteCount() {
  const src = readFileSync(resolve('scripts/a11y-smoke.mjs'), 'utf8');
  const block = src.match(/const ROUTES = \[([\s\S]*?)\n\];/);
  if (!block) throw new Error('scripts/a11y-smoke.mjs: no ROUTES array to count');
  // Half of that array is comments saying why each route is there, and those
  // comments quote paths.
  const code = block[1].replace(/\/\/[^\n]*/g, '');
  return [...code.matchAll(/'(\/[^']*)'/g)].length;
}

// A claim whose wording changed is as bad as a wrong number: the gate would
// stop reading it and say nothing. So a missing match is a problem too.
const ROUTE_CLAIMS = [
  { file: 'docs/performance.md', re: /axe-core over \*\*(\d+)\*\* routes/ },
  { file: 'CONTRIBUTING.md', re: /axe-core gate over (\d+) key routes/ },
];
const routes = a11yRouteCount();
for (const claim of ROUTE_CLAIMS) {
  const m = readFileSync(resolve(claim.file), 'utf8').match(claim.re);
  if (!m) {
    problems.push(
      `${claim.file}: no longer states the a11y route count where this gate reads it (${claim.re})`,
    );
  } else if (Number(m[1]) !== routes) {
    problems.push(`${claim.file}: says ${m[1]} a11y routes; the gate visits ${routes}`);
  }
}

// One version, stated twice: the root is private, so this is the only thing
// that keeps the two in step.
const rootPkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
const libPkg = JSON.parse(readFileSync(resolve('projects/strct/package.json'), 'utf8'));
if (rootPkg.version !== libPkg.version)
  problems.push(
    `package.json is ${rootPkg.version}; projects/strct/package.json ships ${libPkg.version}`,
  );
// And a third time, in the lockfile, which states the root's version in two
// places and which nothing rewrites on a release: it said 8.1.0 through eight
// releases, until 8.9.0.
const lock = JSON.parse(readFileSync(resolve('package-lock.json'), 'utf8'));
for (const [where, version] of [
  ['version', lock.version],
  ['packages[""].version', lock.packages?.['']?.version],
])
  if (version !== libPkg.version)
    problems.push(
      `package-lock.json ${where} is ${version}; projects/strct/package.json ships ${libPkg.version}`,
    );

if (problems.length) {
  console.error(`✗ ${problems.length} docs problem(s):`);
  for (const p of problems) console.error(`   ${p}`);
  process.exit(1);
}
console.log(
  `✓ ${ALL_COMPONENTS.length} docs pages, unique ids, every import name exported (${api.size} public names), ${routes} a11y routes as published, root, lockfile and library all ${libPkg.version}.`,
);
