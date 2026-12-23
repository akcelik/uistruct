/**
 * Fails when the showcase logs a `[strct]` diagnostic anywhere.
 *
 * The library warns in dev mode about attributes a component does not have
 * (FR-48-42) and about combinations it cannot honour. Those warnings are for
 * consumers — so the library's own showcase must never trigger one, and this
 * makes that a standing check rather than a habit.
 *
 * It runs against the DEVELOPMENT build on purpose: production compiles the
 * diagnostics out, which would make the check vacuous.
 *
 * Usage: node scripts/dev-warnings.mjs [distDir]
 */
import { startGate, sleep } from './lib/browser.mjs';

const { PORT, server, closeChrome, cdpTarget } = await startGate({ root: process.argv[2] });
const ROUTES = [
  '/',
  '/foundations/icons',
  '/foundations/theming',
  '/components/button',
  '/components/datagrid',
  '/components/alert',
  '/components/tag',
  '/components/status-dot',
  '/components/window',
  '/components/chat',
  '/components/qr',
  '/components/login',
  '/patterns',
  '/scenarios/dashboard',
];

const page = await cdpTarget();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});
let id = 0;
const pending = new Map();
const found = [];
/** Pages that could not have logged a diagnostic whatever the showcase did. */
const blank = [];
const production = [];
/** Flat inputs the showcase still passes — the 6.0 readiness list. */
const deprecated = new Set();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result);
    pending.delete(m.id);
    return;
  }
  if (m.method === 'Runtime.consoleAPICalled') {
    const text = (m.params.args ?? [])
      .map((a) => a.value ?? a.description ?? '')
      .join(' ')
      .trim();
    if (text.includes('[strct]')) found.push(text);
    // A deprecation notice is not misuse: it is the 6.0 readiness signal.
    // Every flat input the showcase still uses is named once per app run, so
    // the lines collected here are the work left before the major.
    if (text.includes('removed in 6.0')) {
      for (const line of text.split('\n')) {
        const moved = line.match(/^\s{2}(\S+) → (\S+)/);
        if (moved) deprecated.add(`${moved[1]} → ${moved[2]}`);
      }
    }
  }
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const i = ++id;
    pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
for (const route of ROUTES) {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  await sleep(2200);
  // Silence is the pass here, and a page that is not there is silent too. So
  // each page has to have drawn, and has to be a development build: production
  // compiles the diagnostics out, and Angular only hands out `ng` in dev mode.
  const { result } = await send('Runtime.evaluate', {
    expression: `({ drawn: document.querySelectorAll('app-root *').length, dev: typeof globalThis.ng?.getComponent === 'function' })`,
    returnByValue: true,
  });
  const seen = result?.value ?? { drawn: 0, dev: false };
  if (seen.drawn < 40) blank.push(route);
  else if (!seen.dev) production.push(route);
  console.log(`· ${route}`);
}
await closeChrome();
server.close();

if (blank.length || production.length) {
  if (blank.length) console.error(`\n✗ ${blank.length} page(s) never drew: ${blank.join(', ')}`);
  if (production.length)
    console.error(
      `\n✗ ${production.length} page(s) are a production build, which has no diagnostics to log: ${production.join(', ')}`,
    );
  console.error('  A page that says nothing because it is not there proves nothing.');
  process.exit(1);
}

if (found.length) {
  console.error(`\n✗ ${found.length} [strct] diagnostic(s) from the showcase itself:`);
  for (const f of new Set(found)) console.error(`   ${f}`);
  process.exit(1);
}
console.log('\nNo [strct] diagnostics. The showcase uses the library as documented.');
if (deprecated.size) {
  console.log(`\n⚠ ${deprecated.size} input(s) the showcase still passes flat; 6.0 removes them:`);
  for (const line of [...deprecated].sort()) console.log(`   ${line}`);
  console.log('   (see docs/migration-6.md — this list must be empty before 6.0)');
} else {
  console.log('\n✓ Nothing deprecated left in the showcase: ready for 6.0.');
}
process.exit(0);
