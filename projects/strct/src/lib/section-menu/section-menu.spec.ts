import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { StrctMenuLink, StrctMenuSection, StrctSectionMenu } from './section-menu';

const sections: StrctMenuSection[] = [
  {
    label: 'Compute',
    icon: 'cpu',
    items: [
      { id: 'hosts', label: 'Hosts', icon: 'host' },
      { id: 'vms', label: 'VMs', icon: 'vm' },
    ],
  },
  { label: 'Storage', expanded: false, items: [{ id: 'vol', label: 'Volumes' }] },
];

function make(extra: Record<string, unknown> = {}) {
  const f = TestBed.createComponent(StrctSectionMenu);
  f.componentRef.setInput('sections', sections);
  for (const [k, v] of Object.entries(extra)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f;
}

describe('StrctSectionMenu', () => {
  it('renders categories and only the items of expanded sections', () => {
    const host = make().nativeElement as HTMLElement;
    expect(host.querySelectorAll('.strct-sm__cat').length).toBe(2);
    expect(host.querySelectorAll('.strct-sm__item').length).toBe(2); // Storage collapsed
  });

  it('marks the active item', () => {
    const host = make({ activeId: 'vms' }).nativeElement as HTMLElement;
    const active = host.querySelectorAll('.strct-sm__item--active');
    expect(active.length).toBe(1);
    expect(active[0].textContent).toContain('VMs');
  });

  it('toggling a category reveals its items', () => {
    const f = make();
    const host = f.nativeElement as HTMLElement;
    host.querySelectorAll<HTMLButtonElement>('.strct-sm__cat')[1].click();
    f.detectChanges();
    expect(host.querySelectorAll('.strct-sm__item').length).toBe(3);
  });

  it('renders static labels and all items when collapsible is false', () => {
    const host = make({ collapsible: false }).nativeElement as HTMLElement;
    expect(host.querySelectorAll('.strct-sm__cat').length).toBe(0);
    expect(host.querySelectorAll('.strct-sm__cat-static').length).toBe(2);
    expect(host.querySelectorAll('.strct-sm__item').length).toBe(3);
  });

  it('hides icons when showIcons is false', () => {
    const host = make({ showIcons: false }).nativeElement as HTMLElement;
    expect(host.querySelector('.strct-sm__item-icon')).toBeNull();
  });

  it('selecting an item emits select and sets activeId', () => {
    const f = make();
    let picked: StrctMenuLink | undefined;
    f.componentInstance.select.subscribe((i: StrctMenuLink) => (picked = i));
    (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.strct-sm__item')!.click();
    f.detectChanges();
    expect(picked?.id).toBe('hosts');
    expect(f.componentInstance.activeId()).toBe('hosts');
  });

  it('renders trailing badge / dot / trailingIcon per item (FR-NAV-02)', () => {
    const f = TestBed.createComponent(StrctSectionMenu);
    f.componentRef.setInput('sections', [
      {
        label: 'Settings',
        items: [
          { id: 'general', label: 'General', dot: true, dotStatus: 'warning' },
          { id: 'net', label: 'Network', trailingIcon: 'sync', badge: 3, badgeStatus: 'critical' },
          { id: 'plain', label: 'Plain' },
        ],
      },
    ] satisfies StrctMenuSection[]);
    f.detectChanges();
    const host = f.nativeElement as HTMLElement;
    expect(host.querySelector('.strct-sm__dot--warning')).toBeTruthy();
    expect(host.querySelector('.strct-sm__trailing')).toBeTruthy();
    const badge = host.querySelector('.strct-sm__badge--critical');
    expect(badge?.textContent?.trim()).toBe('3');
    // the plain item carries none of the trailing cues
    const rows = host.querySelectorAll('.strct-sm__item');
    const plain = rows[rows.length - 1];
    expect(plain.querySelector('.strct-sm__badge, .strct-sm__dot, .strct-sm__trailing')).toBeNull();
  });
});

// FR-52-06 — a page with an address of its own has to be openable in a new
// tab, as the rail beside this menu already is.
describe('StrctSectionMenu — entries that are real links', () => {
  const routed: StrctMenuSection[] = [
    {
      label: 'Backup',
      items: [
        { id: 'policies', label: 'Policies', routerLink: '/backup/policies' },
        { id: 'repos', label: 'Repository nodes', href: '/backup/repos' },
        { id: 'jobs', label: 'Jobs' },
        { id: 'off', label: 'Archive', routerLink: '/backup/archive', disabled: true },
      ],
    },
  ];

  function build() {
    // A catch-all route: a routerLink row really does navigate when it is
    // clicked, and a router with no routes rejects — which fails the run.
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(StrctSectionMenu);
    fixture.componentRef.setInput('sections', routed);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders a router destination as an anchor and the rest as buttons', () => {
    const { el } = build();
    const rows = [...el.querySelectorAll<HTMLElement>('.strct-sm__item')];
    expect(rows.map((r) => r.tagName)).toEqual(['A', 'A', 'BUTTON', 'BUTTON']);
    expect(rows[0].getAttribute('href')).toBe('/backup/policies');
    expect(rows[1].getAttribute('href')).toBe('/backup/repos');
    // A disabled entry has no destination to offer.
    expect(rows[3].hasAttribute('href')).toBe(false);
  });

  it('still emits select on a plain click, and marks the active entry', () => {
    const { fixture, el } = build();
    const picked: string[] = [];
    fixture.componentInstance.select.subscribe((item: StrctMenuLink) => picked.push(item.id));
    const link = el.querySelector<HTMLElement>('.strct-sm__item')!;

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    fixture.detectChanges();
    expect(picked).toEqual(['policies']);
    expect(fixture.componentInstance.activeId()).toBe('policies');
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('leaves a middle-click or ⌘-click to the browser', () => {
    const { fixture, el } = build();
    const picked: string[] = [];
    fixture.componentInstance.select.subscribe((item: StrctMenuLink) => picked.push(item.id));
    const link = el.querySelector<HTMLElement>('.strct-sm__item')!;

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 1 }));
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0, metaKey: true }));
    fixture.detectChanges();
    expect(picked).toEqual([]);
    expect(fixture.componentInstance.activeId()).toBeNull();
  });
});

// BUG-58-06: the same as the rail beside it — the attribute the template
// writes is the directive's to clear, so it has to come from the directive.
describe('StrctSectionMenu — the current page survives the router', () => {
  it('keeps aria-current="page" after the navigation settles', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const fixture = TestBed.createComponent(StrctSectionMenu);
    fixture.componentRef.setInput('sections', [
      {
        label: 'Backup',
        items: [{ id: 'policies', label: 'Policies', routerLink: '/backup/policies' }],
      },
    ] satisfies StrctMenuSection[]);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a.strct-sm__item')!;

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(link.getAttribute('aria-current')).toBe('page');
  });
});

// BUG-59-02: RouterLinkActive matches by prefix, so with an explicit activeId
// the parent path of the current page was marked current as well.
describe('StrctSectionMenu — activeId is the only source when it is set', () => {
  const nested: StrctMenuSection[] = [
    {
      label: 'Backup',
      items: [
        { id: 'backup', label: 'Protection overview', routerLink: '/backup' },
        { id: 'backup-vms', label: 'Protected VMs', routerLink: '/backup/vms' },
        { id: 'backup-pol', label: 'Policies', routerLink: '/backup/policies' },
      ],
    },
  ];

  const build = async (activeId: string | null, url: string) => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    const fixture = TestBed.createComponent(StrctSectionMenu);
    fixture.componentRef.setInput('sections', nested);
    fixture.componentRef.setInput('activeId', activeId);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      current: [...el.querySelectorAll('.strct-sm__item')].filter(
        (a) => a.getAttribute('aria-current') === 'page',
      ),
      active: [...el.querySelectorAll('.strct-sm__item--active')],
    };
  };

  it('marks exactly the entry activeId names, under a deeper URL', async () => {
    const { current, active } = await build('backup-vms', '/backup/vms/vm-1');
    expect(current.map((a) => a.textContent?.trim())).toEqual(['Protected VMs']);
    expect(active.map((a) => a.textContent?.trim())).toEqual(['Protected VMs']);
  });

  it('leaves it to the router when there is no activeId', async () => {
    const { current } = await build(null, '/backup/policies');
    // The router matches by prefix, which is its documented behaviour: the
    // overview and the page itself. What matters is that it still writes one.
    expect(current.length).toBeGreaterThanOrEqual(1);
    expect(current.map((a) => a.textContent?.trim())).toContain('Policies');
  });
});

describe('StrctSectionMenu — a line that says what it is set to', () => {
  // FR-79-01: a line says what its section is set to.
  it('draws a value on the line, after the label and before every trailing cue', () => {
    const valued: StrctMenuSection[] = [
      {
        label: 'Hardware',
        items: [
          { id: 'cpu', label: 'Processor', value: '8 vCPU', dot: true, trailingIcon: 'lock' },
        ],
      },
    ];
    const f = TestBed.createComponent(StrctSectionMenu);
    f.componentRef.setInput('sections', valued);
    f.detectChanges();
    const item = (f.nativeElement as HTMLElement).querySelector('.strct-sm__item')!;
    const value = item.querySelector('.strct-sm__value')!;
    expect(value.textContent?.trim()).toBe('8 vCPU');
    // All three cues coexist — the point of the FR: a badge used as a value
    // used to take the dot's place.
    expect(item.querySelector('.strct-sm__dot')).toBeTruthy();
    expect(item.querySelector('.strct-sm__trailing')).toBeTruthy();
    const at = (cls: string) => [...item.children].findIndex((c) => c.classList.contains(cls));
    expect(at('strct-sm__value')).toBeGreaterThan(at('strct-sm__item-label'));
    expect(at('strct-sm__value')).toBeLessThan(at('strct-sm__trailing'));
  });

  it('puts the value in the line’s name, after the label, and leaves a nameless line alone', () => {
    const valued: StrctMenuSection[] = [
      {
        label: 'Hardware',
        items: [
          { id: 'cpu', label: 'Processor', value: '8 vCPU' },
          { id: 'disks', label: 'Hard drives', value: '2 drives', badge: 3 },
          { id: 'plain', label: 'Firmware' },
        ],
      },
    ];
    const f = TestBed.createComponent(StrctSectionMenu);
    f.componentRef.setInput('sections', valued);
    f.detectChanges();
    const items = (f.nativeElement as HTMLElement).querySelectorAll('.strct-sm__item');
    expect(items[0].getAttribute('aria-label')).toBe('Processor, 8 vCPU');
    // A chip keeps the place in the name it already had.
    expect(items[1].getAttribute('aria-label')).toBe('Hard drives, 2 drives, 3');
    // No value, no composed name: the line keeps the one the DOM gives it.
    expect(items[2].getAttribute('aria-label')).toBeNull();
  });

  // FR-79-02: the step a settings window needs.
  it('density="compact" marks the nav, and comfortable is the default', () => {
    expect((make().nativeElement as HTMLElement).querySelector('.strct-sm--compact')).toBeNull();
    const compact = make({ density: 'compact' }).nativeElement as HTMLElement;
    expect(compact.querySelector('.strct-sm--compact')).toBeTruthy();
  });
});

// FR-80-07 — the same rule across the library: a menu entry's destination can
// carry its query.
describe('StrctSectionMenu — an entry with a query', () => {
  it('renders the whole address and knows it is the active one', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const router = TestBed.inject(Router);
    const f = TestBed.createComponent(StrctSectionMenu);
    const link: StrctMenuLink = {
      id: 'configure',
      label: 'Configuration',
      routerLink: router.parseUrl('/objects/host-3?tab=configure'),
    };
    f.componentRef.setInput('sections', [{ label: 'Host', items: [link] }]);
    f.detectChanges();
    const a = (f.nativeElement as HTMLElement).querySelector('a.strct-sm__item')!;
    expect(a.getAttribute('href')).toBe('/objects/host-3?tab=configure');

    await router.navigateByUrl('/objects/host-3?tab=configure');
    f.detectChanges();
    expect(a.classList).toContain('strct-sm__item--active');
  });
});

/**
 * The host is an inline element, so a consumer's `max-height` and `overflow`
 * did nothing without a `display` beside them. jsdom has no layout: what is
 * read here is the arithmetic, and `scripts/settings-density.mjs` scrolls the
 * real thing in Chrome.
 */
describe('StrctSectionMenu — a menu that scrolls itself', () => {
  const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect;
  /** A 100px box, with the active row `at` px from the box's top. */
  function place(host: HTMLElement, at: number) {
    host.getBoundingClientRect = () => rect(0, 100);
    host.querySelectorAll<HTMLElement>('.strct-sm__item').forEach((row) => {
      row.getBoundingClientRect = () => rect(at, at + 30);
    });
  }

  it('is off by default', () => {
    const host = make().nativeElement as HTMLElement;
    expect(host.classList).toContain('strct-sm-host');
    expect(host.classList).not.toContain('strct-sm-host--scrolls');
    expect((make({ scrollable: true }).nativeElement as HTMLElement).classList).toContain(
      'strct-sm-host--scrolls',
    );
  });

  it('brings the active item into view, by as much as it is out of it', () => {
    const f = make({ scrollable: true });
    const host = f.nativeElement as HTMLElement;
    place(host, 150);
    f.componentRef.setInput('activeId', 'vms');
    f.detectChanges();
    expect(host.scrollTop).toBe(80);
    place(host, -20);
    f.componentRef.setInput('activeId', 'hosts');
    f.detectChanges();
    expect(host.scrollTop).toBe(60);
  });

  it('leaves the scroll alone when the sections refresh under it', () => {
    const f = make({ scrollable: true, activeId: 'vms' });
    const host = f.nativeElement as HTMLElement;
    place(host, 150);
    f.componentRef.setInput('sections', [...sections]);
    f.detectChanges();
    expect(host.scrollTop).toBe(0);
  });

  it('never scrolls a menu that was not asked to', () => {
    const f = make();
    const host = f.nativeElement as HTMLElement;
    place(host, 150);
    f.componentRef.setInput('activeId', 'vms');
    f.detectChanges();
    expect(host.scrollTop).toBe(0);
  });
});
