/**
 * BUG-70-01: a bar chart's category label belongs under its band.
 *
 * A bar chart puts n categories in n slots; a line's n points make n−1
 * intervals. The bars read one and the labels read the other, so they stepped
 * by `chartW / n` and `chartW / (n−1)` — 183.5px and 244.7px in the 784px
 * chart this was filed against — and only a two-category chart could line up.
 *
 * The ask names the measurement, so this is it: for every category,
 * |label centre − band centre| < 1px, at two widths, and no label past the
 * chart's box. Read at two widths because a single one cannot tell a
 * measurement from a constant that happens to fit.
 *
 *   node scripts/chart-bands.mjs
 */
import { startGate, connect, evaluate, sleep } from './lib/browser.mjs';

const { PORT, server, chrome, closeChrome, dropProfile, cdpTarget } = await startGate({
  flags: ['--hide-scrollbars', '--window-size=1600,1000'],
});
const ROUTE = '/components/bar';
/** One of them is the width the bug was filed at. */
const WIDTHS = [1600, 1100];
/** The ask's own tolerance. */
const TOLERANCE = 1;

/**
 * The band centre is derived from the bars that *are* drawn, not from the
 * component's own arithmetic — a check that recomputes the thing it is
 * checking agrees with a bug. Two bars give the pitch and the origin, and
 * every band follows; a null category has no bar and is exactly the case that
 * needs the derivation.
 */
const READ = `(() => {
  const host = document.querySelector('#bar-categories-chart strct-chart');
  if (!host) return null;
  const hr = host.getBoundingClientRect();
  const bars = [...host.querySelectorAll('.strct-chart__bar')].map((b) => {
    const r = b.getBoundingClientRect();
    return r.left + r.width / 2;
  });
  const labels = [...host.querySelectorAll('.strct-chart__labels span')].map((s) => {
    const r = s.getBoundingClientRect();
    return {
      text: s.textContent.trim(),
      centre: r.left + r.width / 2,
      right: r.right,
      left: r.left,
      clipped: s.scrollWidth > s.clientWidth + 1,
    };
  });
  return {
    host: { left: hr.left, right: hr.right, width: Math.round(hr.width) },
    bars,
    labels,
  };
})()`;

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });
let up = false;
const widths = [];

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
      if (await evaluate(send, `!!document.querySelector('#bar-categories-chart strct-chart')`))
        break;
      await sleep(200);
    }
    await sleep(700);
    const r = await evaluate(send, READ);
    const at = `${width}px window`;

    check(
      `${at}: the filed case is on the page`,
      !!r && r.bars.length >= 2 && r.labels.length > r.bars.length,
      r
        ? `chart ${r.host.width}px, ${r.bars.length} bars, ${r.labels.length} labels`
        : 'no #bar-categories-chart — these checks would read nothing',
    );
    if (!r || r.bars.length < 2 || r.labels.length <= r.bars.length) break;
    widths.push(r.host.width);

    // The pitch and origin the drawn bars actually have.
    const pitch = (r.bars[r.bars.length - 1] - r.bars[0]) / (r.bars.length - 1);
    const bandOf = (i) => r.bars[0] + i * pitch;

    const drift = r.labels.map((l, i) => ({
      text: l.text,
      off: Math.abs(l.centre - bandOf(i)),
    }));
    const worst = drift.reduce((a, b) => (b.off > a.off ? b : a));
    check(
      `${at}: every category label is centred on its band`,
      worst.off < TOLERANCE,
      `worst ${worst.off.toFixed(2)}px on "${worst.text}" (bars ${pitch.toFixed(1)}px apart)`,
    );

    // The one the bars cannot anchor: a null category still has a slot.
    const nulls = r.labels.length - r.bars.length;
    const lastDrift = drift[drift.length - 1];
    check(
      `${at}: a category with no value still gets its slot`,
      nulls > 0 && lastDrift.off < TOLERANCE,
      `${nulls} band(s) without a bar; "${lastDrift.text}" is ${lastDrift.off.toFixed(2)}px off its band`,
    );

    const past = r.labels
      .map((l) => ({ text: l.text, over: Math.max(l.right - r.host.right, r.host.left - l.left) }))
      .filter((l) => l.over > 0.5);
    check(
      `${at}: no label is drawn outside the chart's box`,
      past.length === 0,
      past.length
        ? `"${past[0].text}" runs ${past[0].over.toFixed(0)}px past the edge`
        : `all ${r.labels.length} inside ${r.host.width}px`,
    );
  }

  check(
    'the two widths gave two different charts',
    widths.length === 2 && widths[0] !== widths[1],
    `chart widths ${widths.join(' / ')}px — a single width cannot tell a measurement from a constant`,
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
  console.error(`\n${failed.length} of ${checks.length} chart-band checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} chart-band checks passed.`);
