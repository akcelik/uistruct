# FR-90 / BUG-90-06 — a bar chart that can tell a capacity story: stacked bars, bars you can point at and pick, bars that step back

**Filed by:** HyperStruct, 2026-12-08, while redesigning the Host Overview card that answers _"if this host goes down,
where do its VMs land?"_ for a 30-host cluster with 1,000+ VMs. Written with a creative director's eye: the request is
for the parts of a picture, and the brief below says what the picture has to do.
**Severity: medium.** The picture can be drawn today only as single-colour columns with no hover and no choice. That
version leaves out the part that matters: what arrives, what is left, and which member you are looking at.

## The brief

**One question.** The card has to answer one question at a glance: _can every VM land somewhere, and if not, why not?_
The answer is a comparison between the size of the largest VM that is stranded and the most free memory any member
has. The picture makes that comparison visible before the person reads a single number.

**The order the eye should follow:**

1. **The line.** The size of a stranded VM is drawn as a threshold across the chart, in the one alarm colour on the
   card. It carries the main message, so nothing is drawn over it.
2. **The tallest column stopping short of it.** Each member is a column whose full height is its free memory before the
   failover. The gap between the tallest column and the line is the answer: "no member has 48 GB free; the roomiest
   has 42".
3. **What arrives.** The lower part of each column is what the failover puts there, in the success colour.
4. **What is left.** The rest of the column is what stays free, in a quiet neutral, because it is context, not news.
5. **Names on request.** Member names, VM names and exact numbers appear when the person points at a column or picks
   one, not before. With 64 columns, numbers printed on every column would hide the comparison.

**Rules for the picture:**

- **One alarm colour.** Red belongs to the threshold only. Columns never turn red; a column that cannot take the VM is
  simply shorter than the line.
- **Quiet by default, clear when asked.** Members that take nothing stay in the picture (they are part of the answer:
  they too are shorter than the line), but they step back. Hover lifts a column; picking one draws a ring around it.
  Neither changes its colour.
- **A ring, not a fill.** Selection is drawn as an outline around the whole stack, so the segment colours keep their
  meaning while a column is selected.
- **The same picture at 3 and at 64 columns.** A failover cluster has at most 64 nodes, so the card shows at most 63
  other members. Nothing in the composition may depend on there being few columns.
- **Light and dark from the same tokens.** Every colour comes from the theme; no opacity trick that only works on white.

```
  GB free                                                    ── 64 GB  sql-prd-01, sql-prd-02 ───── (critical, dashed)
                                                             ── 48 GB  erp-app-01 ──────────────── (critical, dashed)
   42 ┤          ┌─┐
      │          │░│        ┌─┐
      │   ┌─┐    │█│  ┌─┐   │░│        ┌─┐  ·  ·  ·
      │   │░│    │█│  │█│   │█│  ┌─┐   │█│  ·  ·  ·  ▫  ▫  ▫     ← members that take nothing, stepped back
      └───┴─┴────┴─┴──┴─┴───┴─┴──┴─┴───┴─┴──────────────────
           █ arriving (success)   ░ left free (neutral)   ┌[ ]┐ picked: ring around the stack
```

## FR-90-01 — stacked bars

**What 7.30.0 does.** Bars are drawn only for a single series: `@if (type() === 'bar' && !isMulti())`
(`charts/chart.ts`, line 365). `bars()` (line 1434) reads `data()` alone. With `series`, a `type="bar"` chart falls
through to lines. `stacked` (line 1079) stacks line and area bands only. One series also means one fill for every
column (`[attr.fill]="color()"`, line 374).

**What we ask.** With `type="bar"`, `series` and `stacked`, each category is one column built from one segment per
series, bottom-up in series order, each in its series' colour.

- The column's height is the sum of its non-null segments.
- A `null` segment draws nothing. A category whose segments are all `null` keeps its slot and draws nothing (the same
  gap rule as everywhere else in the library).
- The y domain is computed from the column totals, not from the individual segments.
- Negative values, grouped (side-by-side) bars and horizontal bars are out of scope.

**Done when:** a 3-series stacked chart draws the expected segment rectangles (spec), the totals set the y domain
(spec), and an all-`null` category leaves an empty slot (spec).

## FR-90-02 — bars answer the pointer like lines do

**What 7.30.0 does.** Pointer hover is switched off for single-series bars: `onMove` returns early when
`type() === 'bar' && !this.isMulti()` (line 1887). The keyboard handler (`onKey`, line 1808) has no such exception,
so on a bar chart the arrow keys and the mouse behave differently.

**What we ask.** Bars, single or stacked, answer the pointer and the keyboard the way lines do:

- Hovering a column, or moving to it with ←/→/Home/End, lifts it. Draw a soft full-height band behind the column, not
  a hairline crosshair: a 6 px column needs a target wider than itself.
- The tooltip shows the category label, then each segment from top to bottom with its series label and
  `valueFormat`ted value, then the total.
- `hoverIndex` (line 1100) emits for bars as it does for lines. `activeIndex` (line 1066) draws the same lift, so a
  sibling (a grid row under the pointer) can point at a column.
- The hit area of a column is its whole slot, from the plot's top to its bottom. A short column is as easy to point at
  as a tall one.

**Done when:** hover, keyboard and `activeIndex` all produce the same lift and tooltip (spec), and with 64 categories
at 880 px every column can be hit on its own (browser gate).

## FR-90-03 — pick a bar

**What 7.30.0 does.** There is no way to choose a column. The only outputs are `hoverIndex` and `brushChange`
(lines 1100–1102), and `brush` selects a range, not a category.

**What we ask:**

- `selectable` (boolean) and a two-way `selectedIndex = model<number | null>(null)`.
- A click, Enter or Space picks the column under the pointer or focus. Picking the selected column again, or Escape,
  clears the selection.
- The selected column gets a ring: a 2 px accent outline around the whole stack, with a 2 px offset so it does not
  cover the segment edges. Colours do not change.
- The selected column's label is always shown, even when `xTicks` thins the axis labels. The same goes for the hovered
  column's label.
- Setting `selectedIndex` from outside draws the ring without emitting. This lets a datagrid drive the chart and the
  chart drive the datagrid without a loop.
- Accessibility: a screen reader hears each column as one item ("hv-node-12, arriving 40 GB, left free 2 GB,
  selected"). How that is built (listbox/option, or focusable groups) is the library's choice.

**Done when:** click, keyboard and the `selectedIndex` input all agree, setting the input does not emit (spec), and the
ring stays visible in light and dark (browser gate).

## FR-90-04 — bars that step back, and a neutral colour

**What 7.30.0 does.** All columns are drawn alike, and `StrctChartStatus` is `'accent' | 'success' | 'warning' |
'critical'` (`charts/sparkline.ts`, line 12). There is no quiet colour for "what is left", short of borrowing a
categorical slot (`'chart-1'..'chart-8'`) that means "a different thing", not "less important".

**What we ask:**

- A per-category emphasis, aligned with `labels`, for example `emphasis: ('normal' | 'muted')[]`. A muted column is
  drawn at reduced contrast from a theme token. It is still hoverable, selectable and read aloud.
- A `'neutral'` colour role for series and thresholds, from the theme, checked against the plot background in both
  modes like the categorical slots are.

**Done when:** muted and neutral resolve to theme tokens in both modes (spec), and a muted column still answers hover
and selection (spec).

## FR-90-05 — the threshold stays in the picture

**What 7.30.0 does.** The automatic y domain is computed from the visible values only (`yMax`, line 1280). A threshold
above the tallest column is drawn outside the plot. In this card that is the usual case: the stranded VM is
**larger** than any member's free memory, which is exactly why it is stranded. The app can work around it with `max`,
but every consumer has to know to do so.

**What we ask:**

- The automatic domain includes threshold values. An explicit `max` still wins.
- A threshold label never sits on a column: it goes in the right gutter, or on a chip with the plot background.
- Two thresholds closer together than a label's height do not overlap their labels.

**Done when:** a threshold above every value is inside the plot (spec), and two labels 10 px apart do not overlap
(browser gate).

## BUG-90-06 — on a bar chart the crosshair misses the column

**What 7.30.0 does.** The crosshair is drawn at `hoverX()` (line 1527), which is `xOf(dispIdx())`. `xOf` (line 1784)
spreads the points from the plot's left edge to its right edge (`pl() + (i - s) * stepX()`). Columns sit at band
centres (`bandOf`, line 1771, half a slot in from each edge). `labelX` (line 1778) already picks `bandOf` for bars;
`hoverX` does not. So on a bar chart the crosshair from `activeIndex`, or from the arrow keys (`onKey` does not skip
bars), lands half a slot to the left of the first column and half a slot to the right of the last one. It is on target
only in the middle. With 12 columns at 880 px that is about 37 px, more than the gap between two columns.

**What we ask.** For bars, `hoverX`, `hoverPt` and the tooltip anchor use `bandOf`, the way `labelX` already does.

**Done when:** for every index of a bar chart, the crosshair x equals the column's centre (spec).

## How HyperStruct will use it

The Host Overview "Where they would land" card for a host's failover:

- The chart is drawn with two stacked series: _arriving_ (success) and _left free_ (neutral).
- A critical, dashed threshold is drawn at each stranded VM's size, labelled with the VM names.
- Members that take nothing are muted.
- `selectable` is on.
- Under the chart, a datagrid lists the members that take VMs: name, VMs taken, GB arriving, GB left free. It scrolls
  in the card at 63 rows.
- Picking a grid row sets `selectedIndex`, and picking a column selects the row. A line under the grid names the VMs
  that land on the selected member.

## Until then

HyperStruct draws the columns as one series showing each member's free memory before the failover, with the
thresholds and an explicit `max`. The columns have no hover. Selection happens in the grid only: `activeIndex` could
point at the column, but because of BUG-90-06 its line would land beside the column at both ends, so the chart shows
no selection. The comparison with the line survives; the split between arriving and left free, and the link between a
column and its row, do not. When FR-90 ships, the card switches to the version above.
