import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Event, NavigationEnd, Router, provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import {
  StrctShell,
  StrctHeader,
  StrctHeaderAction,
  StrctFooter,
  StrctShellService,
} from './layout';
import { StrctVerticalNav } from './nav';

describe('StrctShell', () => {
  it('applies the strct-shell host class', () => {
    const fixture = TestBed.createComponent(StrctShell);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-shell');
  });
});

describe('StrctHeader', () => {
  it('applies the strct-header host class', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(StrctHeader);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-header');
  });

  // A custom element is not a <header>, so without the role the brand and the
  // header actions sat outside every landmark (axe `region`, 6.0.2).
  it('is the page banner landmark', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(StrctHeader);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).getAttribute('role')).toBe('banner');
  });

  // FR-52-02 / FR-53-05 — which product you are in, and a header that fits a
  // phone without an app overriding the library's own selector.
  it('draws an accent line without taking any height, and only when asked', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(StrctHeader);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).not.toContain('strct-header--accent');
    expect(host.style.getPropertyValue('--strct-header-accent')).toBe('');

    fixture.componentRef.setInput('accent', 'var(--prod-acc)');
    fixture.detectChanges();
    expect(host.classList).toContain('strct-header--accent');
    expect(host.style.getPropertyValue('--strct-header-accent')).toBe('var(--prod-acc)');

    // An inset shadow, so nothing under the header moves.
    const css = [...document.querySelectorAll('style')]
      .map((style) => style.textContent ?? '')
      .join('')
      .replace(/\s+/g, ' ');
    expect(css).toContain(
      '.strct-header--accent { box-shadow: inset 0 -3px 0 var(--strct-header-accent',
    );
    // The gap and padding are tokens, and a phone gets a tighter default.
    expect(css).toMatch(/\.strct-header \{[^}]*gap: var\(--strct-header-gap, 14px\)/);
    expect(css).toMatch(
      /@media \(max-width: 600px\) \{ \.strct-header \{ gap: var\(--strct-header-gap, 4px\)/,
    );
  });

  it('reflects mobileNavOpen via aria-expanded and aria-controls on the drawer toggle', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const shell = TestBed.inject(StrctShellService);
    const fixture = TestBed.createComponent(StrctHeader);
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector(
      '.strct-header__drawer-toggle',
    ) as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBeNull();

    shell.mobileNavOpen.set(true);
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe(shell.navId);
  });

  it('labels the drawer toggle, localizable via drawerToggleAriaLabel', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(StrctHeader);
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector(
      '.strct-header__drawer-toggle',
    ) as HTMLButtonElement;
    expect(toggle.getAttribute('aria-label')).toBe('Toggle navigation');

    fixture.componentRef.setInput('drawerToggleAriaLabel', 'Navigation umschalten');
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-label')).toBe('Navigation umschalten');
  });
});

describe('StrctFooter', () => {
  it('applies the strct-footer host class', () => {
    const fixture = TestBed.createComponent(StrctFooter);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-footer');
  });

  it('is the page contentinfo landmark', () => {
    const fixture = TestBed.createComponent(StrctFooter);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).getAttribute('role')).toBe('contentinfo');
  });
});

describe('StrctVerticalNav', () => {
  it('applies the strct-vnav host class', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(StrctVerticalNav);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-vnav');
  });

  // The backdrop is the shell's (BUG-53-01), not the drawer's.
  it('keeps the backdrop out of the tab order', () => {
    const fixture = TestBed.createComponent(StrctShell);
    fixture.detectChanges();
    const shell = fixture.debugElement.injector.get(StrctShellService);
    shell.mobileNavOpen.set(true);
    fixture.detectChanges();

    const backdrop = fixture.nativeElement.querySelector('.strct-vnav__backdrop') as HTMLElement;
    expect(backdrop.getAttribute('tabindex')).toBe('-1');
    expect(backdrop.getAttribute('role')).toBe('button');
  });

  it('closes the mobile nav on Escape', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const shell = TestBed.inject(StrctShellService);
    shell.mobileNavOpen.set(true);
    const fixture = TestBed.createComponent(StrctVerticalNav);
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(shell.mobileNavOpen()).toBe(false);
  });

  it('sets the host id referenced by the drawer toggle aria-controls', () => {
    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const shell = TestBed.inject(StrctShellService);
    const fixture = TestBed.createComponent(StrctVerticalNav);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.id).toBe(shell.navId);
  });

  // FR-48-37
  describe('skip link', () => {
    it('renders nothing without a target', () => {
      const fixture = TestBed.createComponent(StrctShell);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.strct-shell__skip')).toBeNull();
    });

    it("is the shell's first element and moves focus to the main region", () => {
      const main = document.createElement('main');
      main.id = 'main-region';
      document.body.appendChild(main);
      try {
        const fixture = TestBed.createComponent(StrctShell);
        fixture.componentRef.setInput('skipLinkTarget', 'main-region');
        fixture.detectChanges();
        const el = fixture.nativeElement as HTMLElement;
        const link = el.querySelector('.strct-shell__skip') as HTMLAnchorElement;
        expect(link).toBeTruthy();
        expect(el.firstElementChild).toBe(link);
        expect(link.getAttribute('href')).toBe('#main-region');
        expect(link.textContent?.trim()).toBe('Skip to main content');

        link.click();
        // focus, not only scroll — an href alone would leave focus on the link
        expect(main.getAttribute('tabindex')).toBe('-1');
        expect(document.activeElement).toBe(main);
      } finally {
        main.remove();
      }
    });
  });
});

// BUG-53-01 — the drawer's backdrop was a fixed child of the transformed
// drawer, so it covered the drawer and took every tap meant for the rail.
describe('StrctShell — the mobile nav backdrop', () => {
  @Component({
    imports: [StrctShell, StrctVerticalNav],
    changeDetection: ChangeDetectionStrategy.Eager,
    template: `
      <strct-shell>
        <strct-vertical-nav><button class="entry" type="button">Hosts</button></strct-vertical-nav>
      </strct-shell>
    `,
  })
  class Host {}

  it('is drawn by the shell, outside the drawer, and closes it', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const shellEl = el.querySelector('strct-shell')!;
    const nav = el.querySelector('strct-vertical-nav')!;
    const service = fixture.debugElement
      .query((d) => d.name === 'strct-shell')
      .injector.get(StrctShellService);

    expect(el.querySelector('.strct-vnav__backdrop')).toBeNull();

    service.mobileNavOpen.set(true);
    fixture.detectChanges();
    const backdrop = el.querySelector('.strct-vnav__backdrop')!;
    expect(backdrop).toBeTruthy();
    // The shell draws it; the drawer does not contain it.
    expect(backdrop.parentElement).toBe(shellEl);
    expect(nav.contains(backdrop)).toBe(false);

    (backdrop as HTMLElement).click();
    fixture.detectChanges();
    expect(service.mobileNavOpen()).toBe(false);
    expect(el.querySelector('.strct-vnav__backdrop')).toBeNull();
  });
});

// FR-53-04 / 06 / 07 — the shell on a phone: the drawer that closes when a
// choice in it navigates, the header's overflow menu, and a drawer you can
// reach, leave and close.
describe('StrctShell — the drawer and the header on a phone', () => {
  function media(narrow: boolean) {
    const listeners = new Set<() => void>();
    const mql = {
      matches: narrow,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    };
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => mql),
    );
    return {
      set(value: boolean) {
        mql.matches = value;
        listeners.forEach((fn) => fn());
      },
    };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('closes the drawer when a navigation completes, unless told not to', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(StrctShell);
    fixture.detectChanges();
    const shell = fixture.debugElement.injector.get(StrctShellService);
    const router = TestBed.inject(Router);

    shell.mobileNavOpen.set(true);
    (router.events as Subject<Event>).next(new NavigationEnd(1, '/a', '/a'));
    expect(shell.mobileNavOpen()).toBe(false);

    fixture.componentRef.setInput('closeNavOnNavigate', false);
    fixture.detectChanges();
    shell.mobileNavOpen.set(true);
    (router.events as Subject<Event>).next(new NavigationEnd(2, '/b', '/b'));
    expect(shell.mobileNavOpen()).toBe(true);

    // The manual route, for an app that drives it itself.
    shell.closeNav();
    expect(shell.mobileNavOpen()).toBe(false);
  });

  it('moves the phone actions into a More menu, and keeps the ones that must stay', () => {
    const screen = media(false);

    @Component({
      imports: [StrctHeader, StrctHeaderAction],
      changeDetection: ChangeDetectionStrategy.Eager,
      template: `
        <strct-header>
          <ng-container *strctHeaderAction="{ label: 'Create', icon: 'plus', run: create }">
            <button class="act-create">Create</button>
          </ng-container>
          <ng-container *strctHeaderAction="{ label: 'Search', icon: 'search', run: search }">
            <button class="act-search">Search</button>
          </ng-container>
          <ng-container *strctHeaderAction="{ label: 'Alarms', overflow: 'never' }">
            <button class="act-alarms">Alarms</button>
          </ng-container>
        </strct-header>
      `,
    })
    class Host {
      ran: string[] = [];
      create = () => this.ran.push('create');
      search = () => this.ran.push('search');
    }

    TestBed.configureTestingModule({ providers: [StrctShellService] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // Wide: every action is in the header, and there is no More trigger.
    expect(el.querySelectorAll('.act-create, .act-search, .act-alarms').length).toBe(3);
    expect(el.querySelector('.strct-header__more')).toBeNull();

    screen.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.act-create')).toBeNull();
    expect(el.querySelector('.act-search')).toBeNull();
    expect(el.querySelector('.act-alarms')).toBeTruthy(); // overflow: never
    el.querySelector<HTMLElement>('.strct-header__more')!.click();
    fixture.detectChanges();

    const rows = [...el.querySelectorAll<HTMLElement>('strct-dropdown-item')];
    expect(rows.map((r) => r.textContent!.trim())).toEqual(['Create', 'Search']);
    rows[1].click();
    expect(fixture.componentInstance.ran).toEqual(['search']);
  });

  it('caps the drawer’s width, moves focus into it and hands it back', async () => {
    media(true); // the drawer breakpoint

    @Component({
      imports: [StrctShell, StrctHeader, StrctVerticalNav],
      changeDetection: ChangeDetectionStrategy.Eager,
      template: `
        <strct-shell>
          <strct-header />
          <strct-vertical-nav closeButton drawerMaxWidth="300px">
            <button class="first-entry">Hosts</button>
            <button class="last-entry">VMs</button>
          </strct-vertical-nav>
        </strct-shell>
      `,
    })
    class Host {}

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const shell = fixture.debugElement.children[0].injector.get(StrctShellService);
    const nav = el.querySelector<HTMLElement>('strct-vertical-nav')!;
    const toggle = el.querySelector<HTMLElement>('.strct-header__drawer-toggle')!;

    expect(nav.style.getPropertyValue('--strct-vnav-drawer-max')).toBe('300px');
    expect(nav.querySelector('.strct-vnav__close')).toBeTruthy();
    expect(nav.getAttribute('aria-modal')).toBeNull(); // closed: not a dialog

    toggle.focus();
    shell.mobileNavOpen.set(true);
    fixture.detectChanges();
    expect(nav.getAttribute('aria-modal')).toBe('true');
    expect(nav.getAttribute('role')).toBe('dialog');

    // Focus lands on the first thing inside, after the drawer has painted.
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    expect(document.activeElement).toBe(nav.querySelector('.strct-vnav__close'));

    // Tab from the last entry cycles back inside rather than leaving.
    const last = nav.querySelector<HTMLElement>('.last-entry')!;
    last.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    last.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);

    // The close control closes it, and focus goes back to what opened it.
    nav.querySelector<HTMLElement>('.strct-vnav__close')!.click();
    fixture.detectChanges();
    expect(shell.mobileNavOpen()).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });
});

/**
 * 7.27.0. The shell publishes the body's own column geometry so a full-bleed
 * strip above it (`strct-state-ribbon`) can draw its dividers on the frame
 * instead of on numbers typed a second time. jsdom has no layout, so the
 * widths here are stubbed and the real pixel alignment is measured in
 * `scripts/state-ribbon.mjs`. What this pins is the selection rule.
 */
describe('StrctShell — the frame it publishes', () => {
  class FakeResizeObserver {
    static last: FakeResizeObserver | null = null;
    readonly observed: Element[] = [];
    /** What was first observed while the observer was delivering. */
    readonly duringDelivery: Element[] = [];
    private delivering = false;
    constructor(private readonly cb: () => void) {
      FakeResizeObserver.last = this;
    }
    observe(target: Element): void {
      this.observed.push(target);
      if (this.delivering) this.duringDelivery.push(target);
    }
    unobserve(target: Element): void {
      const at = this.observed.indexOf(target);
      if (at >= 0) this.observed.splice(at, 1);
    }
    disconnect(): void {
      this.observed.length = 0;
    }
    fire(): void {
      this.delivering = true;
      try {
        this.cb();
      } finally {
        this.delivering = false;
      }
    }
  }

  let previous: unknown;

  beforeEach(() => {
    previous = (globalThis as Record<string, unknown>)['ResizeObserver'];
    (globalThis as Record<string, unknown>)['ResizeObserver'] = FakeResizeObserver;
    FakeResizeObserver.last = null;
  });

  afterEach(() => {
    (globalThis as Record<string, unknown>)['ResizeObserver'] = previous;
  });

  /** jsdom measures nothing, so each region is told how wide it is. */
  const widen = (el: HTMLElement, width: number): void => {
    el.getBoundingClientRect = () => ({ width, height: 0, x: 0, y: 0 }) as DOMRect;
  };

  @Component({
    imports: [StrctShell, StrctHeader],
    changeDetection: ChangeDetectionStrategy.Eager,
    template: `
      <strct-shell>
        <strct-header>App</strct-header>
        <div class="rail" style="flex: none"></div>
        <div class="panel" style="flex: none"></div>
        <div class="content" style="flex-grow: 1"></div>
      </strct-shell>
    `,
  })
  class Host {}

  const build = () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const shell = fixture.debugElement
      .query((d) => d.nativeElement?.tagName?.toLowerCase() === 'strct-shell')
      .injector.get(StrctShellService);
    return { fixture, root, shell };
  };

  it('reports the fixed regions that lead the body, and stops at the one that grows', () => {
    const { fixture, root, shell } = build();
    widen(root.querySelector('.rail') as HTMLElement, 70);
    widen(root.querySelector('.panel') as HTMLElement, 324);
    widen(root.querySelector('.content') as HTMLElement, 1046);

    FakeResizeObserver.last!.fire();
    fixture.detectChanges();

    // The content column grows, so it is not a lead column — and neither is
    // anything after it, which keeps a right-hand sidebar out of the list.
    expect(shell.leadColumns()).toEqual([70, 324]);
  });

  it('drops a region that has left the flow, the way the drawer does on a phone', () => {
    const { fixture, root, shell } = build();
    const rail = root.querySelector('.rail') as HTMLElement;
    const panel = root.querySelector('.panel') as HTMLElement;
    widen(rail, 70);
    widen(panel, 324);
    widen(root.querySelector('.content') as HTMLElement, 1046);
    FakeResizeObserver.last!.fire();
    fixture.detectChanges();
    expect(shell.leadColumns()).toEqual([70, 324]);

    // The drawer goes `position: fixed` under 769px: it stops holding a
    // column open, so the ribbon must stop drawing a divider for it.
    panel.style.position = 'fixed';
    FakeResizeObserver.last!.fire();
    fixture.detectChanges();
    expect(shell.leadColumns()).toEqual([70]);

    rail.style.display = 'none';
    FakeResizeObserver.last!.fire();
    fixture.detectChanges();
    expect(shell.leadColumns()).toEqual([]);
  });

  it('watches the body and each of its regions, so either resizing is noticed', () => {
    const { root } = build();
    const watched = FakeResizeObserver.last!.observed;
    expect(watched).toContain(root.querySelector('.strct-shell__main'));
    expect(watched).toContain(root.querySelector('.rail'));
    expect(watched).toContain(root.querySelector('.panel'));
  });

  // 8.9.1. An observation begun while the observer is delivering is only
  // delivered in that pass when its target is deeper than the one delivered.
  // A sibling region is not, so Chrome reported "ResizeObserver loop completed
  // with undelivered notifications" on every page load of an app whose
  // navigation was drawn a frame after its content. `scripts/console-quiet.mjs`
  // reads the console itself; this pins where the observing happens.
  it('never starts watching a region from inside a delivery', async () => {
    const { root, shell } = build();
    const body = root.querySelector('.strct-shell__main') as HTMLElement;
    const late = document.createElement('nav');
    late.style.flex = 'none';
    widen(late, 263);
    widen(root.querySelector('.rail') as HTMLElement, 70);
    widen(root.querySelector('.panel') as HTMLElement, 324);
    body.insertBefore(late, body.firstChild);

    // The resize the new region causes can be delivered before anything else
    // has run. It must not be where the region is picked up.
    FakeResizeObserver.last!.fire();
    expect(FakeResizeObserver.last!.duringDelivery).toEqual([]);
    // It is measured all the same: it is in the body, whoever watches it.
    expect(shell.leadColumns()).toEqual([263, 70, 324]);

    // The change to the list of children is what picks it up, between frames.
    await Promise.resolve();
    expect(FakeResizeObserver.last!.observed).toContain(late);
    expect(FakeResizeObserver.last!.duringDelivery).toEqual([]);
  });

  it('stops watching a region that has left, and takes its column out', async () => {
    const { root, shell } = build();
    const rail = root.querySelector('.rail') as HTMLElement;
    widen(rail, 70);
    widen(root.querySelector('.panel') as HTMLElement, 324);
    FakeResizeObserver.last!.fire();
    expect(shell.leadColumns()).toEqual([70, 324]);

    rail.remove();
    await Promise.resolve();
    expect(FakeResizeObserver.last!.observed).not.toContain(rail);
    // No resize is needed to notice: the list of children changed.
    expect(shell.leadColumns()).toEqual([324]);
  });

  it('keeps the body as the row that grows when no ribbon is projected', () => {
    const { root } = build();
    const shellEl = root.querySelector('strct-shell') as HTMLElement;
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
    const rule = /\.strct-shell\s*\{[^}]*\}/.exec(css)?.[0] ?? '';
    // Four rows with every child pinned. Left to auto-placement, row 2 would
    // go to the body whenever no ribbon is there and the body would stop
    // being the 1fr row.
    expect(rule).toContain('grid-template-rows: auto auto 1fr auto');
    expect(css).toMatch(/\.strct-shell > \.strct-shell__main\s*\{\s*grid-row: 3;/);
    expect(css).toMatch(/\.strct-shell > strct-header\s*\{\s*grid-row: 1;/);
    expect(shellEl.querySelector('strct-state-ribbon')).toBeNull();
  });
});
