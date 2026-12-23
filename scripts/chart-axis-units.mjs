/**
 * BUG-91-01: a y-axis tick label that carries a unit is one line, on its line.
 *
 * `.strct-chart__ytick` had a fixed 34px box inside a fixed 42px gutter, and
 * wrapped freely. Any `axisFormat` that adds a unit prints a label wider than
 * that, so it broke at the space: "80.0 GB" became "80.0" over "GB", the first
 * line sat half a line box above the gridline it names, and the axis read as
 * two separate things.
 *
 * What is held here, measured in a real browser:
 *   1. every tick label is ONE line (counted as Range client rects, which is
 *      what "breaks onto two lines" actually means in layout terms);
 *   2. the label's line is centred on the gridline it names, within 1px;
 *   3. no label runs into the plot (its text ends at or before the gridline's
 *      left edge, which IS the plot's left edge);
 *   4. the gutter is MEASURED, not a wider constant: two charts that differ
 *      only in their formatter get two different gutters, the wider unit the
 *      wider one;
 *   5. the gutter never gets narrower than the 42px it was, so no chart whose
 *      labels already fitted moves a pixel.
 *
 * Read at two window widths, for the reason chart-bands.mjs gives: a single
 * width cannot tell a measurement from a constant that happens to fit.
 *
 *   node scripts/chart-axis-units.mjs
 */
import { startGate, connect, evaluate, sleep } from './lib/browser.mjs';

const { PORT, server, chrome, closeChrome, dropProfile, cdpTarget } = await startGate({
  flags: ['--hide-scrollbars', '--window-size=1600,1000'],
});
const ROUTE = '/components/line';
const WIDTHS = [1600, 1100];
/** The gutter before this gate existed. Nothing may get narrower than it. */
const OLD_GUTTER = 42;
const TOLERANCE = 1;

/**
 * The gridline is the anchor, not the component's own arithmetic: the lines are
 * drawn from `gridY()` and the labels are placed from `yOf(value)`, so reading
 * one against the other cannot agree with itself the way recomputing a tick
 * position would. A label's line count comes from Range client rects — one rect
 * per line box — which is the layout fact the bug report describes in words.
 */
const READ = `(() => {
  const read = (id) => {
    const box = document.getElementById(id);
    const host = box && box.querySelector('strct-chart');
    if (!host) return null;
    const hr = host.getBoundingClientRect();
    const grid = [...host.querySelectorAll('line.strct-chart__grid')]
      .map((l) => { const r = l.getBoundingClientRect();
        return { y: r.top + r.height / 2, left: r.left, right: r.right }; })
      .sort((a, b) => a.y - b.y);
    const ticks = [...host.querySelectorAll('.strct-chart__ytick')]
      .map((el) => {
        const r = el.getBoundingClientRect();
        const rg = document.createRange();
        rg.selectNodeContents(el);
        const rects = [...rg.getClientRects()];
        const cs = getComputedStyle(el);
        return {
          text: el.textContent.trim(),
          centre: r.top + r.height / 2,
          boxHeight: r.height,
          lines: rects.length,
          firstLine: rects.length ? rects[0].top + rects[0].height / 2 : null,
          textRight: rects.length ? Math.max(...rects.map((x) => x.right)) : null,
          lineHeight: parseFloat(cs.lineHeight) || null,
          boxWidth: el.clientWidth,
        };
      })
      .sort((a, b) => a.centre - b.centre);
    return { host: { left: hr.left, right: hr.right, width: Math.round(hr.width) }, grid, ticks };
  };
  // A chart that shipped before this change, whose labels already fitted: it
  // has no gridlines, so its own label box is what the no-regression check
  // reads — 34px is the box every y-axis label had before 8.3.0.
  return {
    gb: read('axis-units-gb'),
    iops: read('axis-units-iops'),
    fitted: read('line-multi'),
  };
})()`;

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });
let up = false;
const seen = [];

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  up = true;

  for (const width of WIDTHS) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${ROUTE}` });
    for (let i = 0; i < 120; i++) {
      if (await evaluate(send, `!!document.querySelector('#axis-units-gb .strct-chart__ytick')`))
        break;
      await sleep(200);
    }
    await sleep(700);
    const r = await evaluate(send, READ);
    const at = `${width}px window`;

    const ok = r && r.gb && r.iops && r.gb.ticks.length >= 2 && r.iops.ticks.length >= 2;
    check(
      `${at}: both filed cases are on the page`,
      ok,
      ok
        ? `GB chart ${r.gb.ticks.length} ticks / ${r.gb.grid.length} gridlines, ` +
            `IOPS chart ${r.iops.ticks.length} / ${r.iops.grid.length}`
        : 'no #axis-units-gb ticks — every check below would read nothing',
    );
    if (!ok) break;

    const gutters = {};
    for (const [key, c] of [
      ['GB', r.gb],
      ['IOPS', r.iops],
    ]) {
      const wrapped = c.ticks.filter((t) => t.lines !== 1);
      check(
        `${at} · ${key}: every tick label is one line`,
        wrapped.length === 0,
        wrapped.length
          ? `${wrapped.length} of ${c.ticks.length} wrapped — ` +
              wrapped.map((t) => `"${t.text}" on ${t.lines} lines (box ${t.boxWidth}px)`).join(', ')
          : `all ${c.ticks.length} on one line: ${c.ticks.map((t) => `"${t.text}"`).join(', ')}`,
      );

      check(
        `${at} · ${key}: a tick label has a gridline to sit on`,
        c.grid.length === c.ticks.length,
        `${c.ticks.length} labels, ${c.grid.length} gridlines`,
      );
      if (c.grid.length === c.ticks.length) {
        const drift = c.ticks.map((t, i) => ({
          text: t.text,
          off: Math.abs(t.firstLine - c.grid[i].y),
          line: t.lineHeight,
        }));
        const worst = drift.reduce((a, b) => (b.off > a.off ? b : a));
        check(
          `${at} · ${key}: the label's line is centred on its gridline`,
          worst.off < TOLERANCE,
          `worst ${worst.off.toFixed(2)}px on "${worst.text}"` +
            (worst.line
              ? ` (line box ${worst.line}px — half of it is ${(worst.line / 2).toFixed(1)}px)`
              : ''),
        );
      }

      const plotLeft = c.grid.length ? c.grid[0].left : null;
      const spill = c.ticks
        .map((t) => ({ text: t.text, over: t.textRight - plotLeft }))
        .filter((t) => t.over > 0.5);
      check(
        `${at} · ${key}: no label runs into the plot`,
        plotLeft !== null && spill.length === 0,
        spill.length
          ? `"${spill[0].text}" reaches ${spill[0].over.toFixed(1)}px past the plot's left edge`
          : `all ${c.ticks.length} end at or before the plot edge`,
      );

      const gutter = plotLeft !== null ? plotLeft - c.host.left : null;
      gutters[key] = gutter;
      check(
        `${at} · ${key}: the gutter never got narrower than it was`,
        gutter !== null && gutter >= OLD_GUTTER - 0.5,
        `gutter ${gutter === null ? '?' : gutter.toFixed(1)}px (was a fixed ${OLD_GUTTER}px)`,
      );
    }

    const fitted = r.fitted;
    const OLD_BOX = OLD_GUTTER - 8;
    check(
      `${at}: a chart whose labels already fitted did not move`,
      !!fitted &&
        fitted.ticks.length > 0 &&
        fitted.ticks.every((t) => Math.abs(t.boxWidth - OLD_BOX) < 0.5 && t.lines === 1),
      fitted && fitted.ticks.length
        ? `${fitted.ticks.length} labels (${fitted.ticks.map((t) => `"${t.text}"`).join(', ')}) ` +
            `in a ${fitted.ticks[0].boxWidth}px box — it was ${OLD_BOX}px before 8.3.0`
        : 'no #line-multi ticks — this check would read nothing',
    );

    check(
      `${at}: the gutter is measured, not a wider constant`,
      gutters.IOPS !== null && gutters.GB !== null && gutters.IOPS > gutters.GB + TOLERANCE,
      `"${r.gb.ticks.at(-1)?.text}" → ${gutters.GB?.toFixed(1)}px, ` +
        `"${r.iops.ticks.at(-1)?.text}" → ${gutters.IOPS?.toFixed(1)}px ` +
        `(same data, only the formatter differs)`,
    );
    seen.push({ width, ...gutters });
  }

  check(
    'the two widths gave the same gutter for the same labels',
    seen.length === 2 &&
      Math.abs(seen[0].GB - seen[1].GB) < TOLERANCE &&
      Math.abs(seen[0].IOPS - seen[1].IOPS) < TOLERANCE,
    seen.length === 2
      ? `GB ${seen[0].GB?.toFixed(1)} / ${seen[1].GB?.toFixed(1)}px, ` +
          `IOPS ${seen[0].IOPS?.toFixed(1)} / ${seen[1].IOPS?.toFixed(1)}px — ` +
          `the gutter follows the label, not the chart's width`
      : `read ${seen.length} of 2 widths`,
  );
} finally {
  if (up) await closeChrome();
  else {
    chrome.kill('SIGTERM');
    await sleep(500);
    dropProfile();
  }
  server.close();
}

for (const c of checks) console.log(`${c.pass ? '✓' : '✗'} ${c.name}\n    ${c.detail}`);
const failed = checks.filter((c) => !c.pass);
if (failed.length) {
  console.error(`\n${failed.length} of ${checks.length} axis-unit checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} axis-unit checks passed.`);
