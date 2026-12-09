import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctControlSize, strctControlHeight, strctIconSize } from '../control-size';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { StrctIcon } from '../icon/icon';
import { STRCT_CONTROL_INVALID } from '../forms/control-invalid';

/**
 * Numeric stepper input: − / + buttons flanking a text field. The value is
 * `number | null` (null = empty); typing is free-form (intermediate states
 * like "-" are kept), text the operator typed clamps to `min`/`max` on blur,
 * and the buttons + keyboard always clamp immediately.
 *
 * **What the form holds is what the field shows.** A value written by the
 * form is displayed as written, even outside `[min, max]`, and the control
 * then reports itself invalid — `aria-invalid="true"` plus a `min`/`max`
 * error through `NG_VALIDATORS`, in Angular's own shape. Until 7.30.0
 * `writeValue` clamped silently and told the form nothing, so a stored value
 * the catalogue later put out of range showed the bound while the form held
 * the original: under a field reading a valid `500` sat the error "Enter a
 * value from 1 to 500", and the operator could not see what to change
 * (BUG-88-02, from HyperStruct — three screens met it). Clamping stays where
 * the operator acts, because that is where it is a correction rather than a
 * silent edit of data they never touched.
 *
 *   <strct-number [min]="0" [max]="64" [step]="4" [(ngModel)]="vcpus" />
 *
 * Keyboard on the field: ArrowUp/Down ±step, PageUp/Down ±10×step,
 * Home/End jump to min/max. The field exposes `role="spinbutton"` with
 * aria-valuemin/max/now so assistive tech announces it as a number control.
 */
@Component({
  selector: 'strct-number',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => StrctNumber), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => StrctNumber), multi: true },
  ],
  template: `
    <div class="strct-num__wrap">
      <button
        type="button"
        class="strct-num__btn"
        [attr.aria-label]="decrementLabel()"
        [disabled]="isDisabled() || atMin()"
        (click)="stepBy(-1)"
      >
        <strct-icon strictName="minus" [size]="12" />
      </button>
      <input
        type="text"
        inputmode="decimal"
        class="strct-control strct-num__input"
        role="spinbutton"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="valueNow()"
        [attr.aria-invalid]="fieldVerdict ? null : isWrong() || null"
        [placeholder]="placeholder()"
        [value]="text()"
        [disabled]="isDisabled()"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (blur)="onBlur()"
      />
      <button
        type="button"
        class="strct-num__btn"
        [attr.aria-label]="incrementLabel()"
        [disabled]="isDisabled() || atMax()"
        (click)="stepBy(1)"
      >
        <strct-icon strictName="plus" [size]="12" />
      </button>
    </div>
  `,
  host: {
    class: 'strct-num',
    '[style.--control-h]': 'controlHeight()',
    '[style.--icon-size]': 'controlIconSize()',
  },
  styles: [
    `
      .strct-num {
        display: block;
        width: 100%;
      }
      .strct-num__wrap {
        display: flex;
        align-items: stretch;
        gap: var(--space-1);
      }
      .strct-num__input {
        flex: 1;
        min-width: 0;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      .strct-num__btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        padding-inline: var(--space-2);
        color: var(--t2);
        background: var(--bg-2);
        border: 1px solid var(--b2);
        border-radius: var(--radius-md);
        cursor: pointer;
        transition:
          border-color 0.14s ease,
          color 0.14s ease,
          background 0.14s ease;
      }
      .strct-num__btn:hover:not(:disabled) {
        color: var(--t1);
        border-color: var(--b3);
        background: var(--bg-3);
      }
      .strct-num__btn:disabled {
        opacity: var(--disabled-opacity);
        cursor: not-allowed;
      }
    `,
  ],
})
export class StrctNumber implements ControlValueAccessor, Validator {
  private readonly appText = strctLabels('number');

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

  /** Minimum allowed value; null = unbounded. */
  readonly min = input<number | null>(null);
  /** Maximum allowed value; null = unbounded. */
  readonly max = input<number | null>(null);
  /** Step increment for buttons and Arrow keys (PageUp/Down use 10×). */
  readonly step = input(1);
  /** Placeholder text when empty. */
  readonly placeholder = input('');
  /**
   * The field's accessible name, for a number that is not inside a
   * `strct-field` — in a grid cell, or beside a label it does not own.
   */
  readonly ariaLabel = input('');
  /** Accessible label of the + button (localizable). */
  readonly incrementLabel = input(this.appText.incrementLabel ?? 'Increment');
  /** Accessible label of the − button (localizable). */
  readonly decrementLabel = input(this.appText.decrementLabel ?? 'Decrement');
  /** Static disable; forms' setDisabledState also drives the disabled state. */
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly value = signal<number | null>(null);
  /** Raw field text — may hold an unparseable intermediate state while typing. */
  protected readonly text = signal('');
  /** Disabled state pushed by the forms API (setDisabledState). */
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  /** At/below min (or min unset → never) — greys out the − button. */
  protected readonly atMin = computed(() => {
    const v = this.value();
    const m = this.min();
    return v !== null && m !== null && v <= m;
  });
  /** At/above max (or max unset → never) — greys out the + button. */
  protected readonly atMax = computed(() => {
    const v = this.value();
    const m = this.max();
    return v !== null && m !== null && v >= m;
  });

  /**
   * The value sits outside `[min, max]`. Only a value the *form* wrote can be
   * here: every path the operator takes clamps. It drives `aria-invalid`,
   * which the library already styles — `.strct-control[aria-invalid='true']`
   * in `styles/_forms.scss` draws the critical border — so the field looks
   * wrong in the same way every other wrong field does.
   */
  protected readonly outOfRange = computed(() => {
    const v = this.value();
    if (v === null) return false;
    const lo = this.min();
    const hi = this.max();
    return (lo !== null && v < lo) || (hi !== null && v > hi);
  });

  /**
   * Fraction digits `step` allows: `1` → 0, `0.1` → 1, `0.001` → 3. A field
   * that steps by whole numbers takes no separator at all, and one that steps
   * by thousandths takes three digits after it — so `1.000` is an error in
   * the first, 1 in the second, and nothing is guessed from the text alone.
   */
  private readonly stepDecimals = computed(() => {
    const m = /^-?\d+(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(this.step()));
    if (!m) return 0;
    return Math.max(0, (m[1] ?? '').length - (m[2] ? Number(m[2]) : 0));
  });

  /** Text the operator left behind that this field would not take. */
  private readonly unreadable = signal(false);

  /**
   * What the field marks: a value the form wrote outside `[min, max]`, or
   * text that is not a number this field takes. Both are drawn the same way,
   * because to the operator they are the same thing — this field is wrong.
   */
  protected readonly isWrong = computed(() => this.outOfRange() || this.unreadable());

  /** `aria-valuenow` only has a number to carry when there is one. */
  protected readonly valueNow = computed(() => {
    const v = this.value();
    return v !== null && Number.isFinite(v) ? v : null;
  });

  /**
   * The operator has typed into the field since the form last wrote to it.
   * `onBlur` clamps only their text: tabbing through a field holding a value
   * from the form must not rewrite that value, which is the whole of
   * BUG-88-02 on the way out.
   */
  private readonly typed = signal(false);

  /**
   * The verdict slot of the enclosing `strct-field`, or null outside one. The
   * field owns `aria-invalid` on its control, so inside one this component
   * states its verdict and the field writes the attribute; outside one it
   * writes the attribute itself. Both write the same mark, which is what
   * `styles/_forms.scss` draws the critical border from.
   */
  protected readonly fieldVerdict = inject(STRCT_CONTROL_INVALID, { optional: true });

  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // The bounds are inputs, so a catalogue that narrows a range after load
    // changes the verdict without the value moving. Angular caches a
    // control's validity until something tells it to ask again.
    effect(() => {
      this.min();
      this.max();
      this.onValidatorChange();
    });
    // Hand the field the verdict rather than writing aria-invalid underneath
    // it: with two writers, clearing the field's error stripped this mark and
    // the out-of-range value sat there looking fine (measured).
    effect(() => this.fieldVerdict?.set(this.isWrong()));
  }

  /**
   * Read typed text: an optional `-`, digits, and at most one separator —
   * `.` or `,` — followed by no more digits than `step` has. `null` for an
   * empty field; `NaN` for text this field does not take.
   *
   * It used to be `Number(text)`, which reads what JavaScript means rather
   * than what the operator meant: `4.096` became 4, `1,5` became 1 (the
   * comma and everything after it dropped), `0x10` became 16 and `1e3` became
   * 1000. Operators in most of Europe write 4.096 for four thousand and
   * ninety-six, so a form could hold a number a thousand times smaller than
   * the one on screen and nothing said so (BUG-89-02, from HyperStruct —
   * 23 fields, one of them a disk size in GB).
   */
  private read(raw: string): number | null {
    const t = raw.trim();
    if (t === '') return null;
    const m = /^(-?)(\d+)(?:[.,](\d*))?$/.exec(t);
    if (!m) return NaN;
    const [, sign, whole, frac] = m;
    if (frac !== undefined && (frac === '' || frac.length > this.stepDecimals())) return NaN;
    return Number(`${sign}${whole}${frac ? '.' + frac : ''}`);
  }

  protected onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.typed.set(true);
    this.text.set(raw);
    // Any typing clears the mark; the error itself rides on the value.
    this.unreadable.set(false);
    const read = this.read(raw);
    if (read === null) {
      this.value.set(null);
      this.onChange(null);
    } else {
      // `NaN` included, and that is the point: the form holds "not a number",
      // not the last good value and not "empty". An app that binds
      // `(ngModelChange)` into a signal never sees a validator, so it has to
      // be the value itself that says the text was not taken. Intermediate
      // states ("-", "1." in a field that takes decimals) are NaN too; the
      // field only *marks* them once the operator leaves it.
      this.value.set(read);
      this.onChange(read);
    }
    // The text is part of the parse error, and two different rejected texts
    // leave the value NaN both times — so the form has to be told to ask again.
    this.onValidatorChange();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        this.stepBy(1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.stepBy(-1);
        break;
      case 'PageUp':
        event.preventDefault();
        this.stepBy(1, 10);
        break;
      case 'PageDown':
        event.preventDefault();
        this.stepBy(-1, 10);
        break;
      case 'Home': {
        const m = this.min();
        if (m === null) return;
        event.preventDefault();
        this.commitTo(m);
        break;
      }
      case 'End': {
        const m = this.max();
        if (m === null) return;
        event.preventDefault();
        this.commitTo(m);
        break;
      }
    }
  }

  /**
   * Commit the pending text on blur: parse, clamp, restore on garbage — but
   * only if there *is* pending text. A field the operator merely passed
   * through still holds what the form wrote, and blurring it must leave that
   * alone; clamping here is what used to make a stored out-of-range value
   * disappear on the first Tab (BUG-88-02).
   */
  protected onBlur(): void {
    if (!this.typed()) {
      this.onTouched();
      return;
    }
    this.typed.set(false);
    const read = this.read(this.text());
    if (read === null) {
      if (this.value() !== null) {
        this.value.set(null);
        this.onChange(null);
      }
      this.text.set('');
      this.unreadable.set(false);
    } else if (Number.isNaN(read)) {
      // The rejected text stays on screen, marked. Putting the last value
      // back erased what the operator typed before they could see which part
      // of it the field would not take (BUG-89-02).
      if (!Number.isNaN(this.value())) {
        this.value.set(NaN);
        this.onChange(NaN);
      }
      this.unreadable.set(true);
    } else {
      const clamped = this.clamp(read);
      this.value.set(clamped);
      if (clamped !== read) this.onChange(clamped);
      this.text.set(String(clamped));
      this.unreadable.set(false);
    }
    this.onTouched();
    this.onValidatorChange();
  }

  /** Button / keyboard step: an empty field first lands on min (or 0). */
  protected stepBy(dir: 1 | -1, factor = 1): void {
    if (this.isDisabled()) return;
    const v = this.value();
    // Unreadable text is no more a number to step from than an empty field,
    // so the first press lands on the same place: min, or 0.
    if (v === null || !Number.isFinite(v)) {
      this.commitTo(this.min() ?? 0);
      return;
    }
    this.commitTo(v + dir * factor * this.step());
  }

  private commitTo(n: number): void {
    const clamped = this.clamp(this.snap(n));
    this.value.set(clamped);
    this.text.set(String(clamped));
    this.unreadable.set(false);
    this.onChange(clamped);
    this.onTouched();
  }

  private clamp(n: number): number {
    const lo = this.min();
    const hi = this.max();
    if (lo !== null && n < lo) return lo;
    if (hi !== null && n > hi) return hi;
    return n;
  }

  /** Trim float dust from step arithmetic (0.1 + 0.2), not a grid snap. */
  private snap(n: number): number {
    const step = this.step();
    if (!Number.isFinite(step) || step <= 0) return n;
    const decimals = (String(step).split('.')[1] ?? '').length;
    return Number(n.toFixed(Math.min(decimals + 2, 12)));
  }

  writeValue(value: number | null): void {
    const parsed = value === null || value === undefined ? null : Number(value);
    // Not clamped. The field says what the form holds; `outOfRange` and
    // `validate` say that it is wrong. Clamping here would show one number
    // while the form held another, with nothing on screen admitting it.
    const v = parsed !== null && Number.isFinite(parsed) ? parsed : null;
    this.value.set(v);
    this.text.set(v === null ? '' : String(v));
    this.typed.set(false);
    this.unreadable.set(false);
  }
  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  /**
   * `{ min: { min, actual } }` / `{ max: { max, actual } }` — the shape
   * `Validators.min` and `Validators.max` use, so a form that already handles
   * those errors needs no new branch, and a form cannot submit the value
   * without noticing.
   */
  validate(control: AbstractControl): ValidationErrors | null {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') return null;
    const v = Number(raw);
    if (Number.isNaN(v)) {
      // `NaN` is this control's word for "the text is not a number this field
      // takes", so the form hears it in the shape it hears everything else.
      // `null` would not do: in many forms an empty field is a valid answer,
      // and the unreadable text would be saved as that answer.
      return { parse: { text: this.text() } };
    }
    if (!Number.isFinite(v)) return null;
    const lo = this.min();
    const hi = this.max();
    if (lo !== null && v < lo) return { min: { min: lo, actual: v } };
    if (hi !== null && v > hi) return { max: { max: hi, actual: v } };
    return null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
