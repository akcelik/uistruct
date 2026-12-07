import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctMenuItem, StrctMenuPanel, StrctMenuService } from './menu';

describe('StrctMenuPanel', () => {
  it('applies the host class', () => {
    const fixture = TestBed.createComponent(StrctMenuPanel);
    fixture.componentRef.setInput('items', []);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-menu-host');
  });
});

describe('StrctMenuPanel — submenu clamping', () => {
  it('lifts a submenu fly-out that would overflow the viewport bottom', async () => {
    const fixture = TestBed.createComponent(StrctMenuPanel);
    fixture.componentRef.setInput('items', [{ label: 'Parent', children: [{ label: 'Child' }] }]);
    fixture.detectChanges();

    // Pretend the fly-out ends up 300px below the viewport bottom.
    const real = Element.prototype.getBoundingClientRect;
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this.classList.contains('strct-menu__subpanel')) {
        return {
          x: 0,
          y: 100,
          width: 180,
          height: 200,
          top: 100,
          right: 180,
          bottom: window.innerHeight + 300,
          left: 0,
          toJSON: () => ({}),
        } as DOMRect;
      }
      return real.call(this);
    });
    try {
      const menu = fixture.nativeElement.querySelector('.strct-menu') as HTMLElement;
      menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable(); // let the submenu's afterNextRender clamp run
      fixture.detectChanges();

      const sub = fixture.nativeElement.querySelector('.strct-menu__subpanel') as HTMLElement;
      expect(sub).toBeTruthy();
      // shift = min(300 + 6, 100 - 6) = 94 → top lifts from -5px to -99px.
      expect(sub.style.top).toBe('-99px');
    } finally {
      spy.mockRestore();
    }
  });
});

describe('StrctMenuService — focus lifecycle', () => {
  function openMenu(items = [{ label: 'One' }]) {
    const trigger = document.createElement('button');
    trigger.className = 'strct-test-trigger';
    document.body.appendChild(trigger);
    trigger.focus();

    const service = TestBed.inject(StrctMenuService);
    service.open({ x: 10, y: 10, items });
    TestBed.inject(ApplicationRef).tick();
    return { trigger, service };
  }

  function menuEl(): HTMLElement | null {
    return document.body.querySelector('strct-menu-panel .strct-menu');
  }

  afterEach(() => {
    TestBed.inject(StrctMenuService).close();
    document.body.querySelectorAll('.strct-test-trigger').forEach((el) => el.remove());
  });

  it('restores focus to the trigger on close', () => {
    const { trigger, service } = openMenu();
    expect(menuEl()).toBeTruthy();

    service.close();
    expect(document.activeElement).toBe(trigger);
  });

  it('Escape closes the menu and restores focus to the trigger', () => {
    const { trigger } = openMenu();
    menuEl()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(menuEl()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('selecting an item closes the menu and restores focus to the trigger', () => {
    const { trigger } = openMenu([{ label: 'One' }]);
    const item = menuEl()!.querySelector('.strct-menu__item') as HTMLElement;
    item.click();

    expect(menuEl()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab closes the menu without preventing the default focus move', () => {
    const { trigger } = openMenu();
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    menuEl()!.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(menuEl()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('StrctMenuPanel — item hint (FR-42-01)', () => {
  const REASON = 'VM must be powered off to clone.';

  function make(items: StrctMenuItem[]) {
    const fixture = TestBed.createComponent(StrctMenuPanel);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = () => [...el.querySelectorAll<HTMLButtonElement>('.strct-menu__item')];
    const byLabel = (label: string) =>
      buttons().find((b) => b.querySelector('.strct-menu__label')?.textContent?.trim() === label)!;
    const describedBy = (b: HTMLElement) =>
      el.querySelector(`#${b.getAttribute('aria-describedby')}`)?.textContent;
    const key = (k: string) => {
      el.querySelector('.strct-menu')!.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, bubbles: true }),
      );
      fixture.detectChanges();
    };
    return { fixture, el, buttons, byLabel, describedBy, key };
  }

  it('keeps the label the name and carries the reason as tooltip + description', () => {
    const { byLabel, describedBy } = make([{ label: 'Clone', disabled: true, hint: REASON }]);
    const clone = byLabel('Clone');
    expect(clone.querySelector('.strct-menu__label')!.textContent!.trim()).toBe('Clone');
    expect(clone.getAttribute('title')).toBe(REASON);
    expect(describedBy(clone)).toBe(REASON);
    expect(clone.getAttribute('aria-disabled')).toBe('true');
    // Not natively disabled: that would refuse focus (and, in some browsers,
    // the pointer — and with it the tooltip).
    expect(clone.disabled).toBe(false);
  });

  it('works on an enabled entry too', () => {
    const { byLabel, describedBy } = make([
      { label: 'Snapshot', hint: 'Quiesces the guest first.' },
    ]);
    const b = byLabel('Snapshot');
    expect(b.getAttribute('title')).toBe('Quiesces the guest first.');
    expect(describedBy(b)).toBe('Quiesces the guest first.');
    expect(b.hasAttribute('aria-disabled')).toBe(false);
  });

  it('no hint → no title / aria-describedby attribute at all, not empty ones', () => {
    const { byLabel } = make([{ label: 'Open' }, { label: 'Off', disabled: true }]);
    for (const b of [byLabel('Open'), byLabel('Off')]) {
      expect(b.hasAttribute('title')).toBe(false);
      expect(b.hasAttribute('aria-describedby')).toBe(false);
    }
  });

  it('the hint is never rendered inline, so it cannot widen the menu', () => {
    const { el } = make([{ label: 'Clone', disabled: true, hint: REASON }]);
    const hintEl = el.querySelector<HTMLElement>('[id$="-hint-0"]')!;
    expect(hintEl.hidden).toBe(true);
    expect(el.querySelector('.strct-menu__item')!.textContent).not.toContain(REASON);
  });

  it('keyboard reaches a hinted disabled entry, skips an unhinted one, never activates either', () => {
    const { fixture, byLabel, key } = make([
      { label: 'Open' },
      { label: 'Drain', disabled: true },
      { label: 'Clone', disabled: true, hint: REASON },
      { label: 'Delete' },
    ]);
    const picked: StrctMenuItem[] = [];
    fixture.componentInstance.select.subscribe((i) => picked.push(i));
    expect(document.activeElement).toBe(byLabel('Open'));
    key('ArrowDown');
    expect(document.activeElement).toBe(byLabel('Clone')); // Drain skipped
    key('Enter');
    key(' ');
    byLabel('Clone').click();
    expect(picked).toEqual([]);
    key('ArrowDown');
    expect(document.activeElement).toBe(byLabel('Delete'));
  });

  it('opens on the first entry that can act, not a hinted disabled one', () => {
    const { byLabel } = make([{ label: 'Clone', disabled: true, hint: REASON }, { label: 'Open' }]);
    expect(document.activeElement).toBe(byLabel('Open'));
  });

  it('a disabled parent does not open its submenu, by click or ArrowRight', () => {
    const { el, fixture, byLabel, key } = make([
      { label: 'Move to', disabled: true, hint: 'No other cluster.', children: [{ label: 'x' }] },
    ]);
    byLabel('Move to').click();
    fixture.detectChanges();
    expect(el.querySelector('.strct-menu__subpanel')).toBeNull();
    key('ArrowRight');
    expect(el.querySelector('.strct-menu__subpanel')).toBeNull();
  });

  it('works inside a submenu panel', () => {
    const { el, fixture, key } = make([
      {
        label: 'Power',
        children: [{ label: 'Reset', disabled: true, hint: 'Guest is suspended.' }],
      },
    ]);
    key('ArrowRight');
    const sub = el.querySelector('.strct-menu__subpanel') as HTMLElement;
    const reset = sub.querySelector<HTMLButtonElement>('.strct-menu__item')!;
    expect(reset.getAttribute('title')).toBe('Guest is suspended.');
    expect(sub.querySelector(`#${reset.getAttribute('aria-describedby')}`)?.textContent).toBe(
      'Guest is suspended.',
    );
    // The parent entry's hint (none here) does not leak onto the child, and a
    // hint on the parent would sit on the parent BUTTON, not the wrapper that
    // also holds this panel.
    expect(el.querySelector('.strct-menu__wrap')!.hasAttribute('title')).toBe(false);
    fixture.detectChanges();
  });

  it('two panels never share a hint id', () => {
    const a = make([{ label: 'A', hint: 'x' }]);
    const b = make([{ label: 'A', hint: 'x' }]);
    expect(a.byLabel('A').getAttribute('aria-describedby')).not.toBe(
      b.byLabel('A').getAttribute('aria-describedby'),
    );
  });
});

describe('StrctMenuPanel — anchored placement (FR-48-10)', () => {
  const W = 200;
  const H = 160;

  /** jsdom lays nothing out, so the panel is given a size to be placed by. */
  function sized() {
    const w = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(W);
    const h = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(H);
    return () => {
      w.mockRestore();
      h.mockRestore();
    };
  }

  function rect(left: number, top: number, width = 90, height = 28): DOMRect {
    return {
      x: left,
      y: top,
      width,
      height,
      left,
      top,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    } as DOMRect;
  }

  async function place(anchor: DOMRect, placement: string, offset = 4) {
    const restore = sized();
    try {
      const fixture = TestBed.createComponent(StrctMenuPanel);
      fixture.componentRef.setInput('items', [{ label: 'One' }, { label: 'Two' }]);
      fixture.componentRef.setInput('anchorRect', anchor);
      fixture.componentRef.setInput('placement', placement);
      fixture.componentRef.setInput('offset', offset);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      await fixture.whenStable();
      fixture.detectChanges();
      return {
        visibility: host.style.visibility,
        left: parseFloat(host.style.left),
        top: parseFloat(host.style.top),
      };
    } finally {
      restore();
    }
  }

  it('opens above an anchor near the viewport bottom, offset away from it', async () => {
    const top = window.innerHeight - 48;
    const r = rect(100, top);
    const out = await place(r, 'top-start', 6);
    // placed from its measured size, and visible once placed
    expect(out.visibility).toBe('');
    expect(out.left).toBe(100);
    expect(out.top).toBe(r.top - 6 - H);
  });

  it('flips below when the preferred side has no room', async () => {
    const r = rect(100, 4); // hard against the top edge
    const out = await place(r, 'top-start', 6);
    expect(out.top).toBe(r.bottom + 6);
  });

  it('aligns the end edge of a bottom-end menu with the anchor end', async () => {
    const r = rect(400, 100);
    const out = await place(r, 'bottom-end');
    expect(out.left).toBe(r.right - W);
    expect(out.top).toBe(r.bottom + 4);
  });

  it('keeps x / y placement untouched', async () => {
    const restore = sized();
    try {
      const fixture = TestBed.createComponent(StrctMenuPanel);
      fixture.componentRef.setInput('items', [{ label: 'One' }]);
      fixture.componentRef.setInput('x', 30);
      fixture.componentRef.setInput('y', 40);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.style.visibility).toBe('');
      expect(host.style.left).toBe('30px');
      expect(host.style.top).toBe('40px');
    } finally {
      restore();
    }
  });
});

/**
 * A fly-out used to open on `mouseenter` and close on `mouseleave`, so a
 * parent entry threw a panel over the page beside the menu simply because the
 * pointer crossed the row on the way down — and the panel vanished again as
 * soon as the pointer left, so reading it meant holding the pointer still.
 * The pointer now marks a row and nothing more; the gesture that opens a
 * fly-out is the gesture that opens everything else in this menu.
 *
 * jsdom has no layout, so these specs ask what opens and what `aria-expanded`
 * says, not where the panel lands: `scripts/menu-flyout.mjs` measures that in
 * Chrome with real mouse and key events.
 *
 * The keyboard is unchanged (Enter / Space / → open, ← / Escape close) and has
 * its own specs above.
 */
describe('StrctMenuPanel — a fly-out opens on a click, not on hover', () => {
  const ITEMS: StrctMenuItem[] = [
    { label: 'Move to', children: [{ label: 'cluster-2' }, { label: 'cluster-3' }] },
    { label: 'Rename' },
    { label: 'Delete', critical: true },
  ];

  function make(items: StrctMenuItem[] = ITEMS) {
    const fixture = TestBed.createComponent(StrctMenuPanel);
    fixture.componentRef.setInput('items', items);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const row = (label: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('.strct-menu__item')].find(
        (b) => b.querySelector('.strct-menu__label')?.textContent?.trim() === label,
      )!;
    const wrapOf = (label: string) => row(label).closest('.strct-menu__wrap')!;
    const hover = (label: string) => {
      wrapOf(label).dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
      fixture.detectChanges();
    };
    const click = (label: string) => {
      row(label).click();
      fixture.detectChanges();
    };
    const panel = () => el.querySelector('.strct-menu__subpanel');
    return { fixture, el, row, hover, click, panel };
  }

  it('leaves the fly-out shut when the pointer only passes over its parent', () => {
    const { hover, panel, row } = make();
    hover('Move to');
    expect(panel()).toBeNull();
    // The row is still marked, and still says it has a fly-out that is shut.
    expect(row('Move to').classList).toContain('strct-menu__item--active');
    expect(row('Move to').getAttribute('aria-haspopup')).toBe('menu');
    expect(row('Move to').getAttribute('aria-expanded')).toBe('false');
  });

  it('opens on a click of the parent, and the same click again shuts it', () => {
    const { click, panel, row } = make();
    click('Move to');
    expect(panel()).not.toBeNull();
    expect(row('Move to').getAttribute('aria-expanded')).toBe('true');
    expect(panel()!.textContent).toContain('cluster-2');
    click('Move to');
    expect(panel()).toBeNull();
    expect(row('Move to').getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps an open fly-out open while the pointer moves to another entry', () => {
    const { click, hover, panel, row } = make();
    click('Move to');
    expect(panel()).not.toBeNull();
    // What used to happen here: mouseleave on the parent shut the panel, so a
    // fly-out could not be read without keeping the pointer on its parent.
    hover('Delete');
    expect(panel()).not.toBeNull();
    expect(row('Move to').getAttribute('aria-expanded')).toBe('true');
    // The mark follows the pointer even so — the two are separate jobs.
    expect(row('Delete').classList).toContain('strct-menu__item--active');
  });

  it('shuts one fly-out by opening another', () => {
    const { click, panel } = make([
      { label: 'Move to', children: [{ label: 'cluster-2' }] },
      { label: 'Power', children: [{ label: 'Reset' }] },
    ]);
    click('Move to');
    expect(panel()!.textContent).toContain('cluster-2');
    click('Power');
    expect(panel()!.textContent).toContain('Reset');
    expect(document.querySelectorAll('.strct-menu__subpanel').length).toBe(1);
  });

  it('a click on a leaf entry still picks it rather than opening anything', () => {
    const fixture = TestBed.createComponent(StrctMenuPanel);
    fixture.componentRef.setInput('items', ITEMS);
    const picked: string[] = [];
    fixture.componentInstance.select.subscribe((i: StrctMenuItem) => picked.push(i.label ?? ''));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    [...el.querySelectorAll<HTMLButtonElement>('.strct-menu__item')]
      .find((b) => b.textContent?.trim() === 'Rename')!
      .click();
    fixture.detectChanges();
    expect(picked).toEqual(['Rename']);
    expect(el.querySelector('.strct-menu__subpanel')).toBeNull();
  });
});
