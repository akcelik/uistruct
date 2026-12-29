# FR-100: Enter in a number cell submits the form around the grid, and presses the first untyped button

**Filed by:** HyperStruct, 2026-12-29, against strct **8.10.0**.
**Kind:** FR-100-01 and FR-100-02 are bugs in the datagrid's cell editors, FR-100-03 is a safer default for the button.
**Measured** in Chrome with the built application, and read in the source.

## What happened

An editable grid stood inside a `<form>`. Its toolbar had `<button strct-button (click)="add()">Add rule</button>`. A person
opened a `editor: 'number'` cell, typed a value and pressed Enter. The browser submitted the form, which presses the form's
first submit button. That was "Add rule", so a row appeared that nobody asked for. In our case the row was a firewall rule
that allows everything.

The value the person typed was lost as well: `cellEdit` and the click came in the same turn, before the new rows had reached
the grid's inputs. We fixed that part on our side.

## FR-100-01: the number editor lets Enter through

`commitDraft` calls `stopPropagation()` but not `preventDefault()`, so the browser goes on and submits the form:

```ts
commitDraft(row, col, event) {
  event?.stopPropagation();
  this.commitValue(row, col, this.editDraft());
  if (event && event.type !== "focusout") this.refocusCell(event.target);
}
```

Because the event is also stopped, a consumer cannot catch it on the way up. We listen in the capture phase now.

**Ask:** call `preventDefault()` for the Enter that commits a cell, for every editor kind.

**Accept when:** in a grid inside a form, Enter in an open text, number or select cell commits the cell, the form's `submit`
event does not fire, and no button receives a click.

## FR-100-02: after Enter in a text cell the focus is on the page, not on the cell

`commitEdit` closes the editor and lets the event go on. It reaches `onEditCellKeydown` on the `td`, where the cell is no
longer being edited, so the same Enter counts as "start editing" and opens the editor again. Then the two timeouts meet:
`refocusCell` focuses the cell, the editor's blur closes it, and `startEdit` focuses the input that is about to go away.

**Measured:** double-click a text cell, type, press Enter. The value is committed, no editor is open, and
`document.activeElement` is `body`. A keyboard user has lost their place. In a dialog the next Escape closes the dialog with
every change in it. (The form is not submitted here, because the `td` handler calls `preventDefault()`.)

**Ask:** in `commitEdit`, call both `preventDefault()` and `stopPropagation()` when the event is a key. Stopping it alone would
bring FR-100-01 to the text cells.

**Accept when:** after Enter in a text cell the cell has the focus, no editor is open, and the arrow keys move on from there.

## FR-100-03: `strct-button` without a `type` is a submit button

The platform's default for a `<button>` in a form is `submit`. A component library's button is mostly an action button, and
the person who writes it inside a small component cannot see that a form will stand around it.

**Ask:** when the host is a `<button>` and has no `type` attribute, set `type="button"`. A button that is meant to submit
says `type="submit"`. This changes behaviour for consumers who rely on the default, so it needs a line in the release notes.
A development-mode warning for an untyped button inside a form would be a good first step.

**Accept when:** `<button strct-button>` in a form renders `type="button"`, and `<button strct-button type="submit">` still
submits.

**What we do until then:** every button inside a form names its type, and a test walks the templates, including those of the
components a form holds.
