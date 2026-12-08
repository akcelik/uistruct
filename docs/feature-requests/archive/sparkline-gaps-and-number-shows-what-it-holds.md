# FR-88-01 / BUG-88-02 — a sparkline cannot draw a gap; a number field shows a value its model does not hold

**Filed by:** HyperStruct, 2026-12-08 (found while making every table and chart in the app say when a reading
failed, instead of showing it as empty or zero).
**Severity:** medium for both. Neither is a crash. Each one puts a number on the screen that is not the number the
app holds.

Both items come from one rule the app keeps everywhere: **a value that was not read is never drawn as 0, and the
screen never shows a value the form does not hold.** `strct-chart` already keeps the first half of that rule.
`strct-sparkline` and `strct-number` do not.

## FR-88-01 — `strct-sparkline` takes `(number | null)[]` and breaks the line at a gap, as `strct-chart` does

`StrctSparkline.data` is `input.required<number[]>()` (`charts/sparkline.ts`, line 69 in 7.29.0). A metric series
has holes: a host that did not answer for ten minutes, a counter that restarted. The sparkline has no way to be told
about them:

| Passed at runtime | What `points()` does                                                                     | What is drawn                                   |
| ----------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `null`            | `Math.min(...[1, null, 3])` is `0`, and `(null - min)` is `-min`; `null` counts as **0** | the gap is a dip to zero, a reading nobody made |
| `NaN`             | `Math.min` is `NaN`, so every `y` is `NaN`                                               | nothing, the whole line is gone                 |
| gaps left out     | the remaining points are spaced evenly across the width                                  | ten silent minutes vanish; both sides join up   |

HyperStruct does the third today (`sparkOf` in `host-overview-cards.ts`, `trendRow` in `vm-now.ts`). It is the least
bad of the three, but the curve still says the host was read the whole hour.

`strct-chart` already has the contract this needs:

```ts
/** Values; `null` (or `NaN`) marks a data gap — the line breaks, no interpolation. */
data: (number | null)[];
```

It also has the helpers: `isVal` and `segs` in `chart.ts`, lines 208–226.

**Request:**

- `data` accepts `(number | null)[]`. `null` and `NaN` both mark a gap, with the same wording and the same `isVal`
  test as `strct-chart`.
- `x` stays by index, so a gap keeps its width.
- `min` and `max` are taken over real values only.
- The line breaks at each gap: one `polyline` per segment, or one `path` with an `M` per segment, built with
  `segs`. Never interpolate across a gap.
- With `area`, each segment is filled down to the baseline on its own. No fill spans a gap.
- A segment of one point (a single reading between two gaps) is drawn as a dot, at the line's colour and stroke
  width. A one-point `polyline` draws nothing, so without the dot that reading would disappear.
- An array with no real values draws what an empty array draws today.
- Plain `number[]` input renders exactly as before.

**Test:**

- `[1, null, 3]`: two segments. Neither has a point at `y` for 0. `min` and `max` are 1 and 3.
- `[1, NaN, 3]`: the same as `[1, null, 3]`.
- `[null, 2, null]`: a single dot at the middle `x`.
- `[null, null]`: nothing drawn, no `NaN` in any attribute.
- `area` over `[1, 2, null, 4, 5]`: two fills, and neither covers the third `x`.

**HyperStruct on release:** remove the filter in `sparkOf` and `trendRow` and pass the series with its gaps.

## BUG-88-02 — `writeValue` clamps to `min`/`max` but never tells the form

`StrctNumber.writeValue` (`number/number.ts`, line 297 in 7.29.0):

```ts
writeValue(value: number | null): void {
  const parsed = value === null || value === undefined ? null : Number(value);
  const v = parsed !== null && Number.isFinite(parsed) ? this.clamp(parsed) : null;
  this.value.set(v);
  this.text.set(v === null ? '' : String(v));
}
```

A model value outside `[min, max]` is shown clamped, but `onChange` is not called. The field shows one number and
the form holds another. Calling `onChange` here would not be the fix: the form would turn dirty on load, and the
component would change data the user never touched.

Where HyperStruct meets it:

- **Appliance Settings.** A setting's stored value comes from the server, and its `[min]`/`[max]` come from the
  settings catalogue. A catalogue whose range is narrowed in a later version leaves a stored value outside it. The
  field then shows the bound, while the app checks the model value and holds Save. As a result, under a field
  showing a valid `500` sits the error "Enter a value from 1 to 500."
- **Service account ▸ Token limits.** The dialog fills the field with the token's own requests per minute, and
  `[max]="rpmCeiling() ?? 6000"` comes from an appliance-wide setting. Lower that ceiling after the token was made,
  and the field shows the ceiling while the dialog holds the token's old value. Save limits stays held, and the
  error under the field asks for a value no higher than the number already in it.
- **Host ▸ live migration settings.** The two simultaneous-migration counts are read from the host, and `[max]` is
  the dialog's fixed limit of 64. A host that reports more shows `64` in the field, while the dialog holds the
  host's count and refuses the form with "Simultaneous live migrations: from 1 to 64." The operator cannot see what
  to change.

**Request:**

- `writeValue` shows the value it is given, unclamped, so the field says what the form holds.
- A value outside `[min, max]` marks the control out of range. Use whatever the library uses for an invalid field,
  plus `aria-invalid="true"`.
- The component registers as a validator (`NG_VALIDATORS`). It returns `{ min: { min, actual } }` or
  `{ max: { max, actual } }`, the same shape as Angular's `Validators.min`/`max`, so a form cannot submit the value
  silently.
- Clamping stays where the user acts: the − / + buttons, the keys, and `onBlur`. These already call `onChange`.
- `onBlur` clamps only text the user typed. A value written by the form stays as written until the user edits it or
  steps it, so tabbing through a field changes nothing.

**Test:**

- `[max]="64"` with `ngModel` 100: the field text is `100`, `aria-invalid` is `"true"`, the control has a `max`
  error, and the model is still 100.
- Focus and blur that field without typing: the model stays 100.
- Press + on it: the value becomes 64, and `onChange` reports 64.
- Type `70` and blur: the value becomes 64, and `onChange` reports 64 (today's behaviour, kept).
- `ngModel` 32 with `[max]="64"`: no error, no `aria-invalid`.
