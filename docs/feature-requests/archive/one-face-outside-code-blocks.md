# FR-94-01, FR-94-02: one typeface everywhere except code blocks

**Filed by:** HyperStruct (its decision O581), 2026-12-22, on strct **7.31.0**; the same uses are in the source at
**8.5.0**.
**Reach:** any app whose design keeps the monospace face for code blocks only. HyperStruct's operator decided
(2026-12-22): "HyperStruct UI'ında kod blokları haricinde farklı bir font kullanma" — no other typeface anywhere in
the interface except code blocks.
**App workaround:** HyperStruct's `styles.scss` sets `--mono` to `var(--font)` on `:root` and puts the monospace
stack back on `strct-code`, `strct-diff` and `strct-log-viewer`, plus `code { font-family: inherit }` for its own
inline `<code>`. The rules are marked to go when the release ships. Exported chart images keep the monospace labels:
the app cannot reach them (FR-94-02).

---

### What a reader sees

`--mono` has two meanings in the library today:

- **code**: `strct-code`'s block, `strct-diff`, `strct-log-viewer` and the fenced blocks `strct-markdown` draws
  through `strct-code`;
- **data**: chart y ticks, the second-factor code boxes, the wizard's page count, the searchbox's key hint, file
  sizes, range values, heatmap column labels, `strct-kbd`, the colour picker's values, the alert bar's position, inline
  code (`[strctCode]`, `.strct-code-inline`, markdown code spans), and every opt-in `mono` variant (datagrid cell,
  description value, tag, change, control, `.strct-mono`).

An app can only turn both off or keep both. Setting `--mono` on `:root` turns code blocks off too, so the app has to
put the face back on each code surface by tag name. That breaks quietly when a new code surface appears.

### Measured

From strct 7.31.0's `fesm2022/akcelik-strct.mjs` and 8.5.0's `projects/strct/src`, the selectors that read
`var(--mono)`:

| meaning | selectors                                                                                                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| code    | `.strct-code__pre`, `.strct-code__lang`, `.strct-diff__table`, `__stat`, `__skip`, `__lang`, `.strct-lv__line`                                                                                                                                                      |
| data    | `.strct-chart__ytick`, `.strct-chart__axis-y`, `.strct-otp__box`, `.strct-wiz__pcount`, `.strct-sb__kbd`, `.strct-file__size`, `.strct-range__value`, `.strct-heatmap__label--col`, `.strct-kbd__key`, `.strct-cp__hex`, `.strct-cp__value`, `.strct-alertbar__pos` |
| inline  | `.strct-code-inline`, `.strct-md__codespan`                                                                                                                                                                                                                         |
| opt-in  | `.strct-mono`, `.strct-control--mono`, `td.strct-dg__cell--mono`, `.strct-desc--mono .strct-desc__value`, `.strct-tag--mono`, `.strct-change--mono`                                                                                                                 |

In `charts/chart.ts` (8.5.0, around line 2505) the export draws its axis labels with
`t.setAttribute('font-family', 'monospace')`. That is the generic face, not the token, so no app setting reaches
it. 7.31.0 has the same call.

HyperStruct draws the data uses on its own screens: charts, second-factor code entry (3 screens), 20 wizards, file
pickers (3) and `strct-kbd` (2).

### Ask

**FR-94-01.** Split the two meanings.

- Code surfaces keep `--mono`.
- Every other use above reads a new token, for example `--font-data`, defined on `:root` as `var(--mono)`. Today's
  look does not change. An app that sets `--font-data: var(--font)` keeps monospace in code blocks only.
- Where the monospace face was there to line digits up (ticks, OTP boxes, sizes, counts), the same rule adds
  `font-variant-numeric: tabular-nums`, so the columns stay aligned in a proportional face.

**FR-94-02.** The chart export reads the label face from the chart's computed style (the token above), not from
the literal `'monospace'`.

### Acceptance

- With `--font-data: var(--font)` on `:root` and nothing else, no element of the showcase outside `strct-code`,
  `strct-diff`, `strct-log-viewer` and markdown's fenced blocks has the monospace face in its computed
  `font-family`. Inside those, every element still has it.
- With no app setting, every computed `font-family` is the same as in 8.5.0.
- Chart ticks, OTP boxes and size columns keep their digits aligned in the proportional face (`tabular-nums`).
- An exported chart's labels use the same face as the chart on screen.
- HyperStruct removes its `--mono` override and the per-surface rules, and its screens look the same.
