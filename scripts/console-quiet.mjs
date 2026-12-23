/**
 * Every page of the docs site loads without a word in the console.
 *
 * An app's console belongs to the app. A library that puts an error there on
 * every page load teaches the people who use it to stop reading their own
 * console, and the next error that matters is read as one more of those.
 *
 * Up to 8.9.0 every page did. `strct-shell` began observing its navigation
 * from inside its own ResizeObserver callback, which the browser cannot
 * deliver in the same pass, and Chrome said so once per load: "ResizeObserver
 * loop completed with undelivered notifications". It broke nothing, and no
 * gate read the console, so it shipped for as long as the shell had published
 * its columns.
 *
 * This walks every page at rest, in the production build, and fails on:
 *
 *   - an uncaught error, which is how Chrome reports the one above;
 *   - `console.error` and `console.warn`;
 *   - an error or warning the browser logs itself (a 404, a blocked request).
 *
 * Silence is the pass, and a deaf gate is silent too. So before the walk it
 * throws, logs and warns on purpose and has to hear all three, and each page
 * has to have drawn before its silence counts.
 *
 * At rest only: what a page says once it is clicked on is each component's
 * own gate.
 *
 *   node scripts/console-quiet.mjs
 */
import { startGate, evaluate, settled } from './lib/browser.mjs';
import { showcaseRoutes } from './lib/routes.mjs';

const { PORT, server, closeChrome, openWindow } = await startGate({
  flags: ['--hide-scrollbars', '--window-size=1440,900'],
});
/** Pages read side by side, each in a window of its own: a page in a hidden
 *  tab is never drawn, so it would have nothing to say whatever was wrong. */
const WINDOWS = 6;
const ROUTES = showcaseRoutes();
const CONTROL = 'console-quiet: control';

/** What a window heard, by the route it was on when it heard it. */
const heard = new Map();
const blank = [];

const open = async () => {
  const { send, on } = await openWindow();
  const tab = { send, route: null };
  const say = (kind, text) => {
    const list = heard.get(tab.route) ?? [];
    list.push(`${kind}: ${String(text).replace(/\s+/g, ' ').trim().slice(0, 240)}`);
    heard.set(tab.route, list);
  };
  on('Runtime.exceptionThrown', ({ exceptionDetails: d }) =>
    say('uncaught', d.exception?.description ?? d.text),
  );
  on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type !== 'error' && type !== 'warning' && type !== 'assert') return;
    say(`console.${type}`, args.map((a) => a.value ?? a.description ?? '').join(' '));
  });
  on('Log.entryAdded', ({ entry }) => {
    if (entry.level !== 'error' && entry.level !== 'warning') return;
    say(`browser ${entry.level}`, `${entry.text}${entry.url ? ` (${entry.url})` : ''}`);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  return tab;
};

/** A page is listened to until it has drawn and come to rest. */
const listen = async (tab, route) => {
  tab.route = route;
  await tab.send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
  const drawn = await settled(
    tab.send,
    `location.pathname === ${JSON.stringify(route)} && document.readyState === 'complete'
       ? document.querySelectorAll('app-root *').length : -1`,
    { quiet: 400, ready: (n) => n > 40 },
  ).catch(() => -1);
  // What a page says, it says as it lays itself out; two more frames let the
  // last of that arrive before the window moves on and the route changes. A
  // page that is given no frames is not being drawn, and counts as blank.
  const frames = await evaluate(
    tab.send,
    `Promise.race([
       new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
       new Promise((r) => setTimeout(() => r(false), 3000)),
     ])`,
  );
  if (drawn <= 40 || !frames) blank.push(route);
};

const tabs = await Promise.all(Array.from({ length: WINDOWS }, open));

// ── The gate hears before it is trusted to hear nothing ──────────
const first = tabs[0];
await listen(first, '/');
const before = (heard.get('/') ?? []).length;
await evaluate(
  first.send,
  `(setTimeout(() => { throw new Error(${JSON.stringify(CONTROL)}); }), console.error(${JSON.stringify(CONTROL)}), console.warn(${JSON.stringify(CONTROL)}), new Promise((r) => setTimeout(r, 100)))`,
);
const controls = (heard.get('/') ?? []).slice(before);
// The thrown one arrives as `uncaught` from a bare page and as a console.error
// from an Angular app, whose error handler catches it first. Either is heard.
const hears = [
  (line) => line === `console.error: ${CONTROL}`,
  (line) => line === `console.warning: ${CONTROL}`,
  (line) => line.includes(`Error: ${CONTROL}`),
].every((is) => controls.some(is));
// The control is the gate's own noise, not the page's.
heard.set(
  '/',
  (heard.get('/') ?? []).filter((line) => !line.includes(CONTROL)),
);

// ── Every page ───────────────────────────────────────────────────
const queue = ROUTES.filter((r) => r !== '/');
await Promise.all(
  tabs.map(async (tab) => {
    for (let route = queue.shift(); route; route = queue.shift()) await listen(tab, route);
  }),
);
await closeChrome();
server.close();

const loud = [...heard].filter(([, lines]) => lines.length);
const failures = [];
if (!hears)
  failures.push(
    `the gate did not hear its own control (${controls.length} of 3: ${controls.join(' | ') || 'nothing'})`,
  );
if (blank.length)
  failures.push(`${blank.length} page(s) never drew: ${blank.slice(0, 8).join(', ')}`);
if (loud.length) {
  const kinds = new Map();
  for (const [route, lines] of loud)
    for (const line of new Set(lines)) kinds.set(line, [...(kinds.get(line) ?? []), route]);
  failures.push(
    `${loud.length} of ${ROUTES.length} pages said something:\n` +
      [...kinds]
        .sort((a, b) => b[1].length - a[1].length)
        .map(
          ([line, routes]) =>
            `     ${routes.length} page(s), e.g. ${routes.slice(0, 3).join(', ')}\n       ${line}`,
        )
        .join('\n'),
  );
}

if (failures.length) {
  for (const f of failures) console.error(`  ✗ ${f}`);
  console.error(`\n✗ console-quiet failed.`);
  process.exit(1);
}
console.log(
  `✓ ${ROUTES.length} pages loaded and came to rest without an uncaught error, a console.error, a console.warn or a browser error, and the gate heard all three of its own controls.`,
);
