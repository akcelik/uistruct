import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctControlSize, strctControlHeight, strctIconSize } from '../control-size';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { StrctIcon } from '../icon/icon';
import { StrctOverlay } from '../overlay/overlay';

interface DayCell {
  day: number;
  iso: string;
  inMonth: boolean;
}

/** Default month names, January first — the `monthNames` input default (also reused by strct-datetime-picker). */
export const STRCT_DP_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
/** Default short weekday column labels, Sunday first — the `weekdayNames` input default. */
export const STRCT_DP_DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
/** Default full weekday names for accessible labels, Sunday first — the `weekdayNamesFull` input default. */
export const STRCT_DP_DOW_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
/** Zero-pad to two digits ("4" → "04"). */
export const strctDpPad = (n: number) => String(n).padStart(2, '0');
const MONTHS = STRCT_DP_MONTHS;
const DOW = STRCT_DP_DOW;
const DOW_FULL = STRCT_DP_DOW_FULL;
const pad = strctDpPad;
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const rotate = <T>(arr: T[], offset: number): T[] => {
  const ws = ((offset % 7) + 7) % 7;
  return arr.slice(ws).concat(arr.slice(0, ws));
};

let dpUid = 0;

/**
 * Calendar date picker. Value is an ISO `yyyy-mm-dd` string. CVA-compatible.
 *   <strct-datepicker [(ngModel)]="date" />
 */
@Component({
  selector: 'strct-datepicker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon, StrctOverlay],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StrctDatepicker), multi: true },
  ],
  template: `
    <div #field class="strct-dp__field">
      <input
        type="text"
        class="strct-control strct-dp__input"
        readonly
        [value]="displayLabel()"
        [placeholder]="placeholder()"
        [disabled]="isDisabled()"
        (click)="toggle()"
        (keydown)="onKeydown($event)"
      />
      <button
        type="button"
        class="strct-dp__icon"
        [attr.aria-label]="openCalendarLabel()"
        [disabled]="isDisabled()"
        (click)="toggle()"
      >
        <strct-icon name="calendar" [size]="16" />
      </button>
    </div>

    @if (open()) {
      <div
        class="strct-dp__panel"
        role="dialog"
        [attr.aria-labelledby]="titleId"
        [strctOverlay]="field"
        strctOverlayPlacement="bottom-start"
      >
        <div class="strct-dp__head">
          <button
            type="button"
            class="strct-dp__nav"
            [attr.aria-label]="prevMonthLabel()"
            (click)="shiftMonth(-1)"
          >
            <strct-icon name="chevronLeft" [size]="14" />
          </button>
          <span class="strct-dp__title" [id]="titleId" aria-live="polite">{{ monthLabel() }}</span>
          <button
            type="button"
            class="strct-dp__nav"
            [attr.aria-label]="nextMonthLabel()"
            (click)="shiftMonth(1)"
          >
            <strct-icon name="chevronRight" [size]="14" />
          </button>
        </div>
        <!-- ARIA grid (APG date-picker dialog pattern): focus roves the day
             cells; the input regains focus on close. -->
        <div class="strct-dp__gridwrap" role="grid" [attr.aria-labelledby]="titleId">
          <div class="strct-dp__dow" role="row">
            @for (d of dow(); track $index; let i = $index) {
              <span
                role="columnheader"
                [attr.aria-label]="dowFull()[i]"
                [attr.abbr]="dowFull()[i]"
                >{{ d }}</span
              >
            }
          </div>
          @for (week of weeks(); track $index) {
            <div class="strct-dp__grid" role="row">
              @for (cell of week; track cell.iso) {
                <button
                  type="button"
                  role="gridcell"
                  class="strct-dp__day"
                  [class.strct-dp__day--muted]="!cell.inMonth"
                  [class.strct-dp__day--today]="cell.iso === today"
                  [class.strct-dp__day--focused]="cell.iso === focusedIso()"
                  [class.strct-dp__day--selected]="cell.iso === value()"
                  [attr.data-iso]="cell.iso"
                  [attr.tabindex]="cell.iso === focusedIso() ? 0 : -1"
                  [attr.aria-selected]="cell.iso === value()"
                  [attr.aria-current]="cell.iso === today ? 'date' : null"
                  [attr.aria-label]="cellAria(cell)"
                  (click)="pick(cell.iso)"
                  (keydown)="onKeydown($event)"
                >
                  {{ cell.day }}
                </button>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
  host: {
    class: 'strct-dp',
    '[style.--control-h]': 'controlHeight()',
    '[style.--icon-size]': 'controlIconSize()',
  },
  styles: [
    `
      .strct-dp {
        position: relative;
        display: inline-block;
        width: 100%;
      }
      .strct-dp__field {
        position: relative;
      }
      .strct-dp__input {
        padding-inline-end: 36px;
        cursor: pointer;
      }
      .strct-dp__icon {
        position: absolute;
        inset-inline-end: 4px;
        top: 50%;
        transform: translateY(-50%);
        display: inline-flex;
        padding: 5px;
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--t2);
        cursor: pointer;
      }
      .strct-dp__icon:hover {
        color: var(--acc);
        background: var(--bg-3);
      }
      .strct-dp__panel {
        position: absolute;
        top: calc(100% + 5px);
        inset-inline-start: 0;
        z-index: var(--z-popover);
        width: 250px;
        padding: 10px;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-lg);
        box-shadow: var(--shh);
      }
      .strct-dp__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      .strct-dp__title {
        font-size: var(--text-md);
        font-weight: 600;
        color: var(--t1);
      }
      .strct-dp__nav {
        display: inline-flex;
        padding: 5px;
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--t2);
        cursor: pointer;
      }
      .strct-dp__nav:hover {
        color: var(--t1);
        background: var(--bg-3);
      }
      .strct-dp__dow {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        margin-bottom: 4px;
      }
      .strct-dp__dow span {
        text-align: center;
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--t3);
        padding: 4px 0;
      }
      .strct-dp__grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
      }
      .strct-dp__day {
        aspect-ratio: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        border-radius: var(--radius-md);
        background: transparent;
        cursor: pointer;
        font-family: var(--font);
        font-size: var(--text-sm);
        color: var(--t1);
      }
      .strct-dp__day:hover {
        background: var(--bg-3);
      }
      .strct-dp__day--muted {
        color: var(--t3);
      }
      .strct-dp__day--today {
        box-shadow: inset 0 0 0 1px var(--acc30);
      }
      .strct-dp__day--focused {
        box-shadow: inset 0 0 0 2px var(--acc);
      }
      .strct-dp__day--selected {
        background: var(--acc);
        color: var(--inv);
      }
      .strct-dp__day--selected:hover {
        background: var(--acc);
      }
    `,
  ],
})
export class StrctDatepicker implements ControlValueAccessor {
  private readonly appText = strctLabels('datepicker');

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

  private readonly host = inject(ElementRef<HTMLElement>);

  /** Placeholder text when empty. */
  readonly placeholder = input(this.appText.placeholder ?? 'Select a date');
  /** Name of the button that opens the calendar — it has no visible text. */
  readonly openCalendarLabel = input(this.appText.openCalendarLabel ?? 'Open calendar');
  /** Month names, January first (localizable). */
  readonly monthNames = input(MONTHS);
  /** Short weekday column labels, Sunday first (localizable). */
  readonly weekdayNames = input(DOW);
  /** Full weekday names used in accessible labels, Sunday first (localizable). */
  readonly weekdayNamesFull = input(DOW_FULL);
  /** First day of the week: 0 = Sunday, 1 = Monday, … 6 = Saturday. */
  readonly weekStart = input(0);
  /** Accessible labels of the month navigation buttons (localizable). */
  readonly prevMonthLabel = input(this.appText.prevMonthLabel ?? 'Previous month');
  readonly nextMonthLabel = input(this.appText.nextMonthLabel ?? 'Next month');
  protected readonly titleId = `strct-dp-title-${++dpUid}`;

  readonly value = signal('');
  readonly open = signal(false);
  /** Static disable; forms' setDisabledState also drives the disabled state. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Disabled state pushed by the forms API (setDisabledState). */
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** Keyboard cursor within the open calendar. */
  readonly focusedIso = signal('');
  private readonly view = signal(this.startOfMonth(new Date()));

  protected get today(): string {
    const d = new Date();
    return toIso(d.getFullYear(), d.getMonth(), d.getDate());
  }

  protected readonly monthLabel = computed(() => {
    const v = this.view();
    return `${this.monthNames()[v.m]} ${v.y}`;
  });

  protected readonly displayLabel = computed(() => {
    const iso = this.value();
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${this.monthNames()[m - 1].slice(0, 3)} ${d}, ${y}`;
  });

  /** Weekday column labels rotated so `weekStart` leads. */
  protected readonly dow = computed(() => rotate(this.weekdayNames(), this.weekStart()));
  protected readonly dowFull = computed(() => rotate(this.weekdayNamesFull(), this.weekStart()));

  protected readonly cells = computed<DayCell[]>(() => {
    const { y, m } = this.view();
    const ws = ((this.weekStart() % 7) + 7) % 7;
    const firstDow = (new Date(y, m, 1).getDay() - ws + 7) % 7;
    const start = new Date(y, m, 1 - firstDow);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return {
        day: d.getDate(),
        iso: toIso(d.getFullYear(), d.getMonth(), d.getDate()),
        inMonth: d.getMonth() === m,
      };
    });
  });

  /** The 42 cells chunked into ARIA grid rows (weeks). */
  protected readonly weeks = computed<DayCell[][]>(() => {
    const all = this.cells();
    return Array.from({ length: 6 }, (_, w) => all.slice(w * 7, w * 7 + 7));
  });

  /** Accessible name of one day cell: "Tuesday, March 4, 2026". */
  protected cellAria(cell: DayCell): string {
    const [y, m, d] = cell.iso.split('-').map(Number);
    const dow = this.weekdayNamesFull()[new Date(y, m - 1, d).getDay()];
    return `${dow}, ${this.monthNames()[m - 1]} ${d}, ${y}`;
  }

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.open();
    this.open.set(next);
    if (next) this.syncFocus();
  }

  shiftMonth(delta: number): void {
    const { y, m } = this.view();
    this.view.set(this.startOfMonth(new Date(y, m + delta, 1)));
  }

  pick(iso: string): void {
    this.value.set(iso);
    this.focusedIso.set(iso);
    const [y, m] = iso.split('-').map(Number);
    this.view.set({ y, m: m - 1 });
    this.close();
    this.onChange(iso);
    this.onTouched();
  }

  constructor() {
    // Roving focus: the keyboard cursor's day cell takes real focus while the
    // calendar is open (APG date-picker dialog pattern); the input gets it back
    // on close via close().
    effect(() => {
      const open = this.open();
      const iso = this.focusedIso();
      untracked(() => {
        if (!open || !iso) return;
        setTimeout(() =>
          (this.host.nativeElement as HTMLElement)
            .querySelector<HTMLButtonElement>(`.strct-dp__day[data-iso="${iso}"]`)
            ?.focus(),
        );
      });
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (!this.open()) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.toggle();
      }
      return;
    }
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this.shiftFocus(-1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.shiftFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.shiftFocus(-7);
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.shiftFocus(7);
        break;
      case 'Home': {
        // Start of the focused week (APG grid pattern).
        event.preventDefault();
        this.shiftFocus(-this.focusedWeekOffset());
        break;
      }
      case 'End': {
        event.preventDefault();
        this.shiftFocus(6 - this.focusedWeekOffset());
        break;
      }
      case 'PageUp':
        event.preventDefault();
        this.shiftFocus(0, event.shiftKey ? -12 : -1); // Shift = previous year
        break;
      case 'PageDown':
        event.preventDefault();
        this.shiftFocus(0, event.shiftKey ? 12 : 1); // Shift = next year
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.focusedIso()) this.pick(this.focusedIso());
        break;
      case 'Escape':
        event.preventDefault();
        // Consumed here — a host modal/drawer must not close with the panel.
        event.stopPropagation();
        this.close();
        break;
    }
  }

  /** Day-of-week of the keyboard cursor relative to `weekStart` (0–6). */
  private focusedWeekOffset(): number {
    const [y, m, d] = (this.focusedIso() || this.today).split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    const ws = ((this.weekStart() % 7) + 7) % 7;
    return (dow - ws + 7) % 7;
  }

  /** Close the panel and hand focus back to the input. */
  private close(): void {
    this.open.set(false);
    (this.host.nativeElement as HTMLElement)
      .querySelector<HTMLInputElement>('.strct-dp__input')
      ?.focus();
  }

  private syncFocus(): void {
    const base = this.value() || this.today;
    this.focusedIso.set(base);
    const [y, m] = base.split('-').map(Number);
    this.view.set({ y, m: m - 1 });
  }

  private shiftFocus(days: number, months = 0): void {
    const [y, m, d] = (this.focusedIso() || this.today).split('-').map(Number);
    const next = new Date(y, m - 1 + months, d + days);
    this.focusedIso.set(toIso(next.getFullYear(), next.getMonth(), next.getDate()));
    this.view.set({ y: next.getFullYear(), m: next.getMonth() });
  }

  @HostListener('document:click', ['$event'])
  protected onDocClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected onEscape(event: Event): void {
    if (!this.open()) return;
    // Document-level: stopImmediatePropagation so a host modal/drawer with its
    // own document listener doesn't also see the Escape the panel consumed.
    event.stopImmediatePropagation();
    this.open.set(false);
  }

  private startOfMonth(date: Date): { y: number; m: number } {
    return { y: date.getFullYear(), m: date.getMonth() };
  }

  writeValue(value: string): void {
    this.value.set(value || '');
    if (value) {
      const [y, m] = value.split('-').map(Number);
      if (y && m) this.view.set({ y, m: m - 1 });
    }
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }
}
