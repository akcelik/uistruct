# FR-99: locked rows that Shift selects, a header box that cannot clear, and typed text that disappears

**Filed by:** HyperStruct, 2026-12-29, against strct **8.10.0**.
**Kind:** FR-99-01 and FR-99-02 are bugs in the datagrid's selection, FR-99-03 is a change to the combobox.
**Read from the source, not measured in a browser:** the three behaviours follow from the code quoted below.

## FR-99-01: a Shift range selects rows that `rowSelectable` locked

**Reach:** every grid in `multiple` mode with a `rowSelectable`. This is the one to fix first: a consumer that trusts the
selection acts on a row it said must not be picked.

`toggleRow` checks the lock of the clicked row only. The block between the anchor and that row is then taken whole:

```ts
for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
  const rid = this.idOf(rows[i]);
  if (select) next.add(rid);
  else next.delete(rid);
}
```

`toggleAll`, `selectAllFiltered` and `groupRows` all leave locked rows out, so the range is the odd one.

**Ask:** skip `rows[i]` when `lockedReason(rows[i]) !== null`, in both directions. A locked row that the app selected itself
(`initialSelection`, `selectedIds`) then also survives a Shift-clear, as it survives a click today.

**Accept when:** with rows A, B (locked), C, a click on A and a Shift-click on C select A and C, and `selectionChange` never
carries B.

## FR-99-02: with one locked row on the page, the header checkbox can select but never clear

`allPageSelected` asks for every row of the page:

```ts
return rows.length > 0 && rows.every((r) => this.selected().has(this.idOf(r)));
```

`toggleAll` never selects a locked row, so this stays false. The header box then shows "some" after "select all", a second
click selects the same rows again, and nothing on the header clears them. The hint "Select all N" (`bulkHint`) is never
offered either, because it waits for the same condition, and `all.every(…)` there has the same gap.

**Ask:** judge "all" over the rows that can be picked, as `groupAllSelected` already does through `groupRows`. A page on which
every row is locked is not "all selected".

**Accept when:** on a page with one locked row, the header box reads checked after one click and clears the page on the next;
"Select all N" appears when there is another page, and "All N rows are selected" counts the rows that can be picked.

## FR-99-03: text typed into a combobox and not picked is thrown away without a word

Closing the list (Tab, Escape, a click elsewhere) calls `syncQueryToValue()`: single mode puts the label of the current value
back, `multiple` empties the box. The form never learns that anything was typed.

This matters where an empty value has a meaning of its own. HyperStruct's webhook form has "Object (optional): empty = events
for all objects". Somebody types a VM's name, tabs on and saves: the box is empty again, and the webhook is created for every
object.

**Ask:** either of these, the first is preferred.

1. An output, for example `(unpicked)`, that fires on close with the trimmed text when it was neither picked nor committed. The
   consumer decides what to do with it.
2. An input, for example `keepUnpicked`, that leaves the text in the box and marks the control invalid until the text is picked
   or removed.

The default stays as it is today.

**App workaround until then:** HyperStruct listens to the native `(input)` event, writes the text back into the public `query`
signal after the list closes, and refuses to save while it is there. It works, but it leans on `query` being public.
