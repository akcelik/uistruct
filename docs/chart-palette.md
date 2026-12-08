# Categorical chart palette — `--chart-1..8`

Theme tokens for **categorical** multi-series charts (N distinct entities:
per-node CPU, per-datastore latency). The four semantic statuses
(`accent/success/warning/critical`) stay reserved for health/threshold meaning
— reusing them as "series 3" is a category error.

Opt in per series: `{ data, label, color: 'chart-1' }` → `var(--chart-N)`.

## Design rules (from the dataviz method)

- **Fixed slot order per palette** — this is the CVD-safety mechanism. Never
  cycle: a 9th series folds into "Other", facets, or direct-labels.
- **Slot 1 tracks the theme's accent hue at data-grade chroma** (OKLCH C ≥
  0.10), so a primary series feels on-theme without using the muted UI `--acc`.
- **Two-directional pairs are not categorical** — network in/out, disk
  read/write share _one_ hue and differ by `dash`.
- **All-pairs forms** (scatter-like): only the first 4 slots validate under
  `--pairs all`, in the 6–8 CVD band → cap at 4 series _and_ keep secondary
  encoding (labels/legend), or facet.

## The sets (validator-passed, 2026-07-19)

Order per palette (slot 1 → 8):

| Palette               | Order                                                          |
| --------------------- | -------------------------------------------------------------- |
| **arctic** (blue-led) | blue · green · magenta · yellow · aqua · orange · violet · red |
| **ember** (amber-led) | amber · magenta · green · blue · aqua · orange · violet · red  |
| **sage** (green-led)  | green · blue · magenta · yellow · aqua · orange · violet · red |

Hex steps are shared across palettes (light-mode and dark-mode step sets); the
per-palette _order_ is what changes. See `_tokens.scss` for the values.

## Validation

Every palette × mode set was run through the dataviz palette validator
(six checks: lightness band, chroma floor, adjacent-pair CVD ΔE ≥ 8,
normal-vision ΔE ≥ 15, contrast) against that theme's `--bg-0` surface:

| Set                      | Result                                                           |
| ------------------------ | ---------------------------------------------------------------- |
| arctic dark (`#0e1015`)  | PASS — worst adjacent CVD ΔE 8.4                                 |
| arctic light (`#f3f4f6`) | PASS + contrast WARN (relief: legend/labels/hover ship built-in) |
| ember dark (`#12100d`)   | PASS — worst adjacent CVD ΔE 9.4                                 |
| ember light (`#f5f2ee`)  | PASS + contrast WARN (relief as above)                           |
| sage dark (`#0d1210`)    | PASS — worst adjacent CVD ΔE 8.4                                 |
| sage light (`#f2f5f3`)   | PASS + contrast WARN (relief as above)                           |

Note on ember: the naive derivation (swap amber into slot 1, keep the rest)
failed the dark-mode CVD gate at the amber↔green adjacency (ΔE 6.9); the
passing fix was re-ordering (amber · magenta · green · blue …), not
re-stepping. The light-mode contrast WARNs affect the same mid-tone slots as
the reference palette; `strct-chart` always renders a legend for ≥2 series and
ships hover values, which satisfies the relief rule.

Changing any value requires re-running the validator for that palette × mode —
the palette is computed, not eyeballed.

## `--chart-neutral` — the quiet role

Not a categorical slot, and deliberately outside the set above: the slots exist
to be told apart from each other, and this one exists to recede. It is for the
part of a picture that is context rather than news — "what is left free" beside
"what arrives" on a capacity chart — and it is the one role that must not read
as a verdict, which is why it is not one of the four statuses.

Opt in as a status: `{ data, label, color: 'neutral' }`, or
`{ value, status: 'neutral' }` on a threshold.

| Scheme       | `--bg-1`  | `--chart-neutral` | Contrast |
| ------------ | --------- | ----------------- | -------- |
| arctic dark  | `#1c2028` | `#686e7a`         | 3.19     |
| arctic light | `#ffffff` | `#909090`         | 3.19     |
| ember dark   | `#211e1a` | `#736c62`         | 3.20     |
| ember light  | `#fffefc` | `#958f83`         | 3.19     |
| sage dark    | `#1a211e` | `#61716a`         | 3.19     |
| sage light   | `#fdfffe` | `#81948a`         | 3.20     |

Computed, like the rest: each value keeps its scheme's surface hue at low
saturation and is placed at the lightness that clears **3.2:1 against that
scheme's `--bg-1`** — WCAG 1.4.11's floor for a graphical object, which is the
right floor for a filled area and not AA's 4.5 for text. `scripts/a11y-smoke.mjs`
re-measures all six in the browser and fails under 3:1, so the values cannot
drift away from the surfaces they are drawn on.

**Muting is not this.** `emphasis: 'muted'` steps a category back by mixing its
own colour with the plot surface (`color-mix(in oklab, … 45%, var(--bg-1))`).
That cannot clear 3:1 — reducing contrast is what muting is, and even a 95%
share leaves the quietest role at 2.98 — so a muted mark keeps a 1px edge in
its own undimmed colour and WCAG is satisfied by its boundary instead. Opacity
is not used: an alpha fill shows whatever is behind it, which differs by theme
and again under a hovered band.
