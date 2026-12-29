# FR-98-01: a bounded datagrid without a toolbar or footer paints square corners over its rounded frame

**Filed by:** HyperStruct, 2026-12-29, on strct **8.10.0**.
**Kind:** bug, visual only.
**Reach:** every datagrid that is `bounded`, `virtual` or `sticky` and has no toolbar (top corners) or no footer (bottom
corners). An app that sets `provideStrctDatagridDefaults({ maxHeight: 'fill' })`, as HyperStruct does, gets it on every
such grid.

## What happens

The header's fill and the last row's fill are drawn square over the frame's rounded border, so the border looks cut at
the corners. A plain grid (no `maxHeight`) is drawn correctly.

## Why

Two rules meet on the table:

- `.strct-dg-host--sticky .strct-dg, .strct-dg-host--virtual .strct-dg, .strct-dg-host--bounded .strct-dg` sets
  `overflow: visible; border-radius: 0`, so that the sticky header works.
- `.strct-dg-host:not(:has(.strct-dg__toolbar)) .strct-dg` (and the `__foot` twin) is more specific and gives the radius
  back, but not the clipping.

The table then has a 10px radius and `overflow: visible`: the radius shapes the table's own background, while the cells'
backgrounds stay square. Read from the computed styles in Chrome: plain grid `overflow: hidden`, bounded grid
`overflow: visible`, both with a 10px radius.

## Ask

Round the scroll container, which already clips, under the same two conditions. The host's border is 1px, so the inner
radius is one less:

```css
.strct-dg-host:not(:has(.strct-dg__toolbar)) .strct-dg__scroll {
  border-start-start-radius: calc(var(--radius-lg) - 1px);
  border-start-end-radius: calc(var(--radius-lg) - 1px);
}
.strct-dg-host:not(:has(.strct-dg__foot)) .strct-dg__scroll {
  border-end-start-radius: calc(var(--radius-lg) - 1px);
  border-end-end-radius: calc(var(--radius-lg) - 1px);
}
```

The scroll container already has `overflow-x: auto`, so this clips nothing that is not clipped today, and the sticky
header is not affected by it.

**Tried:** with these rules added to the shipped 8.10.0 datagrid styles, on static markup of a bounded two-row grid in
Chrome, light theme: the four corners follow the border, and the plain grid looks as before.
**Not tried:** a grid with an open side pane (the end corners then belong to the pane, not to the scroll container), a
caption or an error band above the table, `flush` grids (they have no radius, so they should be left out), RTL, and
browsers other than Chrome.

**App workaround:** none taken. HyperStruct waits for the library.
