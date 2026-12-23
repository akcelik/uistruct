import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
} from '@angular/core';
import { strctLabels } from '../labels/labels';

/** Column definition for the table. */
export interface StrctColumn {
  key: string;
  label: string;
  align?: 'start' | 'center' | 'end';
  width?: string;
}

/**
 * Shorthand for a record-shaped table/datagrid row, and the default row type
 * everywhere a grid takes one.
 *
 * A grid's own `T` is constrained to `object`, not to this: an app's row type
 * is usually an `interface`, and an interface has no index signature, so
 * TypeScript does not consider it a `Record<string, unknown>`. Constraining
 * `T` to this type would have made every consumer add `[key: string]:
 * unknown` to every row interface before the grid would take it — measured
 * against a plain `interface Vm`, which the constraint rejected (FR-89-01).
 * Reads by key therefore go through a cast in one place per component.
 */
export type StrctRow = Record<string, unknown>;

/**
 * The row type a grid *reports*: `T` once the consumer has stated one, and
 * `StrctRow` while they have not.
 *
 * A grid's `T` is constrained to `object`, so that a plain interface — which
 * has no index signature and is therefore not a `Record<string, unknown>` —
 * can be a row. That also makes `object` the type TypeScript falls back to
 * wherever the class is used as a value rather than in a template, as in
 * `TestBed.createComponent(StrctDatagrid)`; and against `object`, every
 * handler already written as `(rows: StrctRow[]) => …` stops compiling. That
 * was 50 errors in this library's own specs, measured, and it would be the
 * same arithmetic in any app's. So the one case where nobody stated a row
 * type reports the type it always reported (FR-89-01).
 */
export type StrctRowOf<T> = object extends T ? StrctRow : T;

/**
 * `any` until the row type is asked for, `unknown` once it is. A cell's value
 * cannot be derived from a string key, so in a typed template it is `unknown`
 * and the template says what it is — but before `strctCellOf` this whole
 * context was unchecked, and a template that never asked for types has to go
 * on compiling: `[value]="value"` is in every app that has a progress bar in
 * a cell. (`0 extends 1 & T` is the one thing that can tell `any` apart from
 * every other type.)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- that is the point
type StrctCellValue<T> = 0 extends 1 & T ? any : unknown;

// The parameter above is deliberately unconstrained. `any` passed to a
// *constrained* parameter stops satisfying `0 extends 1 & T`, so the context
// came out `unknown` and `[value]="value"` broke in every app that has a
// progress bar in a cell — measured, after the constraint was tried.

/**
 * Context passed to a per-column cell template, carrying the grid's row type.
 * `T` defaults to `StrctRow`, so a template that does not ask for the type
 * reads `row['key']` exactly as before (FR-89-01).
 */
export interface StrctCellContext<T = StrctRow> {
  /** The row object — `let-row`. */
  $implicit: T;
  /** The row object again, by name — so `let-row="row"` works too. Without it
   *  that spelling bound `undefined` silently, because `value` and `column`
   *  ARE named properties and `row` looked like one of them. */
  row: T;
  /** The raw value for this column (`row[column.key]`). */
  value: StrctCellValue<T>;
  /** The column definition. */
  column: StrctColumn;
}

/**
 * Per-column cell template for `strct-table` / `strct-datagrid`. The column key
 * is the directive value; the row, value and column are the template context:
 *
 *   <ng-template strctCell="status" let-row let-value="value">   (let-row="row" also works)
 *     <strct-badge [status]="row['success'] ? 'success' : 'critical'">{{ value }}</strct-badge>
 *   </ng-template>
 *
 * A projected template cannot see its grid's row type, so `strctCellOf`
 * carries it in — the same trick `ngForOf` uses. Pass the row array the grid
 * is bound to and `let-row` is that row type, misspelt properties and all:
 *
 *   <ng-template strctCell="name" [strctCellOf]="vms()" let-row>
 *     {{ row.name }}          <!-- row.nmae fails `ng build` -->
 *   </ng-template>
 *
 * Without it the row keeps the type it has always had — unchecked — so every
 * template written before this compiles untouched, `let-row` with a dot and
 * all. The type arrives only when the template asks for it. That is what the
 * `any` default below is for: narrowing it would reject templates that
 * compile today, which is the one thing this must not do.
 */
@Directive({ selector: '[strctCell]' })
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the note above
export class StrctCellDef<T = any> {
  /** Key. */
  readonly key = input.required<string>({ alias: 'strctCell' });
  /**
   * The rows this cell belongs to. Nothing reads the value — it is here so
   * the template type checker can infer the row type from the same array the
   * grid is bound to.
   */
  readonly of = input<readonly T[] | null>(null, { alias: 'strctCellOf' });
  readonly template = inject<TemplateRef<StrctCellContext<T>>>(TemplateRef);

  /** Narrows `let-row` to the inferred row type. */
  /* eslint-disable @typescript-eslint/no-unused-vars -- a context guard's
     parameters are read by the template type checker, not by its body. */
  static ngTemplateContextGuard<T>(
    _def: StrctCellDef<T>,
    _ctx: unknown,
  ): _ctx is StrctCellContext<T> {
    return true;
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */
}

/**
 * Declarative data table. Cells render `row[col.key]` as text by default; supply
 * a `*strctCell` template per column for custom content.
 *   <strct-table [columns]="cols" [rows]="data" hover />
 */
@Component({
  selector: 'strct-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <table class="strct-table">
      <thead>
        <tr>
          @for (col of columns(); track col.key) {
            <th [style.text-align]="col.align ?? 'start'" [style.width]="col.width">
              {{ col.label }}
            </th>
          }
        </tr>
      </thead>
      <tbody>
        @if (loading()) {
          @for (_ of [1, 2, 3]; track $index) {
            <tr class="strct-table__skeleton-row">
              @for (col of columns(); track col.key) {
                <td [style.text-align]="col.align ?? 'start'">
                  <div class="strct-table__skeleton-block"></div>
                </td>
              }
            </tr>
          }
        } @else {
          @for (row of rows(); track $index) {
            <tr>
              @for (col of columns(); track col.key) {
                <td [style.text-align]="col.align ?? 'start'">
                  @if (cellTemplate(col.key); as tpl) {
                    <ng-container
                      [ngTemplateOutlet]="tpl"
                      [ngTemplateOutletContext]="{
                        $implicit: row,
                        row,
                        value: cellOf(row, col.key),
                        column: col,
                      }"
                    />
                  } @else {
                    {{ cellOf(row, col.key) }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td class="strct-table__empty" [attr.colspan]="columns().length">
                {{ emptyText() }}
              </td>
            </tr>
          }
        }
      </tbody>
    </table>
  `,
  host: {
    class: 'strct-table-host',
    tabindex: '0',
    role: 'region',
    '[attr.aria-label]': 'label()',
    '[class.strct-table-host--striped]': 'striped()',
    '[class.strct-table-host--hover]': 'hover()',
  },
  styles: [
    `
      .strct-table-host {
        display: block;
        overflow-x: auto;
      }
      .strct-table {
        width: 100%;
        border-collapse: collapse;
        font-size: var(--text-md);
        border: 1px solid var(--b2);
        border-radius: var(--radius-lg);
        overflow: hidden;
      }
      .strct-table th,
      .strct-table td {
        padding: 9px 13px;
        text-align: start;
        border-bottom: 1px solid var(--b1);
      }
      .strct-table th {
        font-size: var(--text-sm);
        /* The datagrid's header: a label, not a heading. */
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--t2);
        background: var(--bg-2);
      }
      .strct-table td {
        color: var(--t1);
      }
      .strct-table tbody tr:last-child td {
        border-bottom: 0;
      }
      .strct-table-host--striped tbody tr:nth-child(even) td {
        background: var(--bg-2);
      }
      .strct-table-host--hover tbody tr:hover td {
        background: var(--acc-s);
      }
      @keyframes strct-skeleton-pulse {
        0%,
        100% {
          opacity: 0.4;
        }
        50% {
          opacity: 0.7;
        }
      }
      .strct-table__skeleton-block {
        height: 12px;
        border-radius: var(--radius-sm);
        /* Same sweep as strct-datagrid / strct-skeleton — "loading" must look
           identical across the three surfaces, and a pulse on --bg-3 is
           invisible on dark themes. */
        background: linear-gradient(
          90deg,
          var(--bg-3) 25%,
          var(--skeleton-hi, var(--acc18)) 50%,
          var(--bg-3) 75%
        );
        background-size: 200% 100%;
        animation: strct-table-skeleton-sweep 1.1s linear infinite;
      }
      @keyframes strct-table-skeleton-sweep {
        0% {
          background-position: 100% 0;
        }
        100% {
          background-position: -100% 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .strct-table__skeleton-block {
          animation: none;
          background: var(--skeleton-hi, var(--acc18));
        }
      }
      .strct-table__skeleton-row td {
        border-bottom: 1px solid var(--b1);
      }
      .strct-table__empty {
        text-align: center;
        color: var(--t3);
        padding: 22px;
      }
    `,
  ],
})
export class StrctTable<T extends object = object> {
  private readonly appText = strctLabels('table');

  /** Column definitions. */
  readonly columns = input.required<StrctColumn[]>();
  /** Data rows. Their type reaches the cell templates through `strctCellOf`. */
  readonly rows = input.required<StrctRowOf<T>[], T[]>({
    // See `StrctDatagrid.rows`: `T[]` drives the inference, the reported type
    // is what everything else speaks.
    transform: (rows) => rows as unknown as StrctRowOf<T>[],
  });
  /** Enable zebra-striping. */
  readonly striped = input(false, { transform: booleanAttribute });
  /** Highlight rows on hover. */
  readonly hover = input(false, { transform: booleanAttribute });
  /** Message shown when there are no rows. */
  readonly emptyText = input(this.appText.emptyText ?? 'No data');
  /** Show skeleton rows while data is loading. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Accessible label for the scrollable region (localizable). */
  readonly label = input(this.appText.label ?? 'Table');

  private readonly cellDefs = contentChildren(StrctCellDef);
  private readonly cellMap = computed(() => {
    const m = new Map<string, TemplateRef<StrctCellContext<StrctRowOf<T>>>>();
    for (const d of this.cellDefs())
      m.set(d.key(), d.template as TemplateRef<StrctCellContext<StrctRowOf<T>>>);
    return m;
  });

  /** One key off a row. A cast in one place — see {@link StrctRow}. */
  protected cellOf(row: StrctRowOf<T>, key: string): unknown {
    return (row as StrctRow)[key];
  }

  protected cellTemplate(key: string): TemplateRef<StrctCellContext<StrctRowOf<T>>> | null {
    return this.cellMap().get(key) ?? null;
  }
}
