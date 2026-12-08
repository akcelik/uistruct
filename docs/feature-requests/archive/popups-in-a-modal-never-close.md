# BUG-87-01 / BUG-87-02 / BUG-87-03 — a popup inside `strct-modal` never closes; a multiple combobox spills its chips

**Filed by:** HyperStruct, 2026-12-04 (field report from the operator, Users & Groups ▸ Service accounts ▸ New
API token ▸ Scope).
**Severity:** high for BUG-87-01, because it affects every popup the library opens inside a modal. Medium for
BUG-87-02 and BUG-87-03.

The operator chose seven scope objects in a `strct-combobox multiple` inside the token wizard, which is a
`strct-wizard` in a `strct-modal size="lg"`. The list would not close:

- clicking the caret did not close it;
- clicking the step's heading or the hint did not close it;
- clicking anywhere else in the dialog did not close it.

When the operator forced it closed, the second row of chips hung below the field, over the hint text. The field
stayed one control high.

## BUG-87-01 — the modal swallows every click, so no popup inside it closes on a click elsewhere

`StrctModal`'s dialog has `(click)="$event.stopPropagation()"` (`modal.ts`, line 91 in the 7.28.0 source). Thirteen
components close their popup from a `@HostListener('document:click')`:

| Components                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------- |
| `StrctCombobox`, `StrctSelect`, `StrctDropdown`, `StrctDatepicker`, `StrctCascadeSelect`, `StrctTreeSelect`      |
| `StrctPopover`, `StrctSignpost`, `StrctColorPicker`, `StrctSpeedDial`, `StrctMenubar`, `StrctNotificationCenter` |
| `StrctDatagrid` (`onDocClickOverlays`: column chooser, filter menus)                                             |

A click inside the dialog never reaches `document`. A popup opened inside a modal closes only on Escape, on a pick
(single-value controls only), or on a click outside the dialog, i.e. on the backdrop. A `multiple` combobox keeps
its list open while picking, by design, so for it there is no pointer way out at all.

The `stopPropagation` is not needed. `onBackdrop` already ignores clicks that started inside the dialog:

```ts
onBackdrop(event) {
  if (event && event.target !== event.currentTarget) return;
  if (this.closeOnBackdrop() ?? this.dismissible()) this.close();
}
```

**Fix:** drop `(click)="$event.stopPropagation()"` from the dialog. Check `StrctDrawer` (and any other surface with
a backdrop) for the same pattern. Its `onBackdrop()` takes no event, so a click inside the panel must not reach
the backdrop: give it the same `event.target !== event.currentTarget` test before dropping its stop.

**Test:** inside an open `strct-modal`, open each component in the table. Click a `<p>` elsewhere in the dialog and
assert the popup is gone. Then open it again, click inside the popup itself, and assert it stays open.

## BUG-87-02 — the `multiple` combobox field is one control high, so wrapped chips spill out of it

FR-63-01 made every single-line control the height token:

```scss
.strct-control:not(textarea) {
  box-sizing: border-box;
  height: var(--control-h);
  padding-block: 0;
}
```

In `multiple` mode the combobox puts `strct-control` on its field (`.strct-cbx__field--multi`: `flex-wrap: wrap`,
`padding-block: 4px`). The rule above has specificity (0,1,1) against the field's (0,1,0), so it wins twice:

- the field is held at 32px, and the chips wrap into a second row outside it, over whatever follows (in a
  `strct-field`, over the hint);
- `padding-block: 0` overrides the field's 4px, so the chips touch the border.

The library's own combobox tests and showcase don't catch this: they pick two short options, which fit on one line.

**Fix:** let the multiple field grow from the token, not stand at it:

```scss
.strct-control.strct-cbx__field--multi {
  height: auto;
  min-height: var(--control-h);
  padding-block: 4px;
}
```

**Test:** with seven options of 8–16 characters each, in a field 600px wide, the field's `offsetHeight` equals its
`scrollHeight`, and the element after it starts below its bottom edge. A test can only see this in a real layout
engine (the visual or a11y browser run), not in jsdom.

## BUG-87-03 — the caret does not close the list

`.strct-cbx__caret` has `pointer-events: none`, so a click on it lands on the field. The field's `(click)` calls
`focusInput()`. When the input already has focus, that does nothing, so the list stays open. The caret is the one
mark on the control that says "this opens and closes", and the operator reached for it first. A native select
closes on a second click on its trigger.

**Fix:** a click on the caret toggles the list. Either make the caret a real (non-focusable) hit target that
calls `open() ? close() : openList()`, or have the field's click handler toggle when its target is the caret
region and the list is open. The input's own `(click)` keeps opening the list, so typing is unchanged.

## What HyperStruct does meanwhile

Nothing is built around these bugs (the working rule: report, don't hand-roll). Once a release fixes them,
HyperStruct adopts it and adds a spec of its own that opens the scope combobox inside the token modal, clicks the
step's text and expects the list to close.
