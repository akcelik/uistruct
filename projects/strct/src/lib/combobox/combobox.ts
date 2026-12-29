import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctControlSize, strctControlHeight, strctIconSize } from '../control-size';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { StrctIcon, StrctIconName } from '../icon/icon';
import { StrctOverlay } from '../overlay/overlay';

/** One option in a combobox or similar list. */
export interface StrctOption {
  value: unknown;
  label: string;
  /** Grayed out and skipped by keyboard navigation. */
  disabled?: boolean;
  /** Options sharing a group label render under one header (combobox). */
  group?: string;
  /** Leading icon in the option row (and on the chip in multiple mode). */
  icon?: StrctIconName;
  /** Secondary line under the label in the option row (combobox). */
  description?: string;
}

/** A render row of the option list: a group header or an option. */
interface CbxRow {
  key: string;
  header?: string;
  opt?: StrctOption;
  /** Flat option index (headers carry none) — drives ids and highlight. */
  index?: number;
}

let comboboxCounter = 0;

/**
 * Filterable select (autocomplete). CVA-compatible, fully keyboard driven
 * (↑/↓ move, Home/End jump, Enter picks, Esc closes) with the shared select
 * ergonomics: an aligned ✓ lead slot marks the current choice, the typed
 * match is emphasised in each label, and disabled options gray out and are
 * skipped.
 *
 *   <strct-combobox [options]="opts" [(ngModel)]="selected" placeholder="Pick…" />
 *
 * Variants: `clearable` adds an × that resets the selection; `multiple`
 * switches the value to an array and renders the picks as removable chips —
 * the list stays open while picking and Backspace on an empty query removes
 * the last chip. Options may carry `group` labels (rendered as headers),
 * `disabled`, a leading `icon` and a secondary `description` line.
 * `allowCustomValue` appends a "Use \"…\"" row while typing so the typed
 * text itself can be committed as a free-form value.
 */
@Component({
  selector: 'strct-combobox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon, StrctOverlay],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StrctCombobox), multi: true },
  ],
  template: `
    <!-- Pointer convenience: a click on the field's padding or chip row focuses
         the real <input> inside, which owns the whole keyboard path. A click on
         the caret closes an open list instead — see onFieldClick. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div
      #field
      class="strct-cbx__field"
      [class.strct-control]="multiple()"
      [class.strct-cbx__field--multi]="multiple()"
      (click)="onFieldClick($event)"
    >
      @if (multiple()) {
        @for (v of values(); track $index) {
          <span class="strct-cbx__chip">
            @if (optionOf(v)?.icon; as chipIcon) {
              <strct-icon class="strct-cbx__chip-icon" [name]="chipIcon" [size]="11" />
            }
            {{ labelOf(v) }}
            <button
              type="button"
              class="strct-cbx__chip-x"
              [attr.aria-label]="removeLabel() + ' ' + labelOf(v)"
              [disabled]="isDisabled()"
              (click)="removeValue(v, $event)"
            >
              <strct-icon strictName="close" [size]="10" />
            </button>
          </span>
        }
      }
      <input
        #input
        type="text"
        class="strct-cbx__input"
        [class.strct-control]="!multiple()"
        [class.strct-cbx__input--bare]="multiple()"
        role="combobox"
        autocomplete="off"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="open() && navCount() ? listId + '-' + activeIndex() : null"
        [placeholder]="multiple() && values().length ? '' : placeholder()"
        [value]="query()"
        [disabled]="isDisabled()"
        (focus)="openList()"
        (click)="openList()"
        (input)="onType($event)"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      />
      @if (clearable() && hasSelection() && !isDisabled()) {
        <button
          type="button"
          class="strct-cbx__clear"
          [attr.aria-label]="clearLabel()"
          (click)="clear($event)"
        >
          <strct-icon strictName="close" [size]="12" />
        </button>
      }
      <strct-icon class="strct-cbx__caret" strictName="chevronDown" [size]="14" />
    </div>
    @if (open()) {
      <div
        class="strct-cbx__menu"
        role="listbox"
        [id]="listId"
        [attr.aria-multiselectable]="multiple() || null"
        [strctOverlay]="field"
        strctOverlayPlacement="bottom-start"
        [strctOverlayMatchWidth]="true"
        (mousedown)="$event.preventDefault()"
      >
        @if (loading()) {
          <div class="strct-cbx__skeleton">
            <div class="strct-cbx__skeleton-block"></div>
          </div>
        } @else {
          @for (row of rows(); track row.key) {
            @if (row.header !== undefined) {
              <div class="strct-cbx__group" role="presentation">{{ row.header }}</div>
            } @else {
              <div
                class="strct-cbx__opt"
                [id]="listId + '-' + row.index"
                [class.strct-cbx__opt--selected]="isSelected(row.opt!.value)"
                [class.strct-cbx__opt--highlight]="row.index === activeIndex()"
                role="option"
                [attr.aria-selected]="isSelected(row.opt!.value)"
                [attr.aria-disabled]="row.opt!.disabled || null"
                (mousedown)="select(row.opt!, $event)"
                (mousemove)="!row.opt!.disabled && activeIndex.set(row.index!)"
              >
                <span class="strct-cbx__check" aria-hidden="true">
                  @if (isSelected(row.opt!.value)) {
                    <strct-icon strictName="check" [size]="12" />
                  }
                </span>
                @if (row.opt!.icon) {
                  <strct-icon class="strct-cbx__opt-icon" [name]="row.opt!.icon" [size]="14" />
                }
                @let seg = segments(row.opt!.label);
                <span class="strct-cbx__opt-text">
                  <span class="strct-cbx__label"
                    >{{ seg.pre }}<span class="strct-cbx__match">{{ seg.match }}</span
                    >{{ seg.post }}</span
                  >
                  @if (row.opt!.description) {
                    <span class="strct-cbx__opt-desc">{{ row.opt!.description }}</span>
                  }
                </span>
              </div>
            }
          } @empty {
            @if (!customRow()) {
              <div class="strct-cbx__empty">{{ emptyText() }}</div>
            }
          }
          @if (customRow(); as customQuery) {
            <div
              class="strct-cbx__opt strct-cbx__opt--custom"
              [id]="listId + '-' + flat().length"
              [class.strct-cbx__opt--highlight]="activeIndex() === flat().length"
              role="option"
              aria-selected="false"
              (mousedown)="commitCustom($event)"
              (mousemove)="activeIndex.set(flat().length)"
            >
              <span class="strct-cbx__check" aria-hidden="true"></span>
              <strct-icon class="strct-cbx__opt-icon" strictName="plus" [size]="13" />
              <span class="strct-cbx__label">{{ customText() }} "{{ customQuery }}"</span>
            </div>
          }
        }
      </div>
    }
  `,
  host: {
    class: 'strct-cbx',
    '[style.--control-h]': 'controlHeight()',
    '[style.--icon-size]': 'controlIconSize()',
  },
  styles: [
    `
      /* Full width of its container by default — no artificial cap. */
      .strct-cbx {
        position: relative;
        display: block;
        width: 100%;
      }
      .strct-cbx__field {
        position: relative;
      }
      .strct-cbx__input {
        padding-inline-end: 30px;
      }
      /* Multiple mode: the FIELD wears the control skin and wraps chips; the
         inner input goes chromeless. */
      .strct-cbx__field--multi {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        padding-block: 4px;
        cursor: text;
      }
      /* A field that wraps cannot be held at one line's height. The global
         .strct-control:not(textarea) rule — one line tall, no block padding
         — has specificity (0,1,1) against this class's (0,1,0), so it won
         twice: a second row of chips wrapped outside the field, over whatever
         followed it (in a strct-field, over the hint), and the chips touched
         the border. Two classes take the height back to a floor and restore
         the padding, and nothing else about the control skin changes
         (BUG-87-02). */
      .strct-control.strct-cbx__field--multi {
        height: auto;
        min-height: var(--control-h);
        padding-block: 4px;
      }
      .strct-cbx__field--multi:focus-within {
        outline: none;
        border-color: var(--acc);
        box-shadow: 0 0 0 3px var(--acc18);
        background: var(--bg-1);
      }
      .strct-cbx__input--bare {
        flex: 1;
        min-width: 60px;
        padding: 2px 0;
        font: inherit;
        font-size: var(--text-md);
        color: var(--t1);
        background: none;
        border: none;
        outline: none;
      }
      .strct-cbx__chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        max-width: 100%;
        padding: 2px 4px 2px 8px;
        font-size: var(--text-sm);
        color: var(--t1);
        background: var(--bg-3);
        border: 1px solid var(--b2);
        border-radius: var(--radius-sm);
      }
      .strct-cbx__chip-x {
        display: inline-flex;
        align-items: center;
        padding: 2px;
        color: var(--t3);
        background: none;
        border: none;
        border-radius: var(--radius-xs);
        cursor: pointer;
      }
      .strct-cbx__chip-x:hover {
        color: var(--t1);
        background: var(--bg-4);
      }
      .strct-cbx__clear {
        position: absolute;
        inset-inline-end: 26px;
        top: 50%;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        padding: 2px;
        color: var(--t3);
        background: none;
        border: none;
        border-radius: var(--radius-xs);
        cursor: pointer;
      }
      .strct-cbx__clear:hover {
        color: var(--t1);
      }
      /* A hit target, not decoration: a click on it closes an open list
         (BUG-87-03). It sits in the input's 30px end padding and clear of the
         clear button at 26px, so it takes no click that was meant for either. */
      .strct-cbx__caret {
        position: absolute;
        inset-inline-end: 9px;
        top: 50%;
        transform: translateY(-50%);
        color: var(--t3);
        cursor: pointer;
      }
      /* Positioned by StrctOverlay (position: fixed, set inline) — only the
       surface styling lives here. */
      .strct-cbx__menu {
        z-index: var(--z-dropdown);
        max-height: 240px;
        overflow-y: auto;
        padding: 4px;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-md);
        box-shadow: var(--shh);
      }
      .strct-cbx__group {
        padding: 7px 10px 3px;
        font-size: var(--text-xs);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--t3);
      }
      .strct-cbx__opt {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 10px;
        border-radius: var(--radius-sm);
        cursor: pointer;
        font-size: var(--text-md);
        color: var(--t1);
      }
      .strct-cbx__opt--highlight {
        background: var(--bg-3);
      }
      .strct-cbx__opt--selected {
        font-weight: 600;
        background: var(--acc-s);
      }
      .strct-cbx__opt--selected.strct-cbx__opt--highlight {
        background: var(--acc-m);
      }
      .strct-cbx__opt[aria-disabled='true'] {
        color: var(--t4);
        cursor: default;
      }
      /* Fixed lead slot keeps labels aligned; ✓ marks the current choice. */
      .strct-cbx__check {
        display: inline-flex;
        width: 14px;
        flex: none;
        color: var(--acc);
      }
      .strct-cbx__opt-icon {
        display: inline-flex;
        flex: none;
        color: var(--t3);
      }
      .strct-cbx__opt--selected .strct-cbx__opt-icon {
        color: var(--t1);
      }
      .strct-cbx__opt-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .strct-cbx__opt-desc {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: var(--text-xs);
        font-weight: 400;
        color: var(--t3);
      }
      /* Free-form value row (allowCustomValue) — pinned to the list end. */
      .strct-cbx__opt--custom {
        border-top: 1px solid var(--b2);
        border-radius: 0 0 2px 2px;
        color: var(--t2);
      }
      .strct-cbx__chip-icon {
        display: inline-flex;
        color: var(--t3);
      }
      .strct-cbx__label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .strct-cbx__match {
        font-weight: 600;
        color: var(--acc);
      }
      @keyframes strct-skeleton-pulse {
        0%,
        100% {
          opacity: 0.4;
        }
        50% {
          opacity: 0.7;
        }
      }
      .strct-cbx__skeleton {
        padding: 9px 10px;
      }
      .strct-cbx__skeleton-block {
        height: 12px;
        background: var(--bg-3);
        border-radius: var(--radius-sm);
        animation: strct-skeleton-pulse 1.4s ease infinite;
      }
      .strct-cbx__empty {
        padding: 9px 10px;
        font-size: var(--text-md);
        color: var(--t3);
      }
    `,
  ],
})
export class StrctCombobox implements ControlValueAccessor {
  private readonly appText = strctLabels('combobox');

  /**
   * Control size — the shared scale, so this lines up with the buttons and
   * fields beside it. Left unset it follows an enclosing [strctControlSize],
   * or the default height when there is none.
   */
  readonly size = input<StrctControlSize | undefined>(undefined);
  /** The height its size asks for; nothing while it states no size. */
  protected readonly controlHeight = computed(() => {
    const s = this.size();
    return s ? strctControlHeight(s) : null;
  });
  /** And the icon size that goes with it, for the icons it holds. */
  protected readonly controlIconSize = computed(() => {
    const s = this.size();
    return s ? strctIconSize(s) : null;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');
  protected readonly listId = `strct-cbx-${++comboboxCounter}`;

  /** Available options (`disabled` grays out; `group` renders headers). */
  readonly options = input<StrctOption[]>([]);
  /** Placeholder text when empty. */
  readonly placeholder = input('');
  /** Show a skeleton placeholder while options are loading. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Show an × that resets the selection. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /**
   * Multi-select: the value becomes an array and the picks render as
   * removable chips; the list stays open while picking.
   */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Text shown when the filter matches nothing (localizable). */
  readonly emptyText = input(this.appText.emptyText ?? 'No matches');
  /** Accessible label of the × clear button (localizable). */
  readonly clearLabel = input(this.appText.clearLabel ?? 'Clear selection');
  /** Accessible label prefix of a chip's × button (localizable). */
  readonly removeLabel = input(this.appText.removeLabel ?? 'Remove');
  /**
   * Allow committing the typed text itself: while the query has no exact
   * label match, a "Use \"…\"" row pinned to the list end (Enter or click)
   * commits the raw text as the value — appended to the array in `multiple`.
   */
  readonly allowCustomValue = input(false, { transform: booleanAttribute });
  /** Verb prefix of the free-form row (localizable) — renders `Use "query"`. */
  readonly customText = input(this.appText.customText ?? 'Use');
  /** Static disable; forms' setDisabledState also drives the disabled state. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Value identity check — override to match object values coming from a form
   * (e.g. by id) instead of the default reference equality.
   */
  readonly compareWith = input<(a: unknown, b: unknown) => boolean>((a, b) => a === b);
  /**
   * Fires when the list closes over text that was typed and neither picked
   * nor committed, with that text trimmed (FR-99-03). The box then goes back
   * to its value as it always has, and the form is told nothing — which is
   * silent where an empty value has a meaning of its own ("no object" = every
   * object). What to do with the text is the consumer's to decide: warn, keep
   * it, refuse to save.
   */
  readonly unpicked = output<string>();

  readonly query = signal('');
  readonly value = signal<unknown>(null);
  /** Selection in `multiple` mode. */
  readonly values = signal<unknown[]>([]);
  readonly open = signal(false);
  readonly activeIndex = signal(0);
  /** Disabled state pushed by the forms API (setDisabledState). */
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** True while the user is typing a filter that hasn't been committed yet. */
  private readonly dirty = signal(false);

  protected readonly filtered = computed(() => {
    const q = this.dirty() ? this.query().toLowerCase().trim() : '';
    if (!q) return this.options();
    return this.options().filter((o) => o.label.toLowerCase().includes(q));
  });

  /** Flat option list (no headers) — keyboard navigation and ids live here. */
  protected readonly flat = computed(() => this.filtered());

  /**
   * The free-form query committable right now (allowCustomValue): a trimmed
   * dirty query with no exact label match — and, in multiple mode, not
   * already picked. Rendered as an extra row at index `flat().length`.
   */
  protected readonly customRow = computed(() => {
    if (!this.allowCustomValue() || !this.dirty()) return null;
    const q = this.query().trim();
    if (!q) return null;
    const ql = q.toLowerCase();
    if (this.options().some((o) => o.label.toLowerCase() === ql)) return null;
    if (this.multiple() && this.values().some((v) => this.compareWith()(v, q))) return null;
    return q;
  });

  /** Navigable row count: options plus the custom row when shown. */
  protected readonly navCount = computed(() => this.flat().length + (this.customRow() ? 1 : 0));

  /** Render rows: group headers interleaved with their options. */
  protected readonly rows = computed<CbxRow[]>(() => {
    const out: CbxRow[] = [];
    let lastGroup: string | undefined;
    this.filtered().forEach((opt, index) => {
      if (opt.group !== undefined && opt.group !== lastGroup) {
        out.push({ key: `h:${opt.group}`, header: opt.group });
      }
      lastGroup = opt.group;
      out.push({ key: `o:${index}`, opt, index });
    });
    return out;
  });

  protected readonly hasSelection = computed(() =>
    this.multiple() ? this.values().length > 0 : this.value() !== null,
  );

  private onChange: (value: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  protected isSelected(v: unknown): boolean {
    const cw = this.compareWith();
    return this.multiple() ? this.values().some((x) => cw(x, v)) : cw(this.value(), v);
  }

  protected optionOf(v: unknown): StrctOption | undefined {
    return this.options().find((o) => this.compareWith()(o.value, v));
  }

  protected labelOf(v: unknown): string {
    return this.optionOf(v)?.label ?? String(v);
  }

  /** The typed match emphasised inside a label (first occurrence). */
  protected segments(label: string): { pre: string; match: string; post: string } {
    const q = this.dirty() ? this.query().toLowerCase().trim() : '';
    const at = q ? label.toLowerCase().indexOf(q) : -1;
    if (at < 0) return { pre: label, match: '', post: '' };
    return {
      pre: label.slice(0, at),
      match: label.slice(at, at + q.length),
      post: label.slice(at + q.length),
    };
  }

  protected focusInput(): void {
    this.inputEl().nativeElement.focus();
  }

  /**
   * The caret is the one mark on the control that says "this opens and
   * closes", so it is where a pointer reaches first — and until 7.29.0 it was
   * `pointer-events: none`, so the click landed on the field, which calls
   * `focusInput()`: nothing at all when the input already had focus, which it
   * always does while the list is open (BUG-87-03). A native select closes on
   * a second click on its trigger, and so does this one now.
   *
   * Only closing is handled here. Opening stays with the input's own `click`
   * and `focus`, so a click on the caret of a shut control focuses the input
   * and the list opens from there — one path in, as before.
   */
  protected onFieldClick(event: Event): void {
    const onCaret = (event.target as Element | null)?.closest?.('.strct-cbx__caret');
    if (onCaret && this.open()) {
      this.close();
      return;
    }
    this.focusInput();
  }

  openList(): void {
    if (this.isDisabled()) return;
    this.open.set(true);
    this.activeIndex.set(this.initialIndex());
  }

  onType(event: Event): void {
    this.dirty.set(true);
    this.query.set((event.target as HTMLInputElement).value);
    this.open.set(true);
    this.activeIndex.set(this.firstEnabled(0));
  }

  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open()) return this.openList();
        this.move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.move(-1);
        break;
      case 'Home':
      case 'End':
        if (!this.open()) return;
        event.preventDefault();
        this.activeIndex.set(event.key === 'Home' ? this.firstEnabled(0) : this.lastEnabled());
        this.scrollActiveIntoView();
        break;
      case 'Enter': {
        if (!this.open()) return;
        event.preventDefault();
        const i = this.activeIndex();
        if (i >= this.flat().length) {
          this.commitCustom();
          return;
        }
        const opt = this.flat()[i];
        if (opt && !opt.disabled) this.commit(opt);
        break;
      }
      case 'Backspace':
        if (this.multiple() && !this.query() && this.values().length) {
          this.removeValue(this.values()[this.values().length - 1]);
        }
        break;
      case 'Tab':
        this.close();
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          // Consumed here — a host modal/drawer must not close with the list.
          event.stopPropagation();
          this.close();
        }
        break;
    }
  }

  private move(delta: number): void {
    const opts = this.flat();
    const n = this.navCount();
    if (!n) return;
    let i = this.activeIndex();
    let guard = n;
    do {
      i = (i + delta + n) % n;
      // The custom row (index ≥ opts.length) is always enabled.
    } while (i < opts.length && opts[i].disabled && --guard > 0);
    this.activeIndex.set(i);
    this.scrollActiveIntoView();
  }

  private firstEnabled(from: number): number {
    const opts = this.flat();
    for (let i = from; i < opts.length; i++) if (!opts[i].disabled) return i;
    return this.customRow() ? opts.length : 0;
  }

  private lastEnabled(): number {
    const opts = this.flat();
    if (this.customRow()) return opts.length; // custom row is always last & enabled
    for (let i = opts.length - 1; i >= 0; i--) if (!opts[i].disabled) return i;
    return 0;
  }

  private scrollActiveIntoView(): void {
    setTimeout(() => {
      document
        .getElementById(`${this.listId}-${this.activeIndex()}`)
        ?.scrollIntoView({ block: 'nearest' });
    });
  }

  select(opt: StrctOption, event: Event): void {
    event.preventDefault(); // keep focus, avoid blur reordering
    if (opt.disabled) return;
    this.commit(opt);
  }

  private commit(opt: StrctOption): void {
    if (this.multiple()) {
      const cw = this.compareWith();
      const next = this.values().some((v) => cw(v, opt.value))
        ? this.values().filter((v) => !cw(v, opt.value))
        : [...this.values(), opt.value];
      this.values.set(next);
      this.query.set('');
      this.dirty.set(false);
      this.activeIndex.set(this.options().indexOf(opt));
      this.onChange([...next]);
      this.onTouched();
      return; // the list stays open while picking
    }
    this.value.set(opt.value);
    this.query.set(opt.label);
    this.dirty.set(false);
    this.open.set(false);
    this.onChange(opt.value);
    this.onTouched();
  }

  /**
   * Commit the typed text itself as a free-form value (allowCustomValue).
   * Multiple mode appends it and keeps picking; single mode takes it and
   * closes.
   */
  protected commitCustom(event?: Event): void {
    event?.preventDefault();
    const q = this.customRow();
    if (!q) return;
    if (this.multiple()) {
      const next = [...this.values(), q];
      this.values.set(next);
      this.query.set('');
      this.dirty.set(false);
      this.onChange([...next]);
      this.onTouched();
      return; // the list stays open while picking
    }
    this.value.set(q);
    this.query.set(q);
    this.dirty.set(false);
    this.open.set(false);
    this.onChange(q);
    this.onTouched();
  }

  protected removeValue(v: unknown, event?: Event): void {
    event?.stopPropagation();
    const cw = this.compareWith();
    const next = this.values().filter((x) => !cw(x, v));
    this.values.set(next);
    this.onChange([...next]);
    this.onTouched();
    // A clicked chip × vanishes with its chip — keep focus in the control.
    if (event) this.focusInput();
  }

  protected clear(event: Event): void {
    event.stopPropagation();
    if (this.multiple()) {
      this.values.set([]);
      this.onChange([]);
    } else {
      this.value.set(null);
      this.onChange(null);
    }
    this.query.set('');
    this.dirty.set(false);
    this.onTouched();
    this.focusInput();
  }

  @HostListener('document:click', ['$event'])
  protected onDocClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  private close(): void {
    const typed = this.dirty() ? this.query().trim() : '';
    this.open.set(false);
    this.dirty.set(false);
    this.syncQueryToValue();
    // Text the box still shows was not dropped: typing a value's own label
    // back and leaving loses nothing.
    if (typed && typed !== this.query().trim()) this.unpicked.emit(typed);
  }

  /** Highlight starts on the selected option — or the first enabled one. */
  private initialIndex(): number {
    const opts = this.flat();
    const sel = opts.findIndex((o) => this.isSelected(o.value) && !o.disabled);
    return sel < 0 ? this.firstEnabled(0) : sel;
  }

  private syncQueryToValue(): void {
    if (this.multiple()) {
      this.query.set('');
      return;
    }
    const v = this.value();
    const match = this.optionOf(v);
    // A custom value matches no option — echo the raw text instead of blanking.
    this.query.set(match?.label ?? (v == null ? '' : String(v)));
  }

  writeValue(value: unknown): void {
    if (this.multiple()) {
      this.values.set(Array.isArray(value) ? value : []);
      return;
    }
    this.value.set(value);
    this.syncQueryToValue();
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }
}
