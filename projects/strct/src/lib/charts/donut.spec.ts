import { TestBed } from '@angular/core/testing';
import { StrctDonut } from './donut';

function build(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(StrctDonut);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return fixture;
}

const SEGS = [
  { value: 36, label: 'Running' },
  { value: 8, label: 'Stopped' },
  { value: 4, label: 'Error' },
];

describe('StrctDonut', () => {
  it('applies the base host class', () => {
    const el = build({ segments: [{ value: 1 }] }).nativeElement as HTMLElement;
    expect(el.classList).toContain('strct-donut');
  });

  it('renders one arc per segment', () => {
    const el = build({ segments: SEGS }).nativeElement as HTMLElement;
    expect(el.querySelectorAll('.strct-donut__arc').length).toBe(3);
  });

  it('renders the legend with label, value and percent when enabled', () => {
    const el = build({ segments: SEGS, legend: true }).nativeElement as HTMLElement;
    const rows = el.querySelectorAll('.strct-donut__leg');
    expect(rows.length).toBe(3);
    expect(rows[0].querySelector('.strct-donut__leg-label')?.textContent).toContain('Running');
    expect(rows[0].querySelector('.strct-donut__leg-val')?.textContent).toContain('36');
    // 36 / 48 = 75%
    expect(rows[0].querySelector('.strct-donut__leg-pct')?.textContent).toContain('75');
  });

  it('shows the center default until a slice is hovered, then the slice readout', () => {
    const fixture = build({ segments: SEGS, centerValue: 48, centerLabel: 'VMs' });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-donut__value')?.textContent).toContain('48');
    expect(el.querySelector('.strct-donut__label')?.textContent).toContain('VMs');

    (fixture.componentInstance as unknown as { enter(i: number): void }).enter(0);
    fixture.detectChanges();
    expect(el.querySelector('.strct-donut__value')?.textContent).toContain('36');
    expect(el.querySelector('.strct-donut__label')?.textContent).toContain('Running');
    expect(el.querySelector('.strct-donut__label')?.textContent).toContain('75%');
  });

  it('does not highlight on hover when interactive is false', () => {
    const fixture = build({ segments: SEGS, interactive: false, centerValue: 48 });
    (fixture.componentInstance as unknown as { enter(i: number): void }).enter(0);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-donut__value')?.textContent).toContain('48');
  });

  it('exposes a role="img" summary naming every slice', () => {
    const el = build({ segments: SEGS }).nativeElement as HTMLElement;
    const svg = el.querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    const label = svg.getAttribute('aria-label') ?? '';
    expect(label).toContain('Running 36 (75%)');
  });

  it('legend rows carry no fake interactive affordances (hover only)', () => {
    const fixture = build({ segments: SEGS, legend: true, centerValue: 48 });
    const el = fixture.nativeElement as HTMLElement;
    const row = el.querySelector('.strct-donut__leg') as HTMLElement;
    expect(row.hasAttribute('tabindex')).toBe(false);
    row.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(el.querySelector('.strct-donut__value')?.textContent).toContain('48');
  });

  // FR-48-23
  it('puts the legend under the ring on demand, and keeps a zero row muted', () => {
    const fixture = TestBed.createComponent(StrctDonut);
    fixture.componentRef.setInput('segments', [
      { label: 'Running', value: 12 },
      { label: 'Failed', value: 0 },
    ]);
    fixture.componentRef.setInput('legend', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).not.toContain('strct-donut--legend-below');
    let rows = el.querySelectorAll('.strct-donut__leg');
    expect(rows.length).toBe(2);
    expect(rows[1].classList).toContain('is-empty');

    fixture.componentRef.setInput('legendPosition', 'below');
    fixture.componentRef.setInput('keepEmpty', false);
    fixture.detectChanges();
    expect(el.classList).toContain('strct-donut--legend-below');
    rows = el.querySelectorAll('.strct-donut__leg');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Running');
  });
  // The first default slice was `--acc` — in sage ΔE 0.019 from --success, so
  // the biggest slice of every unconfigured ring looked like good news. It is
  // the no-verdict data role now, and not --chart-1 either: that slot is amber
  // in ember, which reads as a warning.
  it('colours its first default slice with no verdict at all', () => {
    const el = build({ segments: SEGS }).nativeElement as HTMLElement;
    const arcs = [...el.querySelectorAll('.strct-donut__arc')];
    const first = arcs[0].getAttribute('stroke');
    expect(first).toBe('var(--chart-neutral)');
    expect(first).not.toBe('var(--acc)');
    expect(first).not.toBe('var(--chart-1)');
    // The verdict slots stay where they were.
    expect(arcs[1].getAttribute('stroke')).toBe('var(--success)');
    expect(arcs[2].getAttribute('stroke')).toBe('var(--warning)');
  });

  it('still lets a segment name its own colour', () => {
    const el = build({ segments: [{ value: 1, color: 'var(--critical)' }] })
      .nativeElement as HTMLElement;
    expect(el.querySelector('.strct-donut__arc')!.getAttribute('stroke')).toBe('var(--critical)');
  });
});
