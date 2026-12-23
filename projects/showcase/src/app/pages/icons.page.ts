import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  STRCT_ICON_GROUPS,
  StrctButton,
  StrctButtonGroup,
  StrctIcon,
  StrctIconBadge,
  StrctIconMode,
  StrctIconName,
  StrctIconSizeName,
  StrctIconStatus,
  registerStrctIcon,
} from 'strct';
import { DemoBlock, PageHeader } from '../ui/demo';

interface StateExample {
  name: string;
  object: string;
  badge: StrctIconBadge;
  mode?: StrctIconMode;
  label: string;
}

@Component({
  selector: 'app-icons-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, DemoBlock, StrctIcon, StrctButton, StrctButtonGroup],
  template: `
    <app-page-header
      title="Icons"
      subtitle="A datacenter-flavoured stroke icon set. Object state (running, stopped, maintenance) is layered on with the icon's badge input rather than a separate glyph per state."
    />

    <app-demo
      anchor="gallery"
      heading="Icon set"
      [description]="
        totalIcons +
        ' glyphs, grouped. Type to filter; click any tile to copy its name. Names are exported' +
        ' as the StrctIconName union (plus the STRCT_ICON_NAMES array), so a mistyped name is a' +
        ' compile error — and strct-icon warns once in dev mode if an unknown name slips through.'
      "
    >
      <input
        class="ig-search"
        type="search"
        placeholder="Filter icons… (e.g. clock, gpu, chevron)"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
      @for (group of filteredGroups(); track group.label) {
        <div class="ig-group">
          <div class="ig-group__title">{{ group.label }} · {{ group.names.length }}</div>
          <div class="ig-grid">
            @for (name of group.names; track name) {
              <button
                type="button"
                class="ig-tile"
                (click)="copyName(name)"
                [title]="'Copy “' + name + '”'"
              >
                <strct-icon [name]="name" [size]="22" />
                <span class="ig-name">{{ copied() === name ? 'copied!' : name }}</span>
              </button>
            }
          </div>
        </div>
      } @empty {
        <p class="ig-empty">No icon matches “{{ query() }}”.</p>
      }
    </app-demo>

    <app-demo
      anchor="sizes"
      heading="Sizes — the “16 Native” policy"
      description="Glyphs are drawn on a 16px grid (the Octicons / Carbon / Fluent convention) and must render at native 16px or larger — fractional downscaling blurs hairlines. Simple single-stroke glyphs (chevrons, close, check) may go smaller. Detail budget: keep gaps between parallel details ≥ 1.5px on the grid."
    >
      <div class="ig-sizes">
        @for (sz of [16, 20, 24, 32]; track sz) {
          <div class="ig-size">
            <strct-icon name="host" [size]="sz" badge="running" />
            <span class="ig-name">{{ sz }}px</span>
          </div>
        }
        <div class="ig-size ig-size--sep"></div>
        @for (sz of [12, 14]; track sz) {
          <div class="ig-size">
            <strct-icon name="chevronRight" [size]="sz" />
            <span class="ig-name">{{ sz }}px · simple</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="data-protection"
      heading="Data protection — the pairs that have to be told apart"
      description="FR-69-04. A backup product was borrowing undo for a restore, queue for a backup run and lock for a retention lock that cannot be shortened — the most important fact on the screen, drawn as a login. Each of these sits beside its nearest neighbour in the gallery above; they are gathered here at 14px, the size the sm toolbar reads them at, because that is where a pair either separates or does not. Measured by scripts/glyph-distinct.mjs against the closest pair the set already ships (lock/unlock, 2.28%): the first backup/restore drawing scored 2.32% and was redrawn to 5.26%."
    >
      <div class="ig-sizes">
        @for (name of dataProtection; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="14" />
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="inventory-ladder"
      heading="The inventory ladder — a site, a group, a machine, a cabinet"
      description="The rungs of one tree, which means each is read beside the one above and below it. datacenter was a rounded box with three rules and a dot, which is exactly how node is built one rung away: 31.54% apart stroke for stroke, and the same card at a glance. cluster was three tall bars whose strokes met — at 14px it showed none of the two lanes that make three machines three, so it read as one striped block. Both were redrawn in 7.21.0: a site is a building, and a cluster is three of the chassis host is drawn from. Measured by scripts/glyph-distinct.mjs, which now also counts the clear lanes a glyph must keep."
    >
      <div class="ig-sizes">
        @for (name of inventoryLadder; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="14" />
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
      <div class="ig-sizes">
        @for (name of inventoryLadder; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="24" />
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="vm-family"
      heading="Physical, virtual, and the objects derived from a VM"
      description='Identity is in the frame: a host is a chassis, and a VM is that same chassis inside a dashed one — so the two are one form apart and cluster goes on being three hosts. Before 7.24.0 vm was a monitor, which says "a screen", not "a machine that is not physical". The four derived objects put a mark in the glyph&apos;s bottom-START corner, and the dashed frame opens to make room for it rather than being masked. That corner is chosen, not free: health takes the glyph&apos;s top end and power/mode its bottom one, so a VM template can still be alarmed and still be off. Measured by scripts/glyph-distinct.mjs — every pair of the six separates at 14px, the weakest at 6.64% against a 4.56% floor.'
      code='<strct-icon name="vmSnapshot" [size]="24" /> · <strct-icon name="vmTemplate" badge="warning" lifecycle="off" />'
    >
      <div class="ig-sizes">
        @for (name of vmFamily; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="14" />
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
      <div class="ig-sizes">
        @for (name of vmFamily; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="24" />
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
      <div class="ig-sizes">
        @for (name of vmFamily; track name) {
          <div class="ig-size">
            <strct-icon [name]="name" [size]="24" badge="warning" lifecycle="off" />
            <span class="ig-name">+ state</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="states"
      heading="Object states"
      description="The same object glyph carries every state it is in, in its own two corners — the way an inventory tree an operator already knows draws them. Health takes the TOP corner (circle success · triangle warning · diamond critical · circle info), where vCenter puts an object's alarm and where Clarity puts its badge; lifecycle takes the BOTTOM one (▶ running · ⏸ paused · ■ off), beside the mode tile that shares it — an object kind has one or the other, a host has a mode and a machine has a power state, and when both are set the mode wins because &ldquo;out of service&rdquo; is the louder fact. The marks are 58–76% of the glyph and never below 11px, ringed in 2px of the surface: an 8px disc carrying a 6px tick is a smudge at arm's length on a 1920×1080 screen, so the silhouette carries the state and nothing is written inside it. status tones the glyph itself, so an alarmed object reads as alarmed before any corner is looked at. badge=&quot;maintenance&quot; still works and draws the tile; it is deprecated since 5.29.0."
      code='<strct-icon name="host" mode="maintenance" badge="warning" />'
    >
      <div class="ig-states">
        @for (s of states; track s.label) {
          <div class="ig-state">
            <strct-icon [name]="s.object" [size]="28" [badge]="s.badge" [mode]="s.mode ?? 'none'" />
            <span class="ig-state__label">{{ s.label }}</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="icon-status"
      heading="The glyph's own tone"
      description="status colours the glyph itself rather than decorating a corner of it &mdash; an object whose alarm is critical IS red in an inventory an operator knows. It takes neutral (the default, which keeps whatever colour it inherits), info, success, warning and critical, and writes --strct-icon-color, so a call site can set any tone on the same property. Colour is never the whole sentence: pair it with a shape that says the same thing &mdash; the badge silhouettes, or the tree's row-end mark. badge=&quot;inherit&quot; is the other half of that pairing: the dot takes the glyph's own colour instead of introducing a second tone. size also takes the t-shirt names (xs 12 &middot; sm 14 &middot; md 16 &middot; lg 18 &middot; xl 24) beside a number."
      code='&lt;strct-icon name="host" status="critical" badge="inherit" size="lg" /&gt;'
    >
      <div class="ig-states" data-icon-status>
        @for (t of statusTones; track t.status) {
          <div class="ig-state">
            <strct-icon
              [name]="'host'"
              [size]="28"
              [status]="t.status"
              [badge]="t.status === 'neutral' ? 'none' : 'inherit'"
            />
            <span class="ig-state__label">{{ t.label }}</span>
          </div>
        }
        @for (n of sizeNames; track n) {
          <div class="ig-state">
            <strct-icon name="vm" [size]="n" />
            <span class="ig-state__label">size="{{ n }}"</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="count"
      heading="A count on the icon"
      description="A bell with seven alarms says 7. badge draws a status dot, so it can say that something is wrong but never how many — which is why apps position their own 15px pill over the icon. count puts the number on the icon's top end corner instead: it caps at countMax (&quot;99+&quot;), draws nothing for 0 or null, and replaces the status badge, because an icon says one thing at a time. The number is decorative in the markup; countLabel adds it to the icon's own accessible name, so a named bell reads “Alarms, 7 new” and a decorative one leaves the count to the button around it."
      code='<strct-icon strictName="bell" [count]="7" ariaLabel="Alarms" />'
    >
      <div class="ig-states">
        @for (c of counts; track c.label) {
          <div class="ig-state">
            <strct-icon
              [strictName]="c.icon"
              [size]="24"
              [count]="c.count"
              [countStatus]="c.status"
              [countMax]="c.max ?? 99"
              [ariaLabel]="c.label"
            />
            <span class="ig-state__label">{{ c.label }}</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="interactive-states"
      heading="Interactive object states"
      description="Pick an object and click a state to see how the badge overlays the icon."
      code='<strct-icon [name]="activeObjectData().icon" [badge]="activeState()" />'
    >
      <div class="ig-interactive">
        <!-- Object selector tabs -->
        <div class="ig-interactive__tabs">
          @for (obj of interactiveObjects; track obj.name) {
            <button
              class="ig-interactive__tab"
              [class.is-active]="activeObject() === obj.name"
              (click)="activeObject.set(obj.name)"
            >
              <strct-icon [name]="obj.icon" [size]="18" />
              <span>{{ obj.label }}</span>
            </button>
          }
        </div>

        <!-- Large icon stage -->
        <div class="ig-interactive__stage">
          <strct-icon [name]="activeObjectData().icon" [size]="56" [badge]="activeState()" />
          <span class="ig-interactive__state"
            >{{ activeObjectData().label }} · {{ activeStateLabel() }}</span
          >
        </div>

        <!-- State selector -->
        <div class="ig-interactive__controls">
          <strct-button-group>
            @for (opt of stateOptions; track opt.badge) {
              <button
                strct-button
                size="sm"
                [variant]="activeState() === opt.badge ? 'primary' : 'neutral'"
                (click)="activeState.set(opt.badge)"
              >
                {{ opt.label }}
              </button>
            }
          </strct-button-group>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="vendors"
      heading="Vendors"
      description="Vendor name labels used as fallback marks when licensed logos are not available."
    >
      <div class="ig-vendors">
        @for (name of vendorNames; track name) {
          <div class="ig-vendor">
            <span class="ig-vendor__text">{{ vendorLabel(name) }}</span>
            <span class="ig-name">{{ name }}</span>
          </div>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="raw"
      heading="Custom / brand icons (raw SVG)"
      description="Register your own full-SVG icons that keep their viewBox and colors — drop in licensed brand logos. Below is a generic example; size and status badges still apply."
      code="registerStrctIcon('myLogo', '<svg viewBox=&quot;0 0 24 24&quot;>…</svg>', { raw: true });"
    >
      <strct-icon name="demoRaw" [size]="22" />
      <strct-icon name="demoRaw" [size]="34" />
      <strct-icon name="demoRaw" [size]="44" badge="success" />
    </app-demo>
  `,
  styles: [
    `
      .ig-search {
        width: 100%;
        max-width: 380px;
        margin-bottom: 16px;
        padding: 8px 12px;
        font-family: var(--font);
        font-size: 13px;
        color: var(--t1);
        background: var(--bg-2);
        border: 1px solid var(--b-control);
        border-radius: var(--radius-md);
      }
      .ig-search:focus-visible {
        outline: none;
        border-color: var(--acc);
        box-shadow: 0 0 0 3px var(--acc18);
      }
      .ig-empty {
        font-size: 13px;
        color: var(--t3);
      }
      .ig-sizes {
        display: flex;
        align-items: flex-end;
        gap: 22px;
        flex-wrap: wrap;
      }
      .ig-size {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        color: var(--t1);
      }
      .ig-size--sep {
        width: 1px;
        align-self: stretch;
        background: var(--b2);
      }
      .ig-group {
        width: 100%;
      }
      .ig-group + .ig-group {
        margin-top: 20px;
      }
      .ig-group__title {
        font-size: 12px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--t2);
        margin-bottom: 10px;
      }
      .ig-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
        gap: 2px;
      }
      /* Frameless tiles: just the glyph + name, with a soft highlight on hover. */
      .ig-tile {
        border: 0;
        font: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 16px 6px 12px;
        border-radius: 5px;
        background: transparent;
        transition: background 0.14s ease;
      }
      .ig-tile:hover {
        background: var(--bg-2);
      }
      .ig-tile strct-icon {
        color: var(--t2);
        transition: color 0.14s ease;
      }
      .ig-tile:hover strct-icon {
        color: var(--t1);
      }
      .ig-name {
        font-family: var(--font-data);
        font-size: 10px;
        color: var(--t3);
        text-align: center;
        word-break: break-word;
      }

      .ig-states {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
      }
      .ig-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        width: 96px;
        padding: 16px 8px;
        border: 1px solid var(--b2);
        border-radius: 4px;
        background: var(--bg-1);
      }
      .ig-state strct-icon {
        color: var(--t1);
      }
      .ig-state__label {
        font-size: 12px;
        color: var(--t2);
        text-align: center;
      }

      .ig-interactive {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;
        padding: 22px;
        border: 1px solid var(--b2);
        border-radius: 6px;
        background: var(--bg-1);
      }
      .ig-interactive__tabs {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
      }
      .ig-interactive__tab {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border: 1px solid var(--b2);
        border-radius: 4px;
        background: transparent;
        color: var(--t2);
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background 0.15s ease,
          border-color 0.15s ease,
          color 0.15s ease;
      }
      .ig-interactive__tab:hover {
        background: var(--bg-2);
      }
      .ig-interactive__tab.is-active {
        background: var(--acc);
        border-color: var(--acc);
        color: var(--bg-1);
      }
      .ig-interactive__stage {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 28px 36px;
        border: 1px dashed var(--b2);
        border-radius: 6px;
      }
      .ig-interactive__stage strct-icon {
        color: var(--t1);
      }
      .ig-interactive__state {
        font-size: 12px;
        font-weight: 600;
        color: var(--t2);
        text-align: center;
      }
      .ig-interactive__controls {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
      }

      .ig-vendors {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
      }
      .ig-vendor {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 9px;
        width: 96px;
        padding: 18px 8px;
        border: 1px solid var(--b2);
        border-radius: 4px;
        background: var(--bg-1);
      }
      .ig-vendor__text {
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.4px;
        color: var(--acc);
        text-transform: uppercase;
      }
    `,
  ],
})
export class IconsPage {
  // FR-48-12 — what a bell, a shield and a clock actually say.
  protected readonly counts: {
    icon: StrctIconName;
    label: string;
    count: number | null;
    status: 'critical' | 'warning' | 'accent' | 'neutral';
    max?: number;
  }[] = [
    { icon: 'bell', label: 'Alarms', count: 7, status: 'critical' },
    { icon: 'shieldCheck', label: 'Drift', count: 3, status: 'warning' },
    { icon: 'clock', label: 'Tasks', count: 120, status: 'accent' },
    { icon: 'mail', label: 'Messages', count: 9, status: 'neutral', max: 5 },
    { icon: 'bell', label: 'Nothing pending', count: 0, status: 'critical' },
  ];

  constructor() {
    // A generic, original example of a registered full-SVG (raw) icon — this is
    // the same mechanism you use to register licensed brand logos.
    registerStrctIcon(
      'demoRaw',
      `<svg viewBox="0 0 24 24">
         <rect x="3" y="3" width="8" height="8" rx="2" fill="#7b9ec8"/>
         <rect x="13" y="3" width="8" height="8" rx="2" fill="#7da87e"/>
         <rect x="3" y="13" width="8" height="8" rx="2" fill="#bfae6a"/>
         <rect x="13" y="13" width="8" height="8" rx="2" fill="#b87872"/>
       </svg>`,
      { raw: true },
    );
  }

  protected readonly activeObject = signal<'cluster' | 'host' | 'vm'>('cluster');
  protected readonly activeState = signal<StrctIconBadge>('success');

  protected readonly interactiveObjects = [
    { name: 'cluster' as const, label: 'Cluster', icon: 'cluster' },
    { name: 'host' as const, label: 'Host', icon: 'host' },
    { name: 'vm' as const, label: 'VM', icon: 'vm' },
  ];

  protected readonly activeObjectData = computed(() =>
    this.interactiveObjects.find((o) => o.name === this.activeObject())!,
  );

  protected readonly activeStateLabel = computed(
    () => this.stateOptions.find((s) => s.badge === this.activeState())?.label ?? '',
  );

  protected readonly statusTones: { status: StrctIconStatus; label: string }[] = [
    { status: 'neutral', label: 'neutral' },
    { status: 'info', label: 'info' },
    { status: 'success', label: 'success' },
    { status: 'warning', label: 'warning' },
    { status: 'critical', label: 'critical' },
  ];
  protected readonly sizeNames: StrctIconSizeName[] = ['xs', 'sm', 'md', 'lg', 'xl'];

  protected readonly stateOptions: { badge: StrctIconBadge; label: string }[] = [
    { badge: 'running', label: 'Running' },
    { badge: 'paused', label: 'Paused' },
    { badge: 'off', label: 'Stopped' },
    { badge: 'success', label: 'Healthy' },
    { badge: 'warning', label: 'Degraded' },
    { badge: 'critical', label: 'Critical' },
    { badge: 'unknown', label: 'Not known' },
  ];

  /**
   * The rungs of the inventory tree, in the order an operator walks down
   * them. Gathered so a redrawing of one is read against the others.
   */
  protected readonly inventoryLadder = ['datacenter', 'cluster', 'host', 'rack', 'vm', 'node'];

  /**
   * The VM family: one machine and the four derived objects an inventory
   * holds beside it. Gathered so each is read against the other three, which
   * is how they appear in a tree.
   */
  protected readonly vmFamily = [
    'host',
    'vm',
    'vmTemplate',
    'vmSnapshot',
    'vmClone',
    'vmMigration',
  ];

  /** FR-69-04, in the order the ask listed them. */
  protected readonly dataProtection = [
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
  ] as const satisfies readonly StrctIconName[];

  protected readonly groups = STRCT_ICON_GROUPS;
  protected readonly totalIcons = STRCT_ICON_GROUPS.reduce((n, g) => n + g.names.length, 0);
  protected readonly query = signal('');
  protected readonly copied = signal('');
  protected readonly filteredGroups = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.groups;
    return this.groups
      .map((g) => ({ ...g, names: g.names.filter((n) => n.toLowerCase().includes(q)) }))
      .filter((g) => g.names.length > 0);
  });

  protected copyName(name: string): void {
    void navigator.clipboard?.writeText(name);
    this.copied.set(name);
    setTimeout(() => this.copied.set(''), 1200);
  }
  protected readonly vendorNames =
    STRCT_ICON_GROUPS.find((g) => g.label.startsWith('Vendor'))?.names ?? [];

  protected readonly states: StateExample[] = [
    { name: 'host-run', object: 'host', badge: 'running', label: 'Host · running' },
    { name: 'host-off', object: 'host', badge: 'off', label: 'Host · powered off' },
    {
      name: 'host-maint',
      object: 'host',
      badge: 'none',
      mode: 'maintenance',
      label: 'Host · in maintenance',
    },
    {
      name: 'host-entering',
      object: 'host',
      badge: 'none',
      mode: 'maintenanceEntering',
      label: 'Host · entering maintenance',
    },
    {
      // The case the one slot could never show: a host drained for patching
      // that also has an open alarm. Mode top end, health bottom end.
      name: 'host-maint-warn',
      object: 'host',
      badge: 'warning',
      mode: 'maintenance',
      label: 'Host · in maintenance + warning',
    },
    { name: 'host-critical', object: 'host', badge: 'critical', label: 'Host · critical' },
    { name: 'vm-run', object: 'vm', badge: 'running', label: 'VM · running' },
    { name: 'vm-paused', object: 'vm', badge: 'paused', label: 'VM · paused' },
    { name: 'vm-off', object: 'vm', badge: 'off', label: 'VM · stopped' },
    { name: 'vm-maint', object: 'vm', badge: 'warning', label: 'VM · degraded' },
    { name: 'vm-critical', object: 'vm', badge: 'critical', label: 'VM · critical' },
    { name: 'cluster-ok', object: 'cluster', badge: 'success', label: 'Cluster · healthy' },
    { name: 'cluster-degraded', object: 'cluster', badge: 'warning', label: 'Cluster · degraded' },
    {
      name: 'cluster-maint',
      object: 'cluster',
      badge: 'none',
      mode: 'maintenance',
      label: 'Cluster · in maintenance',
    },
    { name: 'cluster-critical', object: 'cluster', badge: 'critical', label: 'Cluster · critical' },
    { name: 'cluster-off', object: 'cluster', badge: 'off', label: 'Cluster · stopped' },
    { name: 'storage-warn', object: 'storage', badge: 'warning', label: 'Volume · low' },
  ];

  protected vendorLabel(name: string): string {
    const map: Record<string, string> = {
      vendorVmware: 'VMWARE',
      vendorCisco: 'CISCO',
      vendorHpe: 'HPE',
      vendorDell: 'DELL',
      vendorKaytus: 'KAYTUS',
    };
    return map[name] ?? name.replace('vendor', '').toUpperCase();
  }
}
