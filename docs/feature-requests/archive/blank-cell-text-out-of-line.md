# FR-103: the text of a blank cell stands 22 px out of its column

**Filed by:** HyperStruct, 2026-12-29, against strct **8.10.0**.
**Kind:** a layout defect.
**Seen** in Chrome with the built application (an editable grid with "any" in its blank cells); read in the library's own
styles.

## FR-103-01: a blank cell lines up with the cells above and below it

`strct-dg__empty` is the name of two rules:

- `datagrid.css` colours the text of a blank cell (`columns[].emptyText`): `color: var(--t2)`.
- `datagrid-rows.css` still styles the grid's earlier "no rows" box: `text-align: center; padding: 22px`.

That box is a `strct-empty-state` in `strct-dg__emptyrow` now, so the only element left with the class is the `<span>` of a blank
cell, and it takes the padding. In a left-aligned column "any" or "—" starts 22 px to the right of the values, and in a
right-aligned one it ends 22 px before them. A narrow column loses 44 px of its width to it.

**Ask:** remove the rule from `datagrid-rows.css`.

**Accept when:** in a grid with one filled and one blank cell in the same column, the blank cell's text starts at the same x as the
value in a left-aligned column and ends at the same x in a right-aligned one, in both densities.

## What the application does meanwhile

Nothing. The text is readable, and an override of a library class would have to be found and removed later.
