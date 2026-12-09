import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  ElementRef,
  HostListener,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctIcon } from '../icon/icon';
import { StrctOverlay } from '../overlay/overlay';
import { strctDevWarn } from '../util/dev-warn';

/**
 * Click-to-open menu:
 *   <strct-dropdown align="end">
 *     <button strct-button strctDropdownTrigger>Actions</button>
 *     <strct-dropdown-item>Rename</strct-dropdown-item>
 *     <strct-dropdown-item critical>Delete</strct-dropdown-item>
 *   </strct-dropdown>
 *
 * With `popover`, the panel holds *form controls* instead of menu items: an
 * inner click no longer closes it (only outside click / Escape do), and the
 * semantics switch from `role="menu"` to a labeled `role="dialog"` — a panel
 * of selects is not a menu to a screen reader either:
 *
 *   <strct-dropdown popover popoverLabel="Filters">
 *     <button strct-button strctDropdownTrigger>Filters</button>
 *     <strct-field label="Severity">…</strct-field>
 *   </strct-dropdown>
 */
@Component({
  selector: 'strct-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctOverlay],
  template: `
    <!--
      The wrapper is intentionally inert: the projected trigger should be a
      real button (nesting interactives fails axe). Its native click —
      pointer or Enter/Space — bubbles here; the strctDropdownTrigger
      directive puts aria-haspopup/aria-expanded on the button itself.
    -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div #trigger class="strct-dd__trigger" (click)="toggle()">
      <ng-content select="[strctDropdownTrigger]" />
    </div>
    <!--
      One panel for both modes (a default ng-content per @if branch would strand
      the projected content in the inactive branch) — mode picks the semantics.
    -->
    @if (open()) {
      <div
        class="strct-dd__menu"
        [class.strct-dd__menu--popover]="popover()"
        [strctOverlay]="trigger"
        [strctOverlayPlacement]="align() === 'end' ? 'bottom-end' : 'bottom-start'"
        [attr.role]="popover() ? 'dialog' : 'menu'"
        [attr.aria-label]="popover() ? popoverLabel() : null"
        [attr.tabindex]="popover() ? -1 : 0"
        (click)="onInnerActivate($event)"
        (keydown)="onMenuKeydown($event)"
      >
        <ng-content />
      </div>
    }
  `,
  host: { class: 'strct-dd' },
  styles: [
    `
      .strct-dd {
        position: relative;
        display: inline-block;
      }
      .strct-dd__trigger {
        display: inline-flex;
      }
      .strct-dd__menu {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        z-index: var(--z-dropdown);
        min-width: 170px;
        max-width: calc(100vw - 24px);
        padding: 4px;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-md);
        box-shadow: var(--shh);
        animation: strct-dd-in 0.1s ease;
      }
      .strct-dd__menu--end {
        left: auto;
        right: 0;
      }
      /* Popover panels hold form controls — roomier padding, no item hover. */
      .strct-dd__menu--popover {
        min-width: 240px;
        padding: 12px 14px;
      }
      @keyframes strct-dd-in {
        from {
          opacity: 0;
          transform: translateY(-4px);
        }
      }
    `,
  ],
})
export class StrctDropdown {
  private readonly appText = strctLabels('dropdown');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Horizontal alignment of the menu. */
  readonly align = input<'start' | 'end'>('start');
  /**
   * Popover mode for panels holding form controls (filter/settings panels):
   * inner clicks never close the panel — only outside click / Escape do —
   * and it renders as a labeled `role="dialog"` instead of a menu.
   */
  readonly popover = input(false, { transform: booleanAttribute });
  /** Accessible name of the popover dialog (localizable). */
  readonly popoverLabel = input(this.appText.popoverLabel ?? 'Filters');
  /**
   * Only with `popover`: the panel's rows are controls in their own right — a
   * theme switcher, a filter — so they keep a real tab stop instead of the
   * `tabindex="-1"` a menu's items carry. Without it nothing inside a popover
   * can be reached from the keyboard at all.
   */
  readonly focusable = input(false, { transform: booleanAttribute });
  readonly open = signal(false);

  constructor() {
    // The static `popover` attribute collides with the native HTML Popover
    // API: the UA styles [popover] hosts (Canvas background, medium border,
    // fixed positioning) — a white frame around the trigger in dark themes.
    // Angular has already read the input by now; the DOM attribute must go.
    this.host.nativeElement.removeAttribute('popover');
  }

  /** Where focus was when the menu opened — restored on Escape/selection. */
  private lastFocused: HTMLElement | null = null;

  toggle(): void {
    const willOpen = !this.open();
    if (willOpen) this.lastFocused = document.activeElement as HTMLElement | null;
    this.open.set(willOpen);
    if (willOpen && !this.popover()) this.focusInitialItem();
  }

  /** Open (if closed) and move focus into the menu — ArrowDown on the trigger. */
  openMenu(): void {
    if (this.open()) return;
    this.lastFocused = document.activeElement as HTMLElement | null;
    this.open.set(true);
    if (!this.popover()) this.focusInitialItem();
  }

  close(restoreFocus = false): void {
    this.open.set(false);
    if (restoreFocus) this.lastFocused?.focus?.();
  }

  /**
   * Menu mode closes ONLY on a real item activation — a click that lands on
   * the menu's padding or a divider (a 2px miss) keeps it open instead of
   * throwing the whole interaction away. Popover form controls never close.
   */
  protected onInnerActivate(event: Event): void {
    if (this.popover()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.strct-dd__itemaction')) return; // the second action is not the item
    const item = target?.closest(DD_ITEM);
    if (item && item.getAttribute('aria-disabled') !== 'true') this.close(true);
  }

  /** APG menu keyboarding: arrows rove, Home/End jump, Enter/Space activate. */
  protected onMenuKeydown(event: KeyboardEvent): void {
    if (this.popover()) return;
    const items = this.navItems();
    if (!items.length) return;
    const idx = items.indexOf(event.target as HTMLElement);
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      const next =
        idx === -1
          ? key === 'ArrowDown'
            ? 0
            : items.length - 1
          : (idx + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    } else if (key === 'Home' || key === 'End') {
      event.preventDefault();
      items[key === 'Home' ? 0 : items.length - 1].focus();
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      const target = event.target as HTMLElement;
      if (target.getAttribute('aria-disabled') !== 'true') target.click();
    } else if (key === 'ArrowRight' || key === 'ArrowLeft' || key === 'Delete') {
      this.onItemActionKey(event, key);
    } else if (key === 'Tab') {
      this.close();
    }
  }

  /**
   * An item with a trailing action has two targets: the right arrow reaches the
   * action from its item, the left arrow returns, and Delete on the item
   * triggers it (the WAI-ARIA pattern for a secondary action). Keys that do not
   * apply are left alone, so submenus keep their own arrow behaviour.
   */
  private onItemActionKey(event: KeyboardEvent, key: string): void {
    const target = event.target as HTMLElement;
    if (key === 'ArrowLeft') {
      const item = target.closest<HTMLElement>(DD_ITEM);
      if (!target.classList.contains('strct-dd__itemaction') || !item) return;
      event.preventDefault();
      item.focus();
      return;
    }
    const item = target.closest<HTMLElement>(DD_ITEM);
    const action = item?.querySelector<HTMLElement>('.strct-dd__itemaction');
    if (!item || item !== target || !action) return;
    event.preventDefault();
    if (key === 'ArrowRight') action.focus();
    else action.click();
  }

  private enabledItems(): HTMLElement[] {
    return [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>(
        `${DD_ITEM.split(', ')
          .map((sel) => `${sel}:not([aria-disabled="true"])`)
          .join(', ')}, strct-submenu .strct-submenu__trigger`,
      ),
    ];
  }

  /** What the arrow keys visit: enabled items, plus disabled ones that carry a
   *  hint (so the reason can be read). The menu still opens on an enabled one. */
  private navItems(): HTMLElement[] {
    const host = this.host.nativeElement;
    const rows = [
      ...host.querySelectorAll<HTMLElement>(DD_ITEM),
      ...host.querySelectorAll<HTMLElement>('strct-submenu .strct-submenu__trigger'),
    ].filter(
      (el) =>
        el.getAttribute('aria-disabled') !== 'true' ||
        el.classList.contains('strct-dd__item--hinted'),
    );
    // Two queries, so restore DOM order explicitly. (A single comma-separated
    // selector is DOM-ordered in browsers, but not in every DOM implementation
    // — jsdom returns it grouped, which scrambles arrow-key order in tests.)
    return rows.sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
  }

  /** Focus the selected item if there is one, else the first — after render. */
  private focusInitialItem(): void {
    setTimeout(() => {
      const items = this.enabledItems();
      (items.find((i) => i.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
    });
  }

  @HostListener('document:click', ['$event'])
  protected onDocClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.close(true);
  }
}

/**
 * Marks (and upgrades) the dropdown's trigger element. The attribute alone is
 * enough for content projection; importing the directive additionally wires
 * `aria-haspopup` / `aria-expanded` onto the real button.
 */
@Directive({
  selector: '[strctDropdownTrigger]',
  host: {
    '[attr.aria-haspopup]': "dd ? (dd.popover() ? 'dialog' : 'menu') : null",
    '[attr.aria-expanded]': 'dd ? dd.open() : null',
    '(keydown.arrowdown)': 'onArrowDown($event)',
  },
})
export class StrctDropdownTrigger {
  protected readonly dd = inject(StrctDropdown, { optional: true });

  protected onArrowDown(event: Event): void {
    if (!this.dd || this.dd.popover()) return;
    event.preventDefault();
    this.dd.openMenu();
  }
}

let dropdownItemCounter = 0;

/** A selectable row inside a `<strct-dropdown>`. */
/**
 * A second action at the end of a menu item — "delete this saved view" beside
 * "open it". It stops its own click from reaching the item, so the item is not
 * activated and the menu stays open, and it stays out of the Tab order: the
 * right arrow reaches it from its item, the left arrow returns, and Delete on
 * the item triggers it.
 */
@Directive({
  selector: '[strctDropdownItemAction]',
  host: {
    class: 'strct-dd__itemaction',
    tabindex: '-1',
    '(click)': 'onClick($event)',
  },
})
export class StrctDropdownItemAction {
  protected onClick(event: Event): void {
    event.stopPropagation();
  }
}

/**
 * A leading icon for a menu row, in a colour of its own:
 * `<strct-icon strctDropdownItemIcon tone="var(--prod-acc)" name="shield" />`.
 * The row keeps its text aligned whether or not the icon is there.
 */
@Directive({
  selector: '[strctDropdownItemIcon]',
  host: { class: 'strct-dd__itemlead', '[style.color]': 'tone() || null' },
})
export class StrctDropdownItemIcon {
  /** A colour token or value — a product's accent, say. */
  readonly tone = input('');
}

/**
 * The row's label, when the row also carries a description. A screen reader
 * reads a row in DOM order, and a projected slot can only be declared before
 * the catch-all one — so marking the label is what keeps "HyperStruct Backup"
 * ahead of "2 VMs past RPO" in what the row is called. A row without a
 * description does not need it.
 */
@Directive({
  selector: '[strctDropdownItemLabel]',
  host: { class: 'strct-dd__itemlabel' },
})
export class StrctDropdownItemLabel {}

/**
 * A second, quieter line under a row's label: "● 2 VMs past RPO" under
 * "HyperStruct Backup". It is inside the row, so it is part of what the row
 * is called — put the label in `[strctDropdownItemLabel]` so it is read
 * first.
 */
@Directive({
  selector: '[strctDropdownItemDescription]',
  host: { class: 'strct-dd__itemdesc' },
})
export class StrctDropdownItemDescription {}

/**
 * The two forms a menu row can take. `a[strctDropdownItem]` is the one for a
 * row that goes somewhere: a real link (middle-click, ⌘-click, open in a new
 * tab, copy address) wearing the menu's semantics.
 */
const DD_ITEM = 'strct-dropdown-item, a[strctDropdownItem]';

@Component({
  selector: 'strct-dropdown-item, a[strctDropdownItem]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon],
  template: `@if (selected() !== null) {
      <span class="strct-dd__check" aria-hidden="true">
        @if (selected()) {
          <strct-icon strictName="check" [size]="12" />
        }
      </span>
    }
    <!-- Every selective slot is declared before the catch-all, or the
         catch-all would swallow its content; the visual order is CSS's
         (the label is raw text, which only source order can place). -->
    <ng-content select="[strctDropdownItemIcon]" />
    <ng-content select="[strctDropdownItemAction]" />
    <span class="strct-dd__itemtext">
      <ng-content select="[strctDropdownItemLabel]" />
      <ng-content select="[strctDropdownItemDescription]" />
    </span>
    <ng-content />
    @if (hint()) {
      <!-- hidden: kept out of the item's accessible NAME, still read as its
           description through aria-describedby. -->
      <span [id]="hintId" hidden>{{ hint() }}</span>
    }`,
  host: {
    class: 'strct-dd__item',
    '[attr.role]': "selected() === null ? 'menuitem' : 'menuitemradio'",
    '[attr.aria-checked]': 'selected()',
    // A disabled item is skipped — unless it has a hint to be read.
    '[attr.tabindex]': 'tabindex()',
    '[attr.title]': 'hint() || null',
    '[attr.aria-describedby]': 'hint() ? hintId : null',
    '[class.strct-dd__item--hinted]': '!!hint()',
    '[class.strct-dd__item--critical]': 'critical()',
    '[class.strct-dd__item--selected]': 'selected() === true',
    '[attr.aria-disabled]': 'disabled() || null',
  },
  styles: [
    `
      .strct-dd__item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 10px;
        border-radius: var(--radius-sm);
        cursor: pointer;
        font-size: var(--text-md);
        color: var(--t1);
      }
      .strct-dd__item:hover,
      .strct-dd__item:focus-visible {
        background: var(--bg-3);
        outline: none;
      }
      .strct-dd__itemaction {
        order: 1;
        margin-inline-start: auto;
        flex: none;
      }
      .strct-dd__itemlead {
        flex: none;
        display: inline-flex;
        align-items: center;
      }
      .strct-dd__itemlabel {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      /* The label and its description are one column, so the second line
         starts where the label does whatever leads the row. The wrapper
         generates no box at all until there is a description, so every row
         without one lays out exactly as it did. */
      .strct-dd__itemtext {
        display: contents;
      }
      .strct-dd__item:has(.strct-dd__itemdesc) .strct-dd__itemtext {
        display: flex;
        flex-direction: column;
        row-gap: 2px;
        min-width: 0;
      }
      .strct-dd__itemdesc {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: var(--text-sm);
        color: var(--t2);
      }
      /* Selectable items (selected bound): a fixed lead slot keeps labels
         aligned; the check marks the current choice when reopening. */
      .strct-dd__check {
        display: inline-flex;
        width: 14px;
        flex: none;
        color: var(--acc);
      }
      .strct-dd__item--selected {
        color: var(--t1);
        font-weight: 600;
        background: var(--acc-s);
      }
      .strct-dd__item--critical {
        color: var(--critical);
      }
      .strct-dd__item--critical:hover {
        background: var(--critical-bg);
      }
      .strct-dd__item[aria-disabled='true'] {
        color: var(--t4);
        pointer-events: none;
      }
      /* A hinted disabled item must take the pointer, or its tooltip could
         never show; clicks on it are stopped in code instead. */
      .strct-dd__item--hinted[aria-disabled='true'] {
        pointer-events: auto;
        cursor: not-allowed;
      }
      .strct-dd__item--hinted[aria-disabled='true']:hover {
        background: transparent;
      }
    `,
  ],
})
export class StrctDropdownItem {
  /**
   * Select-like usage: bind `selected` and the item becomes a
   * `menuitemradio` with `aria-checked`, a leading ✓ on the current choice
   * and an aligned lead slot — so reopening the menu shows what is chosen.
   * Leave unbound for plain action items.
   */
  readonly selected = input<boolean | null>(null);
  /** Danger. */
  readonly critical = input(false, { transform: booleanAttribute });
  /** Static disable flag. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * A short explanation — typically why a disabled item is unavailable. Shown
   * as the tooltip and given to assistive technology as the description; never
   * rendered inline. A disabled item with a hint stays keyboard-reachable so
   * its reason can be read; activation stays blocked.
   */
  readonly hint = input<string | null | undefined>(null);

  protected readonly hintId = `strct-dd-item-${++dropdownItemCounter}-hint`;
  /** The panel this row belongs to, when it is inside one. */
  private readonly panel = inject(StrctDropdown, { optional: true });
  /**
   * A menu's rows are roved with the arrow keys, so they stay out of the tab
   * order. A `popover [focusable]` is a panel of real controls, and its rows
   * keep a tab stop of their own.
   */
  protected readonly tabindex = computed<number | null>(() => {
    if (this.disabled() && !this.hint()) return null;
    return this.panel?.popover() && this.panel.focusable() ? 0 : -1;
  });

  constructor() {
    // Without pointer-events:none (see the hinted style), a disabled item
    // would pass clicks to the consumer's (click). Capture-phase at the target
    // runs before those listeners, and stopping here also keeps the menu's own
    // activate-and-close handler from seeing it.
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;

    // Dev-only: a description reads before an unmarked label, which is the
    // one thing this slot must not do.
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode) {
        if (
          host.querySelector('.strct-dd__itemdesc') &&
          !host.querySelector('.strct-dd__itemlabel')
        ) {
          strctDevWarn(
            'dd-item-description-without-label',
            '[strct] strct-dropdown-item: a [strctDropdownItemDescription] row reads its ' +
              'description before its label, because a slot can only be declared before the ' +
              'catch-all one. Wrap the label in [strctDropdownItemLabel].',
          );
        }
      }
    });
    host.addEventListener(
      'click',
      (event) => {
        if (!this.disabled()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true },
    );
  }
}

/**
 * A named group of rows — "Create" above the create actions, where a divider
 * alone leaves what the group is unsaid. The label is not an item: the arrows
 * pass over it and it is never activated.
 */
@Component({
  selector: 'strct-dropdown-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div class="strct-dd__grouplabel" [id]="labelId" role="presentation">
      {{ label() }}
    </div>
    <ng-content />`,
  host: {
    class: 'strct-dd__group',
    role: 'group',
    '[attr.aria-labelledby]': 'labelId',
  },
  styles: [
    `
      .strct-dd__group {
        display: block;
      }
      .strct-dd__group + .strct-dd__group {
        margin-top: 4px;
        border-top: 1px solid var(--b2);
        padding-top: 4px;
      }
      .strct-dd__grouplabel {
        padding: 6px 10px 2px;
        font-size: var(--text-xs, 11px);
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--t3);
      }
    `,
  ],
})
export class StrctDropdownGroup {
  /** What the group is — read when a screen reader enters it. */
  readonly label = input('');

  protected readonly labelId = `strct-dd-group-${++dropdownItemCounter}-label`;
}

/** Thin separator between groups of menu items. */
@Component({
  selector: 'strct-dropdown-divider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { class: 'strct-dd__divider', role: 'separator' },
  styles: [
    `
      .strct-dd__divider {
        display: block;
        height: 1px;
        margin: 4px 6px;
        background: var(--b2);
      }
    `,
  ],
})
export class StrctDropdownDivider {}
