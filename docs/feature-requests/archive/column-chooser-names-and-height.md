# FR-102: the column chooser needs names on its boxes, and a height that ends at the window

**Filed by:** HyperStruct, 2026-12-29, against strct **8.10.0**.
**Kind:** an accessibility defect (102-01) and a layout defect (102-02).
**Seen** in Chrome with the built application at a window height of 760 px; read in the library's own template and styles.

## FR-102-01: each box says which column it shows

In `datagrid.html` a row of the chooser is a `div.strct-dg__chooser-item` that holds a `strct-checkbox` and, beside it, a
`<span>{{ col.label }}</span>`. Nothing connects the two, so the box has no accessible name: a screen reader says "checkbox,
checked" for every column and never which one (WCAG 4.1.2, and 1.3.1 for the pair).

**Ask:** the box takes its name from the column.

```html
<strct-checkbox [ariaLabel]="col.label" … />
```

**Accept when:** in a grid with `columnChooser`, every box in the open chooser is found by the role "checkbox" and the
label of its column, and clicking the row still flips the column exactly once.

## FR-102-02: a long list scrolls inside the window

`.strct-dg__chooser-menu` opens upward (`bottom: calc(100% + 6px)`) and has neither a `max-height` nor scrolling. A grid with
many columns whose footer is not far below the top bar, for example a list of 8 rows in a 760 px window, puts the first
columns of the chooser under the bar or above the window. They cannot be read or clicked, and no scrolling brings them back.

**Ask:** the menu is never taller than the room it has, and scrolls inside. A fixed `max-height` alone does not cover a grid
near the top of the page, so the room above the button should be measured when the menu opens (or the menu should open
downward when there is more room below), the way the library's other pop-ups already place themselves.

**Accept when:** with 20 columns, the first and the last entry can both be reached with the mouse and with the keyboard, for
a grid whose footer is 200 px below the top of the window and for one at its bottom; and `Tab` to a box outside the visible
part scrolls it into view.
