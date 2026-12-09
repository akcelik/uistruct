import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  StrctIcon,
  STRCT_ICONS,
  STRCT_ICON_GROUPS,
  STRCT_ICON_NAMES,
  registerStrctIcon,
} from './icon';
import { StrctButton } from '../button/button';

describe('StrctIcon', () => {
  it('applies the base host class', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'host');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList).toContain('strct-icon');
  });

  it('renders every badge variant with its state class (incl. the new paused)', () => {
    for (const badge of [
      'success',
      'warning',
      'critical',
      'running',
      'paused',
      'off',
      'info',
      'unknown',
    ]) {
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', 'vm');
      fixture.componentRef.setInput('badge', badge);
      fixture.detectChanges();
      const el = fixture.nativeElement.querySelector('.strct-icon__badge');
      expect(el?.classList).toContain(`strct-icon__badge--${badge}`);
    }
  });

  it('renders the named icon', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'host');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('sets aria-label when ariaLabel is provided', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'host');
    fixture.componentRef.setInput('ariaLabel', 'A host icon');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg?.getAttribute('aria-label')).toBe('A host icon');
    expect(svg?.getAttribute('aria-hidden')).toBeNull();
  });

  it('hides the icon from assistive tech when ariaLabel is empty', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'host');
    fixture.componentRef.setInput('ariaLabel', '');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg');
    expect(svg?.getAttribute('aria-label')).toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders new action icons', () => {
    const actionIcons = [
      'plus',
      'minus',
      'pencil',
      'trash',
      'refresh',
      'filter',
      'settings',
      'user',
    ];
    for (const name of actionIcons) {
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      const svg = fixture.nativeElement.querySelector('svg');
      expect(svg).toBeTruthy();
    }
  });

  it('renders new infrastructure icons', () => {
    const infraIcons = [
      'pod',
      'deployment',
      'service',
      'node',
      'ingress',
      'cloud',
      'container',
      'firewall',
    ];
    for (const name of infraIcons) {
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      const svg = fixture.nativeElement.querySelector('svg');
      expect(svg).toBeTruthy();
    }
  });

  it('renders the new storage, hardware, AI and peripheral icons', () => {
    const names = [
      'opticalDisc',
      'ssd',
      'usb',
      'sdCard',
      'tape',
      'gpu',
      'psu',
      'fan',
      'battery',
      'ups',
      'motherboard',
      'sensor',
      'thermometer',
      'sparkles',
      'brain',
      'robot',
      'neuralNetwork',
      'aiChip',
      'wand',
      'model',
      'router',
      'loadBalancer',
      'wifi',
      'bluetooth',
      'monitor',
      'keyboard',
      'printer',
    ];
    for (const name of names) {
      expect(STRCT_ICONS[name]).toBeTruthy();
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
    }
  });

  it('registers the plain file and clipboard icons and groups them', () => {
    for (const name of ['file', 'clipboard']) {
      expect(STRCT_ICONS[name]).toBeTruthy();
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
    }
    const grouped = new Set<string>(STRCT_ICON_GROUPS.flatMap((g) => g.names));
    expect(grouped.has('file')).toBe(true);
    expect(grouped.has('clipboard')).toBe(true);
  });

  /**
   * FR-69-04. A backup product was borrowing `undo` for a restore and `lock`
   * for a retention lock that cannot be shortened. Whether the drawings can be
   * told apart is measured at 14px by `scripts/glyph-distinct.mjs`; this is the
   * register, so a name a consumer has shipped against cannot quietly go.
   */
  it('registers the data-protection glyphs (7.5.0)', () => {
    const names = [
      'backup',
      'restore',
      'lockTimed',
      'calendarClock',
      'skip',
      'dedup',
      'compress',
      'fingerprint',
      'dualControl',
      'replicate',
      'scrub',
    ];
    const grouped = new Set<string>(STRCT_ICON_GROUPS.flatMap((g) => g.names));
    for (const name of names) {
      expect(STRCT_ICON_NAMES, name).toContain(name);
      expect(grouped.has(name), `${name} is on the icon page`).toBe(true);
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('svg path, svg rect, svg circle')).toBeTruthy();
    }
  });

  it('registers the time/comms/view/identity additions and repairs (0.21.0)', () => {
    const names = [
      'clock',
      'history',
      'timer',
      'hourglass',
      'help',
      'home',
      'link',
      'globe',
      'star',
      'pin',
      'share',
      'archive',
      'mail',
      'chat',
      'zoomIn',
      'zoomOut',
      'fullscreen',
      'exitFullscreen',
      'listView',
      'dragHandle',
      'chevronUp',
      'chevronDoubleLeft',
      'chevronDoubleUp',
      'chevronDoubleDown',
      'dns',
      'vpn',
      'api',
      'bolt',
      'queue',
      'users',
      'login',
      'unlock',
      'ban',
      'wifiOff',
      'cloudOff',
      'linkOff',
    ];
    for (const name of names) {
      expect(STRCT_ICONS[name]).toBeTruthy();
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
    }
    // Semantic aliases resolve to the same markup.
    expect(STRCT_ICONS['unlink']).toBe(STRCT_ICONS['linkOff']);
    expect(STRCT_ICONS['webhook']).toBe(STRCT_ICONS['bolt']);
    // Off composites reuse their base glyphs.
    expect(STRCT_ICONS['wifiOff']).toContain(STRCT_ICONS['wifi']);
    expect(STRCT_ICONS['cloudOff']).toContain(STRCT_ICONS['cloud']);
  });

  it('groups every new icon in STRCT_ICON_GROUPS', () => {
    const grouped = new Set<string>(STRCT_ICON_GROUPS.flatMap((g) => g.names));
    for (const name of ['opticalDisc', 'gpu', 'sparkles', 'router']) {
      expect(grouped.has(name)).toBe(true);
    }
  });

  it('renders composite eyeOff using the eye base path', () => {
    expect(STRCT_ICONS['eyeOff']).toContain(STRCT_ICONS['eye']);
    expect(STRCT_ICONS['eyeOff']).toContain('M2.5 2.5l11 11');
  });

  it('renders composite bellOff using the bell base path', () => {
    expect(STRCT_ICONS['bellOff']).toContain(STRCT_ICONS['bell']);
    expect(STRCT_ICONS['bellOff']).toContain('M2.6 2.6l10.8 10.8');
  });

  it('ships shieldCheck (the 2FA-on state) sharing the shield silhouette', () => {
    expect(STRCT_ICONS['shieldCheck']).toBeTruthy();
    expect(STRCT_ICONS['shieldCheck']).toContain('M8 2.3l5.2 1.9');
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'shieldCheck');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg path')).toBeTruthy();
    const grouped = new Set<string>(STRCT_ICON_GROUPS.flatMap((g) => g.names));
    expect(grouped.has('shieldCheck')).toBe(true);
  });

  it('STRCT_ICON_NAMES lists every built-in name, sorted, matching the registry', () => {
    expect(STRCT_ICON_NAMES.length).toBe(Object.keys(STRCT_ICONS).length);
    expect([...STRCT_ICON_NAMES]).toEqual([...STRCT_ICON_NAMES].sort());
    for (const name of STRCT_ICON_NAMES) expect(STRCT_ICONS[name]).toBeTruthy();
    // Every documented group entry is a real registered icon.
    for (const g of STRCT_ICON_GROUPS) {
      for (const name of g.names) expect(STRCT_ICONS[name], name).toBeTruthy();
    }
  });

  it('strictName renders like name and wins when both are set', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('strictName', 'rocket');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('svg path')).toBeTruthy();
    fixture.componentRef.setInput('name', 'host');
    fixture.componentRef.setInput('strictName', 'shieldCheck');
    fixture.detectChanges();
    const html = fixture.nativeElement.querySelector('svg')!.innerHTML;
    expect(html).toContain('M8 2.3l5.2 1.9'); // the shield silhouette, not host
  });

  it('an unset name (empty string) renders empty without warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.detectChanges();
    // Nothing drawn. (Not `innerHTML === ''`: the glyph is a @for now, which
    // leaves Angular's own container marker behind.)
    expect(fixture.nativeElement.querySelectorAll('svg > *')).toHaveLength(0);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('warns once (dev mode) on an unknown icon name and renders empty', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (let i = 0; i < 3; i++) {
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', 'sheildCheck'); // typo on purpose
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('svg > *')).toHaveLength(0);
    }
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain('sheildCheck');
    warn.mockRestore();
  });

  // FR-48-12 — a bell with seven alarms says 7.
  describe('count badge', () => {
    function build(inputs: Record<string, unknown>) {
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('strictName', 'bell');
      for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    }

    it('renders the count, caps it at countMax and draws nothing for 0 or null', () => {
      expect(build({ count: 7 }).querySelector('.strct-icon__count')?.textContent).toBe('7');
      expect(build({ count: 120 }).querySelector('.strct-icon__count')?.textContent).toBe('99+');
      expect(
        build({ count: 120, countMax: 9 }).querySelector('.strct-icon__count')?.textContent,
      ).toBe('9+');
      expect(build({ count: 0 }).querySelector('.strct-icon__count')).toBeNull();
      expect(build({ count: null }).querySelector('.strct-icon__count')).toBeNull();
    });

    it('takes the tone class and replaces the status badge', () => {
      const warn = build({ count: 3, countStatus: 'warning' });
      expect(warn.querySelector('.strct-icon__count')?.classList).toContain(
        'strct-icon__count--warning',
      );
      const both = build({ count: 3, badge: 'success' });
      expect(both.querySelector('.strct-icon__count')).toBeTruthy();
      expect(both.querySelector('.strct-icon__badge')).toBeNull();
      // and the dot is back when there is no count
      expect(build({ badge: 'success' }).querySelector('.strct-icon__badge')).toBeTruthy();
    });

    it('appends the count to a named icon and leaves a decorative one decorative', () => {
      const named = build({ count: 7, ariaLabel: 'Alarms' });
      expect(named.querySelector('svg')?.getAttribute('aria-label')).toBe('Alarms, 7 new');
      const custom = build({
        count: 7,
        ariaLabel: 'Alarms',
        countLabel: (n: number) => `${n} açık`,
      });
      expect(custom.querySelector('svg')?.getAttribute('aria-label')).toBe('Alarms, 7 açık');
      const decorative = build({ count: 7 });
      expect(decorative.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(decorative.querySelector('.strct-icon__count')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
    });
  });
});

// FR-61-01: a mode the operator chose is not a health state. It has its own
// corner, its own silhouette (a rounded square, the one no badge uses), and
// it never displaces health.
describe('StrctIcon — a mode of its own', () => {
  const make = (inputs: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'host');
    for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('draws the tile outside the badge, with its stripes', () => {
    const el = make({ mode: 'maintenance' });
    const tile = el.querySelector('.strct-icon__mode--maintenance')!;
    expect(tile).toBeTruthy();
    expect(tile.closest('.strct-icon__badge')).toBeNull();
    expect(tile.querySelector('svg path')!.getAttribute('d')).toContain('M1.2 7.4L7.4 1.2');
    expect(tile.getAttribute('aria-hidden')).toBe('true');
  });

  it('a mode and a badge are two marks, not one', () => {
    const el = make({ mode: 'maintenance', badge: 'critical' });
    expect(el.querySelector('.strct-icon__mode--maintenance')).toBeTruthy();
    expect(el.querySelector('.strct-icon__badge--critical')).toBeTruthy();
  });

  it('entering maintenance is the same tile, hollow', () => {
    const el = make({ mode: 'maintenanceEntering' });
    expect(el.querySelector('.strct-icon__mode--maintenanceEntering')).toBeTruthy();
    expect(el.querySelector('.strct-icon__mode--maintenance')).toBeNull();
  });

  it('a count wins the corner, and says so once in dev mode', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const el = make({ mode: 'maintenance', count: 7, ariaLabel: 'Alarms' });
      expect(el.querySelector('.strct-icon__count')).toBeTruthy();
      expect(el.querySelector('.strct-icon__mode')).toBeNull();
      make({ mode: 'maintenance', count: 3, ariaLabel: 'Alarms' });
      expect(warn.mock.calls.filter((c) => String(c[0]).includes('top-end corner')).length).toBe(1);
    } finally {
      warn.mockRestore();
    }
  });

  it('the mode joins the name when the icon has one', () => {
    const named = make({ mode: 'maintenance', ariaLabel: 'Host' });
    expect(named.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe(
      'Host, in maintenance',
    );
    const localised = make({
      mode: 'maintenanceEntering',
      ariaLabel: 'Sunucu',
      modeLabel: () => 'bakıma alınıyor',
    });
    expect(localised.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe(
      'Sunucu, bakıma alınıyor',
    );
    // Unnamed stays hidden: the mode is not a name of its own.
    const plain = make({ mode: 'maintenance' });
    expect(plain.querySelector('svg[role="img"]')!.getAttribute('aria-hidden')).toBe('true');
  });
});

/**
 * FR-64-01. The size is a custom property now, so a control can answer for an
 * icon that was given none. The resolved pixels are a browser matter
 * (`scripts/control-height.mjs` measures them); what is testable here is
 * which element ends up declaring the property.
 */
describe('StrctIcon size', () => {
  it('declares nothing of its own until it is given a size', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'check');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.style.getPropertyValue('--icon-size')).toBe('');
    // And no px of its own on the drawing, which is what let a binding win
    // over the property before.
    const svg = host.querySelector('svg') as SVGElement;
    expect(svg.style.width).toBe('');
  });

  it('writes the size it is given on itself, which is nearer than any container', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'check');
    fixture.componentRef.setInput('size', 14);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.style.getPropertyValue('--icon-size')).toBe('14px');
  });

  it('a button names the icon size that goes with its own', () => {
    @Component({
      imports: [StrctButton, StrctIcon],
      template: `
        <button strct-button size="sm"><strct-icon name="check" /></button>
        <button strct-button size="lg"><strct-icon name="check" /></button>
      `,
    })
    class Host {}

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLElement[];
    // The class is the declaration; the property it sets is in the stylesheet.
    expect(buttons[0].classList.contains('strct-btn--sm')).toBe(true);
    expect(buttons[1].classList.contains('strct-btn--lg')).toBe(true);
    // Neither icon states a size, so neither has a property of its own and
    // both take their button's.
    for (const icon of fixture.nativeElement.querySelectorAll('strct-icon'))
      expect((icon as HTMLElement).style.getPropertyValue('--icon-size')).toBe('');
  });
});

describe('StrctIcon — the VM family (strct-icons proposal, 7.24.0)', () => {
  const draw = (name: string) => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('svg')!;
  };

  it('a VM is a dashed frame; a host is not', () => {
    const vm = draw('vm');
    const host = draw('host');

    // Identity is in the frame — that is the whole rule.
    expect(vm.querySelector('[stroke-dasharray]')).not.toBeNull();
    expect(host.querySelector('[stroke-dasharray]')).toBeNull();
  });

  it('every derived object exists and carries the dashed frame', () => {
    for (const name of ['vmTemplate', 'vmSnapshot', 'vmClone', 'vmMigration']) {
      const svg = draw(name);
      expect(svg.innerHTML.length).toBeGreaterThan(0);
      expect(svg.querySelector('[stroke-dasharray]')).not.toBeNull();
    }
  });

  it('the derived glyphs are in the icon set and its gallery', () => {
    const names = ['vm', 'vmTemplate', 'vmSnapshot', 'vmClone', 'vmMigration'];
    for (const n of names) expect(STRCT_ICONS[n]).toBeDefined();
    const listed = STRCT_ICON_GROUPS.flatMap((g) => g.names);
    for (const n of names) expect(listed).toContain(n);
  });

  it('a derived object can still be alarmed and still be off', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'vmTemplate');
    fixture.componentRef.setInput('badge', 'warning');
    fixture.componentRef.setInput('lifecycle', 'off');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    // The kind mark lives in the glyph's bottom-start corner, so neither
    // badge corner is taken by it.
    expect(el.querySelector('.strct-icon__badge--warning')).not.toBeNull();
    expect(el.querySelector('.strct-icon__badge--off')).not.toBeNull();
  });
});

describe('a glyph drawn as elements, not as markup', () => {
  it('loses nothing: every built-in glyph draws as many shapes as it declares', () => {
    const SHAPE = /<(path|circle|rect|ellipse|line)\b/g;
    const short: string[] = [];

    for (const name of STRCT_ICON_NAMES) {
      const declared = (STRCT_ICONS[name].match(SHAPE) ?? []).length;
      const fixture = TestBed.createComponent(StrctIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();
      const drawn = fixture.nativeElement.querySelectorAll('svg > *').length;
      if (drawn !== declared) short.push(`${name}: drew ${drawn} of ${declared}`);
    }

    expect(short).toEqual([]);
  });

  it('keeps every attribute the glyph states — the dashed frame among them', () => {
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'vm');
    fixture.detectChanges();

    const dashed = fixture.nativeElement.querySelector('[stroke-dasharray]') as SVGElement;
    expect(dashed).not.toBeNull();
    expect(dashed.getAttribute('stroke-dasharray')).toBe(
      STRCT_ICONS['vm'].match(/stroke-dasharray="([^"]*)"/)![1],
    );
  });

  it('falls back to markup for a registered glyph it does not model', () => {
    // An app's own icon may hold a <g>, a gradient or a text node. Drawing
    // only the parts this component models would silently lose the rest, so
    // an unmodelled glyph goes through [innerHTML] exactly as before.
    registerStrctIcon('appOwn', '<g><path d="M1 1h4"/><text x="2" y="9">A</text></g>');
    const fixture = TestBed.createComponent(StrctIcon);
    fixture.componentRef.setInput('name', 'appOwn');
    fixture.detectChanges();

    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.querySelector('g')).not.toBeNull();
    expect(svg.querySelector('text')?.textContent).toBe('A');
    expect(svg.querySelector('path')?.getAttribute('d')).toBe('M1 1h4');
  });
});
