import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { StrctModal, StrctModalContent } from './modal';
import { resetStrctDevWarnings } from '../util/dev-warn';

describe('StrctModal', () => {
  it('reflects the open input binding', () => {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.strct-modal__overlay')).toBeTruthy();
  });

  it('does not render the overlay when open is false', () => {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.strct-modal__overlay')).toBeFalsy();
  });
});

@Component({
  imports: [StrctModal],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-modal [(open)]="open" [dismissible]="dismissible">
      <input class="field" />
    </strct-modal>
  `,
})
class HostComponent {
  open = true;
  dismissible = true;
}

describe('StrctModal — backdrop close guard', () => {
  function setup(dismissible = true) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.dismissible = dismissible;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      host: fixture.componentInstance,
      overlay: el.querySelector('.strct-modal__overlay') as HTMLElement,
      field: el.querySelector('input.field') as HTMLElement,
    };
  }

  it('does NOT close a dismissible modal when Space bubbles from a field', () => {
    const { fixture, host, field } = setup(true);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(true);
  });

  it('does NOT close a dismissible modal when Enter bubbles from a field', () => {
    const { fixture, host, field } = setup(true);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(true);
  });

  it('closes a dismissible modal on a real backdrop click', () => {
    const { fixture, host, overlay } = setup(true);
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(false);
  });

  it('has no phantom button on the backdrop and ignores keyboard events there', () => {
    const { fixture, host, overlay } = setup(true);
    // The backdrop is pointer-only: no role/tabindex (it was an unnamed, keyboard-
    // unreachable "button" for AT); keyboard dismissal goes through Escape.
    expect(overlay.getAttribute('role')).toBeNull();
    expect(overlay.getAttribute('tabindex')).toBeNull();
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(true);
  });

  it('never closes a non-dismissible modal on backdrop click', () => {
    const { fixture, host, overlay } = setup(false);
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(true);
  });
});

describe('StrctModal — body scroll lock', () => {
  it('locks body scroll while open and restores it after close', () => {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(document.body.style.overflow).toBe('hidden');

    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    expect(document.body.style.overflow).toBe('');
  });

  it('keeps the lock until the last of two stacked modals closes', () => {
    const first = TestBed.createComponent(StrctModal);
    first.componentRef.setInput('open', true);
    first.detectChanges();
    const second = TestBed.createComponent(StrctModal);
    second.componentRef.setInput('open', true);
    second.detectChanges();

    first.componentRef.setInput('open', false);
    first.detectChanges();
    expect(document.body.style.overflow).toBe('hidden');

    second.componentRef.setInput('open', false);
    second.detectChanges();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('StrctModal — styling hooks', () => {
  it('appends panelClass / backdropClass and defaults to no extra classes', () => {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-modal__overlay')!.classList.length).toBe(1);

    fixture.componentRef.setInput('panelClass', 'app-glass');
    fixture.componentRef.setInput('backdropClass', 'app-scrim');
    fixture.detectChanges();
    expect(el.querySelector('.strct-modal__dialog')!.classList).toContain('app-glass');
    expect(el.querySelector('.strct-modal__overlay')!.classList).toContain('app-scrim');
  });

  it('variant="glass" applies the frosted preset classes', () => {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('variant', 'glass');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-modal__overlay')!.classList).toContain(
      'strct-modal__overlay--glass',
    );
    expect(el.querySelector('.strct-modal__dialog')!.classList).toContain(
      'strct-modal__dialog--glass',
    );
  });
});

describe('StrctModal — draggable', () => {
  function drag(el: HTMLElement, from: [number, number], to: [number, number]) {
    el.dispatchEvent(
      new MouseEvent('pointerdown', { clientX: from[0], clientY: from[1], bubbles: true }),
    );
    el.dispatchEvent(
      new MouseEvent('pointermove', { clientX: to[0], clientY: to[1], bubbles: true }),
    );
    el.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
  }

  function setup(draggable = true) {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('draggable', draggable);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      el,
      head: el.querySelector('.strct-modal__head') as HTMLElement,
      dialog: el.querySelector('.strct-modal__dialog') as HTMLElement,
    };
  }

  it('drags the dialog by its header and re-centers on reopen', () => {
    const { fixture, head, dialog } = setup(true);
    expect(head.classList).toContain('strct-modal__head--drag');

    drag(head, [100, 100], [140, 130]);
    fixture.detectChanges();
    expect(dialog.style.transform).toBe('translate(40px, 30px)');

    // Close + reopen → centered again.
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    const reopened = (fixture.nativeElement as HTMLElement).querySelector(
      '.strct-modal__dialog',
    ) as HTMLElement;
    expect(reopened.style.transform).toBe('');
  });

  it('does not start a drag from the close button', () => {
    const { fixture, el, dialog } = setup(true);
    const close = el.querySelector('.strct-modal__close') as HTMLElement;
    drag(close, [10, 10], [60, 60]);
    fixture.detectChanges();
    expect(dialog.style.transform).toBe('');
  });

  it('is inert without draggable', () => {
    const { fixture, head, dialog } = setup(false);
    expect(head.classList).not.toContain('strct-modal__head--drag');
    drag(head, [100, 100], [160, 160]);
    fixture.detectChanges();
    expect(dialog.style.transform).toBe('');
  });
});

describe('StrctModal — stacked Escape', () => {
  @Component({
    imports: [StrctModal],
    template: `
      <strct-modal [(open)]="firstOpen" dismissible>first</strct-modal>
      <strct-modal [(open)]="secondOpen" dismissible>second</strct-modal>
    `,
  })
  class StackedHostComponent {
    firstOpen = true;
    secondOpen = true;
  }

  function escape() {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }

  it('Escape closes only the topmost modal, then the next one', () => {
    const fixture = TestBed.createComponent(StackedHostComponent);
    const host = fixture.componentInstance;
    fixture.detectChanges();

    escape();
    fixture.detectChanges();
    expect(host.firstOpen).toBe(true);
    expect(host.secondOpen).toBe(false);

    escape();
    fixture.detectChanges();
    expect(host.firstOpen).toBe(false);
  });
});

describe('StrctModal chromeless (wizard-hosting mode)', () => {
  @Component({
    imports: [StrctModal],
    template: `<strct-modal [open]="true" chromeless title="Create virtual machine">
      <div class="hosted">wizard here</div>
      <ng-container strctModalFooter><button>ignored</button></ng-container>
    </strct-modal>`,
  })
  class ChromelessHost {}

  it('suppresses head, body padding and footer; title still names the dialog', () => {
    const fixture = TestBed.createComponent(ChromelessHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const dialog = el.querySelector('.strct-modal__dialog')!;
    expect(dialog.classList).toContain('strct-modal__dialog--chromeless');
    expect(el.querySelector('.strct-modal__head')).toBeNull();
    expect(el.querySelector('.strct-modal__foot')).toBeNull();
    expect(el.querySelector('.hosted')).toBeTruthy();
    // The head (and its labelled title) is gone — aria-label carries the name.
    expect(dialog.getAttribute('aria-label')).toBe('Create virtual machine');
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();
  });
});

describe('StrctModal lazy content (strctModalContent)', () => {
  let created = 0;
  let destroyed = 0;

  @Component({ selector: 'app-expensive', template: 'expensive' })
  class Expensive implements OnDestroy {
    constructor() {
      created++;
    }
    ngOnDestroy(): void {
      destroyed++;
    }
  }

  @Component({
    imports: [StrctModal, StrctModalContent, Expensive],
    template: `
      <strct-modal [open]="open()" title="Lazy">
        <ng-template strctModalContent><app-expensive /></ng-template>
      </strct-modal>
      <strct-modal [open]="false" title="Eager"><app-expensive /></strct-modal>
    `,
  })
  class LazyHost {
    readonly open = signal(false);
  }

  beforeEach(() => {
    created = 0;
    destroyed = 0;
  });

  it('builds nothing while closed, builds on open, destroys on close', () => {
    const fixture = TestBed.createComponent(LazyHost);
    fixture.detectChanges();
    // Only the plainly projected copy exists: Angular instantiates projected
    // content with the parent even though that modal is closed.
    expect(created).toBe(1);

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    expect(created).toBe(2);
    expect(document.body.textContent).toContain('expensive');

    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    expect(destroyed).toBe(1);
  });
});

describe('StrctModal chromeless + size diagnostic', () => {
  beforeEach(() => resetStrctDevWarnings());
  afterEach(() => vi.restoreAllMocks());

  function render(size: string, chromeless: boolean) {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('size', size);
    fixture.componentRef.setInput('chromeless', chromeless);
    fixture.detectChanges();
    return warn.mock.calls.map((c) => String(c[0]));
  }

  it('says that size is ignored and where the real width lever is', () => {
    const [msg, ...rest] = render('xl', true);
    expect(rest).toEqual([]);
    expect(msg).toContain('[strct-modal] size="xl" has no effect with chromeless');
    expect(msg).toContain('set --strct-wiz-content-min on the strct-modal or an ancestor');
  });

  it('is quiet for the default size, and for size without chromeless', () => {
    expect(render('sm', true)).toEqual([]);
    expect(render('xl', false)).toEqual([]);
  });
});

// FR-51 (chat) — a window that closes on Escape but not on a stray click.
describe('StrctModal — closeOnEscape and closeOnBackdrop apart', () => {
  function make(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('heading', 'Assistant');
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  const escape = (defaultPrevented = false) => {
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    if (defaultPrevented) e.preventDefault();
    document.dispatchEvent(e);
  };

  it('Escape alone closes it; the backdrop does not', () => {
    const { fixture, el } = make({ closeOnEscape: true });
    const overlay = el.querySelector('.strct-modal__overlay') as HTMLElement;
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(true);

    escape();
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('leaves an Escape a control already handled', () => {
    const { fixture } = make({ closeOnEscape: true });
    escape(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it('dismissible still means both', () => {
    const { fixture } = make({ dismissible: true });
    escape();
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

// BUG-58-05: the three Escapes that are not the modal's.
describe('StrctModal — an Escape something else used', () => {
  function make() {
    const fixture = TestBed.createComponent(StrctModal);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('closeOnEscape', true);
    fixture.componentRef.setInput('heading', 'Assistant');
    fixture.detectChanges();
    // The modal renders where the fixture is, which is in the document.
    document.body.appendChild(fixture.nativeElement as HTMLElement);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  const escapeFrom = (target: EventTarget, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(e);
    return e;
  };

  it("an Escape that ends an IME composition is the composer's", () => {
    const { fixture, el } = make();
    const dialog = el.querySelector('.strct-modal__dialog')!;
    escapeFrom(dialog, { isComposing: true });
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it("an Escape raised inside another surface on top is that surface's", () => {
    const { fixture } = make();
    // A command palette opened over the modal (Ctrl-K), focus in its input.
    const palette = document.createElement('div');
    palette.setAttribute('role', 'dialog');
    const input = document.createElement('input');
    palette.appendChild(input);
    document.body.appendChild(palette);
    try {
      escapeFrom(input);
      fixture.detectChanges();
      expect(fixture.componentInstance.open()).toBe(true);
    } finally {
      palette.remove();
    }
  });

  it("an Escape with the focus on nothing in particular is still the modal's", () => {
    const { fixture, el } = make();
    escapeFrom(el.querySelector('.strct-modal__dialog')!);
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});

/**
 * BUG-87-01. The dialog carried `(click)="$event.stopPropagation()"`, so no
 * click inside a modal ever reached `document` — and thirteen components in
 * this library close their popup from a `@HostListener('document:click')`.
 * A combobox, select, dropdown, datepicker, cascade-select, tree-select,
 * popover, signpost, colour picker, speed dial, menubar, notification centre
 * or datagrid overlay opened inside a modal could not be closed by clicking
 * elsewhere in the dialog. For a `multiple` combobox, which keeps its list
 * open while picking by design, there was no pointer way out at all.
 *
 * `onBackdrop` already ignores anything that did not start on the overlay
 * itself, so the stop was buying nothing. These specs stand in for all
 * thirteen with the same listener they use.
 */
@Component({
  selector: 'test-popup',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `@if (open()) {
    <div class="pop">the list</div>
  }`,
})
class TestPopup {
  readonly open = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  // The listener every one of the thirteen uses, copied in shape.
  @HostListener('document:click', ['$event'])
  protected onDocClick(event: MouseEvent): void {
    if (this.open() && !(this.host.nativeElement as HTMLElement).contains(event.target as Node))
      this.open.set(false);
  }
}

@Component({
  imports: [StrctModal, TestPopup],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-modal [(open)]="open" [dismissible]="true">
      <test-popup />
      <p class="elsewhere">Scope</p>
      <input class="field" />
    </strct-modal>
  `,
})
class PopupInModalHost {
  open = true;
}

describe('StrctModal — a popup inside the dialog closes on a click elsewhere in it', () => {
  function setup() {
    const fixture = TestBed.createComponent(PopupInModalHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const popup = fixture.debugElement.query(By.directive(TestPopup))
      .componentInstance as TestPopup;
    popup.open.set(true);
    fixture.detectChanges();
    return {
      fixture,
      host: fixture.componentInstance,
      popup,
      el,
      elsewhere: el.querySelector('p.elsewhere') as HTMLElement,
      dialog: el.querySelector('.strct-modal__dialog') as HTMLElement,
      overlay: el.querySelector('.strct-modal__overlay') as HTMLElement,
    };
  }

  it('lets a click in the dialog reach document, so the popup closes', () => {
    const { fixture, popup, elsewhere } = setup();
    expect(popup.open()).toBe(true);
    elsewhere.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(popup.open()).toBe(false);
  });

  it('leaves the popup open when the click is inside the popup itself', () => {
    const { fixture, popup, el } = setup();
    (el.querySelector('.pop') as HTMLElement).dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    fixture.detectChanges();
    expect(popup.open()).toBe(true);
  });

  it('does not close the modal itself on that click — only the popup', () => {
    const { fixture, host, elsewhere } = setup();
    elsewhere.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(true);
  });

  it('still closes the modal on a real backdrop click, and the popup with it', () => {
    const { fixture, host, popup, overlay } = setup();
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.open).toBe(false);
    expect(popup.open()).toBe(false);
  });

  it('carries no click-swallowing handler on the dialog', () => {
    const { dialog, elsewhere } = setup();
    // Measured rather than read off the template: a click from inside the
    // dialog arrives at the document, which is the whole fix.
    let sawIt: EventTarget | null = null;
    const spy = (e: Event) => (sawIt = e.target);
    document.addEventListener('click', spy);
    try {
      elsewhere.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } finally {
      document.removeEventListener('click', spy);
    }
    expect(sawIt).toBe(elsewhere);
    expect(dialog.contains(elsewhere)).toBe(true);
  });
});

/**
 * FR-93-01 — a glass the operator may not close, light enough to read
 * through. What the glass does to the pixels behind it is
 * `scripts/glass-readable.mjs`, which composites it in a real browser in all
 * six schemes; 26 of its 86 checks fail without the light recipe and 24
 * without the sheen and the rim. These are the decisions around it: who may
 * close it, what the chrome draws, and what a reader is left holding when
 * they cannot.
 */
@Component({
  imports: [StrctModal],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <button class="before">Before</button>
    <strct-modal
      [(open)]="open"
      variant="glass"
      [glassStrength]="strength"
      [shape]="shape"
      [closable]="closable"
      [dismissible]="dismissible"
      title="The appliance is not answering"
    >
      Body
    </strct-modal>
  `,
})
class GlassHost {
  // A signal, not a field: a plain field flipped mid-test writes back through
  // the two-way binding during the same check and raises NG0100.
  readonly open = signal(true);
  closable = false;
  dismissible = false;
  strength: 'light' | 'frosted' = 'light';
  shape: 'dialog' | 'capsule' = 'capsule';
}

describe('StrctModal — a glass that stands for a state of the app (FR-93-01)', () => {
  function setup(patch: Partial<GlassHost> = {}) {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(GlassHost);
    Object.assign(fixture.componentInstance, patch);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      host: fixture.componentInstance,
      el,
      overlay: el.querySelector('.strct-modal__overlay') as HTMLElement,
      dialog: el.querySelector('.strct-modal__dialog') as HTMLElement,
      close: el.querySelector('.strct-modal__close') as HTMLElement | null,
    };
  }

  it('draws no close button when the person may not close it', () => {
    expect(setup({ closable: false }).close).toBeNull();
    // And the head is still there with its title — losing the X is not going
    // chromeless, which is what the app had to do before and which then took
    // the wizard's width with it.
    expect(setup({ closable: false }).el.querySelector('.strct-modal__head')).toBeTruthy();
    expect(
      setup({ closable: false }).el.querySelector('.strct-modal__title')?.textContent,
    ).toContain('not answering');
  });

  it('still draws one by default, which is how every other modal closes', () => {
    // `dismissible` is off by default and governs only the backdrop and
    // Escape. Reading it as "draws no X" would have taken the only close path
    // away from 8 of the 11 modals on the showcase alone.
    expect(setup({ closable: true, dismissible: false }).close).toBeTruthy();
  });

  it('leaves close() to the app, which is the one that closes it', () => {
    const { fixture, host } = setup({ closable: false });
    const modal = fixture.debugElement.query(By.directive(StrctModal))
      .componentInstance as StrctModal;
    modal.close();
    fixture.detectChanges();
    expect(host.open()).toBe(false);
  });

  it('stays open on Escape and on a click on the glass', () => {
    const { fixture, host, overlay } = setup({ closable: false, dismissible: false });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(host.open()).toBe(true);
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(host.open()).toBe(true);
  });

  it('keeps Tab inside the panel when there is nothing in it to focus', () => {
    // No close button and no footer: the trap has no stop to land on, so it
    // must hold the keystroke rather than let focus walk out to the page.
    const { dialog } = setup({ closable: false });
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    for (let i = 0; i < 6; i++) dialog.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
  });

  it('gives focus back to where it was when the app closes it', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(GlassHost);
    fixture.componentInstance.open.set(false);
    fixture.componentInstance.closable = false;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const before = (fixture.nativeElement as HTMLElement).querySelector(
      'button.before',
    ) as HTMLElement;
    before.focus();
    expect(document.activeElement).toBe(before);

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    // The app's own close — the only one a non-closable glass has.
    const modal = fixture.debugElement.query(By.directive(StrctModal))
      .componentInstance as StrctModal;
    modal.close();
    fixture.detectChanges();
    expect(document.activeElement).toBe(before);
    fixture.nativeElement.remove();
  });

  it('carries the light recipe and the capsule onto the DOM', () => {
    const light = setup({ strength: 'light', shape: 'capsule' });
    expect(light.overlay.classList).toContain('strct-modal__overlay--glass');
    expect(light.overlay.classList).toContain('strct-modal__overlay--glass-light');
    expect(light.dialog.classList).toContain('strct-modal__dialog--capsule');

    // Frosted is the default and stays exactly what the glass has always been.
    const frosted = setup({ strength: 'frosted', shape: 'dialog' });
    expect(frosted.overlay.classList).toContain('strct-modal__overlay--glass');
    expect(frosted.overlay.classList).not.toContain('strct-modal__overlay--glass-light');
    expect(frosted.dialog.classList).not.toContain('strct-modal__dialog--capsule');
  });

  it('ships the sheen, the rim and the capsule radius as CSS', () => {
    setup();
    const css = [...document.querySelectorAll('style')]
      .map((s) => s.textContent ?? '')
      .join('')
      .replace(/\s+/g, ' ');
    // Read off the stylesheet the component ships: a sheen that is a gradient
    // across the sheet, a rim that is an inset line at each edge, and the one
    // radius above --radius-xl.
    // The selectors carry Angular's own [_ngcontent-…] attribute, so the
    // patterns allow for it rather than pretending the shipped CSS is bare.
    const rule = (sel: string) => new RegExp(sel + '(\\[_ngcontent-[^\\]]*\\])?', 'u');
    expect(css).toMatch(
      /\.strct-modal__overlay--glass(\[_ngcontent-[^\]]*\])?::before \{[^}]*linear-gradient/,
    );
    expect(css).toMatch(
      /\.strct-modal__overlay--glass(\[_ngcontent-[^\]]*\])?::before \{[^}]*inset 0 1px 0/,
    );
    expect(css).toMatch(
      /\.strct-modal__dialog--capsule(\[_ngcontent-[^\]]*\])?\s*\{[^}]*border-radius: var\(--radius-2xl\)/,
    );
    expect(css).toMatch(rule('\\.strct-modal__overlay--glass-light'));
    // Nothing in the glass moves, so reduced motion has nothing to turn off.
    expect(css).not.toMatch(
      /\.strct-modal__overlay--glass(-light)?(\[_ngcontent-[^\]]*\])?::before \{[^}]*animation/,
    );
  });
});
