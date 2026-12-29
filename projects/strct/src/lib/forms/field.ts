import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Provider,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { StrctIcon } from '../icon/icon';
import { StrctSpinner } from '../spinner/spinner';
import { StrctValidationState, strctValidationIcon } from '../validation/validation';
import { STRCT_CONTROL_INVALID } from './control-invalid';

let fieldCounter = 0;

/**
 * Field defaults an app states once, the way the datagrid's do:
 *
 *   providers: [provideStrctFieldDefaults({ density: 'compact' })]
 *
 * A settings window is sixteen rows of one form; repeating `density` on each
 * of them is how the sixteenth comes out wrong. A per-instance binding still
 * wins, and `[density]="'comfortable'"` opts one row back out.
 */
export interface StrctFieldDefaults {
  /** Applies to `layout="inline"` rows; `'comfortable'` is the default. */
  density?: 'comfortable' | 'compact';
}

export const STRCT_FIELD_DEFAULTS = new InjectionToken<StrctFieldDefaults>('STRCT_FIELD_DEFAULTS');

export function provideStrctFieldDefaults(defaults: StrctFieldDefaults): Provider {
  return { provide: STRCT_FIELD_DEFAULTS, useValue: defaults };
}

/** Text or a control rendered inside the field's box, before the input. */
@Directive({ selector: '[strctFieldPrefix]' })
export class StrctFieldPrefix {}

/** Text or a control rendered inside the field's box, after the input. */
@Directive({ selector: '[strctFieldSuffix]' })
export class StrctFieldSuffix {}

/**
 * A hint with markup in it, rendered where the string `hint` renders and
 * carrying the same id, so it is still the control's description.
 *
 *   <ng-template strctFieldHint>Hosts with a switch named <strong>{{ n }}</strong> join it.</ng-template>
 */
@Directive({ selector: 'ng-template[strctFieldHint]' })
export class StrctFieldHint {}

/**
 * A value that is read-only *here* — a name, a badge, a switch that only shows
 * state — placed in an inline field's control column. Without it the text sits
 * 9px above the label's line, because the column centres on a 34px control.
 */
@Directive({
  selector: '[strctFieldValue]',
  host: {
    class: 'strct-field__value',
    '[class.strct-field__value--control]': "strctFieldValue() === 'control'",
  },
})
export class StrctFieldValue {
  /**
   * What the slot holds. Text (the default) reads on the label's own line; a
   * `control` — a segmented picker, a small button, a switch with its own box
   * — is centred where a real control in this column would be, rather than
   * pushed down by the padding that puts text on the line.
   */
  readonly strctFieldValue = input<'' | 'text' | 'control'>('');
}

/**
 * Wrapper that opts a run of `layout="inline"` fields out of the hairlines
 * between them — for settings that belong together and should read as one
 * block.
 */
@Directive({ selector: '[strctFieldGroup]', host: { class: 'strct-field-group' } })
export class StrctFieldGroup {}

/**
 * Form-field wrapper: a label (with optional required marker), the projected
 * control, and a hint or error message. It auto-links the control via
 * `aria-describedby` and sets `aria-invalid` when an error is present.
 *
 *   <strct-field label="Email" required hint="We never share it." [error]="emailError()">
 *     <input strctInput type="email" [(ngModel)]="email" />
 *   </strct-field>
 */
@Component({
  selector: 'strct-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon, StrctSpinner, NgTemplateOutlet],
  // The control inside hands its own verdict here; the field is the only
  // writer of aria-invalid on it. See STRCT_CONTROL_INVALID.
  providers: [{ provide: STRCT_CONTROL_INVALID, useFactory: () => signal(false) }],
  template: `
    @if (label()) {
      <label class="strct-field__label" [attr.for]="controlId() || null">
        {{ label() }}
        @if (required()) {
          <span class="strct-field__req" aria-hidden="true">*</span>
        }
      </label>
    }
    <div class="strct-field__control">
      <!-- The addon slots come first so their selectors win over the catch-all
           below (Angular matches in template order); CSS order puts them
           either side of the control. -->
      <span class="strct-field__addon strct-field__addon--prefix" [id]="prefixId">
        <ng-content select="[strctFieldPrefix]" />
      </span>
      <span class="strct-field__addon strct-field__addon--suffix" [id]="suffixId">
        <ng-content select="[strctFieldSuffix]" />
      </span>
      <ng-content />
      @if (stateActive()) {
        <span class="strct-field__adorn strct-field__adorn--{{ stateStatus() }}" aria-hidden="true">
          @if (stateStatus() === 'checking') {
            <strct-spinner size="sm" />
          } @else if (stateIcon()) {
            <strct-icon [name]="stateIcon()" [size]="16" />
          }
        </span>
      }
    </div>
    @if (errorText()) {
      <div class="strct-field__msg strct-field__msg--error" [id]="errorId" role="alert">
        {{ errorText() }}
      </div>
    } @else if (stateMessage()) {
      <div
        class="strct-field__msg strct-field__msg--{{ stateStatus() }}"
        [id]="hintId"
        [attr.role]="stateStatus() === 'error' ? 'alert' : null"
        aria-live="polite"
      >
        {{ stateMessage() }}
      </div>
    } @else if (hintTpl()) {
      <div class="strct-field__msg strct-field__msg--hint" [id]="hintId">
        <ng-container [ngTemplateOutlet]="hintTpl()!" />
      </div>
    } @else if (hint()) {
      <div class="strct-field__msg strct-field__msg--hint" [id]="hintId">{{ hint() }}</div>
    }
  `,
  host: {
    class: 'strct-field',
    '[class.strct-field--invalid]': 'isInvalid()',
    '[class.strct-field--validating]': 'stateActive()',
    '[class.strct-field--inline]': "layout() === 'inline'",
    '[class.strct-field--compact]': "density() === 'compact'",
    '[class.strct-field--hintwide]': 'hintWide()',
    '[class.strct-field--prefix]': 'hasPrefix()',
    '[class.strct-field--suffix]': 'hasSuffix()',
  },
  styles: [
    `
      .strct-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .strct-field__label {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--t2);
      }
      .strct-field__req {
        color: var(--critical);
        margin-inline-start: 2px;
      }
      .strct-field__control {
        position: relative;
        display: flex;
        flex-direction: column;
      }
      /* Trailing validation adornment, vertically centred on a single-line control. */
      .strct-field__adorn {
        position: absolute;
        top: 50%;
        inset-inline-end: 10px;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        pointer-events: none;
      }
      .strct-field__adorn--ok {
        color: var(--success);
      }
      .strct-field__adorn--warning {
        color: var(--warning);
      }
      .strct-field__adorn--error {
        color: var(--critical);
      }
      /* Make room for the adornment so it never overlaps the text. */
      .strct-field--validating .strct-control {
        padding-inline-end: 32px;
      }
      .strct-field__msg {
        font-size: var(--text-sm);
        line-height: 1.4;
      }
      .strct-field__msg--hint,
      .strct-field__msg--checking {
        color: var(--t3);
      }
      .strct-field__msg--ok {
        color: var(--success);
      }
      .strct-field__msg--warning {
        color: var(--warning);
      }
      .strct-field__msg--error {
        color: var(--critical);
      }

      /* ── Addons (prefix / suffix) ─────────────────────────────────────────
         The field takes the border, radius and focus ring over from the input,
         so one box holds the unit and the value. */
      .strct-field__addon {
        display: none;
        align-items: center;
        flex: none;
        font-size: var(--text-md);
        color: var(--t3);
      }
      .strct-field__addon--prefix {
        order: -1;
        padding-inline-start: var(--space-3);
      }
      .strct-field__addon--suffix {
        order: 1;
        padding-inline-end: var(--space-3);
      }
      .strct-field--prefix .strct-field__addon--prefix,
      .strct-field--suffix .strct-field__addon--suffix {
        display: inline-flex;
      }
      /* A control addon keeps its own look and sits snug in the box. */
      .strct-field__addon:has(.strct-btn) {
        padding: 3px;
      }
      .strct-field--prefix .strct-field__control,
      .strct-field--suffix .strct-field__control {
        flex-direction: row;
        align-items: center;
        background: var(--bg-2);
        border: 1px solid var(--b-control);
        border-radius: var(--radius-md);
        transition:
          border-color 0.14s ease,
          box-shadow 0.14s ease,
          background 0.14s ease;
      }
      .strct-field--prefix .strct-field__control:hover,
      .strct-field--suffix .strct-field__control:hover {
        border-color: var(--b-control-h);
      }
      .strct-field--prefix .strct-field__control:focus-within,
      .strct-field--suffix .strct-field__control:focus-within {
        border-color: var(--acc);
        box-shadow:
          inset 0 0 0 1px var(--acc),
          0 0 0 3px var(--acc18);
        background: var(--bg-1);
      }
      /* Invalid is a 2px edge here as on a bare control (FR-97-02). */
      .strct-field--invalid.strct-field--prefix .strct-field__control,
      .strct-field--invalid.strct-field--suffix .strct-field__control {
        border-color: var(--critical);
        box-shadow: inset 0 0 0 1px var(--critical);
      }
      .strct-field--invalid.strct-field--prefix .strct-field__control:focus-within,
      .strct-field--invalid.strct-field--suffix .strct-field__control:focus-within {
        box-shadow:
          inset 0 0 0 1px var(--critical),
          0 0 0 3px var(--critical-bg);
      }
      /* The inner control gives its box up: one border, one ring. */
      .strct-field--prefix .strct-control,
      .strct-field--suffix .strct-control {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
      }
      .strct-field--prefix .strct-control:focus,
      .strct-field--prefix .strct-control:focus-visible,
      .strct-field--suffix .strct-control:focus,
      .strct-field--suffix .strct-control:focus-visible {
        box-shadow: none;
        background: transparent;
      }
      /* The box around it carries the invalid edge; the control inside
         draws none of its own, focused or not. */
      .strct-field--prefix .strct-control[aria-invalid='true'],
      .strct-field--suffix .strct-control[aria-invalid='true'],
      .strct-field--prefix .strct-control[aria-invalid='true']:focus,
      .strct-field--suffix .strct-control[aria-invalid='true']:focus {
        box-shadow: none;
      }
      .strct-field--prefix textarea.strct-control,
      .strct-field--suffix textarea.strct-control {
        min-height: 0;
      }

      /* ── Inline (label column) layout ─────────────────────────────────────
         A long settings form reads as two columns: what the setting is, and
         its value. The hint stays under the label, the error under the
         control. */
      .strct-field--inline {
        container-type: inline-size;
        display: grid;
        grid-template-columns: var(--strct-field-label-w, 220px) minmax(0, 1fr);
        column-gap: var(--space-3);
        row-gap: 4px;
        align-items: start;
      }
      .strct-field--inline > .strct-field__label {
        grid-column: 1;
        grid-row: 1;
        /* Optically centres the label on a single-line control's first line;
           a taller control simply grows downwards from it. */
        padding-block-start: 9px;
      }
      .strct-field--inline > .strct-field__control {
        grid-column: 2;
        grid-row: 1;
      }
      .strct-field--inline > .strct-field__msg {
        grid-column: 2;
        grid-row: 2;
      }
      /* After the rule above, so the hint wins its column back. */
      .strct-field--inline > .strct-field__msg--hint {
        grid-column: 1;
        padding-block-end: var(--space-2);
      }
      /* A read-only value reads on the label's own line, not 9px above it. */
      .strct-field__value {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--space-2);
        min-height: 20px;
        font-size: var(--text-md);
        color: var(--t1);
      }
      .strct-field--inline .strct-field__value {
        padding-block-start: 9px;
      }
      /* strctFieldValue="control" — the slot's 9px puts *text* on the label's
         line, which leaves a 31px segmented control 8px low and a 28px button
         6px. A control is centred the way a real one in this column is:
         inside the control row's own height. */
      .strct-field--inline .strct-field__value--control {
        padding-block-start: 0;
        min-height: var(--strct-field-control-h, 34px);
        align-items: center;
      }
      /* Consecutive settings get a hairline; [strctFieldGroup] opts out. */
      .strct-field--inline + .strct-field--inline {
        border-block-start: 1px solid var(--b1);
        margin-block-start: var(--space-3);
        padding-block-start: var(--space-3);
      }
      .strct-field-group .strct-field--inline + .strct-field--inline {
        border-block-start: 0;
        padding-block-start: 0;
      }
      /* ── density="compact" ───────────────────────────────────────────────
         A settings window is a column of these, and at 63-87px a row it
         holds seven of them. Three things set that floor: the 24px of
         margin+padding between two rows, the 9px that puts the label on a
         34px control's line, and a hint that wraps to a second and a third
         line when it is wider than the label column.

         Compact answers all three. The separator is one space-2 in total.
         The label+hint stack in the label column is exactly as tall as the
         control beside it, which is what a one-line hint at 44px needs: a
         9px label pad would make the stack 43px and the row 51px, so a
         hinted row aligns the label to the top of the column instead, and
         only a row with no hint keeps the pad that puts it on the control's
         line. A hint too wide for the label column goes under the control —
         measured in the component, because CSS cannot ask whether text
         wrapped. */
      .strct-field--compact.strct-field--inline {
        row-gap: 2px;
      }
      .strct-field--compact.strct-field--inline > .strct-field__label {
        padding-block-start: 9px;
      }
      .strct-field--compact.strct-field--inline:has(> .strct-field__msg--hint)
        > .strct-field__label {
        padding-block-start: 0;
        line-height: 16px;
      }
      /* The hint is a grid ROW of its own, which is why a hinted row is as
         tall as the control plus the hint plus the gap: 50px, not 34px. So
         the control spans both rows, and the label+hint stack beside it
         becomes what it looks like — two lines in the label column, next to
         one control. A hint that has moved to the control's column needs
         that row back, hence the :not(). */
      .strct-field--compact.strct-field--inline:has(> .strct-field__msg--hint):not(
          .strct-field--hintwide
        )
        > .strct-field__control {
        grid-row: 1 / span 2;
        align-self: start;
      }
      .strct-field--compact.strct-field--inline > .strct-field__msg--hint {
        padding-block-end: 0;
        line-height: 16px;
      }
      /* Measured too wide for the label column: under the control, where
         there is room for it, rather than three lines under the label. */
      .strct-field--compact.strct-field--inline.strct-field--hintwide > .strct-field__msg--hint {
        grid-column: 2;
        grid-row: 2;
      }
      .strct-field--compact.strct-field--inline .strct-field__value {
        padding-block-start: 9px;
      }
      .strct-field--compact.strct-field--inline:has(> .strct-field__msg--hint) .strct-field__value {
        padding-block-start: 0;
      }
      .strct-field--compact.strct-field--inline + .strct-field--compact.strct-field--inline {
        margin-block-start: var(--space-2);
        padding-block-start: 0;
      }

      /* Narrow: the column would leave nothing for the control, so it stacks.
         The width is fixed rather than a custom property because a container
         query cannot read one. */
      @container (max-width: 480px) {
        .strct-field--inline > .strct-field__label,
        .strct-field--inline > .strct-field__control,
        .strct-field--inline > .strct-field__msg {
          grid-column: 1 / -1;
          grid-row: auto;
        }
        .strct-field--inline > .strct-field__label,
        .strct-field--inline .strct-field__value {
          padding-block-start: 0;
        }
        .strct-field--inline .strct-field__value--control {
          min-height: 0;
        }
        .strct-field--inline > .strct-field__msg--hint {
          padding-block-end: 0;
        }
      }
    `,
  ],
})
export class StrctField {
  /** Label text. */
  readonly label = input('');
  /** Show a required marker on the label. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Helper text shown below the field. */
  readonly hint = input('');
  /** Error message (string or first-of array); falsy clears the error state. */
  readonly error = input<string | string[] | null | undefined>(null);
  /**
   * `'inline'` puts the label and its hint in a fixed-width column
   * (`--strct-field-label-w`, 220px) and the control beside them — how a long
   * settings form reads. Below 480px of field width it falls back to stacked.
   */
  readonly layout = input<'stacked' | 'inline'>('stacked');
  /**
   * Row density for `layout="inline"`. `'compact'` is for a settings window
   * — an 8px separator instead of 24px, and a one-line hint that costs the
   * row nothing, which takes a row with a 34px control from 73px to 42px.
   * Left unset it follows `provideStrctFieldDefaults`, so a form states it
   * once; `undefined` means "nothing was said here" and an explicit
   * `'comfortable'` opts one row back out of a compact policy.
   */
  readonly densityInput = input<'comfortable' | 'compact' | undefined>(undefined, {
    alias: 'density',
  });
  /** The density in force: this row's, else the app's policy, else comfortable. */
  readonly density = computed(() => this.densityInput() ?? this.defaults?.density ?? 'comfortable');
  /**
   * Async-validation state rendered as a trailing adornment (spinner / check /
   * warning) plus its message in the hint/error slot — so apps stop composing a
   * spinner + badge by hand for live "checking… → ok / warning / error" checks.
   */
  readonly validationState = input<StrctValidationState | null>(null);

  private readonly defaults = inject(STRCT_FIELD_DEFAULTS, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly n = ++fieldCounter;
  protected readonly hintId = `strct-field-hint-${this.n}`;
  protected readonly errorId = `strct-field-err-${this.n}`;
  protected readonly prefixId = `strct-field-pre-${this.n}`;
  protected readonly suffixId = `strct-field-suf-${this.n}`;
  protected readonly controlId = signal('');
  /**
   * Whether the hint is wider than the label column — so in a compact row it
   * belongs under the control. Read from what Chrome would lay out, because
   * CSS has no way to ask whether a line wrapped.
   */
  protected readonly hintWide = signal(false);

  protected readonly hintTpl = contentChild(StrctFieldHint, { read: TemplateRef });
  protected readonly hasPrefix = contentChild(StrctFieldPrefix);
  protected readonly hasSuffix = contentChild(StrctFieldSuffix);

  protected readonly errorText = computed(() => {
    const e = this.error();
    return (Array.isArray(e) ? e[0] : e) ?? '';
  });

  /** Effective validation status ('idle' when no state supplied). */
  protected readonly stateStatus = computed(() => this.validationState()?.status ?? 'idle');
  /** Whether to show the trailing adornment (an explicit error suppresses it). */
  protected readonly stateActive = computed(
    () => !this.errorText() && this.stateStatus() !== 'idle',
  );
  protected readonly stateIcon = computed(() => strctValidationIcon(this.stateStatus()));
  /** Validation message, shown only when there is no explicit error. */
  protected readonly stateMessage = computed(() =>
    this.errorText() ? '' : (this.validationState()?.message ?? ''),
  );
  /** Invalid when an explicit error is set or the validation state is 'error'. */
  protected readonly isInvalid = computed(
    () => !!this.errorText() || this.stateStatus() === 'error',
  );
  /**
   * The control's own verdict on itself, which the field ORs into
   * `aria-invalid` — see {@link STRCT_CONTROL_INVALID}. The field provides it,
   * so this is the same signal the control inside writes to.
   */
  private readonly controlInvalid = inject(STRCT_CONTROL_INVALID);

  constructor() {
    afterNextRender(() => {
      this.link();
      this.measureHint();
      // The label column is a fixed width, but the field's own width decides
      // whether the grid is two columns at all, and an app can change
      // --strct-field-label-w on a breakpoint. Width is the only thing that
      // moves the verdict: moving the hint changes the host's HEIGHT, so
      // reacting to that is the loop this guard exists to avoid.
      let seen = this.host.nativeElement.getBoundingClientRect().width;
      const ro = new ResizeObserver(() => {
        const w = this.host.nativeElement.getBoundingClientRect().width;
        if (Math.abs(w - seen) < 0.5) return;
        seen = w;
        this.measureHint();
      });
      ro.observe(this.host.nativeElement);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
    // Keep aria in sync as the error / hint / validation state change.
    effect(() => {
      this.errorText();
      this.hint();
      this.hintTpl();
      this.hasPrefix();
      this.hasSuffix();
      this.stateStatus();
      this.stateMessage();
      this.applyAria();
    });
    effect(() => {
      this.hint();
      this.hintTpl();
      this.stateMessage();
      this.errorText();
      this.density();
      this.layout();
      this.label();
      queueMicrotask(() => this.measureHint());
    });
  }

  /**
   * Is the hint wider than the label column? Measured on the hint's own
   * intrinsic width (nowrap at max-content), not on the box it currently
   * sits in: read from the box, a hint that has already moved to the wider
   * control column measures wide forever and never comes back.
   */
  private measureHint(): void {
    if (this.layout() !== 'inline' || this.density() !== 'compact') {
      this.hintWide.set(false);
      return;
    }
    const host = this.host.nativeElement;
    const hint = host.querySelector<HTMLElement>('.strct-field__msg--hint');
    if (!hint) {
      this.hintWide.set(false);
      return;
    }
    const label = host.querySelector<HTMLElement>('.strct-field__label');
    const column =
      label?.getBoundingClientRect().width ||
      parseFloat(getComputedStyle(host).gridTemplateColumns) ||
      0;
    // Stacked (the container query below 480px) puts the hint on a full-width
    // row of its own, where there is nothing to be too wide for.
    if (!column || column >= host.getBoundingClientRect().width - 1) {
      this.hintWide.set(false);
      return;
    }
    const ws = hint.style.whiteSpace;
    const width = hint.style.width;
    hint.style.whiteSpace = 'nowrap';
    hint.style.width = 'max-content';
    const text = hint.getBoundingClientRect().width;
    hint.style.whiteSpace = ws;
    hint.style.width = width;
    this.hintWide.set(text > column + 0.5);
  }

  private control(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(
      'input, select, textarea, [strctInput], [strctField]',
    );
  }

  private link(): void {
    const el = this.control();
    if (!el) return;
    if (!el.id) el.id = `strct-field-ctrl-${this.n}`;
    this.controlId.set(el.id);
    this.applyAria();
  }

  /**
   * A text addon belongs to the control's description — "Minimum memory, MB" —
   * while an addon holding its own control (a send button) is a tab stop of its
   * own and says nothing about the value.
   */
  private addonDescription(sel: string, id: string): string {
    const el = this.host.nativeElement.querySelector<HTMLElement>(sel);
    if (!el || !el.textContent?.trim()) return '';
    if (el.matches('button, a, input, select, textarea')) return '';
    if (el.querySelector('button, a, input, select, textarea')) return '';
    return id;
  }

  private applyAria(): void {
    const el = this.control();
    if (!el) return;
    const message = this.errorText()
      ? this.errorId
      : this.stateMessage() || this.hintTpl() || this.hint()
        ? this.hintId
        : '';
    const describedBy = [
      this.addonDescription('[strctFieldPrefix]', this.prefixId),
      this.addonDescription('[strctFieldSuffix]', this.suffixId),
      message,
      // A control may describe itself — strct-password says when Caps Lock
      // is on, and only the control can know. This is written whole, so
      // without this the field's own list would simply replace it and the
      // control's description would never be read (FR-76-02).
      el.getAttribute('data-strct-described-by') ?? '',
    ]
      .filter(Boolean)
      .join(' ');
    if (describedBy) el.setAttribute('aria-describedby', describedBy);
    else el.removeAttribute('aria-describedby');
    // The field's own error, or the control saying it holds something out of
    // range. One writer, both reasons.
    if (this.isInvalid() || this.controlInvalid()) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
}
