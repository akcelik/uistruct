import { InjectionToken, WritableSignal } from '@angular/core';

/**
 * A control's own verdict on itself, shared with the `strct-field` around it.
 *
 * `aria-invalid` on the control element has exactly one writer: the field,
 * which already manages `id` and `aria-describedby` there. A control that can
 * judge itself invalid — `strct-number` does when the form holds a value
 * outside `[min, max]` (BUG-88-02) — states it here instead of writing the
 * attribute underneath the field. Two writers on one attribute means whichever
 * ran last wins, and the operator loses the mark with nothing on screen
 * admitting it: measured, before this existed, by giving a field an error and
 * then clearing it, which stripped the number's own `aria-invalid` while the
 * out-of-range value stayed on screen.
 *
 * The field provides it, so a control outside a field gets `null` and writes
 * its own attribute. It is a signal, so the field's aria effect re-applies
 * when the verdict moves.
 */
export const STRCT_CONTROL_INVALID = new InjectionToken<WritableSignal<boolean>>(
  'STRCT_CONTROL_INVALID',
);
