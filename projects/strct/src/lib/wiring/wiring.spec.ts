import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctWiring, StrctWiringLink, StrctWiringNode, StrctWiringPortEvent } from './wiring';

const FABRIC: StrctWiringNode[] = [
  {
    id: 'hv1',
    label: 'HV-PRD-01',
    sublabel: 'SETswitch',
    column: 0,
    ports: [
      { id: 'p1', label: 'SLOT 3 Port 1', meta: '25G · RDMA', status: 'success' },
      { id: 'p2', label: 'SLOT 3 Port 2', meta: 'PFC 3', status: 'critical' },
    ],
  },
  {
    id: 'tora',
    label: 'tor-a',
    sublabel: 'Nexus 93180',
    column: 1,
    ports: [
      { id: 'a11', label: 'Eth1/11' },
      { id: 'a12', label: 'Eth1/12' },
    ],
  },
];

const LINKS: StrctWiringLink[] = [
  { id: 'l1', from: 'p1', to: 'a11', status: 'success' },
  { id: 'l2', from: 'p2', to: 'a12', status: 'critical', label: 'PFC 3 ≠ 4' },
];

@Component({
  imports: [StrctWiring],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-wiring
      [nodes]="nodes"
      [links]="links"
      [columns]="columns"
      [navigable]="navigable"
      [isolate]="isolate"
      [label]="label"
      [(selected)]="selected"
      (portActivate)="lastPort = $event"
    />
  `,
})
class HostComponent {
  nodes: StrctWiringNode[] = FABRIC;
  links: StrctWiringLink[] = LINKS;
  columns: string[] | null = ['Nodes', 'Switches'];
  navigable = false;
  isolate = true;
  label = '';
  selected = signal<string | null>(null);
  lastPort: StrctWiringPortEvent | null = null;
}

function setup(patch: Partial<HostComponent> = {}) {
  const fixture = TestBed.createComponent(HostComponent);
  Object.assign(fixture.componentInstance, patch);
  fixture.detectChanges();
  return {
    fixture,
    host: fixture.nativeElement.querySelector('strct-wiring') as HTMLElement,
    vm: fixture.componentInstance,
  };
}

const port = (host: HTMLElement, id: string) =>
  host.querySelector<HTMLElement>(`[data-wiring-port="${id}"]`)!;

describe('StrctWiring', () => {
  it('draws a card per device and a row per port, in column order', () => {
    const { host } = setup();
    expect(host.querySelectorAll('.strct-wiring__node').length).toBe(2);
    expect(host.querySelectorAll('[data-wiring-port]').length).toBe(4);
    const heads = [...host.querySelectorAll('.strct-wiring__colhead')].map((h) =>
      h.textContent?.trim(),
    );
    expect(heads).toEqual(['Nodes', 'Switches']);
    expect(host.querySelector('.strct-wiring__portmeta')?.textContent?.trim()).toBe('25G · RDMA');
  });

  it('derives the columns from the cabling when no device declares one', () => {
    const { host } = setup({
      nodes: [
        { id: 'a', label: 'hv-a', ports: [{ id: 'pa', label: 'nic0' }] },
        {
          id: 'b',
          label: 'leaf',
          ports: [
            { id: 'pb', label: 'Eth1/1' },
            { id: 'pc', label: 'Eth1/49' },
          ],
        },
        { id: 'c', label: 'spine', ports: [{ id: 'pd', label: 'Eth1/7' }] },
      ],
      links: [
        { id: 'x', from: 'pa', to: 'pb' },
        { id: 'y', from: 'pc', to: 'pd' },
      ],
      columns: ['Hosts', 'Leaf', 'Spine'],
    });
    const cols = [...host.querySelectorAll('.strct-wiring__col')];
    expect(cols.length).toBe(3);
    expect(
      cols.map((c) => c.querySelector('.strct-wiring__nodelabel')?.textContent?.trim()),
    ).toEqual(['hv-a', 'leaf', 'spine']);
  });

  it('tells each port where its cable lands, and says so when it has none', () => {
    const { host } = setup();
    expect(port(host, 'p2').querySelector('.strct-wiring__sr')?.textContent).toContain(
      '→ tor-a Eth1/12, critical — PFC 3 ≠ 4',
    );
    const { host: lone } = setup({ links: [] });
    expect(lone.querySelector('.strct-wiring__sr')?.textContent?.trim()).toBe('not wired');
  });

  it('neither draws nor announces a link whose far end is not on the map', () => {
    const { host } = setup({
      links: [{ id: 'ghost', from: 'p1', to: 'nowhere', status: 'critical' }],
    });
    expect(port(host, 'p1').querySelector('.strct-wiring__sr')?.textContent?.trim()).toBe(
      'not wired',
    );
  });

  it('keeps no tab stop at all unless navigable', () => {
    const { host } = setup();
    expect(host.querySelectorAll('button').length).toBe(0);
    const { host: live } = setup({ navigable: true });
    expect(live.querySelectorAll('button').length).toBe(4);
    const stops = [...live.querySelectorAll('button')].filter((b) => b.tabIndex === 0);
    expect(stops.length).toBe(1);
  });

  it('selects the cable a port is on, and reports the port with it', () => {
    const { host, vm } = setup({ navigable: true });
    port(host, 'p2').click();
    expect(vm.selected()).toBe('l2');
    expect(vm.lastPort?.port.id).toBe('p2');
    expect(vm.lastPort?.node.id).toBe('hv1');
    expect(vm.lastPort?.links.map((l) => l.id)).toEqual(['l2']);
  });

  it('does not guess which cable a port with more than one is', () => {
    const { host, vm } = setup({
      navigable: true,
      links: [
        { id: 'l1', from: 'p1', to: 'a11' },
        { id: 'l2', from: 'p1', to: 'a12' },
      ],
    });
    port(host, 'p1').click();
    expect(vm.selected()).toBe(null);
    expect(vm.lastPort?.links.map((l) => l.id)).toEqual(['l1', 'l2']);
  });

  it('a read-only map reports nothing when a port is clicked', () => {
    const { host, vm } = setup({ navigable: false });
    port(host, 'p2').click();
    expect(vm.selected()).toBe(null);
    expect(vm.lastPort).toBe(null);
  });

  it('marks both ends of the selection, each on the edge its cable uses', () => {
    const { fixture, host, vm } = setup({ navigable: true });
    vm.selected.set('l2');
    fixture.detectChanges();
    const on = [...host.querySelectorAll('.strct-wiring__port--on')];
    expect(on.map((p) => p.getAttribute('data-wiring-port')).sort()).toEqual(['a12', 'p2']);
    expect(port(host, 'p2').classList).toContain('strct-wiring__port--on-end');
    expect(port(host, 'a12').classList).toContain('strct-wiring__port--on-start');
  });

  it('isolates only while something is selected, and only when asked', () => {
    const { fixture, host, vm } = setup();
    expect(host.classList).not.toContain('strct-wiring--isolated');
    vm.selected.set('l2');
    fixture.detectChanges();
    expect(host.classList).toContain('strct-wiring--isolated');

    const { fixture: f2, host: h2, vm: vm2 } = setup({ isolate: false });
    vm2.selected.set('l2');
    f2.detectChanges();
    expect(h2.classList).not.toContain('strct-wiring--isolated');
  });

  it('does not isolate for a selection this map is not drawing', () => {
    // A filter that hides the selected cable would otherwise dim every cable
    // and lift none of them.
    const { fixture, host, vm } = setup();
    vm.selected.set('l2');
    fixture.detectChanges();
    expect(host.classList).toContain('strct-wiring--isolated');

    // The same selection, against a map drawing only the other cable.
    const filtered = setup({ links: [LINKS[0]], selected: signal<string | null>('l2') });
    expect(filtered.host.classList).not.toContain('strct-wiring--isolated');
    expect(filtered.host.querySelectorAll('.strct-wiring__port--on').length).toBe(0);
  });

  it('→ follows the cable, ↓ walks the column, Home/End jump to its ends', () => {
    const { host } = setup({ navigable: true });
    const press = (from: string, key: string) => {
      const el = port(host, from);
      el.focus();
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      return document.activeElement?.getAttribute('data-wiring-port');
    };
    expect(press('p1', 'ArrowRight')).toBe('a11');
    expect(press('a11', 'ArrowLeft')).toBe('p1');
    expect(press('p1', 'ArrowDown')).toBe('p2');
    expect(press('p2', 'ArrowDown')).toBe('p1');
    expect(press('p2', 'Home')).toBe('p1');
    expect(press('p1', 'End')).toBe('p2');
  });

  it('→ falls through to the next column where a port has no cable that way', () => {
    const { host } = setup({
      navigable: true,
      links: [],
    });
    const el = port(host, 'p2');
    el.focus();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement?.getAttribute('data-wiring-port')).toBe('a11');
  });

  it('Enter and Space act on the port the keyboard is on', () => {
    for (const key of ['Enter', ' ']) {
      const { host, vm } = setup({ navigable: true });
      const el = port(host, 'p2');
      el.focus();
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      expect(vm.selected()).toBe('l2');
    }
  });

  it('hides the cables from assistive tech and summarises the map instead', () => {
    const { host } = setup({ label: 'as LLDP heard them' });
    expect(host.querySelector('.strct-wiring__links')?.getAttribute('aria-hidden')).toBe('true');
    expect(host.getAttribute('role')).toBe('group');
    const label = host.getAttribute('aria-label') ?? '';
    expect(label).toContain('2 devices');
    expect(label).toContain('4 ports');
    expect(label).toContain('2 links');
    expect(label).toContain('as LLDP heard them');
  });

  it('says so when there is nothing to draw', () => {
    const { host } = setup({ nodes: [], links: [] });
    expect(host.querySelector('.strct-wiring__empty')?.textContent?.trim()).toBe(
      'No wiring to show.',
    );
    expect(host.querySelector('.strct-wiring__map')).toBe(null);
  });
});

// FR-72-02 (HyperStruct, against 7.7.0): a port with no cable says what the
// consumer knows. On a map read from LLDP "not wired" claims a fact the page
// does not have — nothing was heard, which is unknown, not absent.
describe('StrctWiring — a port with no cable', () => {
  const nodes: StrctWiringNode[] = [
    {
      id: 'hv1',
      label: 'HV-PRD-01',
      column: 0,
      ports: [
        { id: 'p1', label: 'SLOT 3 Port 1' },
        { id: 'p2', label: 'SLOT 3 Port 2', unlinked: 'not patched' },
      ],
    },
  ];

  function build(patch: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(StrctWiring);
    fixture.componentRef.setInput('nodes', nodes);
    fixture.componentRef.setInput('links', []);
    for (const [k, v] of Object.entries(patch)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return (id: string) =>
      el.querySelector(`[data-wiring-port="${id}"] .strct-wiring__sr`)!.textContent;
  }

  it('says "not wired" unless it is told otherwise', () => {
    expect(build()('p1')).toBe('not wired');
  });

  it("takes the map's own sentence for every port that sets none", () => {
    const said = build({ unlinkedText: 'nothing heard from a switch' });
    expect(said('p1')).toBe('nothing heard from a switch');
    // A port that knows its own answer keeps it.
    expect(said('p2')).toBe('not patched');
  });
});

// BUG-72-03 (HyperStruct, against 7.7.0): a device's name is its identity.
// The geometry is gated in scripts/wiring-map.mjs, which measured a
// 14-character host name at 12.09 x 273px — one glyph a line — beside a
// sublabel that could not shrink; here only the escape hatch is asserted,
// since jsdom has no layout to squeeze.
describe('StrctWiring — a device keeps its name', () => {
  it('carries the full name and reading in a title, for when either is cut', () => {
    const fixture = TestBed.createComponent(StrctWiring);
    fixture.componentRef.setInput('nodes', [
      {
        id: 'n1',
        label: 'PDASHPVGENC201',
        sublabel: 'SET DC2.mVS.Prd.Int.Mng.1, SET DC2.mVS.Prd.Int.Gen.1',
        ports: [{ id: 'p1', label: 'nic0' }],
      },
    ]);
    fixture.componentRef.setInput('links', []);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.strct-wiring__nodelabel')!.getAttribute('title')).toBe(
      'PDASHPVGENC201',
    );
    expect(el.querySelector('.strct-wiring__nodesub')!.getAttribute('title')).toBe(
      'SET DC2.mVS.Prd.Int.Mng.1, SET DC2.mVS.Prd.Int.Gen.1',
    );
  });
});

// FR-81-01 — the card behind a port. Where it lands and what it covers is
// measured in Chrome by scripts/wiring-detail.mjs; what a unit test holds is
// the contract: what is in the DOM, what points at what, and when the card
// comes and goes.
describe('StrctWiring — the card behind a port', () => {
  const DETAILED: StrctWiringNode[] = [
    {
      id: 'hv1',
      label: 'HV-PRD-01',
      column: 0,
      detail: {
        rows: [
          { label: 'Type', value: 'SETswitch' },
          { label: 'Teaming', value: 'Switch independent' },
        ],
      },
      ports: [
        {
          id: 'p1',
          label: 'SLOT 3 Port 1',
          meta: '25 GbE · up',
          detail: {
            title: 'SLOT 3 Port 1 · ConnectX-4 Lx',
            rows: [
              { label: 'MAC', value: '0c:42:a1:3b:77:04', mono: true },
              { label: 'Driver', value: 'mlx5_core 23.10' },
            ],
            note: 'Click to open it in Physical Adapters.',
          },
        },
        { id: 'p2', label: 'SLOT 3 Port 2' },
      ],
    },
    { id: 'tora', label: 'tor-a', column: 1, ports: [{ id: 'a11', label: 'Eth1/11' }] },
  ];
  const DLINKS: StrctWiringLink[] = [{ id: 'l1', from: 'p1', to: 'a11' }];
  const card = (host: HTMLElement) => host.querySelector('.strct-wiring__card');

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function open(patch: Partial<HostComponent> = {}) {
    const s = setup({ nodes: DETAILED, links: DLINKS, navigable: true, ...patch });
    return s;
  }

  it('is not there until a pointer rests on the port', () => {
    const { host, fixture } = open();
    expect(card(host)).toBeNull();
    port(host, 'p1').dispatchEvent(new Event('pointerenter'));
    fixture.detectChanges();
    expect(card(host)).toBeNull(); // still inside the delay
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
    expect(card(host)!.querySelector('.strct-wiring__cardhead')!.textContent!.trim()).toBe(
      'SLOT 3 Port 1 · ConnectX-4 Lx',
    );
    const rows = [...card(host)!.querySelectorAll('.strct-wiring__cardvalue')].map((el) =>
      el.textContent!.trim(),
    );
    expect(rows).toEqual(['0c:42:a1:3b:77:04', 'mlx5_core 23.10']);
    expect(card(host)!.querySelector('.strct-wiring__cardnote')!.textContent!.trim()).toBe(
      'Click to open it in Physical Adapters.',
    );
  });

  it('focus opens it without the delay, and Escape dismisses it', () => {
    const { host, fixture } = open();
    port(host, 'p1').dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(card(host)).toBeNull();
  });

  // 8.9.1. The grace a leave starts was written over by the next leave and
  // never cancelled. On the way from a port to its card the pointer crosses
  // other ports; one without a card of its own gives a second leave and
  // nothing in between, and the first grace then ran out under the pointer.
  it('a second leave does not leave the first one counting', () => {
    const { host, fixture } = open();
    port(host, 'p1').dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();

    port(host, 'p1').dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(100);
    // p2 has no card: entering it starts nothing, leaving it is a second leave.
    port(host, 'p2').dispatchEvent(new Event('pointerenter'));
    port(host, 'p2').dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(40);
    // The pointer reaches the card 140ms after it left the port: in time.
    card(host)!.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
  });

  it('a card that focus opens is not closed by a leave from before it', () => {
    const { host, fixture } = open();
    port(host, 'p2').dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(50);
    port(host, 'p2').dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(50);
    port(host, 'p1').focus();
    port(host, 'p1').dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
  });

  // 8.9.1. A card lies over other ports. When Escape takes it away the
  // pointer is on one of them, and the browser reports that as `pointerenter`
  // although nothing moved; 300ms later that port's card stood where the
  // dismissed one had been. Chrome sends no `pointermove` for this (measured
  // in scripts/wiring-detail.mjs), so that event is what a real move is.
  describe('once Escape has dismissed it', () => {
    const UNDER: StrctWiringNode[] = [
      DETAILED[0],
      {
        id: 'tora',
        label: 'tor-a',
        column: 1,
        ports: [
          {
            id: 'a11',
            label: 'Eth1/11',
            detail: { title: 'tor-a Eth1/11', rows: [{ label: 'Speed', value: '25 GbE' }] },
          },
        ],
      },
    ];
    const title = (host: HTMLElement) =>
      card(host)?.querySelector('.strct-wiring__cardhead')?.textContent?.trim() ?? null;

    const dismissed = () => {
      const s = open({ nodes: UNDER });
      port(s.host, 'p1').dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(350);
      s.fixture.detectChanges();
      expect(title(s.host)).toBe('SLOT 3 Port 1 · ConnectX-4 Lx');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      s.fixture.detectChanges();
      expect(card(s.host)).toBeNull();
      return s;
    };

    it('the port it was lying on does not open in its place', () => {
      const { host, fixture } = dismissed();
      // What the browser sends when the card is gone from under the pointer.
      port(host, 'a11').dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(2000);
      fixture.detectChanges();
      expect(card(host)).toBeNull();
    });

    it('a pointer that really moves gets that port its card, after the usual rest', () => {
      const { host, fixture } = dismissed();
      port(host, 'a11').dispatchEvent(new Event('pointerenter'));
      document.dispatchEvent(new Event('pointermove'));
      vi.advanceTimersByTime(150);
      fixture.detectChanges();
      expect(card(host)).toBeNull(); // still inside the delay
      vi.advanceTimersByTime(200);
      fixture.detectChanges();
      expect(title(host)).toBe('tor-a Eth1/11');
    });

    it('a pointer that left before it moved opens nothing', () => {
      const { host, fixture } = dismissed();
      port(host, 'a11').dispatchEvent(new Event('pointerenter'));
      port(host, 'a11').dispatchEvent(new Event('pointerleave'));
      document.dispatchEvent(new Event('pointermove'));
      vi.advanceTimersByTime(2000);
      fixture.detectChanges();
      expect(card(host)).toBeNull();
    });

    it('hover is itself again after the first move', () => {
      const { host, fixture } = dismissed();
      document.dispatchEvent(new Event('pointermove'));
      port(host, 'p1').dispatchEvent(new Event('pointerenter'));
      vi.advanceTimersByTime(350);
      fixture.detectChanges();
      expect(title(host)).toBe('SLOT 3 Port 1 · ConnectX-4 Lx');
    });

    it('focus still opens a card at once: the keyboard did go there', () => {
      const { host, fixture } = dismissed();
      port(host, 'a11').dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      expect(title(host)).toBe('tor-a Eth1/11');
    });
  });

  it('a scroll closes it only when it moves the port', async () => {
    vi.useRealTimers();
    const { host, fixture } = open();
    const at = { left: 100, top: 200 };
    const p1 = port(host, 'p1');
    p1.getBoundingClientRect = () => new DOMRect(at.left, at.top, 80, 20);
    // Focus scrolls a port into view, and the event for that comes a frame
    // later: before the card is measured, or after.
    p1.dispatchEvent(new FocusEvent('focus'));
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(card(host)).toBeTruthy();
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
    at.top = 150;
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(card(host)).toBeNull();
  });

  it('the pointer can travel into the card without it closing', () => {
    const { host, fixture } = open();
    port(host, 'p1').dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    const el = card(host)!;
    // Leaving the port starts a grace; entering the card cancels it.
    port(host, 'p1').dispatchEvent(new Event('pointerleave'));
    el.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(card(host)).toBeTruthy();
    // Leaving the card itself does close it.
    el.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(card(host)).toBeNull();
  });

  it('one card at a time, the device head has one too', () => {
    const { host, fixture } = open();
    port(host, 'p1').dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    host.querySelector('.strct-wiring__nodehead')!.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(350);
    fixture.detectChanges();
    expect(host.querySelectorAll('.strct-wiring__card').length).toBe(1);
    expect(card(host)!.querySelector('.strct-wiring__cardhead')!.textContent!.trim()).toBe(
      'HV-PRD-01',
    );
  });

  it('every detail is text a reader has without hovering anything', () => {
    const { host } = open();
    // The device head carries one too, so ask for the port's own.
    const copy = host.querySelector<HTMLElement>('.strct-wiring__portrow .strct-wiring__detailsr')!;
    expect(copy.id).toMatch(/^strct-wd-\d+-p1$/);
    expect(copy.textContent!.trim()).toBe(
      'MAC: 0c:42:a1:3b:77:04, Driver: mlx5_core 23.10. Click to open it in Physical Adapters.',
    );
    expect(port(host, 'p1').getAttribute('aria-describedby')).toBe(copy.id);
    // A port without a detail says nothing new.
    expect(port(host, 'p2').getAttribute('aria-describedby')).toBeNull();
  });

  it('a map that sets no detail is the map it was', () => {
    const { host, fixture } = setup({ navigable: true });
    expect(host.querySelectorAll('.strct-wiring__detailsr').length).toBe(0);
    expect(port(host, 'p1').getAttribute('aria-describedby')).toBeNull();
    port(host, 'p1').dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(card(host)).toBeNull();
  });

  it('a click still means what it meant', () => {
    const { host, fixture, vm } = open();
    port(host, 'p1').click();
    fixture.detectChanges();
    expect(vm.lastPort?.port.id).toBe('p1');
    expect(vm.selected()).toBe('l1');
  });
});

/**
 * FR-95. Many devices: a closed one is its head, its cables fold into one line
 * per device it reaches, and the ones nobody asked about are drawn faint. The
 * pixels are `scripts/wiring-compact.mjs`; jsdom lays nothing out, so every
 * element here is handed the same box, which is enough for the lines to exist.
 */
describe('StrctWiring — devices drawn as their head (FR-95)', () => {
  const HOSTS: StrctWiringNode[] = [
    {
      id: 'h1',
      label: 'HV-01',
      sublabel: 'SETswitch',
      column: 0,
      collapsed: true,
      ports: [
        { id: 'h1p1', label: 'Port 1', status: 'success' },
        { id: 'h1p2', label: 'Port 2', status: 'critical' },
      ],
    },
    {
      id: 'h2',
      label: 'HV-02',
      column: 0,
      collapsed: true,
      ports: [
        { id: 'h2p1', label: 'Port 1' },
        { id: 'h2p2', label: 'Port 2' },
      ],
    },
    {
      id: 'sw',
      label: 'tor-a',
      column: 1,
      collapsed: true,
      ports: [
        { id: 's1', label: 'Eth1/1' },
        { id: 's2', label: 'Eth1/2' },
        { id: 's3', label: 'Eth1/3' },
        { id: 's4', label: 'Eth1/4' },
      ],
    },
  ];
  const CABLES: StrctWiringLink[] = [
    { id: 'c1', from: 'h1p1', to: 's1', status: 'success', label: 'up' },
    { id: 'c2', from: 'h1p2', to: 's2' },
    { id: 'c3', from: 'h2p1', to: 's3', status: 'success' },
    { id: 'c4', from: 'h2p2', to: 's4', status: 'warning', label: '6 flaps' },
  ];

  @Component({
    imports: [StrctWiring],
    template: `
      <strct-wiring
        [nodes]="nodes()"
        [links]="links()"
        navigable
        [(selected)]="selected"
        (nodeActivate)="activated.push($event.id)"
        (linkActivate)="link = $event.id"
      />
    `,
  })
  class ManyHost {
    readonly nodes = signal(HOSTS);
    readonly links = signal(CABLES);
    readonly selected = signal<string | null>(null);
    activated: string[] = [];
    link = '';
  }

  async function many(patch: (vm: ManyHost) => void = () => undefined) {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 400, 20),
    );
    const fixture = TestBed.createComponent(ManyHost);
    patch(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    return {
      fixture,
      host,
      vm: fixture.componentInstance,
      head: (id: string) => host.querySelector<HTMLElement>(`[data-wiring-head="${id}"]`)!,
      lines: () =>
        [...host.querySelectorAll('.strct-wiring__link')].map(
          (l) =>
            /link--(neutral|success|accent|warning|critical)/.exec(l.getAttribute('class')!)![1],
        ),
    };
  }
  const open = (...ids: string[]) => HOSTS.map((n) => ({ ...n, collapsed: !ids.includes(n.id) }));
  const press = (el: HTMLElement, key: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  afterEach(() => vi.restoreAllMocks());

  it('draws no port of a collapsed device, and the worst of their tones on its head', async () => {
    const { host, head } = await many((vm) =>
      vm.nodes.set([...HOSTS.slice(0, 2), { ...HOSTS[2], status: 'accent' }]),
    );
    expect(host.querySelectorAll('[data-wiring-port]').length).toBe(0);
    expect(head('h1').classList).toContain('strct-wiring__nodehead--critical');
    expect(head('h2').classList).toContain('strct-wiring__nodehead--neutral');
    // Its own status wins over the ports'.
    expect(head('sw').classList).toContain('strct-wiring__nodehead--accent');
    expect(head('h1').querySelector('.strct-wiring__dot')).not.toBeNull();
  });

  it('folds the cables of a pair of closed devices into one line, in the worst tone', async () => {
    // Four cables, two hosts, one switch. The critical one is told by a port
    // of the closed host, not by the link: its dot is not there to say it.
    expect((await many()).lines()).toEqual(['warning', 'critical']);
  });

  it('keeps one line per cable between open ports, and per port of an open device', async () => {
    expect((await many((vm) => vm.nodes.set(open('h1', 'sw')))).lines().length).toBe(4);
    expect((await many((vm) => vm.nodes.set(open('h1')))).lines().length).toBe(3);
  });

  it('draws a folded line faint only when every cable in it is muted', async () => {
    const { host, fixture, vm } = await many();
    vm.links.set(CABLES.map((l) => ({ ...l, muted: true })));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host.querySelectorAll('.strct-wiring__link--muted').length).toBe(2);
    // One cable at full strength keeps its whole line at full strength.
    vm.links.set(CABLES.map((l) => ({ ...l, muted: l.id !== 'c1' })));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host.querySelectorAll('.strct-wiring__link--muted').length).toBe(1);
  });

  it('paints a muted line under the ones being read, whatever its tone', async () => {
    const { lines } = await many((vm) =>
      vm.links.set(CABLES.map((l) => ({ ...l, muted: l.id === 'c1' || l.id === 'c2' }))),
    );
    expect(lines()).toEqual(['critical', 'warning']);
  });

  it('a click on a folded line selects the worst cable in it', async () => {
    const { host, vm } = await many();
    host.querySelectorAll('.strct-wiring__hit')[0].dispatchEvent(new MouseEvent('click'));
    expect(vm.selected()).toBe('c4');
    expect(vm.link).toBe('c4');
  });

  it('marks the head a selected cable lands on when its port is not drawn', async () => {
    const { head } = await many((vm) => vm.selected.set('c1'));
    expect(head('h1').classList).toContain('strct-wiring__nodehead--on-end');
    expect(head('sw').classList).toContain('strct-wiring__nodehead--on-start');
    expect(head('h2').classList).not.toContain('strct-wiring__nodehead--on');
  });

  it('reports a device on click, Enter and Space, open or closed, and not while a key repeats', async () => {
    const { head, vm } = await many((m) => m.nodes.set(open('h2')));
    head('h1').click();
    press(head('h2'), 'Enter');
    press(head('sw'), ' ');
    head('sw').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }));
    expect(vm.activated).toEqual(['h1', 'h2', 'sw']);
  });

  it('keeps focus on the device that was opened', async () => {
    const { head, vm, fixture } = await many();
    const before = head('h1');
    before.focus();
    press(before, 'Enter');
    vm.nodes.set(open('h1'));
    fixture.detectChanges();
    expect(document.activeElement).toBe(before);
    expect(head('h1')).toBe(before);
    expect(before.getAttribute('aria-expanded')).toBe('true');
    expect(before.getAttribute('tabindex')).toBe('0');
  });

  it('is one stop in its column, and → lands on the head of a closed device', async () => {
    const { host, head } = await many((vm) => vm.nodes.set(open('h1')));
    const at = () =>
      document.activeElement?.getAttribute('data-wiring-head') ??
      document.activeElement?.getAttribute('data-wiring-port');
    const go = (key: string) => {
      press(document.activeElement as HTMLElement, key);
      return at();
    };
    expect(host.querySelectorAll('[tabindex="0"]').length).toBe(1);
    head('h1').focus();
    expect(['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].map(go)).toEqual([
      'h1p1',
      'h1p2',
      'h2',
      'sw',
      'h1p1',
    ]);
  });

  it('hands the tab stop to the head when the device under the cursor closes', async () => {
    const { host, head, vm, fixture } = await many((m) => m.nodes.set(open('h1')));
    port(host, 'h1p2').focus();
    vm.nodes.set(HOSTS);
    fixture.detectChanges();
    expect(host.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(head('h1').getAttribute('tabindex')).toBe('0');
  });

  it('says in words what its closed ports would have', async () => {
    const { head } = await many();
    expect(head('h1').textContent).toContain(
      'SETswitch, critical, 2 ports → tor-a, 2 links, success',
    );
    expect(head('sw').textContent).toContain(
      '4 ports → HV-01, 2 links, success; HV-02, 2 links, warning',
    );
  });

  it('a map that never says collapsed keeps plain heads and the keys it had', async () => {
    const { host, vm } = await many((m) =>
      m.nodes.set(HOSTS.map((n) => ({ ...n, collapsed: undefined }))),
    );
    expect(host.querySelector('[data-wiring-head]')).toBeNull();
    expect(host.querySelector('button.strct-wiring__nodehead')).toBeNull();
    host.querySelector<HTMLElement>('.strct-wiring__nodehead')!.click();
    expect(vm.activated).toEqual([]);
    port(host, 'h1p2').focus();
    press(port(host, 'h1p2'), 'ArrowDown');
    expect(document.activeElement?.getAttribute('data-wiring-port')).toBe('h2p1');
  });
});

// ── FR-96: a patch panel ─────────────────────────────────────────
describe('StrctWiring, as a patch panel', () => {
  const HOST: StrctWiringNode = {
    id: 'h1',
    label: 'hv-node-01',
    column: 0,
    ports: [
      { id: 'n1p1', label: '1', group: 'NIC1' },
      { id: 'n2p1', label: '1', group: 'NIC2', mark: 'alert', markLabel: 'Mismatch' },
      { id: 'n1p2', label: '2', group: 'NIC1', status: 'critical' },
      { id: 'mgmt', label: 'mgmt' },
    ],
  };
  const LEAF: StrctWiringNode = {
    id: 'leaf-a',
    label: 'LEAF-A',
    column: 1,
    ports: [
      { id: 'a2', label: 'Eth1/2' },
      { id: 'a1', label: 'Eth1/1' },
      { id: 'a9', label: 'Eth1/9' },
    ],
    faceplate: {
      slots: [
        { id: 'a1', label: '1' },
        { id: 'a2', label: '2' },
        { label: '3' },
        { id: 'nobody', label: '49', gapBefore: true },
        {},
      ],
    },
  };
  const CABLES: StrctWiringLink[] = [
    { id: 'c1', from: 'n1p1', to: 'a1' },
    { id: 'c2', from: 'n2p1', to: 'a2', status: 'critical', line: 'thin-dashed' },
    { id: 'c3', from: 'n1p2', to: 'a9', line: 'dotted' },
  ];

  @Component({
    imports: [StrctWiring],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <strct-wiring
        class="bound"
        [nodes]="nodes()"
        [links]="links()"
        [orientation]="orientation()"
        [tone]="tone()"
        [isolate]="isolate()"
        [navigable]="navigable()"
        [(picked)]="picked"
        [(selected)]="selected"
        (nodeActivate)="activated.push($event.id)"
      />
      <strct-wiring class="plain" [nodes]="nodes()" [links]="links()" navigable />
    `,
  })
  class PanelHost {
    nodes = signal<StrctWiringNode[]>([HOST, LEAF]);
    links = signal<StrctWiringLink[]>(CABLES);
    orientation = signal<'horizontal' | 'vertical'>('vertical');
    tone = signal<'status' | 'none'>('status');
    isolate = signal(true);
    navigable = signal(true);
    picked = signal<string | null>(null);
    selected = signal<string | null>(null);
    activated: string[] = [];
  }

  function panel(patch: (vm: PanelHost) => void = () => undefined) {
    const fixture = TestBed.createComponent(PanelHost);
    const vm = fixture.componentInstance;
    patch(vm);
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector('.bound') as HTMLElement;
    const plain = fixture.nativeElement.querySelector('.plain') as HTMLElement;
    const head = (id: string) => host.querySelector<HTMLElement>(`[data-wiring-head="${id}"]`)!;
    const drawn = (el: ParentNode, sel: string) =>
      [...el.querySelectorAll(sel)].map((e) => e.getAttribute('data-wiring-port'));
    const at = () =>
      document.activeElement?.getAttribute('data-wiring-head') ??
      document.activeElement?.getAttribute('data-wiring-port');
    const go = (key: string) => {
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      return at();
    };
    return { fixture, vm, host, plain, head, drawn, go };
  }
  const words = (el: Element) => el.textContent!.replace(/\s+/g, ' ').trim();

  afterEach(() => vi.restoreAllMocks());

  it('draws the ports of a group in one labelled box, where the first of them stands', () => {
    const { host, drawn } = panel();
    const boxes = [...host.querySelectorAll('.strct-wiring__group')];
    expect(boxes.map((b) => words(b.querySelector('.strct-wiring__grouplabel')!))).toEqual([
      'NIC1',
      'NIC2',
    ]);
    expect(boxes.map((b) => drawn(b, '[data-wiring-port]'))).toEqual([['n1p1', 'n1p2'], ['n2p1']]);
    expect(boxes.map((b) => b.querySelector('ul')!.getAttribute('aria-label'))).toEqual([
      'NIC1',
      'NIC2',
    ]);
    expect(port(host, 'mgmt').closest('.strct-wiring__group')).toBeNull();
  });

  it('draws every slot of a faceplate, in order, with only its ports filled', () => {
    const { host } = panel();
    const rows = [
      ...host.querySelectorAll('[data-wiring-node="leaf-a"] .strct-wiring__portrow'),
    ].map((r) => [
      r.querySelector('[data-wiring-port]')?.getAttribute('data-wiring-port') ?? null,
      r.classList.contains('strct-wiring__portrow--gap'),
    ]);
    expect(rows).toEqual([
      ['a1', false],
      ['a2', false],
      [null, false],
      [null, true],
      [null, false],
      // Heard on a port the list does not have: a wrong list hides no cable.
      ['a9', true],
    ]);
    expect(
      host.querySelectorAll('.strct-wiring__portrow--empty :is(button, [tabindex])').length,
    ).toBe(0);
    expect(words(host.querySelector('[data-wiring-node="leaf-a"] .strct-wiring__sr')!)).toBe(
      '5 slots, 3 ports',
    );
  });

  it("prints the slot's number and says the port's own name", () => {
    const { host } = panel();
    const a1 = port(host, 'a1');
    const slot = a1.querySelector('.strct-wiring__portlabel--slot')!;
    expect(words(slot)).toBe('1');
    expect(slot.getAttribute('aria-hidden')).toBe('true');
    expect(words(a1.querySelector('.strct-wiring__portlabel--own')!)).toBe('Eth1/1');
  });

  it('says device, group, label, mark and far end, in that order', () => {
    const { host } = panel();
    const said = (id: string) => {
      const copy = port(host, id).cloneNode(true) as HTMLElement;
      for (const e of [...copy.querySelectorAll('[aria-hidden="true"]')]) e.remove();
      return [...copy.children].map(words).join(' | ');
    };
    expect(said('n2p1')).toBe('hv-node-01, NIC2 | 1 | Mismatch. → LEAF-A Eth1/2, critical');
    expect(said('a2')).toBe('LEAF-A | Eth1/2 | → hv-node-01 NIC2 1, critical');
    expect(said('mgmt')).toBe('hv-node-01 | mgmt | not wired');
  });

  it('draws a mark as a shape beside the port, and hollow as the port itself', () => {
    const { host } = panel((vm) =>
      vm.nodes.set([
        {
          ...HOST,
          ports: (['alert', 'unknown', 'clock', 'ring', 'hollow'] as const).map((mark) => ({
            id: mark,
            label: '1',
            mark,
            markLabel: mark === 'ring' ? undefined : `is ${mark}`,
          })),
        },
      ]),
    );
    const glyph = (id: string) => port(host, id).querySelector('.strct-wiring__mark');
    expect(words(glyph('alert')!)).toBe('!');
    expect(words(glyph('unknown')!)).toBe('?');
    expect(glyph('clock')!.querySelector('svg')).not.toBeNull();
    expect(words(glyph('ring')!)).toBe('');
    expect(glyph('hollow')).toBeNull();
    expect(glyph('alert')!.getAttribute('title')).toBe('is alert');
    // Heard once: in the port's sentence, not from the glyph as well.
    expect(glyph('alert')!.getAttribute('aria-hidden')).toBe('true');
    expect(words(port(host, 'alert')).match(/is alert/g)!.length).toBe(1);
    // A mark nobody named is still not silent.
    expect(words(port(host, 'ring'))).toContain('ring. not wired');
    const hollow = (id: string) => port(host, id).classList.contains('strct-wiring__port--hollow');
    expect(['alert', 'unknown', 'clock', 'ring', 'hollow'].map(hollow)).toEqual([
      false,
      true,
      false,
      false,
      true,
    ]);
  });

  it('tone="none" draws no tone anywhere, and still says it', () => {
    const { host } = panel((vm) => vm.tone.set('none'));
    expect(host.outerHTML).not.toMatch(/--(success|accent|warning|critical)\b/);
    expect(words(port(host, 'n2p1'))).toContain('critical');
  });

  it('swaps the arrow keys with the axes', () => {
    const { host, head, go } = panel();
    head('h1').focus();
    // ← → walk the row as it is drawn, the boxes' order and not the data's.
    expect(['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'].map(go)).toEqual([
      'n1p1',
      'n1p2',
      'n2p1',
      'mgmt',
      'h1',
    ]);
    expect(go('End')).toBe('mgmt');
    port(host, 'n2p1').focus();
    // ↑ ↓ follow the cable, and a slot with no port in it is not on the way.
    expect(['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].map(go)).toEqual([
      'a2',
      'a9',
      'n1p2',
      'n1p1',
    ]);
  });

  it('keeps the keys of a horizontal map', () => {
    const { host, go } = panel((vm) => vm.orientation.set('horizontal'));
    port(host, 'n1p1').focus();
    expect(['ArrowDown', 'ArrowRight', 'ArrowLeft'].map(go)).toEqual(['n1p2', 'a9', 'n1p2']);
  });

  it('picks a device from its head, and clears it from there', () => {
    const { fixture, vm, host, head } = panel();
    const picked = () =>
      [...host.querySelectorAll('.strct-wiring__node--picked')].map((n) =>
        n.getAttribute('data-wiring-node'),
      );
    expect(head('h1').getAttribute('aria-pressed')).toBe('false');
    // Nothing on this map opens or closes, so nothing says it is expanded.
    expect(head('h1').hasAttribute('aria-expanded')).toBe(false);
    head('h1').click();
    fixture.detectChanges();
    expect(vm.picked()).toBe('h1');
    expect(picked()).toEqual(['h1']);
    expect(head('h1').getAttribute('aria-pressed')).toBe('true');
    expect(host.classList).toContain('strct-wiring--picking');
    head('leaf-a').click();
    fixture.detectChanges();
    expect(picked()).toEqual(['leaf-a']);
    head('leaf-a').click();
    fixture.detectChanges();
    expect(vm.picked()).toBeNull();
    expect(picked()).toEqual([]);
    expect(vm.activated).toEqual(['h1', 'leaf-a', 'leaf-a']);
  });

  it('does not dim a map that no longer has the picked device', () => {
    const { host } = panel((vm) => vm.picked.set('hv-node-24'));
    expect(host.classList).not.toContain('strct-wiring--picking');
  });

  it('isolate="false" marks the picked device and dims nothing', () => {
    const { host } = panel((vm) => {
      vm.picked.set('h1');
      vm.isolate.set(false);
    });
    expect(host.querySelectorAll('.strct-wiring__node--picked').length).toBe(1);
    expect(host.classList).not.toContain('strct-wiring--picking');
  });

  it('a map that does not bind picked keeps plain heads', () => {
    const { plain } = panel();
    expect(plain.querySelector('[data-wiring-head]')).toBeNull();
    expect(plain.classList).not.toContain('strct-wiring--vertical');
  });

  it('draws every word from the network as text (LLDP is not authenticated)', () => {
    const evil = '<img src=x onerror="globalThis.owned=1"><b>x</b>';
    const { host } = panel((vm) => {
      vm.nodes.set([
        {
          id: 'h1',
          label: evil,
          sublabel: evil,
          column: 0,
          ports: [
            { id: 'p', label: evil, group: evil, meta: evil, mark: 'alert', markLabel: evil },
          ],
        },
        {
          id: 'sw',
          label: evil,
          column: 1,
          ports: [{ id: 'q', label: evil }],
          faceplate: { slots: [{ id: 'q', label: evil }, { label: evil }] },
        },
      ]);
      vm.links.set([{ id: 'l', from: 'p', to: 'q', label: evil }]);
    });
    expect(host.querySelectorAll('img, b').length).toBe(0);
    expect(words(host.querySelector('.strct-wiring__grouplabel')!)).toBe(evil);
    expect(words(host.querySelector('.strct-wiring__slot .strct-wiring__portlabel')!)).toBe(evil);
    expect(host.querySelector('.strct-wiring__mark')!.getAttribute('title')).toBe(evil);
  });

  it('follows the size of devices that arrive after the map is drawn', async () => {
    const seen = new Set<Element>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = (e: Element) => seen.add(e);
        unobserve = (e: Element) => seen.delete(e);
        disconnect = () => seen.clear();
      },
    );
    try {
      const { fixture, vm, host } = panel((m) => m.nodes.set([]));
      await fixture.whenStable();
      expect(host.querySelector('.strct-wiring__map')).toBeNull();
      vm.nodes.set([HOST, LEAF]);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(seen.has(host.querySelector('.strct-wiring__map')!)).toBe(true);
      const gone = port(host, 'mgmt');
      expect(seen.has(gone)).toBe(true);
      vm.nodes.set([{ ...HOST, ports: HOST.ports.slice(0, 1) }, LEAF]);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(seen.has(gone)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps a folded line in its own style only when every cable in it shares it', () => {
    const rects = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 100, 100));
    const lines = async (a: StrctWiringLink['line'], b: StrctWiringLink['line']) => {
      const { fixture, host } = panel((vm) => {
        vm.nodes.set([
          { ...HOST, collapsed: true },
          { ...LEAF, collapsed: true },
        ]);
        vm.links.set([
          { id: 'x', from: 'n1p1', to: 'a1', line: a },
          { id: 'y', from: 'n1p2', to: 'a2', line: b },
        ]);
      });
      await fixture.whenStable();
      fixture.detectChanges();
      return [...host.querySelectorAll('.strct-wiring__link')].map(
        (l) => /link--(dotted|dashed|thin-dashed)/.exec(l.getAttribute('class')!)?.[1] ?? 'solid',
      );
    };
    return Promise.all([lines('dotted', 'dotted'), lines('dotted', 'solid')])
      .then((r) => expect(r).toEqual([['dotted'], ['solid']]))
      .finally(() => rects.mockRestore());
  });
});
