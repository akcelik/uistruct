# FR-92-01: a grid that fills a frame of a set height, with its scrollbar and footer at the bottom

**Filed by:** HyperStruct (its decision O549), 2026-12-11, on strct **7.31.0**
**Reach:** every grid that is the whole content of a frame whose height the person sets or the layout fixes:
HyperStruct's docked Recent Tasks pane (height dragged with `strct-resize-handle`), and any grid that is the
only thing in a split pane or a fixed-height card.
**App workaround:** two global rules in HyperStruct's `styles.scss` (`.rt-body > strct-datagrid.rt-grid`), marked
to go when the release ships.

---

### What a reader sees

HyperStruct docks Recent Tasks under the page. The person drags the pane's top edge to the height they want, and
the pane holds one `strct-datagrid` (`flush`, `compact`, `singleLine`, `resizable`, under
`provideStrctDatagridDefaults({ maxHeight: 'fill' })`).

With one task in a 400px pane, the grid is only as tall as its header and one row. Its horizontal scrollbar sits
right under that row, in the middle of the pane, and its footer sits under the scrollbar. Below that is empty
pane. The operator: "Recent Tasks datagrid yüksekliği, yüksekliği sürüklenerek ayarlanan alan ile aynı olmalı …
1 adet task var ise ve alan yüksek ise horizontal scroll alanın ortasında görünüyor … scroll her zaman alanın en
altında olmalı". In English: the grid must be as tall as the area the person dragged; with one task in a tall
area, the horizontal scrollbar appears in the middle of it; the scrollbar must always be at the bottom. The
reference they named (another product's task list) keeps the grid the frame's full height, with empty space
under the rows, the scrollbar at the bottom and the footer under it.

### Measured

This comes from reading strct 7.31.0's code and from the operator's screenshot, not from a browser measurement:

|                     |                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------- |
| what `'fill'` binds | `[style.max-height.px]` on `.strct-dg__scroll` (and on `.strct-dg__pane`), never a height |
| `.strct-dg__layout` | `display:flex; align-items:flex-start`, so the scroller is as tall as its table           |
| `.strct-dg-host`    | `display:block`, so the footer follows the layout wherever the layout ends                |
| `fillMin`           | the floor of the **cap**; it does not make the grid that tall                             |

So `'fill'` bounds a long grid to its frame, which is right, but does not stretch a short one to it. That is
correct for a grid in a page, where empty space under a short list would be wasted. It is wrong for a grid that
**is** the frame.

### Ask

A way to say "this grid is its frame's height". Two shapes would do:

1. `[maxHeight]="'fill'"` plus a boolean such as `fillStretch`. The scroller then takes the measured cap as its
   **height** as well as its max-height. The empty space sits inside the scroller, under the rows, and the footer
   sits under the scroller.
2. `[height]="'fill'"` (or `'100%'`). The host becomes a column flex box of its frame's height. The layout takes
   the space between the toolbar (and any error band) and the footer, and the scroller fills the layout.

Either way, the header stays sticky and rows scroll inside the scroller as they do now under `'fill'`.

### Acceptance

- A grid inside a 400px frame, with one row and columns wider than the frame: the scroller's bottom edge, and so
  its horizontal scrollbar, is within 1px of the top of the footer. The footer's bottom edge is within 1px of the
  frame's bottom.
- Drag the frame to 250px, then to 600px. The same holds at both heights without a reload, and with 0, 1 and 200
  rows.
- With 200 rows, rows scroll inside the scroller, the header stays at the top and the footer does not move.
- The error band (`[error]`) takes its own height above the layout. The scrollbar and footer stay at the bottom.
- A grid that does not ask for this keeps today's behaviour. A short grid in a page stays as short as its rows.
