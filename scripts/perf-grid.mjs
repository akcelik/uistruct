/**
 * Reproducible datagrid benchmark: serves the built showcase, drives the
 * 20k-row virtual-scroll demo in headless Chrome over raw CDP and prints
 * the numbers cited in docs/performance.md.
 *
 *   ng build showcase && node scripts/perf-grid.mjs
 */
import { startGate, connect, evaluate, sleep } from './lib/browser.mjs';

const { PORT, server, closeChrome, cdpTarget } = await startGate({
  flags: ['--window-size=1280,1000'],
});

/**
 * The ceilings the shape is held to. Each one is far from the reading it
 * guards (22 rows against 60, 490 nodes against 900, a 20,000-row track
 * against 10,000) because a ceiling set at the current measurement fails on
 * the next browser version rather than on a regression.
 */
const BIG_SET = 10000;
const WINDOW_MAX = 60;
const NODES_MAX = 900;

const problems = [];
let checks = 0;
const check = (ok, line) => {
  checks++;
  if (!ok) problems.push(line);
};

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');

  const t0 = Date.now();
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/datagrid` });
  // Wait for the virtual grid to appear.
  for (let i = 0; i < 60; i++) {
    const ready = await evaluate(
      send,
      `!!document.querySelector('.strct-dg-host--virtual tbody tr')`,
    );
    if (ready) break;
    await sleep(200);
  }
  const pageMs = Date.now() - t0;
  // The first window is drawn at an assumed row height and corrected a frame
  // later, once there are rows to measure: 12ms here, 491ms with the CPU
  // slowed 20 times. A read inside that frame failed about one run in four on
  // one core. So this waits for the track to hold still, not for it to be
  // right: one that stays wrong is read as wrong, and fails below.
  let track = -1;
  for (let i = 0, still = 0; i < 100 && still < 10; i++) {
    const now = await evaluate(
      send,
      `document.querySelector('.strct-dg-host--virtual .strct-dg__scroll').scrollHeight`,
    );
    still = now === track ? still + 1 : 0;
    track = now;
    await sleep(100);
  }

  const result = await evaluate(
    send,
    `(async () => {
      const grid = [...document.querySelectorAll('strct-datagrid')]
        .find((g) => g.classList.contains('strct-dg-host--virtual'));
      const scroller = grid.querySelector('.strct-dg__scroll');
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const rows = () => [...grid.querySelectorAll('tbody tr:not(.strct-dg__vspacer)')];
      const firstRow = () => (rows()[0]?.textContent ?? '').trim();

      const domRows = rows().length;
      const domNodes = grid.querySelectorAll('*').length;
      // What the scroller believes it holds, in rows: the dataset is only
      // really behind the window if the track is far longer than the window.
      // The pitch comes from the distance between two rows' tops, not from one
      // row's height — a border or a padding on the first row would otherwise
      // put the figure out by a third.
      const tops = rows().slice(0, 2).map((r) => r.getBoundingClientRect().top);
      const pitch = tops.length === 2 ? Math.round(tops[1] - tops[0]) : 0;
      const trackRows = pitch ? Math.round(scroller.scrollHeight / pitch) : 0;
      // The grid tells assistive tech how many rows it has (header included),
      // so the set's real size is readable without the demo's code.
      const table = grid.querySelector('[aria-rowcount]');
      const setRows = Number(table?.getAttribute('aria-rowcount') ?? 0) - 1;
      const trackPx = scroller.scrollHeight;
      const firstBefore = firstRow();

      // Deep-scroll re-render: jump to 5 far-apart offsets, time each window swap.
      const offsets = [100000, 380000, 40000, 600000, 220000];
      const times = [];
      for (const off of offsets) {
        const t = performance.now();
        scroller.scrollTop = off;
        scroller.dispatchEvent(new Event('scroll'));
        await frame();
        times.push(performance.now() - t);
      }
      const scrollMs = times.reduce((a, b) => a + b, 0) / times.length;
      // After five far jumps: the same number of rows, and not the same rows.
      const rowsAfter = rows().length;
      const firstAfter = firstRow();

      // Client-side sort of the full 20k set (click the Host header).
      const th = grid.querySelector('.strct-dg__th--sortable');
      const t2 = performance.now();
      th.click();
      await frame();
      const sortMs = performance.now() - t2;
      th.click(); await frame(); th.click(); await frame(); // back to unsorted

      return {
        domRows,
        domNodes,
        pitch,
        setRows,
        trackPx,
        trackRows,
        rowsAfter,
        moved: firstAfter !== firstBefore,
        scrollMs: +scrollMs.toFixed(1),
        sortMs: +sortMs.toFixed(1),
      };
    })()`,
    true,
  );

  console.log('\nUIStruct datagrid benchmark — 20,000 rows, virtual scroll');
  console.log('─'.repeat(60));
  console.log(`Docs page ready (navigate → grid rendered)   ${pageMs} ms`);
  console.log(`<tr> elements in the DOM                     ${result.domRows}`);
  console.log(`Total DOM nodes inside the grid              ${result.domNodes}`);
  console.log(`Deep-scroll window swap (avg of 5 jumps)     ${result.scrollMs} ms`);
  console.log(`Client-side sort of all 20,000 rows          ${result.sortMs} ms`);
  console.log(
    `Scroll track for ${result.setRows} rows of ${result.pitch}px        ${result.trackPx} px`,
  );
  console.log('─'.repeat(60));
  console.log(JSON.stringify({ pageMs, ...result }));

  // The shape, which is the part that can fail. Not the timings: this runs on
  // whatever machine CI was given, and a number from borrowed hardware is not
  // a claim about the library.
  check(
    result.setRows >= BIG_SET,
    `the grid reports ${result.setRows} rows, under ${BIG_SET} — the demo is no longer the ` +
      `large set this benchmark is about`,
  );
  // BUG-86-01. The track is the row count times the height of a row, and
  // until 7.28.0 it was the row count times a constant 38 that no row here
  // has ever been: 760,478px of a real 1,160,038px. Nothing looked broken —
  // every row was still reachable — but a viewport of scrolling moved 9.5
  // rows past a viewport that shows 6.5. One row of tolerance, for the
  // partial row at each end.
  check(
    Math.abs(result.trackPx - result.setRows * result.pitch) <= 2 * result.pitch,
    `the scroll track is ${result.trackPx}px for ${result.setRows} rows of ${result.pitch}px ` +
      `(${result.setRows * result.pitch}px) — the window is computed from a row height the ` +
      `rows do not have, so the content moves at a different speed from the scrollbar`,
  );
  check(
    result.domRows <= WINDOW_MAX,
    `${result.domRows} <tr> mounted for ${result.setRows} rows, over the ${WINDOW_MAX} a ` +
      `viewport-plus-overscan window should need — virtualisation is not doing its job`,
  );
  check(
    result.rowsAfter === result.domRows,
    `the DOM did not stay constant: ${result.domRows} rows before five far jumps and ` +
      `${result.rowsAfter} after`,
  );
  check(
    result.moved,
    'five far jumps left the same first row on screen — the window did not move, so a ' +
      'constant row count proves nothing',
  );
  check(
    result.domNodes <= NODES_MAX,
    `${result.domNodes} nodes inside the grid, over the ${NODES_MAX} ceiling — ` +
      `the cost of a row has grown or the window has`,
  );
} finally {
  await closeChrome();
  server.close();
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks} perf-grid checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks} perf-grid shape checks passed (no timing is asserted).`);
