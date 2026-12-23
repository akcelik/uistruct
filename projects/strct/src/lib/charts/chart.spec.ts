import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StrctChart, StrctChartSummaryInfo } from './chart';

/** The label line box the component nudges by; mirrored here on purpose, so a
 *  change to it has to be made twice and noticed once. */
const THR_LABEL_H_SPEC = 16;

function build(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(StrctChart);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('StrctChart', () => {
  it('applies the base host class', () => {
    const el = build({ data: [1, 2, 3] });
    expect(el.classList).toContain('strct-chart');
  });

  /**
   * BUG-70-01. A bar chart puts n categories in n slots; a line's n points
   * make n−1 intervals. The bars read one and the labels read the other, so
   * they stepped by chartW/n and chartW/(n−1) and only a two-category chart
   * lined up. The browser half is `scripts/chart-bands.mjs`, which measures
   * the drift at two widths; this reads the numbers the DOM carries, so the
   * arithmetic cannot drift back in a unit test's reach.
   */
  it("centres a bar chart's labels on the same bands as its bars", () => {
    // A null fourth category: its band keeps its slot and its label, and it is
    // the one no bar can anchor.
    const el = build({
      type: 'bar',
      data: [78, 61, 54, null],
      labels: ['one', 'two', 'three', 'four'],
      min: 0,
      max: 100,
    });

    const bars = [...el.querySelectorAll('.strct-chart__bar')].map(
      (b) => parseFloat(b.getAttribute('x')!) + parseFloat(b.getAttribute('width')!) / 2,
    );
    const labels = [...el.querySelectorAll<HTMLElement>('.strct-chart__labels span')].map((s) =>
      parseFloat(s.style.left),
    );

    expect(bars.length, 'three bars for four categories').toBe(3);
    expect(labels.length, 'four labels, including the null band').toBe(4);

    // The first three labels sit exactly on their bars.
    for (let i = 0; i < bars.length; i++)
      expect(Math.abs(labels[i] - bars[i]), `label ${i} against bar ${i}`).toBeLessThan(0.01);

    // And the fourth continues the bars' own pitch.
    const pitch = (bars[2] - bars[0]) / 2;
    expect(Math.abs(labels[3] - (bars[0] + 3 * pitch))).toBeLessThan(0.01);

    // Labels step with the bars, not with n−1 intervals, which is the defect.
    const labelPitch = (labels[3] - labels[0]) / 3;
    expect(Math.abs(labelPitch - pitch)).toBeLessThan(0.01);
  });

  it('bounds a bar label to its own band so it cannot leave the chart', () => {
    const el = build({
      type: 'bar',
      data: [1, 2],
      labels: ['a name far wider than its band', 'b'],
    });
    const span = el.querySelector<HTMLElement>('.strct-chart__labels span')!;
    expect(span.classList).toContain('strct-chart__label--band');
    expect(parseFloat(span.style.maxWidth)).toBeGreaterThan(0);
  });

  it("leaves a line chart's labels at their own x", () => {
    const el = build({ data: [1, 2, 3, 4], labels: ['a', 'b', 'c', 'd'] });
    const spans = [...el.querySelectorAll<HTMLElement>('.strct-chart__labels span')];
    // n−1 intervals is right for points, and the first sits at the plot's left
    // edge rather than half a slot in.
    expect(spans[0].classList).not.toContain('strct-chart__label--band');
    const xs = spans.map((s) => parseFloat(s.style.left));
    const step = (xs[3] - xs[0]) / 3;
    for (let i = 1; i < xs.length; i++)
      expect(Math.abs(xs[i] - xs[i - 1] - step)).toBeLessThan(0.01);
  });

  it('renders a smooth (cubic) line path by default', () => {
    const el = build({ data: [4, 8, 2, 9, 5] });
    const d = el.querySelector('.strct-chart__line')?.getAttribute('d') ?? '';
    expect(d.startsWith('M')).toBe(true);
    expect(d).toContain('C'); // cubic bezier segments
  });

  it('renders a straight line path for curve="linear"', () => {
    const el = build({ data: [4, 8, 2, 9, 5], curve: 'linear' });
    const d = el.querySelector('.strct-chart__line')?.getAttribute('d') ?? '';
    expect(d).toContain('L');
    expect(d).not.toContain('C');
  });

  it('renders a step path for curve="step"', () => {
    const el = build({ data: [4, 8, 2], curve: 'step' });
    const d = el.querySelector('.strct-chart__line')?.getAttribute('d') ?? '';
    expect(d).toContain('L');
    expect(d).not.toContain('C');
  });

  it('shows the gradient area only when area (or type="area") is set', () => {
    expect(build({ data: [1, 2, 3] }).querySelector('.strct-chart__area')).toBeNull();
    expect(build({ data: [1, 2, 3], area: true }).querySelector('.strct-chart__area')).toBeTruthy();
    expect(
      build({ data: [1, 2, 3], type: 'area' }).querySelector('.strct-chart__area'),
    ).toBeTruthy();
  });

  it('hides per-point dots by default and shows them when dots is set', () => {
    expect(build({ data: [1, 2, 3] }).querySelectorAll('.strct-chart__dot').length).toBe(0);
    expect(
      build({ data: [1, 2, 3], dots: true }).querySelectorAll('.strct-chart__dot').length,
    ).toBe(3);
  });

  it('renders a pulsing head only in live mode', () => {
    expect(build({ data: [1, 2, 3] }).querySelector('.strct-chart__head')).toBeNull();
    const live = build({ data: [1, 2, 3], live: true });
    expect(live.querySelector('.strct-chart__head')).toBeTruthy();
    expect(live.querySelector('.strct-chart__pulse')).toBeTruthy();
  });

  it('toggles the ambient glow host class', () => {
    expect(build({ data: [1, 2, 3] }).classList).not.toContain('strct-chart--glow');
    expect(build({ data: [1, 2, 3], glow: true }).classList).toContain('strct-chart--glow');
  });

  it('applies the strokeWidth to the line, and takes the token when it is not set', () => {
    // The pen is --data-stroke unless the call site states one. It states it
    // by setting the property on the host, which is nearer than the rule that
    // reads the token — a presentation attribute would have lost to that rule
    // (FR-68-02).
    const stated = build({ data: [1, 2, 3], strokeWidth: 3 });
    expect(stated.style.getPropertyValue('--strct-chart-pen')).toBe('3');
    expect(stated.querySelector('.strct-chart__line')?.getAttribute('stroke-width')).toBeNull();

    const plain = build({ data: [1, 2, 3] });
    expect(plain.style.getPropertyValue('--strct-chart-pen')).toBe('');
  });

  it('renders a crosshair + value tooltip when a point is hovered', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.componentRef.setInput('labels', ['a', 'b', 'c']);
    fixture.detectChanges();
    // Simulate the hover state the pointer handler would set.
    (fixture.componentInstance as unknown as { hoverIdx: { set(i: number): void } }).hoverIdx.set(
      1,
    );
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-chart__cross')).toBeTruthy();
    expect(el.querySelector('.strct-chart__hoverdot')).toBeTruthy();
    const tip = el.querySelector('.strct-chart__tip');
    expect(tip?.querySelector('.strct-chart__tip-v')?.textContent).toContain('20');
    expect(tip?.querySelector('.strct-chart__tip-l')?.textContent).toContain('b');
  });

  it('still renders bars for type="bar"', () => {
    const el = build({ data: [1, 2, 3], type: 'bar' });
    expect(el.querySelectorAll('.strct-chart__bar').length).toBe(3);
    expect(el.querySelector('.strct-chart__line')).toBeNull();
  });

  // FR-CHART-01 + 05: multi-series + legend
  it('draws one line per series and a legend when series is provided', () => {
    const el = build({
      series: [
        { data: [1, 2, 3], label: 'In', status: 'accent' },
        { data: [3, 2, 1], label: 'Out', status: 'success' },
      ],
      legend: true,
    });
    expect(el.querySelectorAll('.strct-chart__line').length).toBe(2);
    const legs = el.querySelectorAll('.strct-chart__leg');
    expect(legs.length).toBe(2);
    expect(legs[0].textContent).toContain('In');
    expect(legs[1].textContent).toContain('Out');
  });

  it('shows a multi-row tooltip listing each series value at the hovered index', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('series', [
      { data: [10, 20, 30], label: 'In' },
      { data: [5, 15, 25], label: 'Out' },
    ]);
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { hoverIdx: { set(i: number): void } }).hoverIdx.set(
      1,
    );
    fixture.detectChanges();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.strct-chart__tip-row');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('20');
    expect(rows[1].textContent).toContain('15');
  });

  it('keeps gap rows in the multi-series tooltip with the gapText', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('series', [
      { data: [10, 20, 30], label: 'In' },
      { data: [5, null, 25], label: 'Out' },
    ]);
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { hoverIdx: { set(i: number): void } }).hoverIdx.set(
      1,
    );
    fixture.detectChanges();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.strct-chart__tip-row');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('20');
    expect(rows[1].textContent).toContain('no data');
  });

  it('renders no legend when series are unlabeled or legend is false', () => {
    const noLabel = build({ series: [{ data: [1, 2] }, { data: [2, 1] }], legend: true });
    expect(noLabel.querySelectorAll('.strct-chart__leg').length).toBe(0);
    const off = build({ series: [{ data: [1, 2], label: 'A' }], legend: false });
    expect(off.querySelector('.strct-chart__legend')).toBeNull();
  });

  // FR-CHART-02: persistent y-axis labels
  it('renders y-axis scale labels when yAxis is on', () => {
    const el = build({
      data: [0, 50, 100],
      max: 100,
      yAxis: true,
      yTicks: 3,
      axisFormat: (v: number) => v.toFixed(0) + '%',
    });
    const ticks = [...el.querySelectorAll('.strct-chart__ytick')].map((t) => t.textContent?.trim());
    expect(ticks).toContain('0%');
    expect(ticks).toContain('100%');
    expect(build({ data: [1, 2, 3] }).querySelector('.strct-chart__ytick')).toBeNull();
  });

  /**
   * BUG-91-01. The gutter was a fixed 42px with a 34px label box, so any
   * `axisFormat` that adds a unit printed a label wider than the box and it
   * broke at the space: "80.0 GB" became "80.0" over "GB". How wide the gutter
   * grows to can only be measured in a real browser, and
   * `scripts/chart-axis-units.mjs` measures it. What is held here is the other
   * half: the box is BOUND to the gutter instead of being a constant in the
   * stylesheet, and with nothing measured the gutter is still the 42px it
   * always was — which is exactly what a server renders.
   */
  it('binds the y-axis label box to the gutter and falls back to the old one', () => {
    const el = build({
      data: [0, 40960, 81920],
      max: 81920,
      yAxis: true,
      yTicks: 3,
      axisFormat: (v: number) => (v > 0 ? (v / 1024).toFixed(1) + ' GB' : '0 B'),
    });
    const ticks = [...el.querySelectorAll<HTMLElement>('.strct-chart__ytick')];
    expect(ticks.length).toBe(3);
    // The label the bug was filed about is printed whole, never shortened.
    expect(ticks.map((t) => t.textContent?.trim())).toContain('80.0 GB');
    // Bound to the gutter's own arithmetic (42 − 8), not set in the stylesheet.
    for (const t of ticks) expect(t.style.width).toBe('34px');
    // Nothing was measured here, so the plot starts where it always did.
    expect([
      ...new Set([...el.querySelectorAll('.strct-chart__grid')].map((g) => g.getAttribute('x1'))),
    ]).toEqual(['42']);
  });

  /**
   * The exported SVG and the screen drew the same label in two places: the DOM
   * box ends at `pl − 8` and `toSVG()` anchored its text at `pl − 6`, so a
   * downloaded chart sat 2px closer to the plot than the one it was a picture
   * of. Both read the same constant now. The size does differ on purpose — a
   * standalone SVG cannot resolve `--text-sm`, so the export bakes in 10px —
   * and that is why this checks the anchor, not the width of the drawn text.
   */
  it('ends an exported y-axis label where the screen ends it', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [0, 40960, 81920]);
    fixture.componentRef.setInput('max', 81920);
    fixture.componentRef.setInput('yAxis', true);
    fixture.componentRef.setInput('yTicks', 3);
    fixture.componentRef.setInput('axisFormat', (v: number) =>
      v > 0 ? (v / 1024).toFixed(1) + ' GB' : '0 B',
    );
    fixture.detectChanges();

    // On screen the box is at left: 0 with text-align: end, so its width IS the
    // x the label's right edge lands on.
    const box = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.strct-chart__ytick',
    );
    const screenEnd = Number.parseFloat(box?.style.width ?? '');
    expect(screenEnd).toBeGreaterThan(0);

    // In the export the ticks are the text-anchor="end" nodes, so x IS that edge.
    const ends = [...fixture.componentInstance.toSVG().matchAll(/<text\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((t) => t.includes('text-anchor="end"'))
      .map((t) => Number(/ x="([-\d.]+)"/.exec(t)?.[1]));
    expect(ends.length).toBe(3);
    expect([...new Set(ends)]).toEqual([screenEnd]);
  });

  /**
   * FR-94-02. The export wrote `font-family="monospace"` on every label, so no
   * setting reached it — and the x labels, which the screen draws in the body
   * face, were in the wrong face already. jsdom resolves no `var()`, so the
   * faces are put on the elements here; `scripts/data-face.mjs` reads the real
   * ones in Chrome.
   */
  it('exports each label in the face the screen draws it in', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [1, 2, 3]);
    fixture.componentRef.setInput('labels', ['a', 'b', 'c']);
    fixture.componentRef.setInput('yAxis', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelectorAll<HTMLElement>('.strct-chart__ytick').forEach(
      (t) => (t.style.fontFamily = 'Georgia'),
    );
    el.querySelectorAll<HTMLElement>('.strct-chart__labels span').forEach(
      (t) => (t.style.fontFamily = 'Verdana'),
    );
    const faces = (anchor: string) => [
      ...new Set(
        [...fixture.componentInstance.toSVG().matchAll(/<text\b[^>]*>/g)]
          .map((m) => m[0])
          .filter((t) => t.includes(`text-anchor="${anchor}"`))
          .map((t) => / font-family="([^"]*)"/.exec(t)?.[1]),
      ),
    ];
    expect(faces('end')).toEqual(['Georgia']);
    expect(faces('middle')).toEqual(['Verdana']);
  });

  it('leaves the plot edge where it was when the y-axis is off', () => {
    const el = build({ data: [1, 2, 3] });
    expect(el.querySelector('.strct-chart__ytick')).toBeNull();
    expect([
      ...new Set([...el.querySelectorAll('.strct-chart__grid')].map((g) => g.getAttribute('x1'))),
    ]).toEqual(['8']);
  });

  it('draws one gridline per yTicks tick', () => {
    expect(build({ data: [1, 2, 3] }).querySelectorAll('.strct-chart__grid').length).toBe(3);
    expect(
      build({ data: [1, 2, 3], yTicks: 5 }).querySelectorAll('.strct-chart__grid').length,
    ).toBe(5);
    expect(
      build({ data: [1, 2, 3], yTicks: 5, grid: false }).querySelectorAll('.strct-chart__grid')
        .length,
    ).toBe(0);
  });

  // FR-CHART-03: threshold lines
  it('draws a threshold line + label', () => {
    const el = build({
      data: [10, 50, 95],
      max: 100,
      thresholds: [{ value: 90, status: 'critical', label: 'crit' }],
    });
    expect(el.querySelector('.strct-chart__threshold')).toBeTruthy();
    expect(el.querySelector('.strct-chart__thr')?.textContent).toContain('crit');
    expect(build({ data: [1, 2, 3] }).querySelector('.strct-chart__threshold')).toBeNull();
  });

  // FR-CHART-04: y-axis min
  it('accepts a min floor without crashing', () => {
    const el = build({ data: [82, 90, 95], min: 80, max: 100 });
    expect(el.querySelector('.strct-chart__line')).toBeTruthy();
  });

  // FR-CHART-06: empty state
  it('shows an empty state for no data', () => {
    const el = build({ data: [] });
    expect(el.querySelector('.strct-chart__empty')?.textContent).toContain('No data');
    expect(el.querySelector('svg')).toBeNull();
    const custom = build({ data: [], emptyText: 'Nothing here' });
    expect(custom.querySelector('.strct-chart__empty')?.textContent).toContain('Nothing here');
  });

  // FR-CHART-07: x-axis tick control
  it('subsamples x labels to ~xTicks', () => {
    const labels = Array.from({ length: 60 }, (_, i) => String(i));
    const el = build({ data: labels.map(Number), labels, xTicks: 6 });
    const shown = el.querySelectorAll('.strct-chart__labels span').length;
    expect(shown).toBeLessThanOrEqual(6);
    expect(shown).toBeGreaterThan(2);
    // null keeps every label
    const all = build({ data: labels.map(Number), labels });
    expect(all.querySelectorAll('.strct-chart__labels span').length).toBe(60);
  });

  // A11y: role="img" + generated summary, keyboard crosshair, CVD dash channel
  it('exposes the chart as role="img" with a data summary', () => {
    const el = build({ data: [10, 30, 20] });
    const svg = el.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    const label = svg.getAttribute('aria-label') ?? '';
    expect(label).toContain('3 points');
    expect(label).toContain('30');
  });

  it('summaryFormat localizes the role="img" summary', () => {
    const el = build({
      data: [10, 30, 20],
      summaryFormat: (i: StrctChartSummaryInfo) => `Grafik, ${i.count} Punkte, max ${i.max}`,
    });
    expect(el.querySelector('svg')?.getAttribute('aria-label')).toBe('Grafik, 3 Punkte, max 30');
    const multi = build({
      series: [
        { data: [1, 2], label: 'In' },
        { data: [2, 1], label: 'Out' },
      ],
      summaryFormat: (i: StrctChartSummaryInfo) => `${i.count} Serien`,
    });
    expect(multi.querySelector('svg')?.getAttribute('aria-label')).toBe('2 Serien');
  });

  it('nowLabel localizes the live "now" fallback', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.componentRef.setInput('live', true);
    fixture.detectChanges();
    (fixture.componentInstance as unknown as { hoverIdx: { set(i: number): void } }).hoverIdx.set(
      2,
    );
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.strct-chart__tip-l')?.textContent,
    ).toContain('now');

    const de = build({ data: [10, 20, 30], live: true, nowLabel: 'jetzt', activeIndex: 2 });
    expect(de.querySelector('.strct-chart__tip-l')?.textContent).toContain('jetzt');
  });

  it('is keyboard-focusable and arrows move the crosshair point', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('tabindex')).toBe('0');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.strct-chart__tip')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.strct-chart__sr')?.textContent).toContain('10');
  });

  it('bar charts are keyboard-focusable and arrows walk the bars', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.componentRef.setInput('type', 'bar');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('tabindex')).toBe('0');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-chart__tip')).toBeTruthy();
    expect(el.querySelector('.strct-chart__sr')?.textContent).toContain('10');
  });

  it('renders a dashed line + dashed legend swatch for dash series', () => {
    const el = build({
      series: [
        { data: [1, 2], label: 'A' },
        { data: [2, 1], label: 'B', dash: true },
      ],
      legend: true,
    });
    const lines = el.querySelectorAll('.strct-chart__line');
    expect(lines[0].getAttribute('stroke-dasharray')).toBeNull();
    expect(lines[1].getAttribute('stroke-dasharray')).toBe('5 4');
  });

  it('positions x labels at their datapoint x (honest axis)', () => {
    const el = build({ data: [1, 2, 3], labels: ['a', 'b', 'c'] });
    const spans = [...el.querySelectorAll('.strct-chart__labels span')] as HTMLElement[];
    expect(spans.length).toBe(3);
    expect(spans.every((sp) => sp.style.left !== '')).toBe(true);
  });

  // FR-CHART-08: data gaps
  it('breaks the line at null points into disjoint segments', () => {
    const el = build({ data: [10, 20, null, null, 40], curve: 'linear' });
    const d = el.querySelector('.strct-chart__line')?.getAttribute('d') ?? '';
    expect(d.split('M').filter(Boolean).length).toBe(2); // two sub-paths
    // all-number arrays are unaffected
    const solid = build({ data: [10, 20, 30, 20, 40], curve: 'linear' });
    const ds = solid.querySelector('.strct-chart__line')?.getAttribute('d') ?? '';
    expect(ds.split('M').filter(Boolean).length).toBe(1);
  });

  it('announces "no data" when a gap point is selected', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, null, 30]);
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-chart__tip--gap')?.textContent).toContain('no data');
    expect(el.querySelector('.strct-chart__sr')?.textContent).toContain('no data');
  });

  // FR-CHART-09: hover output + driven crosshair
  it('emits hoverIndex on keyboard hover and clears it on Escape', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.detectChanges();
    const emitted: (number | null)[] = [];
    fixture.componentInstance.hoverIndex.subscribe((i) => emitted.push(i));
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(emitted).toEqual([0, null]);
  });

  it('activeIndex drives the crosshair without a local pointer', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30]);
    fixture.componentRef.setInput('activeIndex', 1);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-chart__cross')).toBeTruthy();
    expect(el.querySelector('.strct-chart__tip-v')?.textContent).toContain('20');
  });

  // FR-CHART-10: annotations
  it('draws a vertical annotation line with its label', () => {
    const el = build({
      data: [1, 2, 3, 4, 5],
      annotations: [{ index: 2, label: 'alarm', status: 'critical' }],
    });
    const line = el.querySelector('.strct-chart__ann');
    expect(line).toBeTruthy();
    expect(line?.getAttribute('stroke')).toBe('var(--critical)');
    expect(el.querySelector('.strct-chart__ann-label')?.textContent).toContain('alarm');
  });

  // FR-CHART-11: min–max band
  it('fills a band between lower and upper bounds', () => {
    const el = build({
      series: [{ data: [5, 6, 5], lower: [3, 4, 3], upper: [8, 9, 8], label: 'cpu' }],
    });
    const band = el.querySelector('.strct-chart__band');
    expect(band).toBeTruthy();
    expect(band?.getAttribute('d')).toContain('Z');
    // no bounds → no band
    const plain = build({ series: [{ data: [5, 6, 5], label: 'cpu' }] });
    expect(plain.querySelector('.strct-chart__band')).toBeNull();
  });

  // FR-CHART-12 (+ zoom): brush selection
  it('brush drag emits the selected range; zoom narrows the window and reset clears it', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [1, 2, 3, 4, 5, 6, 7, 8]);
    fixture.componentRef.setInput('labels', ['0', '1', '2', '3', '4', '5', '6', '7']);
    fixture.componentRef.setInput('zoom', true);
    fixture.detectChanges();
    const emitted: ([number, number] | null)[] = [];
    fixture.componentInstance.brushChange.subscribe((r) => emitted.push(r));
    // Simulate the drag the pointer handlers would produce.
    const cmp = fixture.componentInstance as unknown as {
      brushDrag: { set(v: { a: number; b: number } | null): void };
      onUp(): void;
    };
    cmp.brushDrag.set({ a: 2, b: 5 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.strct-chart__brush')).toBeTruthy();
    cmp.onUp();
    fixture.detectChanges();
    expect(emitted).toEqual([[2, 5]]);
    // zoomed: only the selected window's labels remain, reset chip appears
    const el = fixture.nativeElement as HTMLElement;
    const shown = [...el.querySelectorAll('.strct-chart__labels span')].map((s) => s.textContent);
    expect(shown).toEqual(['2', '3', '4', '5']);
    const reset = el.querySelector('.strct-chart__reset') as HTMLButtonElement;
    expect(reset).toBeTruthy();
    reset.click();
    fixture.detectChanges();
    expect(emitted).toEqual([[2, 5], null]);
    expect(el.querySelectorAll('.strct-chart__labels span').length).toBe(8);
  });

  // v1.2: stacked series
  it('stacked series draw cumulative lines with solid stack bands', () => {
    const el = build({
      series: [
        { data: [10, 10, 10], label: 'A' },
        { data: [5, 5, 5], label: 'B' },
      ],
      stacked: true,
      curve: 'linear',
      max: 20,
      height: 120,
    });
    const bands = el.querySelectorAll('.strct-chart__band--stack');
    expect(bands.length).toBe(2);
    const lines = el.querySelectorAll('.strct-chart__line');
    // B rides on A: its line sits at 15 of 20 → strictly above A's 10 of 20
    const yOfPath = (d: string) => parseFloat(d.slice(1).split(',')[1]);
    const yA = yOfPath(lines[0].getAttribute('d')!);
    const yB = yOfPath(lines[1].getAttribute('d')!);
    expect(yB).toBeLessThan(yA); // smaller y = higher on screen
  });

  // v1.2: time axis
  it('times maps x positions to real timestamps (uneven spacing)', () => {
    const el = build({
      data: [1, 2, 3],
      times: [0, 1000, 4000], // second gap is 3× the first
      curve: 'linear',
    });
    const d = el.querySelector('.strct-chart__line')!.getAttribute('d')!;
    const xs = [...d.matchAll(/[ML]([\d.]+),/g)].map((m) => parseFloat(m[1]));
    const gap1 = xs[1] - xs[0];
    const gap2 = xs[2] - xs[1];
    expect(gap2 / gap1).toBeCloseTo(3, 1);
  });

  // v1.2: log scale
  it('scale="log" spaces decades equally and renders decade ticks', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [1, 10, 100]);
    fixture.componentRef.setInput('scale', 'log');
    fixture.componentRef.setInput('yAxis', true);
    fixture.componentRef.setInput('max', 100);
    fixture.componentRef.setInput('min', 1);
    fixture.componentRef.setInput('curve', 'linear');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const d = el.querySelector('.strct-chart__line')!.getAttribute('d')!;
    const ys = [...d.matchAll(/[ML][\d.]+,([\d.]+)/g)].map((m) => parseFloat(m[1]));
    // 1 → 10 → 100 are equidistant on a log axis
    expect(ys[0] - ys[1]).toBeCloseTo(ys[1] - ys[2], 0);
    const ticks = [...el.querySelectorAll('.strct-chart__ytick')].map((t) => t.textContent?.trim());
    expect(ticks).toContain('1');
    expect(ticks).toContain('10');
    expect(ticks).toContain('100');
  });

  // FR-CHART-13: export
  // FR-CHART-15: categorical palette slots
  it('series can opt into categorical slots; statuses stay unchanged', () => {
    const el = build({
      series: [
        { data: [1, 2], label: 'node-a', color: 'chart-1' },
        { data: [2, 1], label: 'node-b', color: 'chart-5' },
        { data: [3, 2], label: 'alarmed', status: 'critical' },
      ],
      legend: true,
    });
    const lines = el.querySelectorAll('.strct-chart__line');
    expect(lines[0].getAttribute('stroke')).toBe('var(--chart-1)');
    expect(lines[1].getAttribute('stroke')).toBe('var(--chart-5)');
    expect(lines[2].getAttribute('stroke')).toBe('var(--critical)'); // semantic untouched
  });

  // FR-CHART-14: tooltip edge clamp / flip
  it('flips the tooltip at the edges so first/last values are never clipped', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [10, 20, 30, 40, 50]);
    fixture.componentRef.setInput('labels', ['a', 'b', 'c', 'd', 'e']);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const tip = () => el.querySelector('.strct-chart__tip') as HTMLElement;
    const set = (i: number) => {
      fixture.componentRef.setInput('activeIndex', i);
      fixture.detectChanges();
    };
    set(0); // first point → left-aligned, vertical lift preserved
    expect(tip().style.transform).toBe('translate(8px, calc(-100% - 10px))');
    set(4); // last point → right-aligned
    expect(tip().style.transform).toBe('translate(calc(-100% - 8px), calc(-100% - 10px))');
    set(2); // mid-chart → unchanged (centered)
    expect(tip().style.transform).toBe('translate(-50%, calc(-100% - 10px))');
  });

  it('edge-flips the multi and gap tips too (horizontal only)', () => {
    const multi = TestBed.createComponent(StrctChart);
    multi.componentRef.setInput('series', [{ data: [1, 2, 3, 4, 5], label: 'A' }]);
    multi.componentRef.setInput('activeIndex', 0);
    multi.detectChanges();
    const mtip = multi.nativeElement.querySelector('.strct-chart__tip--multi') as HTMLElement;
    expect(mtip.style.transform).toBe('translate(8px, 0)');

    const gap = TestBed.createComponent(StrctChart);
    gap.componentRef.setInput('data', [null, 10, 20, 30, 40]);
    gap.componentRef.setInput('activeIndex', 0);
    gap.detectChanges();
    const gtip = gap.nativeElement.querySelector('.strct-chart__tip--gap') as HTMLElement;
    expect(gtip.style.transform).toBe('translate(8px, 0)');
  });

  it('toSVG returns a standalone SVG string with resolved presentation', () => {
    const fixture = TestBed.createComponent(StrctChart);
    fixture.componentRef.setInput('data', [1, 2, 3]);
    fixture.componentRef.setInput('labels', ['a', 'b', 'c']);
    fixture.detectChanges();
    const s = fixture.componentInstance.toSVG();
    expect(s).toContain('<svg');
    expect(s).toContain('xmlns');
    expect(s).not.toContain('class=');
  });
});

/**
 * BUG-90-06. The crosshair is placed by `hoverX`, which used `xOf` — the
 * line's own spread, from the plot's left edge to its right. A bar chart's
 * columns sit at band centres, half a slot in from each edge, which is why
 * `labelX` already picks `bandOf`. So the crosshair from `activeIndex`, or
 * from the arrow keys, landed half a slot left of the first column and half a
 * slot right of the last, and was on target only in the middle.
 */
describe('StrctChart — the crosshair on a bar chart', () => {
  const centres = (el: HTMLElement): number[] =>
    [...el.querySelectorAll('.strct-chart__bar')].map(
      (b) => parseFloat(b.getAttribute('x')!) + parseFloat(b.getAttribute('width')!) / 2,
    );

  it('stands on the column at every index, the ends included', () => {
    const data = [12, 40, 23, 35, 18, 44, 27, 31, 20, 38, 25, 42];
    const drift: number[] = [];
    for (let i = 0; i < data.length; i++) {
      const el = build({
        type: 'bar',
        data,
        labels: data.map((_, k) => `c${k}`),
        width: 880,
        min: 0,
        max: 50,
        activeIndex: i,
      });
      // On a bar chart the hover mark is the slot-wide lift (FR-90-02); it is
      // placed by the same `hoverX` the hairline used, so this still measures
      // the placement BUG-90-06 was about.
      const band = el.querySelector('.strct-chart__lift')!;
      const x = parseFloat(band.getAttribute('x')!) + parseFloat(band.getAttribute('width')!) / 2;
      drift.push(Math.abs(x - centres(el)[i]));
    }
    // Every index, not just the middle one — a single index cannot tell a
    // placement from a constant that happens to line up.
    expect(Math.max(...drift)).toBeLessThan(0.5);
  });

  it('anchors the tooltip on the column too', () => {
    const el = build({
      type: 'bar',
      data: [12, 40, 23],
      labels: ['a', 'b', 'c'],
      width: 880,
      min: 0,
      max: 50,
      activeIndex: 0,
    });
    const tip = el.querySelector<HTMLElement>('.strct-chart__tip')!;
    expect(Math.abs(parseFloat(tip.style.left) - centres(el)[0])).toBeLessThan(0.5);
  });
});

/**
 * FR-90-05. The automatic y domain was computed from the visible values
 * alone, so a threshold above the tallest column was drawn outside the plot.
 * On a capacity card that is the usual case, not the edge one: the stranded VM
 * is *larger* than any member's free memory, which is exactly why it is
 * stranded — and that comparison is the whole picture.
 */
describe('StrctChart — a threshold stays in the picture', () => {
  const yOfThreshold = (el: HTMLElement): number =>
    parseFloat(el.querySelector('.strct-chart__threshold')!.getAttribute('y1')!);
  const topOfPlot = (el: HTMLElement): number =>
    Math.min(
      ...[...el.querySelectorAll('.strct-chart__grid')].map((g) =>
        parseFloat(g.getAttribute('y1')!),
      ),
    );
  const capacity = {
    type: 'bar',
    data: [42, 38, 31],
    labels: ['a', 'b', 'c'],
    width: 880,
    height: 240,
    thresholds: [{ value: 64, label: '64 GB', status: 'critical' }],
  };

  it('includes threshold values in the automatic domain, so the gap is visible', () => {
    const el = build(capacity);
    const y = yOfThreshold(el);
    const barTops = [...el.querySelectorAll('.strct-chart__bar')].map((b) =>
      parseFloat(b.getAttribute('y')!),
    );

    // Above every column — 64 is above every value — and standing clear of the
    // plot's top edge rather than pinned to it, which is what says "64, and
    // the roomiest member has 42".
    expect(y).toBeLessThan(Math.min(...barTops));
    expect(y).toBeGreaterThan(topOfPlot(el));
    // The arithmetic the picture rests on: 42 of a 64-and-a-tenth-headroom
    // scale leaves the tallest column around a third of the plot below the
    // line. Left out of the domain, yOf clamped the line to the top edge and
    // the tallest column sat flush against it.
    const plotH = 240 - 14 - topOfPlot(el) + topOfPlot(el);
    expect(Math.min(...barTops) - y).toBeGreaterThan(plotH * 0.2);
  });

  it('lets an explicit max win — the line pins to the top edge, as asked', () => {
    const open = yOfThreshold(build(capacity));
    const capped = yOfThreshold(build({ ...capacity, max: 50 }));

    // An app that states its own scale gets it: 64 is off the top of 0–50, so
    // the line clamps to the plot's edge instead of stretching the scale.
    expect(capped).toBe(topOfPlot(build({ ...capacity, max: 50 })));
    expect(capped).toBeLessThan(open);
  });

  it('keeps two close labels apart while the lines stay on their values', () => {
    // The card's own case: two stranded VMs whose sizes are 2 GB apart. The
    // labels are the VM names, which is how a reader knows which VM is
    // stranded, so a label drawn over another is a label lost.
    const el = build({
      ...capacity,
      thresholds: [
        { value: 64, label: 'sql-prd-01', status: 'critical' },
        { value: 62, label: 'erp-app-01', status: 'critical' },
      ],
    });
    const lineY = [...el.querySelectorAll('.strct-chart__threshold')].map((l) =>
      parseFloat(l.getAttribute('y1')!),
    );
    const labelY = [...el.querySelectorAll<HTMLElement>('.strct-chart__thr')].map((d) =>
      parseFloat(d.style.top),
    );

    // 64 and 62 of a ~70 scale: the lines are a handful of pixels apart, which
    // is the point — they must not be moved to make room for text.
    expect(Math.abs(lineY[0] - lineY[1])).toBeLessThan(THR_LABEL_H_SPEC);
    // The labels are.
    expect(labelY).toHaveLength(2);
    expect(Math.abs(labelY[0] - labelY[1])).toBeGreaterThanOrEqual(THR_LABEL_H_SPEC);
    // And the higher value keeps the higher label: nudging goes down the list,
    // so the order still reads.
    expect(labelY[0]).toBeLessThan(labelY[1]);
  });

  it('keeps a nudged label inside the plot', () => {
    // Four labels at the very bottom: nudging down would run them out of the
    // box, so the run is pushed back up instead.
    const el = build({
      ...capacity,
      data: [2, 3, 1],
      thresholds: [0.1, 0.2, 0.3, 0.4].map((v, i) => ({ value: v, label: `t${i}` })),
    });
    const labelY = [...el.querySelectorAll<HTMLElement>('.strct-chart__thr')].map((d) =>
      parseFloat(d.style.top),
    );
    // The plot's floor read off the drawing itself, not a padding constant.
    const floor = Math.max(
      ...[...el.querySelectorAll('.strct-chart__bar')].map(
        (b) => parseFloat(b.getAttribute('y')!) + parseFloat(b.getAttribute('height')!),
      ),
    );
    expect(labelY).toHaveLength(4);
    expect(Math.max(...labelY)).toBeLessThanOrEqual(floor);
  });

  it('leaves a chart with no thresholds on the domain it always had', () => {
    const withNone = build({ ...capacity, thresholds: [] });
    const bars = [...withNone.querySelectorAll('.strct-chart__bar')].map((b) =>
      parseFloat(b.getAttribute('y')!),
    );
    // 42 against a 42×1.1 ceiling: the tallest column still reaches ~91% of
    // the plot, so adding thresholds to the domain changed nothing for the
    // charts that have none.
    const top = topOfPlot(withNone);
    const floor = 240 - 14;
    expect((floor - Math.min(...bars)) / (floor - top)).toBeGreaterThan(0.85);
  });
});

/**
 * FR-90-04. A capacity picture needs a colour that means "context, not news"
 * — what is left free beside what arrives — and a way to let the members that
 * take nothing step back without being removed from the answer.
 */
describe('StrctChart — a neutral role and categories that step back', () => {
  const bars = (el: HTMLElement) => [...el.querySelectorAll('.strct-chart__bar')];

  it('resolves the neutral role to its theme token, not to a status colour', () => {
    const el = build({ type: 'bar', data: [3, 2], labels: ['a', 'b'], status: 'neutral' });
    expect(bars(el)[0].getAttribute('fill')).toBe('var(--chart-neutral)');
  });

  it('offers neutral to a threshold as well as to a series', () => {
    const el = build({
      type: 'bar',
      data: [3, 2],
      labels: ['a', 'b'],
      thresholds: [{ value: 4, label: 'quiet', status: 'neutral' }],
    });
    expect(el.querySelector('.strct-chart__threshold')!.getAttribute('stroke')).toBe(
      'var(--chart-neutral)',
    );
  });

  it('mutes a category by mixing with the plot surface, not by going transparent', () => {
    const el = build({
      type: 'bar',
      data: [3, 2, 4],
      labels: ['a', 'b', 'c'],
      status: 'success',
      emphasis: ['normal', 'muted', 'normal'],
    });
    const [a, b, c] = bars(el);
    expect(a.getAttribute('fill')).toBe('var(--success)');
    expect(c.getAttribute('fill')).toBe('var(--success)');
    // A real colour mixed against the surface — an alpha fill would show
    // whatever is behind it, which differs by theme and under a hover band.
    expect(b.getAttribute('fill')).toBe('color-mix(in oklab, var(--success) 45%, var(--bg-1))');
    expect(b.getAttribute('fill-opacity')).toBeNull();
    expect(b.getAttribute('opacity')).toBeNull();
  });

  it('keeps a muted column readable by its edge, which the fill cannot do', () => {
    // Measured: at 45% the fill reads 1.60–2.45:1 against --bg-1 on the six
    // schemes, under WCAG's 3:1 for a graphical object — and no mix share
    // fixes that, because reducing contrast is what muting is. The edge keeps
    // its own undimmed colour so the shape stays discernible.
    const el = build({
      type: 'bar',
      data: [3, 2],
      labels: ['a', 'b'],
      status: 'success',
      emphasis: ['normal', 'muted'],
    });
    const [a, b] = bars(el);
    expect(a.getAttribute('stroke')).toBeNull();
    expect(b.getAttribute('stroke')).toBe('var(--success)');
    expect(b.getAttribute('stroke-width')).toBe('1');
  });

  it('treats a short or missing emphasis list as all normal', () => {
    const el = build({
      type: 'bar',
      data: [3, 2, 4],
      labels: ['a', 'b', 'c'],
      status: 'success',
      emphasis: ['muted'],
    });
    const fills = bars(el).map((b) => b.getAttribute('fill'));
    expect(fills[0]).toContain('color-mix');
    expect(fills[1]).toBe('var(--success)');
    expect(fills[2]).toBe('var(--success)');
  });
});

/**
 * FR-90-01. Bars were drawn only for a single series, so `type="bar"` with
 * `series` fell through to lines and a capacity card could not show what
 * arrives on top of what is left free.
 */
describe('StrctChart — stacked bars', () => {
  const capacity = {
    type: 'bar',
    stacked: true,
    labels: ['hv-1', 'hv-2', 'hv-3'],
    width: 880,
    height: 240,
    min: 0,
    max: 100,
    series: [
      { data: [40, 20, null], label: 'arriving', color: 'success' },
      { data: [20, 30, null], label: 'left free', color: 'neutral' },
    ],
  };
  const segs = (el: HTMLElement) =>
    [...el.querySelectorAll('.strct-chart__bar--seg')].map((r) => ({
      x: parseFloat(r.getAttribute('x')!),
      y: parseFloat(r.getAttribute('y')!),
      w: parseFloat(r.getAttribute('width')!),
      h: parseFloat(r.getAttribute('height')!),
      fill: r.getAttribute('fill'),
    }));

  it('draws one segment per series per category, bottom-up in series order', () => {
    const el = segs(build(capacity));
    // Two categories have data, two series each; the all-null third draws
    // nothing but keeps its slot (its label is still rendered below).
    expect(el).toHaveLength(4);

    const col1 = el.filter((s) => Math.abs(s.x - el[0].x) < 0.5);
    expect(col1).toHaveLength(2);
    // Series order is bottom-up: 'arriving' sits under 'left free', so the
    // first series' rect is the lower one (larger y).
    expect(col1[0].y).toBeGreaterThan(col1[1].y);
    expect(col1[0].fill).toBe('var(--success)');
    expect(col1[1].fill).toBe('var(--chart-neutral)');
  });

  it('builds the column from the sum, so a stack of 40+20 is twice a stack of 20+10', () => {
    const el = segs(
      build({
        ...capacity,
        series: [
          { data: [40, 20], label: 'a', color: 'success' },
          { data: [20, 10], label: 'b', color: 'neutral' },
        ],
      }),
    );
    const colH = (x: number) =>
      el.filter((s) => Math.abs(s.x - x) < 0.5).reduce((t, s) => t + s.h, 0);
    const xs = [...new Set(el.map((s) => s.x))].sort((a, b) => a - b);
    // 60 against 30 on a 0–100 scale. The hairline gaps between segments come
    // out of the total, so this is a ratio with a pixel of slack, not an
    // identity.
    expect(colH(xs[0]) / colH(xs[1])).toBeGreaterThan(1.9);
    expect(colH(xs[0]) / colH(xs[1])).toBeLessThan(2.1);
  });

  it('closes the stack over a null rather than crediting it as zero', () => {
    const el = segs(
      build({
        ...capacity,
        series: [
          { data: [40, 40], label: 'a', color: 'success' },
          { data: [null, 20], label: 'b', color: 'neutral' },
        ],
      }),
    );
    const xs = [...new Set(el.map((s) => s.x))].sort((a, b) => a - b);
    const col1 = el.filter((s) => Math.abs(s.x - xs[0]) < 0.5);
    const col2 = el.filter((s) => Math.abs(s.x - xs[1]) < 0.5);
    // One segment where the second series reported nothing, two where it did.
    expect(col1).toHaveLength(1);
    expect(col2).toHaveLength(2);
    // And the one that reported is the same height in both columns: a null is
    // not a zero segment pushed under it.
    expect(Math.abs(col1[0].h - col2[0].h)).toBeLessThan(1.5);
  });

  it('keeps a slot for a category whose every segment is null', () => {
    const el = build(capacity);
    // Three labels, three bands, four rects.
    expect([...el.querySelectorAll('.strct-chart__labels span')]).toHaveLength(3);
    expect(segs(el)).toHaveLength(4);
  });

  it('leaves a hairline of plot surface between segments', () => {
    const el = segs(build(capacity));
    const col1 = el.filter((s) => Math.abs(s.x - el[0].x) < 0.5);
    const upperBottom = col1[1].y + col1[1].h;
    // The lower segment's top edge sits below the upper segment's bottom edge:
    // colour alone cannot say where one ends, measured at 1.56–2.00:1 for
    // neutral against success.
    expect(col1[0].y - upperBottom).toBeGreaterThan(0);
    expect(col1[0].y - upperBottom).toBeLessThanOrEqual(1.01);
  });

  it('puts the stack on the band centre, like the labels', () => {
    const el = build(capacity);
    const xs = [...new Set(segs(el).map((s) => s.x))].sort((a, b) => a - b);
    const w = parseFloat(el.querySelector('.strct-chart__bar--seg')!.getAttribute('width')!);
    const labels = [...el.querySelectorAll<HTMLElement>('.strct-chart__labels span')].map((s) =>
      parseFloat(s.style.left),
    );
    expect(Math.abs(xs[0] + w / 2 - labels[0])).toBeLessThan(0.5);
  });

  /**
   * The slot was divided out of `data()`, which a stacked chart never fills —
   * so the plot was divided by nothing and one slot was as wide as the whole
   * plot, putting every column after the first off the canvas. The browser
   * gate found it at 64 columns; this measures it at 3 and at 64. The canvas
   * is read off the drawing rather than assumed, since the chart measures its
   * own element and falls back to its own width before it is laid out.
   */
  it('keeps every column inside the canvas, however many categories there are', () => {
    for (const n of [3, 64]) {
      const el = build({
        ...capacity,
        labels: Array.from({ length: n }, (_, i) => `hv-${i + 1}`),
        series: [
          { data: Array.from({ length: n }, () => 40), label: 'arriving', color: 'success' },
          { data: Array.from({ length: n }, () => 20), label: 'left free', color: 'neutral' },
        ],
      });
      const canvas = parseFloat(el.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[2]);
      const drawn = segs(el);
      expect(drawn).toHaveLength(n * 2);
      for (const seg of drawn) {
        expect(seg.x).toBeGreaterThanOrEqual(0);
        expect(seg.x + seg.w).toBeLessThanOrEqual(canvas);
      }

      // One x per category, evenly spaced, and the n slots together fill the
      // plot — so the columns spread across it instead of piling at its edge.
      // Exact values, not rounded ones: two segments of one category carry the
      // same x, so the set is the category count, and 64 steps multiply any
      // rounding by 64.
      const xs = [...new Set(drawn.map((seg) => seg.x))].sort((p, q) => p - q);
      expect(xs).toHaveLength(n);
      const step = xs[1] - xs[0];
      for (let i = 1; i < n; i++) expect(xs[i] - xs[i - 1]).toBeCloseTo(step, 2);
      expect(step * n).toBeCloseTo(canvas - 16, 1);
    }
  });

  it('still falls through to lines for a multi-series bar chart that is not stacked', () => {
    // Grouped bars are out of scope, so this keeps the behaviour it had.
    const el = build({ ...capacity, stacked: false });
    expect(el.querySelectorAll('.strct-chart__bar--seg')).toHaveLength(0);
    expect(el.querySelectorAll('.strct-chart__line').length).toBeGreaterThan(0);
  });
});

/**
 * FR-90-02. Pointer hover was switched off for single-series bars while the
 * keyboard handler had no such exception, so the two behaved differently on
 * the same chart — and neither could reach a stacked column, which did not
 * exist yet.
 */
describe('StrctChart — bars answer the pointer and the keyboard', () => {
  const stack = {
    type: 'bar',
    stacked: true,
    labels: ['hv-1', 'hv-2', 'hv-3'],
    width: 880,
    height: 240,
    min: 0,
    max: 100,
    series: [
      { data: [40, 20, 10], label: 'arriving', color: 'success' },
      { data: [20, 30, 50], label: 'left free', color: 'neutral' },
    ],
  };
  const lift = (el: HTMLElement) => el.querySelector('.strct-chart__lift');
  const key = (fixture: ComponentFixture<StrctChart>, k: string) => {
    fixture.nativeElement
      .querySelector('svg')
      .dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    fixture.detectChanges();
  };

  it('lifts the whole slot, not a hairline — a 6px column needs a wider target', () => {
    const el = build({ ...stack, activeIndex: 1 });
    const band = lift(el)!;
    expect(band).toBeTruthy();
    // No hairline on a band chart: it says nothing about which band.
    expect(el.querySelector('.strct-chart__cross')).toBeNull();

    const segW = parseFloat(el.querySelector('.strct-chart__bar--seg')!.getAttribute('width')!);
    const bandW = parseFloat(band.getAttribute('width')!);
    // The column is 60% of its slot, so the lift is wider than the column.
    expect(bandW).toBeGreaterThan(segW);
    expect(Math.abs(bandW * 0.6 - segW)).toBeLessThan(0.5);
    // Full height of the plot, so a short column is as easy to point at.
    expect(parseFloat(band.getAttribute('height')!)).toBeGreaterThan(200);
  });

  it('centres the lift on the column it lifts', () => {
    const el = build({ ...stack, activeIndex: 2 });
    const band = lift(el)!;
    const bandMid =
      parseFloat(band.getAttribute('x')!) + parseFloat(band.getAttribute('width')!) / 2;
    const segs = [...el.querySelectorAll('.strct-chart__bar--seg')].map(
      (r) => parseFloat(r.getAttribute('x')!) + parseFloat(r.getAttribute('width')!) / 2,
    );
    expect(Math.min(...segs.map((x) => Math.abs(x - bandMid)))).toBeLessThan(0.5);
  });

  it('moves with the arrow keys and reports the index, as a line chart does', () => {
    const fixture = TestBed.createComponent(StrctChart);
    for (const [k, v] of Object.entries(stack)) fixture.componentRef.setInput(k, v);
    const seen: (number | null)[] = [];
    fixture.componentInstance.hoverIndex.subscribe((i) => seen.push(i));
    fixture.detectChanges();

    key(fixture, 'ArrowRight');
    const first = lift(fixture.nativeElement)!.getAttribute('x');
    key(fixture, 'ArrowRight');
    const second = lift(fixture.nativeElement)!.getAttribute('x');

    expect(seen).toEqual([0, 1]);
    expect(first).not.toBe(second);

    key(fixture, 'End');
    expect(seen.at(-1)).toBe(2);
    key(fixture, 'Home');
    expect(seen.at(-1)).toBe(0);
    key(fixture, 'Escape');
    expect(seen.at(-1)).toBeNull();
    expect(lift(fixture.nativeElement)).toBeNull();
  });

  it('names the segments top-down and then the total', () => {
    const el = build({ ...stack, activeIndex: 0 });
    const rows = [...el.querySelectorAll('.strct-chart__tip-row')].map((r) => ({
      label: r.querySelector('.strct-chart__tip-rl')?.textContent?.trim(),
      value: r.querySelector('.strct-chart__tip-rv')?.textContent?.trim(),
      total: r.classList.contains('strct-chart__tip-row--total'),
    }));
    // Read the way the column is drawn: 'left free' is the segment on top.
    expect(rows.map((r) => r.label)).toEqual(['left free', 'arriving', 'Total']);
    expect(rows.map((r) => r.value)).toEqual(['20', '40', '60']);
    expect(rows.at(-1)!.total).toBe(true);
    // And the category it belongs to.
    expect(el.querySelector('.strct-chart__tip-l')!.textContent!.trim()).toBe('hv-1');
  });

  it('says nothing about a total for a column with no readings at all', () => {
    const el = build({
      ...stack,
      series: [
        { data: [40, null], label: 'arriving', color: 'success' },
        { data: [20, null], label: 'left free', color: 'neutral' },
      ],
      activeIndex: 1,
    });
    // 0 would be a measurement nobody made.
    expect(el.querySelector('.strct-chart__tip-row--total')).toBeNull();
  });

  it('lifts a muted column too — stepping back is not stepping out', () => {
    const el = build({
      type: 'bar',
      data: [40, 20, 10],
      labels: ['a', 'b', 'c'],
      width: 880,
      emphasis: ['normal', 'muted', 'normal'],
      activeIndex: 1,
    });
    expect(lift(el)).toBeTruthy();
    const muted = [...el.querySelectorAll('.strct-chart__bar')][1];
    expect(muted.getAttribute('fill')).toContain('color-mix');
  });
});

describe('StrctChart — the lift is behind the column', () => {
  it('paints before the columns, so an opaque surface cannot cover them', () => {
    const el = build({
      type: 'bar',
      data: [40, 20, 10],
      labels: ['a', 'b', 'c'],
      width: 880,
      activeIndex: 1,
    });
    // SVG paints in document order. A lift drawn after the bars would hide the
    // bar it is lifting, which is the opposite of lifting it.
    const marks = [...el.querySelectorAll('.strct-chart__lift, .strct-chart__bar')].map((n) =>
      n.classList.contains('strct-chart__lift') ? 'lift' : 'bar',
    );
    expect(marks[0]).toBe('lift');
    expect(marks.slice(1).every((m) => m === 'bar')).toBe(true);
  });
});

/**
 * FR-90-03. There was no way to choose a column: the only outputs were
 * `hoverIndex` and `brushChange`, and a brush selects a range of time, not a
 * category. A capacity card needs the chart and the grid under it to point at
 * the same member.
 */
describe('StrctChart — picking a column', () => {
  const stack = {
    type: 'bar',
    stacked: true,
    selectable: true,
    labels: ['hv-1', 'hv-2', 'hv-3'],
    width: 880,
    height: 240,
    min: 0,
    max: 100,
    series: [
      { data: [40, 20, 10], label: 'arriving', color: 'success' },
      { data: [20, 30, 50], label: 'left free', color: 'neutral' },
    ],
  };
  const ring = (el: HTMLElement) => el.querySelector('.strct-chart__ring');
  const mk = (extra: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(StrctChart);
    for (const [k, v] of Object.entries({ ...stack, ...extra }))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return fixture;
  };
  const key = (fixture: ComponentFixture<StrctChart>, k: string) => {
    fixture.nativeElement
      .querySelector('svg')
      .dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    fixture.detectChanges();
  };

  it('draws a ring around the whole stack, with an offset, and no fill', () => {
    const el = mk({ selectedIndex: 0 }).nativeElement as HTMLElement;
    const r = ring(el)!;
    expect(r.getAttribute('fill')).toBeNull();

    const segs = [...el.querySelectorAll('.strct-chart__bar--seg')]
      .map((n) => ({
        x: parseFloat(n.getAttribute('x')!),
        y: parseFloat(n.getAttribute('y')!),
        w: parseFloat(n.getAttribute('width')!),
        h: parseFloat(n.getAttribute('height')!),
      }))
      .filter((n) => Math.abs(n.x - parseFloat(r.getAttribute('x')!) - 2) < 0.6);
    expect(segs.length).toBe(2);

    // Encloses both segments, standing 2px off each edge.
    const top = Math.min(...segs.map((p) => p.y));
    const bottom = Math.max(...segs.map((p) => p.y + p.h));
    expect(parseFloat(r.getAttribute('y')!)).toBeCloseTo(top - 2, 1);
    expect(parseFloat(r.getAttribute('height')!)).toBeCloseTo(bottom - top + 4, 1);
    expect(parseFloat(r.getAttribute('width')!)).toBeCloseTo(segs[0].w + 4, 1);
    // The segments keep their own colours while it is selected.
    const fills = [...el.querySelectorAll('.strct-chart__bar--seg')]
      .slice(0, 2)
      .map((n) => n.getAttribute('fill'));
    expect(fills).toEqual(['var(--success)', 'var(--chart-neutral)']);
  });

  it('picks with Enter and Space, and the same column again clears it', () => {
    const fixture = mk();
    const seen: (number | null)[] = [];
    fixture.componentInstance.selectedIndex.subscribe((i) => seen.push(i));

    key(fixture, 'ArrowRight'); // hover column 0
    key(fixture, 'Enter');
    expect(seen).toEqual([0]);
    expect(ring(fixture.nativeElement)).toBeTruthy();

    key(fixture, 'Enter'); // the same column again
    expect(seen).toEqual([0, null]);
    expect(ring(fixture.nativeElement)).toBeNull();

    key(fixture, ' ');
    expect(seen).toEqual([0, null, 0]);
  });

  it('clears the choice with Escape before it clears the hover', () => {
    const fixture = mk();
    key(fixture, 'ArrowRight');
    key(fixture, 'Enter');
    expect(ring(fixture.nativeElement)).toBeTruthy();

    key(fixture, 'Escape');
    expect(ring(fixture.nativeElement)).toBeNull();
    // The hover survives the first Escape — the choice is the more deliberate
    // of the two, so it goes first.
    expect(fixture.nativeElement.querySelector('.strct-chart__lift')).toBeTruthy();
    key(fixture, 'Escape');
    expect(fixture.nativeElement.querySelector('.strct-chart__lift')).toBeNull();
  });

  it('draws the ring from the input without emitting, so a grid can drive it', () => {
    const fixture = mk();
    const seen: (number | null)[] = [];
    fixture.componentInstance.selectedIndex.subscribe((i) => seen.push(i));

    fixture.componentRef.setInput('selectedIndex', 2);
    fixture.detectChanges();

    expect(ring(fixture.nativeElement)).toBeTruthy();
    // Nothing emitted: this is how the chart and a datagrid point at the same
    // row without chasing each other.
    expect(seen).toEqual([]);
  });

  it('ignores the gesture when selectable is off', () => {
    const fixture = mk({ selectable: false });
    const seen: (number | null)[] = [];
    fixture.componentInstance.selectedIndex.subscribe((i) => seen.push(i));
    key(fixture, 'ArrowRight');
    key(fixture, 'Enter');
    expect(seen).toEqual([]);
    expect(ring(fixture.nativeElement)).toBeNull();
  });

  it('keeps the chosen and hovered labels through xTicks thinning', () => {
    const labels = Array.from({ length: 24 }, (_, i) => `hv-${i + 1}`);
    const fixture = mk({
      labels,
      series: [
        { data: labels.map((_, i) => i + 1), label: 'arriving', color: 'success' },
        { data: labels.map(() => 5), label: 'left free', color: 'neutral' },
      ],
      xTicks: 4,
      selectedIndex: 17,
    });
    key(fixture, 'End'); // hover the last column
    const shown = [...fixture.nativeElement.querySelectorAll('.strct-chart__labels span')].map(
      (s: HTMLElement) => s.textContent!.trim(),
    );
    // Four ticks plus the two the reader is working with.
    expect(shown).toContain('hv-18');
    expect(shown).toContain('hv-24');
    expect(shown.length).toBeLessThanOrEqual(6);
  });

  it('announces the column, its segments and that it is chosen', () => {
    const fixture = mk({ selectedIndex: 0 });
    key(fixture, 'ArrowRight');
    const live = fixture.nativeElement.querySelector('.strct-chart__live');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent!.trim()).toBe('hv-1, arriving 40, left free 20, selected');
  });

  it('says nothing about a ring for a column that drew nothing', () => {
    const fixture = mk({
      series: [
        { data: [40, null], label: 'arriving', color: 'success' },
        { data: [20, null], label: 'left free', color: 'neutral' },
      ],
      selectedIndex: 1,
    });
    // A ring around an empty slot would claim a member the picture never drew.
    expect(ring(fixture.nativeElement)).toBeNull();
  });
});
