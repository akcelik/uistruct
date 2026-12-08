# FR-89-01 / BUG-89-02 — a grid's row has no type; a number field reads "4.096" as 4

**Filed by:** HyperStruct, 2026-12-08 (found while counting what the app still works around after adopting 7.30.0).
**Severity:**

- **FR-89-01: low to medium.** Nothing wrong is on screen today, but no compiler checks a single cell: a misspelt key
  builds, ships, and draws an empty cell.
- **BUG-89-02: medium.** The form silently holds a number a thousand times smaller than the one the person meant, or
  drops what they typed after a comma.

## FR-89-01 — `strct-datagrid` and `strct-table` carry the row's type to cells, outputs and callbacks

What 7.30.0 does with a row:

- **The row type.** `StrctRow` is `Record<string, unknown>` (`table/table.ts`, line 23).
- **Cell templates.** `StrctCellContext.$implicit` and `.row` are `StrctRow` (line 26). `StrctCellDef` (line 47) has no
  type parameter and no context guard. Neither has `StrctRowDetailDef` (`datagrid/datagrid.ts`, line 161).
- **Inputs.** `rows` is `input.required<StrctRow[]>()` (`datagrid.ts` line 245, `table.ts` line 218).
- **Outputs.** `rowActivate` (line 466), `selectionChange` (line 468) and `rowAction` (line 472) emit `StrctRow`.
- **Callbacks.** These take a `StrctRow`:
  - `rowActions` (line 355);
  - `rowId` (`StrctRowId`, `datagrid.types.ts` line 128);
  - the column callbacks `sortValue`, `comparator`, `exportValue` and `editorOptions` (lines 175–196);
  - `rowSelectable` (line 226).

Whatever the app passes in, every cell and every handler sees `Record<string, unknown>`. The app gets its own type back
only through a key and a cast.

Where HyperStruct meets it (7.30.0, spec files left out):

- **Key reads.** 295 `row['…']` reads in 33 files. The app holds that count with a ratchet that only goes down
  (`ROW_INDEX_CAP` in `core/util/structure.spec.ts`), but today there is nothing typed to move them to.
- **Casts.** `StrctRow` is mentioned 180 times in 48 files, mostly to cast a row back to what it was:

  ```ts
  // shell/validation-results.ts, line 743
  result(row: StrctRow): ResultRow {
    return row as unknown as ResultRow;
  }

  // site-recovery/replication-page.ts, line 299
  pick(rows: StrctRow[]): void {
    this.picked.set((rows[0]?.['moref'] as string | undefined) ?? null);
  }
  ```

- **Selection handlers.** There are 114 `(selectionChange)` handlers across 447 grids, and each one casts.

**Request:**

- **Generic components.** `strct-datagrid` and `strct-table` take a row type `T` (default `StrctRow`), and `rows` is
  `T[]`. Under `strictTemplates`, Angular's template type checker infers `T` from the `[rows]` binding.
- **Outputs and callbacks.** These use `T`:
  - `rowActivate` emits `T`, `selectionChange` emits `T[]`, and `rowAction` emits `{ row: T; item }`;
  - `rowActions` takes `(row: T) => …`, and `rowId` takes `string | ((row: T) => unknown)`;
  - the column callbacks take `T` when the columns are typed (`StrctDatagridColumn<T>`, default `StrctRow`).
- **Cell and row-detail templates.** A projected `ng-template` cannot see its grid's `T`. The directive therefore needs
  an input whose only job is to carry the type, as `ngForOf` does: for example
  `<ng-template strctCell="name" [strctCellOf]="vms()" let-row>`. It also needs a static `ngTemplateContextGuard` that
  narrows the context to `StrctCellContext<T>` (`$implicit: T`, `row: T`, `value: unknown`). The input's name and shape
  are the library's choice. Without the input, the context stays `StrctRow`, as today.
- **Column keys.** `key` stays `string`. Grids key computed and action columns that are not fields of the row.
- **Compatibility.** Nothing changes at run time. Every type parameter defaults to `StrctRow`, so existing code compiles
  unchanged.

**Test:**

- A grid whose `[rows]` is `Vm[]` compiles a `(selectionChange)` handler typed `(rows: Vm[])` without a cast. A handler
  typed with an unrelated row type fails `ng build`.
- `<ng-template strctCell="name" [strctCellOf]="vms" let-row>{{ row.nmae }}</ng-template>` fails `ng build`, and
  `{{ row.name }}` compiles.
- The same template without `[strctCellOf]` compiles `row['x']`, as today.
- Every existing grid and table spec passes untouched.

**HyperStruct on release:** move the grids to typed rows file by file, delete casts like `result(row)`, and lower
`ROW_INDEX_CAP` towards 0.

## BUG-89-02 — `strct-number` reads its text with `Number()`, so "4.096" becomes 4 and "1,5" is dropped

`onInput` (`number/number.ts`, line 256) and `onBlur` (line 318) both parse the field's text with `Number(trimmed)`
(lines 266 and 332). The input carries `inputmode="decimal"` (line 71). Typed one key at a time:

| Typed                 | While typing                                                    | After blur                  | The form holds |
| --------------------- | --------------------------------------------------------------- | --------------------------- | -------------- |
| `4.096`               | every prefix parses; the last is 4.096                          | text `4.096`                | 4.096          |
| `1.500`, `[min]="10"` | 1.5                                                             | clamped; text `10`          | 10             |
| `1,5`                 | `1` parses as 1; `1,` and `1,5` are `NaN`, so the value stays 1 | `NaN`; text restored to `1` | 1              |
| `1 000`               | `1` parses as 1; `1 0` onwards is `NaN`, so the value stays 1   | text restored to `1`        | 1              |
| `0x10`                | 16                                                              | text `16`                   | 16             |
| `1e3`                 | 1000                                                            | text `1000`                 | 1000           |

While `1,5` is on screen the form holds 1. Pressing Enter submits that 1 before any blur.

Where HyperStruct meets it: its operators write 4.096 for four thousand and ninety-six and 1,5 for one and a half, as
most of Europe does. HyperStruct has 23 number fields in 13 files, among them:

- **Appliance Settings ▸ Requests per token per minute** (`[min]="10" [max]="6000"`). `1.500` becomes 10 on blur.
- **VM ▸ Shared disk ▸ Size (GB)** (`[min]="1" [max]="65536"`). `2.048` is in range, so nothing is clamped and the field
  keeps showing `2.048`. The form holds a little over two gigabytes; the person who typed it meant two thousand and
  forty-eight.
- **Send to support ▸ Time span (minutes)** (1 to 4320). `1.440` holds 1.44.

On a phone set to such a locale, the keyboard that `inputmode="decimal"` opens can offer `,` as its only separator key.
The field then drops whatever follows the comma.

HyperStruct already works around this in one place. The size boxes of VM settings refuse every key that is not a
digit (`digitsOnly` on `beforeinput`, `vm-settings.ts` line 3467). The other 22 fields have no such guard, and a guard
per field is the wrong place for it.

**Request:**

- **One strict grammar for typed text:** an optional `-`, digits, and at most one decimal separator followed by digits.
  No digit grouping, no exponent, no `0x`/`0b`/`0o` prefix, no spaces inside.
- **Either separator, within the step's precision.** The separator may be `.` or `,`. The text may have no more
  fraction digits than `step` has:
  - with `step` 1, any separator is an error;
  - with `step` 0.1, `1,5` is 1.5 and `1.000` is an error;
  - with `step` 0.001, `1.000` is 1, because that field really takes thousandths and nothing is being guessed.
- **Rejected text is never turned into a number, and never into "empty" either.** The form holds `NaN`.
  - `null` would not do. In many forms an empty field is a valid answer, and the unreadable text would be saved as that
    answer. In HyperStruct, an empty "Requests per minute" on a token means "use the appliance's limit". A typed
    `1.500` would quietly give the token the appliance-wide limit instead of its own. An empty storm limit on a virtual
    NIC passes the dialog's range check.
  - `NaN` keeps "empty" and "not a number" apart. It is already the library's word for "no value" in charts
    (FR-88-01). It also fails every `Number.isInteger` and range check an app already has.
  - It has to be the value itself that says so. An app that binds `[ngModel]` and `(ngModelChange)` into a signal, as
    HyperStruct does, never sees a validator.
- **The control reports the error too.** It reports `{ parse: { text } }` through the validator it already registers
  (`NG_VALIDATORS`; `validate` today returns `null` for a non-finite value). The field is marked through the same
  single writer as a range error (`STRCT_CONTROL_INVALID`, as `outOfRange` is).
- **Blur keeps the rejected text** on screen with the error, instead of putting the last value back. The person sees
  what was not taken and fixes it.
- **The in-between states** that the comment at line 267 names (`-` alone, a trailing separator in a field that takes
  decimals) also hold `NaN`. The field marks them only after blur.
- **Unchanged:** an empty field still holds `null`. So do values the form writes (`writeValue`), and steps by the
  buttons and keys.

**Test:**

- `[step]="1"`: type `4.096`. `ngModelChange` reports `NaN`, the control has a `parse` error, and after blur
  `aria-invalid` is `"true"`, the text is still `4.096` and the model still `NaN`.
- `[step]="1" [min]="10"`: type `1.500` and blur. The model is `NaN` and the text `1.500`, not 10.
- `[step]="0.1"`: type `1,5`. The model is 1.5, with no error.
- `[step]="0.1"`: type `1.000`. `parse` error (more fraction digits than the step has).
- `[step]="0.001"`: type `1.000`. The model is 1, with no error.
- `0x10`, `1e3`, `1 000`, `Infinity`: each gives a `parse` error and a `NaN` model.
- Type `4.096`, then clear the field. The model is `null`, with no error.
- `-3` with `[min]="-10"` gives -3, and `12` gives 12. `''` gives `null` with no error (unchanged).
- `writeValue(4096)`: the text is `4096`, with no error (unchanged).

**HyperStruct on release:**

- **Field checks.** Check that each of its 22 unguarded fields refuses `NaN`. Most already do, through
  `Number.isInteger` and range checks.
- **Two ports.** The SMTP port and the log forwarder port do not refuse it today: they save `Number(port) || 25` and
  `Number(port) || 514`, so an empty or unreadable port is saved as the default. That is HyperStruct's own bug, and it
  is fixed on HyperStruct's side whatever this request becomes.
- **VM settings.** Drop the `digitsOnly` guard in VM settings.
- **Error text.** Write the sentence shown for a `parse` error; that is the app's job.
