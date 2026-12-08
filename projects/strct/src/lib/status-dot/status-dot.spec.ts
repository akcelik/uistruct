import { TestBed } from '@angular/core/testing';
import { StrctStatusDot } from './status-dot';

function create(init?: (cmp: StrctStatusDot) => void) {
  const fixture = TestBed.createComponent(StrctStatusDot);
  if (init) init(fixture.componentInstance);
  fixture.detectChanges();
  return fixture;
}

describe('StrctStatusDot', () => {
  it('hides the coloured dot from a reader and says the status in words', () => {
    // The whole point of this component: the colour is decoration, and the
    // state is text. A reader that announced the dot and not the words would
    // be told a shape; one told both would hear it twice.
    const fixture = TestBed.createComponent(StrctStatusDot);
    fixture.componentRef.setInput('label', 'Degraded');
    fixture.detectChanges();
    const dot = fixture.nativeElement.querySelector('.strct-dot__dot') as HTMLElement;
    const words = fixture.nativeElement.querySelector('.strct-dot__sr') as HTMLElement;
    expect(dot.getAttribute('aria-hidden')).toBe('true');
    expect(words.getAttribute('aria-hidden')).toBeNull();
    expect(words.textContent?.trim()).toBe('Degraded');
  });

  it('applies the tone class for the status', () => {
    const fixture = create();
    fixture.componentRef.setInput('status', 'critical');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.classList.contains('strct-dot--critical')).toBe(true);
    expect(host.classList.contains('strct-dot--success')).toBe(false);
  });

  it('renders a per-status default as visually-hidden text', () => {
    const fixture = create();
    fixture.componentRef.setInput('status', 'warning');
    fixture.detectChanges();
    const sr = fixture.nativeElement.querySelector('.strct-dot__sr');
    expect(sr.textContent.trim()).toBe('Warning');
  });

  it('lets the label input override the default sr text', () => {
    const fixture = create();
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('label', 'All systems operational');
    fixture.detectChanges();
    const sr = fixture.nativeElement.querySelector('.strct-dot__sr');
    expect(sr.textContent.trim()).toBe('All systems operational');
  });

  it('keeps the visual dot hidden from assistive tech', () => {
    const fixture = create();
    const dot = fixture.nativeElement.querySelector('.strct-dot__dot');
    expect(dot.getAttribute('aria-hidden')).toBe('true');
  });

  it('applies the small-size class', () => {
    const fixture = create();
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList.contains('strct-dot--sm')).toBe(true);
  });

  it('marks pulse on the host and leaves it off by default (FR-48-19)', () => {
    const fixture = TestBed.createComponent(StrctStatusDot);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).not.toContain('strct-dot--pulse');
    fixture.componentRef.setInput('pulse', true);
    fixture.detectChanges();
    expect(el.classList).toContain('strct-dot--pulse');
  });
});

// FR-56-03 — "Inconclusive" and "Not applicable" are not outcomes, and must
// not read as Warning or Passed with only the colour to tell them apart.
describe('StrctStatusDot — ring', () => {
  it('is solid by default and a ring on request', () => {
    const fixture = TestBed.createComponent(StrctStatusDot);
    fixture.componentRef.setInput('status', 'warning');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList).not.toContain('strct-dot--ring');

    fixture.componentRef.setInput('variant', 'ring');
    fixture.detectChanges();
    expect(el.classList).toContain('strct-dot--ring');
    expect(el.classList).toContain('strct-dot--warning');
  });
});
