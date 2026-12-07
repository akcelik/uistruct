import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctDropdownItem } from '../dropdown/dropdown';
import { StrctSubmenu } from './submenu';

@Component({
  imports: [StrctSubmenu, StrctDropdownItem],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-submenu label="Power">
      <strct-dropdown-item>Power on</strct-dropdown-item>
      <strct-dropdown-item>Power off</strct-dropdown-item>
      <strct-dropdown-item disabled>Power nap</strct-dropdown-item>
    </strct-submenu>
  `,
})
class HostComponent {}

function setup() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const trigger = el.querySelector<HTMLElement>('.strct-submenu__trigger')!;
  const panel = () => el.querySelector<HTMLElement>('.strct-submenu__panel');
  const items = () => [...el.querySelectorAll<HTMLElement>('strct-dropdown-item')];
  const key = (target: HTMLElement, key: string) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  /** Keyboard-open the fly-out and let the post-render focus move happen. */
  const openFromKeyboard = async (k = 'Enter') => {
    key(trigger, k);
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
  };
  return { fixture, el, trigger, panel, items, key, openFromKeyboard };
}

describe('StrctSubmenu', () => {
  it('applies the host class', () => {
    const fixture = TestBed.createComponent(StrctSubmenu);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-submenu-host');
  });

  it('keyboard open (Enter / Space / →) focuses the first fly-out item', async () => {
    const { fixture, panel, items, key, openFromKeyboard } = setup();
    for (const k of ['Enter', ' ', 'ArrowRight']) {
      await openFromKeyboard(k);
      expect(panel()).toBeTruthy();
      expect(document.activeElement).toBe(items()[0]);
      key(items()[0], 'Escape'); // close before trying the next open key
      fixture.detectChanges();
    }
  });

  it('arrows rove the fly-out (wrapping, skipping disabled); Home/End jump', async () => {
    const { fixture, items, key, openFromKeyboard } = setup();
    await openFromKeyboard();
    const [on, off] = items();
    key(on, 'ArrowDown');
    expect(document.activeElement).toBe(off);
    key(off, 'ArrowDown');
    fixture.detectChanges();
    expect(document.activeElement).toBe(on); // disabled row skipped — wraps
    key(on, 'ArrowUp');
    expect(document.activeElement).toBe(off); // wraps backwards
    key(off, 'Home');
    expect(document.activeElement).toBe(on);
    key(on, 'End');
    expect(document.activeElement).toBe(off);
  });

  it('ArrowLeft closes the fly-out and returns focus to the trigger', async () => {
    const { fixture, trigger, panel, items, key, openFromKeyboard } = setup();
    await openFromKeyboard();
    key(items()[0], 'ArrowLeft');
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Escape closes the fly-out and returns focus to the trigger', async () => {
    const { fixture, trigger, panel, items, key, openFromKeyboard } = setup();
    await openFromKeyboard();
    key(items()[0], 'Escape');
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('flips upward when the fly-out would overflow the viewport bottom', () => {
    const { fixture, el, trigger, panel } = setup();
    const host = el.querySelector('strct-submenu')!;
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue({
      right: 0,
      bottom: window.innerHeight,
    } as DOMRect);
    trigger.click();
    fixture.detectChanges();
    expect(panel()!.classList).toContain('strct-submenu__panel--up');
    expect(panel()!.classList).not.toContain('strct-submenu__panel--flip');
  });
});

describe('StrctSubmenu — hinted items (FR-42-01)', () => {
  @Component({
    imports: [StrctSubmenu, StrctDropdownItem],
    template: `
      <strct-submenu label="Power">
        <strct-dropdown-item disabled hint="Guest is suspended.">Reset</strct-dropdown-item>
        <strct-dropdown-item>Power off</strct-dropdown-item>
        <strct-dropdown-item disabled>Power nap</strct-dropdown-item>
      </strct-submenu>
    `,
  })
  class HintSubHost {}

  it('opens on the first enabled entry; arrows include the hinted one and skip the unhinted', async () => {
    const fixture = TestBed.createComponent(HintSubHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector<HTMLElement>('.strct-submenu__trigger')!;
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    const [reset, off] = [...el.querySelectorAll<HTMLElement>('strct-dropdown-item')];
    expect(document.activeElement).toBe(off);
    off.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(reset); // nap skipped, wraps to Reset
    expect(reset.getAttribute('title')).toBe('Guest is suspended.');
  });
});

/**
 * The fly-out opened on `mouseenter` and closed on `mouseleave`. Both halves
 * were wrong in the same way: a panel the reader never asked for covered the
 * page beside the menu, and the only way to keep it on screen was to keep the
 * pointer on the one row that had summoned it. The pointer now marks; the
 * click opens.
 */
describe('StrctSubmenu — the fly-out opens on a click, not on hover', () => {
  function setupHover() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const wrap = el.querySelector<HTMLElement>('.strct-submenu')!;
    const trigger = el.querySelector<HTMLElement>('.strct-submenu__trigger')!;
    const panel = () => el.querySelector<HTMLElement>('.strct-submenu__panel');
    const pointer = (type: string) => {
      wrap.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      fixture.detectChanges();
    };
    const click = () => {
      trigger.click();
      fixture.detectChanges();
    };
    return { fixture, trigger, panel, pointer, click };
  }

  it('stays shut while the pointer is over it', () => {
    const { panel, pointer, trigger } = setupHover();
    pointer('mouseenter');
    expect(panel()).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens on a click and shuts on the next one', () => {
    const { panel, click, trigger } = setupHover();
    click();
    expect(panel()).not.toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    click();
    expect(panel()).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('stays open when the pointer leaves it', () => {
    const { panel, pointer, click } = setupHover();
    click();
    expect(panel()).not.toBeNull();
    // What used to happen: mouseleave shut it, so reading a fly-out meant
    // never moving the pointer off the row that opened it.
    pointer('mouseleave');
    expect(panel()).not.toBeNull();
  });
});
