import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctAnnouncer } from '../a11y/announcer';
import { StrctAlertBar, StrctAlertBarItem } from './alert-bar';

@Component({
  selector: 'strct-bar-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StrctAlertBar],
  template: `<strct-alert-bar [alerts]="alerts()" (dismissed)="dropped.push($event)" />`,
})
class Host {
  readonly alerts = signal<StrctAlertBarItem[]>([]);
  readonly dropped: StrctAlertBarItem[] = [];
}

const INFO: StrctAlertBarItem = { id: 'a', text: 'Backup window moved', type: 'info' };
const CRIT: StrctAlertBarItem = { id: 'b', text: 'esx-04 is unreachable', type: 'critical' };
const WARN: StrctAlertBarItem = { id: 'c', text: 'Datastore at 91%', type: 'warning' };
const OK: StrctAlertBarItem = { id: 'd', text: 'Snapshot completed', type: 'success' };

function make(items: StrctAlertBarItem[]) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.alerts.set(items);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: { nativeElement: unknown }) => fixture.nativeElement as HTMLElement;
const bar = (fixture: { nativeElement: unknown }) =>
  el(fixture).querySelector('.strct-alertbar__alert');
const msg = (fixture: { nativeElement: unknown }) =>
  el(fixture).querySelector('.strct-alertbar__msg')?.textContent?.trim() ??
  el(fixture).querySelector('.strct-alert__body')?.textContent?.trim();
const chips = (fixture: { nativeElement: unknown }) => [
  ...el(fixture).querySelectorAll<HTMLButtonElement>('.strct-alertbar__sev'),
];
const navBtn = (fixture: { nativeElement: unknown }, label: string) =>
  el(fixture).querySelector<HTMLButtonElement>(`.strct-alertbar__btn[aria-label="${label}"]`)!;

describe('StrctAlertBar', () => {
  it('renders nothing for an empty list', () => {
    const fixture = make([]);
    expect(el(fixture).querySelector('strct-alert')).toBeNull();
  });

  /**
   * Paging controls for one item are noise, and the single-alert case is the
   * common one: it has to stay exactly what it was before the bar existed —
   * a plain alert that is its own live region.
   */
  it('renders one alert with no chrome, still as its own live region', () => {
    const fixture = make([CRIT]);
    expect(el(fixture).querySelector('.strct-alertbar__ctl')).toBeNull();
    expect(el(fixture).querySelector('.strct-alertbar__ledger')).toBeNull();
    expect(msg(fixture)).toBe(CRIT.text);
    expect(el(fixture).querySelector('strct-alert')!.getAttribute('role')).toBe('alert');
  });

  it('shows the chrome from two alerts up', () => {
    const fixture = make([WARN, INFO]);
    expect(el(fixture).querySelector('.strct-alertbar__ledger')).not.toBeNull();
    expect(el(fixture).querySelector('.strct-alertbar__nav')).not.toBeNull();
    expect(el(fixture).querySelector('.strct-alertbar__pos')!.textContent!.trim()).toBe('1 / 2');
  });

  it('opens on the first alert of the worst severity, not on the first alert', () => {
    const fixture = make([INFO, CRIT, WARN]);
    expect(msg(fixture)).toBe(CRIT.text);
    expect(el(fixture).querySelector('.strct-alertbar__pos')!.textContent!.trim()).toBe('2 / 3');
  });

  /**
   * The rule that makes one bar safe instead of a carousel that buries bad
   * news: the rail, the tone and the icon belong to the WORST alert present,
   * whichever one is being read. Without this a critical scrolls out of sight
   * behind a chevron and the bar reads "info" while a host is down.
   */
  it('keeps the worst severity on the rail while the reader is on a milder alert', () => {
    const fixture = make([INFO, CRIT, WARN]);
    expect(bar(fixture)!.classList).toContain('strct-alert--critical');

    navBtn(fixture, 'Next alert').click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(WARN.text);
    // still critical, though a warning is being read
    expect(bar(fixture)!.classList).toContain('strct-alert--critical');

    navBtn(fixture, 'Next alert').click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(INFO.text);
    expect(bar(fixture)!.classList).toContain('strct-alert--critical');
  });

  /**
   * A bar whose text is replaced on every click must not be a live region, or
   * a screen reader is interrupted on every click — and an assertive one
   * (which is what role="alert" means) interrupts whatever it was reading.
   */
  it('is not its own live region when it pages', () => {
    const fixture = make([INFO, CRIT]);
    expect(bar(fixture)!.getAttribute('role')).toBe('group');
    expect(bar(fixture)!.getAttribute('aria-label')).toBe('Alerts');
  });

  it('counts every severity present in the ledger, worst first', () => {
    const fixture = make([INFO, CRIT, WARN, OK, WARN]);
    expect(chips(fixture).map((c) => c.className.match(/sev--(\w+)/)![1])).toEqual([
      'critical',
      'warning',
      'info',
      'success',
    ]);
    expect(chips(fixture).map((c) => c.textContent!.trim())).toEqual(['1', '2', '1', '1']);
  });

  it('omits a severity that is not present', () => {
    const fixture = make([INFO, WARN]);
    expect(chips(fixture).length).toBe(2);
  });

  it('lights the chip of the alert being read, and labels it for a screen reader', () => {
    const fixture = make([INFO, CRIT, WARN]);
    const lit = () => chips(fixture).filter((c) => c.classList.contains('strct-alertbar__sev--on'));
    expect(lit().length).toBe(1);
    expect(lit()[0].className).toContain('sev--critical');
    expect(lit()[0].getAttribute('aria-label')).toBe('Critical, 1 of 3');
    expect(lit()[0].getAttribute('aria-pressed')).toBe('true');

    navBtn(fixture, 'Next alert').click();
    fixture.detectChanges();
    expect(lit()[0].className).toContain('sev--warning');
  });

  it('jumps to the first alert of the severity whose chip is clicked', () => {
    const fixture = make([INFO, CRIT, WARN, WARN]);
    const warnChip = chips(fixture).find((c) => c.className.includes('sev--warning'))!;
    warnChip.click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(WARN.text);
    expect(el(fixture).querySelector('.strct-alertbar__pos')!.textContent!.trim()).toBe('3 / 4');
  });

  it('wraps at both ends', () => {
    const fixture = make([CRIT, WARN]);
    navBtn(fixture, 'Previous alert').click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(WARN.text);
    navBtn(fixture, 'Next alert').click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(CRIT.text);
  });

  it('pages with the arrow keys', () => {
    const fixture = make([CRIT, WARN]);
    const host = el(fixture).querySelector('strct-alert-bar')!;
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(msg(fixture)).toBe(WARN.text);
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(msg(fixture)).toBe(CRIT.text);
  });

  it('emits the alert the reader dismissed, leaving the list to the caller', () => {
    const fixture = make([INFO, CRIT]);
    el(fixture).querySelector<HTMLButtonElement>('.strct-alert__close')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.dropped).toEqual([CRIT]);
    // the caller owns the list, so nothing was removed here
    expect(el(fixture).querySelector('.strct-alertbar__pos')!.textContent!.trim()).toBe('2 / 2');
  });

  /**
   * Dismissing some other alert must not move the reader onto a different
   * message than the one they were reading — the classic index-based bug.
   */
  it('follows the alert being read when another one is removed', () => {
    const fixture = make([INFO, CRIT, WARN]);
    expect(msg(fixture)).toBe(CRIT.text);

    fixture.componentInstance.alerts.set([CRIT, WARN]);
    fixture.detectChanges();
    expect(msg(fixture)).toBe(CRIT.text);
    expect(el(fixture).querySelector('.strct-alertbar__pos')!.textContent!.trim()).toBe('1 / 2');
  });

  it('falls back to the last alert when the one being read is the one removed', () => {
    const fixture = make([INFO, WARN]);
    navBtn(fixture, 'Next alert').click();
    fixture.detectChanges();
    expect(msg(fixture)).toBe(INFO.text);

    fixture.componentInstance.alerts.set([WARN]);
    fixture.detectChanges();
    expect(msg(fixture)).toBe(WARN.text);
  });

  describe('announcements', () => {
    it('announces a page politely — the reader asked for it', () => {
      const fixture = make([CRIT, WARN]);
      const spy = vi.spyOn(TestBed.inject(StrctAnnouncer), 'announce');

      navBtn(fixture, 'Next alert').click();
      fixture.detectChanges();
      expect(spy).toHaveBeenCalledWith(WARN.text, 'polite');
    });

    /**
     * The bar is deliberately not a live region, so a critical that arrives
     * while the reader is on another alert would otherwise be silent. It is
     * announced assertively without moving the view.
     */
    it('announces a newly arrived critical assertively, without moving the reader', () => {
      const fixture = make([INFO, WARN]);
      expect(msg(fixture)).toBe(WARN.text);
      const spy = vi.spyOn(TestBed.inject(StrctAnnouncer), 'announce');

      fixture.componentInstance.alerts.set([INFO, WARN, CRIT]);
      fixture.detectChanges();

      expect(spy).toHaveBeenCalledWith(CRIT.text, 'assertive');
      // the reader stays where they were
      expect(msg(fixture)).toBe(WARN.text);
      // and the ledger shows there is now a critical
      expect(chips(fixture).some((c) => c.className.includes('sev--critical'))).toBe(true);
    });

    it('announces one critical when several land together', () => {
      const fixture = make([INFO]);
      const spy = vi.spyOn(TestBed.inject(StrctAnnouncer), 'announce');

      fixture.componentInstance.alerts.set([
        INFO,
        CRIT,
        { id: 'e', text: 'esx-07 is unreachable', type: 'critical' },
      ]);
      fixture.detectChanges();

      const assertive = spy.mock.calls.filter((c) => c[1] === 'assertive');
      expect(assertive.length).toBe(1);
    });

    it('does not re-announce a critical that was already there', () => {
      const fixture = make([CRIT]);
      const spy = vi.spyOn(TestBed.inject(StrctAnnouncer), 'announce');

      fixture.componentInstance.alerts.set([CRIT, WARN]);
      fixture.detectChanges();

      expect(spy.mock.calls.filter((c) => c[1] === 'assertive').length).toBe(0);
    });
  });

  it('merges only the labels it is given, keeping the rest', () => {
    const fixture = TestBed.createComponent(StrctAlertBar);
    fixture.componentRef.setInput('alerts', [INFO, CRIT]);
    fixture.componentRef.setInput('labels', {
      next: 'Sonraki uyarı',
      critical: 'Kritik',
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[aria-label="Sonraki uyarı"]')).not.toBeNull();
    // the ones not passed keep their defaults
    expect(host.querySelector('[aria-label="Previous alert"]')).not.toBeNull();
    // and a label used inside an interpolated one is picked up too
    expect(host.querySelector('.strct-alertbar__sev--critical')!.getAttribute('aria-label')).toBe(
      'Kritik, 1 of 2',
    );
  });

  it('treats an alert with no type as info', () => {
    const fixture = make([{ id: 'x', text: 'no type given' }, WARN]);
    expect(bar(fixture)!.classList).toContain('strct-alert--warning');
    expect(chips(fixture).some((c) => c.className.includes('sev--info'))).toBe(true);
  });

  it('ranks success below info, so a resolved note never sets the tone', () => {
    const fixture = make([OK, INFO]);
    // info is the worst thing here, so the bar is an informational bar
    expect(bar(fixture)!.classList).not.toContain('strct-alert--success');
    expect(msg(fixture)).toBe(INFO.text);
  });
});
