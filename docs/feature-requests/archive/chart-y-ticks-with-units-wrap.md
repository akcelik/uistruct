# BUG-91-01 — `strct-chart` y-axis labels with a unit break onto two lines

**Version:** 7.31.0 · **Component:** `strct-chart` (`yAxis`, `axisFormat`) · **Severity:** visual, every chart with a unit

## What happens

`.strct-chart__ytick` has a fixed `width: 34px` and wraps freely. Any `axisFormat` that adds a unit
gives a label wider than that, so it breaks at the space:

```
80.0        40.0        0 B
GB          GB
```

HyperStruct shows memory as `mbText()` → "80.0 GB", "1.50 TB", so on every size chart the top two
ticks sit on two lines and the third ("0 B") on one. The ticks no longer line up with their gridline
(the middle of a two-line label is half a line below the line it names), and the eye reads "80.0" and
"GB" as two separate things.

## What we expect

A tick label is one line and sits on its gridline. The plot moves right as far as the widest label
needs (measured, as the x axis already does for its own labels), instead of the label folding into a
fixed gutter. `white-space: nowrap` alone is not enough: the label would then spill over the plot.

## Repro

```html
<strct-chart
  type="bar"
  yAxis
  [data]="[20480, 65536]"
  [max]="81920"
  [axisFormat]="mb"
  [valueFormat]="mb"
/>
```

with `mb = (v: number) => (v / 1024).toFixed(1) + ' GB'`.

## Until then

HyperStruct keeps the unit in the label (a bare number would hide which unit the axis is in); the
host failover card's axis reads "80.0 / GB" on two lines until the gutter measures its labels.
