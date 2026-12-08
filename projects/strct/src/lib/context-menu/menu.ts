import { DOCUMENT } from '@angular/common';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  HostListener,
  Injectable,
  NgZone,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  createComponent,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { StrctIcon } from '../icon/icon';
import { restoreFocus, saveFocusedElement } from '../overlay/focus';

let menuPanelCounter = 0;

/** A single entry in a data-driven menu. */
export interface StrctMenuItem {
  /** Entry text. Optional — omit it for a `divider`, where a label is meaningless. */
  label?: string;
  icon?: string;
  /** Destructive styling. */
  critical?: boolean;
  /** Unavailable: shown dimmed and cannot be activated. Pair with `hint` to say why. */
  disabled?: boolean;
  /**
   * A short explanation — typically why a disabled entry is unavailable
   * ("VM must be powered off to clone."). Shown as the entry's tooltip and
   * given to assistive technology as its description; never rendered inline,
   * so it never widens the menu. A disabled entry WITH a hint stays reachable
   * by keyboard so its reason can be read; without one it is skipped, as before.
   */
  hint?: string;
  /** Render a separator instead of an entry (label is ignored). */
  divider?: boolean;
  /** Nested submenu. */
  children?: StrctMenuItem[];
  /** Invoked on selection, with the trigger's `strctContextMenuData`. */
  action?: (data?: unknown) => void;
  /** Arbitrary payload. */
  data?: unknown;
}

/**
 * Floating menu panel — portaled into `<body>` (so it escapes overflow /
 * transform clipping), positioned by its real measured size, with full keyboard
 * navigation and recursive submenus. Usually created by `[strctContextMenu]`,
 * but can be embedded directly with `submenu`.
 */
@Component({
  selector: 'strct-menu-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon],
  template: `
    <div class="strct-menu" role="menu" tabindex="-1" (keydown)="onKeydown($event)">
      @for (item of items(); track $index; let i = $index) {
        @if (item.divider) {
          <div class="strct-menu__sep" role="separator"></div>
        } @else {
          <!-- The pointer marks a row; it does not open anything. A fly-out
               used to open on mouseenter and close on mouseleave, so merely
               crossing a parent on the way to the entry below it threw a
               180px panel over the page beside the menu and then took it
               away again, flipping aria-expanded twice for a reader who
               never asked for the panel. A click while the pointer rested on
               the parent closed what hover had opened, so the gesture that
               opens everything else in this menu looked like it did nothing.
               The fly-out now opens the way the rest of the menu does: on a
               click. Measured in Chrome by scripts/menu-flyout.mjs, which
               fails nine of its checks against the hover version. -->
          <div class="strct-menu__wrap" (mouseenter)="onHover(i)">
            <!-- aria-disabled, not [disabled]: a natively disabled button takes no
                 focus and, in some browsers, no pointer events — so neither the
                 keyboard nor the hint's tooltip could reach it. Activation is
                 blocked in code. The tooltip sits on the button, not the wrapper:
                 the wrapper also holds the submenu, whose entries would otherwise
                 inherit this entry's title. -->
            <button
              type="button"
              class="strct-menu__item"
              [attr.data-idx]="i"
              [class.strct-menu__item--critical]="item.critical"
              [class.strct-menu__item--active]="i === activeIndex()"
              [attr.aria-disabled]="item.disabled ? 'true' : null"
              [attr.aria-describedby]="item.hint ? hintId(i) : null"
              [attr.title]="item.hint || null"
              role="menuitem"
              [attr.aria-haspopup]="item.children?.length ? 'menu' : null"
              [attr.aria-expanded]="item.children?.length ? openSubIndex() === i : null"
              [attr.tabindex]="i === activeIndex() ? 0 : -1"
              (click)="onItemClick(item, i, $event)"
            >
              @if (item.icon) {
                <strct-icon class="strct-menu__icon" [name]="item.icon" [size]="16" />
              } @else {
                <span class="strct-menu__icon-spacer" aria-hidden="true"></span>
              }
              <span class="strct-menu__label">{{ item.label }}</span>
              @if (item.children?.length) {
                <strct-icon class="strct-menu__arrow" name="chevronRight" [size]="12" />
              }
            </button>
            @if (item.hint) {
              <!-- hidden: kept out of the entry's accessible NAME, yet still read
                   as its description through aria-describedby. -->
              <span [id]="hintId(i)" hidden>{{ item.hint }}</span>
            }
            @if (openSubIndex() === i && item.children?.length) {
              <strct-menu-panel
                submenu
                class="strct-menu__subpanel"
                [class.strct-menu__subpanel--flip]="flipLeft()"
                [items]="item.children!"
                [data]="data()"
                (select)="select.emit($event)"
                (close)="close.emit()"
                (back)="closeSub(); focusItem(i)"
              />
            }
          </div>
        }
      }
    </div>
  `,
  host: {
    class: 'strct-menu-host',
    '[style.position]': "submenu() ? null : 'fixed'",
    '[style.visibility]': "placed() ? null : 'hidden'",
    '[style.left.px]': 'submenu() ? null : posX()',
    '[style.top.px]': 'submenu() ? subTop() : posY()',
    '[style.zIndex]': 'submenu() ? null : 1100',
  },
  styles: [
    `
      .strct-menu-host {
        display: block;
      }
      .strct-menu {
        min-width: 180px;
        padding: 4px;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-md);
        box-shadow: var(--shh);
        animation: strct-menu-in 0.1s ease;
      }
      .strct-menu:focus {
        outline: none;
      }
      .strct-menu__wrap {
        position: relative;
      }
      .strct-menu__item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 7px 8px 7px 10px;
        border: 0;
        border-radius: var(--radius-sm);
        cursor: pointer;
        background: transparent;
        color: var(--t1);
        font-size: var(--text-md);
        font-family: var(--font);
        text-align: start;
      }
      .strct-menu__item:hover:not([aria-disabled='true']),
      .strct-menu__item--active:not([aria-disabled='true']) {
        background: var(--bg-3);
      }
      .strct-menu__item:focus-visible {
        outline: none;
        background: var(--bg-3);
      }
      .strct-menu__item--critical {
        color: var(--critical);
      }
      .strct-menu__item--critical:hover:not([aria-disabled='true']),
      .strct-menu__item--critical.strct-menu__item--active:not([aria-disabled='true']) {
        background: var(--critical-bg);
      }
      .strct-menu__item[aria-disabled='true'] {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .strct-menu__icon {
        color: var(--t2);
        flex-shrink: 0;
      }
      .strct-menu__item--critical .strct-menu__icon {
        color: var(--critical);
      }
      .strct-menu__icon-spacer {
        width: 14px;
        flex-shrink: 0;
      }
      .strct-menu__label {
        flex: 1;
        white-space: nowrap;
      }
      .strct-menu__arrow {
        color: var(--t3);
        flex-shrink: 0;
      }
      .strct-menu__sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--b1);
      }

      .strct-menu__subpanel {
        position: absolute;
        top: -5px;
        inset-inline-start: 100%;
        margin-inline-start: 2px;
        z-index: var(--z-base);
      }
      .strct-menu__subpanel--flip {
        inset-inline-start: auto;
        inset-inline-end: 100%;
        margin-inline-start: 0;
        margin-inline-end: 2px;
      }
      /* RTL: point the submenu arrow toward the fly-out. */
      [dir='rtl'] .strct-menu__arrow {
        transform: rotate(180deg);
      }
      @keyframes strct-menu-in {
        from {
          opacity: 0;
          transform: scale(0.97);
        }
      }
    `,
  ],
})
export class StrctMenuPanel {
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  /** Menu items to display. */
  readonly items = input.required<StrctMenuItem[]>();
  /** Arbitrary payload passed to item actions. */
  readonly data = input<unknown>(undefined);
  /** Horizontal position in pixels. */
  readonly x = input(0);
  /** Vertical position in pixels. */
  readonly y = input(0);
  /** Render as a nested submenu panel. */
  readonly submenu = input(false, { transform: booleanAttribute });
  /** The anchor's viewport rect, when the menu is placed against a control. */
  readonly anchorRect = input<DOMRect | null>(null);
  /** Preferred side and alignment against `anchorRect`. */
  readonly placement = input<StrctMenuPlacement>('bottom-start');
  /** Gap between the anchor and the menu. */
  readonly offset = input(4);

  /** Emitted when an item is selected. */
  readonly select = output<StrctMenuItem>();
  /** Emitted when the menu requests closing. */
  readonly close = output<void>();
  /** ArrowLeft inside a submenu — asks the parent to close it. */
  readonly back = output<void>();

  protected readonly posX = signal(0);
  protected readonly posY = signal(0);
  /**
   * An anchored menu is placed from its real size, which is known only after it
   * renders — so it stays hidden for that one frame rather than appearing in
   * the wrong place first.
   */
  protected readonly placed = signal(true);
  /** Vertical offset of a submenu fly-out (matches the CSS `top: -5px` default). */
  protected readonly subTop = signal(-5);
  protected readonly flipLeft = signal(false);
  protected readonly activeIndex = signal(0);
  protected readonly openSubIndex = signal<number | null>(null);

  /** Entries the keyboard visits: not dividers, and not a disabled entry that
   *  has nothing to say — a disabled entry WITH a hint is reachable so its
   *  reason can be read. (Before, disabled entries were "visited" but a
   *  natively disabled button refused focus, stranding the keyboard.) */
  private readonly navIndices = computed(() =>
    this.items()
      .map((it, i) => (it.divider || (it.disabled && !it.hint) ? -1 : i))
      .filter((i) => i >= 0),
  );

  private readonly uid = ++menuPanelCounter;
  protected hintId(i: number): string {
    return `strct-menu-${this.uid}-hint-${i}`;
  }

  constructor() {
    this.posX.set(this.x());
    this.posY.set(this.y());
    if (this.anchorRect()) this.placed.set(false);
    afterNextRender(() => {
      // Open on the first entry that can act; a disabled-but-hinted one is
      // reachable by arrow keys, not the landing spot.
      const nav = this.navIndices();
      this.activeIndex.set(nav.find((i) => !this.items()[i].disabled) ?? nav[0] ?? 0);
      if (this.anchorRect()) this.placeAgainstAnchor();
      else this.clampToViewport();
      this.placed.set(true);
      this.focusItem(this.activeIndex());
    });
  }

  /**
   * Place the panel against its anchor from the panel's measured size: the
   * preferred side when it fits, the opposite side when it does not and the
   * opposite side does, and clamped on the cross axis either way.
   */
  private placeAgainstAnchor(): void {
    const host = this.host.nativeElement;
    const r = this.anchorRect()!;
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = this.offset();
    const m = 6;
    const [preferred, align] = this.placement().split('-') as [
      'bottom' | 'top' | 'right' | 'left',
      'start' | 'end',
    ];
    let side = preferred;

    if (side === 'bottom' && r.bottom + gap + h > vh - m && r.top - gap - h >= m) side = 'top';
    else if (side === 'top' && r.top - gap - h < m && r.bottom + gap + h <= vh - m) side = 'bottom';
    else if (side === 'right' && r.right + gap + w > vw - m && r.left - gap - w >= m) side = 'left';
    else if (side === 'left' && r.left - gap - w < m && r.right + gap + w <= vw - m) side = 'right';

    let x: number;
    let y: number;
    if (side === 'bottom' || side === 'top') {
      x = align === 'end' ? r.right - w : r.left;
      y = side === 'bottom' ? r.bottom + gap : r.top - gap - h;
    } else {
      x = side === 'right' ? r.right + gap : r.left - gap - w;
      y = align === 'end' ? r.bottom - h : r.top;
    }
    this.posX.set(Math.max(m, Math.min(x, vw - w - m)));
    this.posY.set(Math.max(m, Math.min(y, vh - h - m)));

    const rtl = getComputedStyle(host).direction === 'rtl';
    this.flipLeft.set(rtl ? this.posX() < 220 : this.posX() + w > vw - 220);
  }

  private clampToViewport(): void {
    const host = this.host.nativeElement;
    const vh = window.innerHeight;
    const m = 6;
    if (this.submenu()) {
      // Fly-outs are CSS-anchored to their item; lift them when they would
      // overflow the bottom of the viewport (never past the top edge).
      const rect = host.getBoundingClientRect();
      const shift = Math.min(rect.bottom + m - vh, rect.top - m);
      if (shift > 0) this.subTop.set(this.subTop() - shift);
      return;
    }
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    const vw = window.innerWidth;
    let nx = this.x();
    let ny = this.y();
    if (nx + w > vw - m) nx = Math.max(m, Math.min(this.x() - w, vw - w - m));
    if (ny + h > vh - m) ny = Math.max(m, vh - h - m);
    this.posX.set(nx);
    this.posY.set(ny);
    // Submenus open toward the inline end (right in LTR, left in RTL);
    // flip them when that side of the panel is near the viewport edge.
    const rtl = getComputedStyle(host).direction === 'rtl';
    this.flipLeft.set(rtl ? nx < 220 : nx + w > vw - 220);
  }

  protected focusItem(i: number): void {
    this.activeIndex.set(i);
    this.host.nativeElement
      .querySelector<HTMLElement>(`.strct-menu__item[data-idx="${i}"]`)
      ?.focus();
  }

  private move(dir: 1 | -1): void {
    const nav = this.navIndices();
    if (!nav.length) return;
    const pos = nav.indexOf(this.activeIndex());
    const next = nav[(pos + dir + nav.length) % nav.length];
    this.openSubIndex.set(null);
    this.focusItem(next);
  }

  /**
   * The pointer moves the mark, and nothing else. An open fly-out is left
   * alone: it was opened by a click and it closes by one — on its parent
   * again, on an entry inside it, or outside the menu — as well as by Escape,
   * ← and any arrow that moves the mark with the keyboard.
   */
  protected onHover(i: number): void {
    this.activeIndex.set(i);
  }

  protected onItemClick(item: StrctMenuItem, i: number, event: Event): void {
    event.stopPropagation();
    if (item.disabled) return;
    if (item.children?.length) {
      this.openSubIndex.set(this.openSubIndex() === i ? null : i);
      this.focusItem(i);
    } else {
      this.select.emit(item);
    }
  }

  protected closeSub(): void {
    this.openSubIndex.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const key = event.key;
    const item = this.items()[this.activeIndex()];
    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        event.stopPropagation();
        this.move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        event.stopPropagation();
        this.move(-1);
        break;
      case 'Home':
        event.preventDefault();
        event.stopPropagation();
        this.focusItem(this.navIndices()[0] ?? 0);
        break;
      case 'End':
        event.preventDefault();
        event.stopPropagation();
        this.focusItem(this.navIndices().at(-1) ?? 0);
        break;
      case 'ArrowRight':
        if (item?.children?.length && !item.disabled) {
          event.preventDefault();
          event.stopPropagation();
          this.openSubIndex.set(this.activeIndex());
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        event.stopPropagation();
        if (this.openSubIndex() != null) this.closeSub();
        else if (this.submenu()) this.back.emit();
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        event.stopPropagation();
        if (item && !item.disabled) {
          if (item.children?.length) this.openSubIndex.set(this.activeIndex());
          else this.select.emit(item);
        }
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.close.emit();
        break;
      case 'Tab':
        // APG: Tab closes the menu — no preventDefault, so focus moves on
        // naturally once the panel (and the focus inside it) is gone.
        this.close.emit();
        break;
    }
  }
}

/** Options for {@link StrctMenuService.open}. */
/** Where an anchored menu sits before flipping. */
export type StrctMenuPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right-start' | 'left-start';

export interface StrctMenuOpenOptions {
  /**
   * Viewport x of the menu's top-left (clamped/flipped to stay on screen).
   * Optional since 4.13: pass `anchor` instead to place the menu against the
   * control it belongs to.
   */
  x?: number;
  /** Viewport y of the menu's top-left. */
  y?: number;
  /**
   * The control the menu belongs to. The menu is measured after it renders and
   * placed against this element (or rect), so it never covers it — only the
   * library knows the menu's size, so only the library can place it right.
   */
  anchor?: Element | DOMRect;
  /** Preferred side and alignment; flipped when it does not fit. */
  placement?: StrctMenuPlacement;
  /** Gap between anchor and menu, in px. */
  offset?: number;
  items: StrctMenuItem[];
  /** Payload passed to each item's `action`. */
  data?: unknown;
  /** Called with the chosen item (after its `action` runs). */
  onSelect?: (item: StrctMenuItem) => void;
}

/**
 * Imperatively opens the data-driven menu panel, portaled into `<body>`. Shared
 * by the `[strctContextMenu]` directive (right-click) and any click trigger such
 * as the datagrid row-action button. Only one menu is open at a time.
 */
@Injectable({ providedIn: 'root' })
export class StrctMenuService {
  private readonly appRef = inject(ApplicationRef);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly zone = inject(NgZone);
  private readonly doc = inject(DOCUMENT);
  private ref: ComponentRef<StrctMenuPanel> | null = null;
  /** Element focused before opening — focus returns here on close. */
  private restoreTo: HTMLElement | null = null;

  open(opts: StrctMenuOpenOptions): void {
    this.close();
    if (!opts.items?.length) return;
    this.restoreTo = saveFocusedElement();
    const ref = createComponent(StrctMenuPanel, { environmentInjector: this.envInjector });
    ref.setInput('items', opts.items);
    ref.setInput('data', opts.data);
    ref.setInput('x', opts.x ?? 0);
    ref.setInput('y', opts.y ?? 0);
    if (opts.anchor) {
      const rect =
        opts.anchor instanceof Element ? opts.anchor.getBoundingClientRect() : opts.anchor;
      ref.setInput('anchorRect', rect);
      ref.setInput('placement', opts.placement ?? 'bottom-start');
      ref.setInput('offset', opts.offset ?? 4);
      // Focus goes back to the control the menu belongs to, when that control
      // can take it — otherwise to whatever had focus before.
      if (
        opts.anchor instanceof HTMLElement &&
        opts.anchor.matches('button, a[href], input, select, textarea, [tabindex]')
      ) {
        this.restoreTo = opts.anchor;
      }
    }
    ref.instance.select.subscribe((item) => {
      item.action?.(opts.data);
      opts.onSelect?.(item);
      this.close();
    });
    ref.instance.close.subscribe(() => this.close());

    this.appRef.attachView(ref.hostView);
    this.doc.body.appendChild(ref.location.nativeElement);
    this.ref = ref;

    // Defer global listeners so the opening click doesn't immediately close it.
    setTimeout(() => {
      this.zone.runOutsideAngular(() => {
        this.doc.addEventListener('mousedown', this.onOutside, true);
        window.addEventListener('scroll', this.onClose, true);
        window.addEventListener('resize', this.onClose);
      });
    });
  }

  private readonly onClose = () => this.zone.run(() => this.close());
  private readonly onOutside = (event: Event) => {
    if (this.ref && !this.ref.location.nativeElement.contains(event.target as Node)) {
      this.onClose();
    }
  };

  close(): void {
    if (!this.ref) return;
    this.doc.removeEventListener('mousedown', this.onOutside, true);
    window.removeEventListener('scroll', this.onClose, true);
    window.removeEventListener('resize', this.onClose);
    this.appRef.detachView(this.ref.hostView);
    this.ref.destroy();
    this.ref = null;
    // Hand focus back to the trigger (selection, Escape, Tab, outside click).
    restoreFocus(this.restoreTo);
    this.restoreTo = null;
  }
}

/**
 * Right-click (context) menu driven by a data array. Attach to any trigger; the
 * menu portals into `<body>` and runs each item's `action` on selection.
 *   <div [strctContextMenu]="menuFor(host)" [strctContextMenuData]="host"
 *        (menuSelect)="onPick($event)">…</div>
 */
@Directive({ selector: '[strctContextMenu]' })
export class StrctContextMenuTrigger {
  private readonly menu = inject(StrctMenuService);

  /** Menu items to display. */
  readonly items = input.required<StrctMenuItem[]>({ alias: 'strctContextMenu' });
  /** Arbitrary payload passed to item actions. */
  readonly data = input<unknown>(undefined, { alias: 'strctContextMenuData' });
  /** Emitted when a menu item is selected. */
  readonly menuSelect = output<StrctMenuItem>();

  @HostListener('contextmenu', ['$event'])
  protected onContextMenu(event: MouseEvent): void {
    if (!this.items()?.length) return;
    event.preventDefault();
    this.menu.open({
      x: event.clientX,
      y: event.clientY,
      items: this.items(),
      data: this.data(),
      onSelect: (item) => this.menuSelect.emit(item),
    });
  }
}
