/**
 * FR-89-01: the grid carries its row's type.
 *
 * Every claim in this request is a claim about `ng build` — that a misspelt
 * cell, a handler typed with the wrong row, or a column callback reaching for
 * a field the row has not got, stops being something that ships and starts
 * being a compile error. A unit test cannot see any of that: it runs after
 * the compiler has already given up on types.
 *
 * So this gate compiles fixtures and reads the compiler's own diagnostics.
 * One fixture must compile clean; five must each fail, with the error the
 * request asks for. Template diagnostics come from the Angular compiler's
 * `getNgSemanticDiagnostics` — `ngc` on the command line does not report them
 * at all, which is why this gate drives the compiler API instead (measured:
 * `[columns]="123"` passes `ngc` and fails here).
 *
 * The fixtures compile against the library's *source*, through the `strct`
 * path mapping in the root tsconfig, so this gate reads the code in the tree
 * rather than a published build.
 *
 *   node scripts/typed-rows.mjs
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const DIR = resolve('.typed-rows');
const ROW_TYPES = `
interface Vm {
  id: string;
  name: string;
  cpu: number;
}
interface Host {
  id: string;
  hostname: string;
}
`;

/** Compiles clean: everything the request says should need no cast. */
const GOOD = `
import { Component, signal } from '@angular/core';
import {
  StrctCellDef,
  StrctDatagrid,
  StrctDatagridColumn,
  StrctProgress,
  StrctRowDetailDef,
  StrctTable,
} from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-good',
  imports: [StrctDatagrid, StrctCellDef, StrctRowDetailDef, StrctTable, StrctProgress],
  template: \`
    <!-- Typed rows: the handlers take Vm, no cast anywhere. -->
    <strct-datagrid
      [columns]="cols"
      [rows]="vms()"
      [rowId]="id"
      [rowActions]="actions"
      [selection]="{ enabled: true, rowSelectable: pickable }"
      (selectionChange)="pick($event)"
      (rowActivate)="open($event)"
      (rowAction)="acted($event)"
      expandable
    >
      <ng-template strctCell="name" [strctCellOf]="vms()" let-row>{{ row.name }}</ng-template>
      <ng-template strctRowDetail [strctRowDetailOf]="vms()" let-row>{{ row.cpu }}</ng-template>
    </strct-datagrid>

    <!-- The same, on the plain table. -->
    <strct-table [columns]="[{ key: 'name', label: 'Name' }]" [rows]="vms()">
      <ng-template strctCell="name" [strctCellOf]="vms()" let-row>{{ row.name }}</ng-template>
    </strct-table>

    <!-- No carrier input: the row is unchecked, exactly as before this
         request, including a value handed straight to a typed input. -->
    <strct-datagrid [columns]="cols" [rows]="vms()">
      <ng-template strctCell="cpu" let-row let-value="value">
        {{ row['name'] }}
        <strct-progress [value]="value" [label]="value" />
      </ng-template>
    </strct-datagrid>

    <!-- An untyped grid still takes a plain record, as every grid did. -->
    <strct-datagrid [columns]="loose" [rows]="records()" />
  \`,
})
export class Good {
  readonly vms = signal<Vm[]>([{ id: 'a', name: 'db-01', cpu: 4 }]);
  readonly records = signal<Record<string, unknown>[]>([{ name: 'db-01' }]);
  readonly cols: StrctDatagridColumn<Vm>[] = [
    { key: 'name', label: 'Name', sortValue: (row) => row.name },
    {
      key: 'cpu',
      label: 'CPU',
      comparator: (a, b) => a.cpu - b.cpu,
      exportValue: (row) => row.cpu,
      editorOptions: (row) => [{ value: row.id, label: row.name }],
    },
  ];
  readonly loose: StrctDatagridColumn[] = [{ key: 'name', label: 'Name' }];
  readonly id = (row: Vm) => row.id;
  readonly actions = (row: Vm) => [{ label: row.name }];
  readonly pickable = (row: Vm) => row.cpu > 1;
  pick(rows: Vm[]): void {
    void rows.map((r) => r.name);
  }
  open(row: Vm): void {
    void row.cpu;
  }
  acted(e: { row: Vm; item: { label?: string } }): void {
    void e.row.name;
    void e.item.label;
  }
}
`;

/** Each of these must fail, with the message the request asks for. */
const BAD = [
  {
    file: 'bad-rows.ts',
    needle: "not assignable to type 'StrctDatagridColumn<Host>[]'",
    claim: 'rows and typed columns have to agree on the row type',
    source: `
import { Component, signal } from '@angular/core';
import { StrctDatagrid, StrctDatagridColumn } from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-bad-rows',
  imports: [StrctDatagrid],
  template: \`<strct-datagrid [columns]="cols" [rows]="hosts()" />\`,
})
export class BadRows {
  readonly hosts = signal<Host[]>([]);
  readonly cols: StrctDatagridColumn<Vm>[] = [{ key: 'name', label: 'Name' }];
}
`,
  },
  {
    file: 'bad-loose-columns.ts',
    needle: "not assignable to type 'StrctDatagridColumn<Vm>[]'",
    claim: 'typing the rows means typing the columns too',
    source: `
import { Component, signal } from '@angular/core';
import { StrctDatagrid, StrctDatagridColumn } from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-bad-loose',
  imports: [StrctDatagrid],
  template: \`<strct-datagrid [columns]="cols" [rows]="vms()" />\`,
})
export class BadLooseColumns {
  readonly vms = signal<Vm[]>([]);
  // Untyped columns carry callbacks asked about a StrctRow, which a Vm row
  // cannot answer — so a grid that states its rows states its columns.
  readonly cols: StrctDatagridColumn[] = [{ key: 'name', label: 'Name' }];
  readonly unused: Host | null = null;
}
`,
  },
  {
    file: 'bad-handler.ts',
    needle: "not assignable to parameter of type 'Host[]'",
    claim: 'a selectionChange handler typed with an unrelated row fails the build',
    source: `
import { Component, signal } from '@angular/core';
import { StrctDatagrid, StrctDatagridColumn } from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-bad-handler',
  imports: [StrctDatagrid],
  template: \`<strct-datagrid [columns]="cols" [rows]="vms()" (selectionChange)="pick($event)" />\`,
})
export class BadHandler {
  readonly vms = signal<Vm[]>([]);
  readonly cols: StrctDatagridColumn<Vm>[] = [{ key: 'name', label: 'Name' }];
  pick(rows: Host[]): void {
    void rows.map((r) => r.hostname);
  }
}
`,
  },
  {
    file: 'bad-cell.ts',
    needle: "Property 'nmae' does not exist on type 'Vm'",
    claim: 'a misspelt property in a cell template fails the build',
    source: `
import { Component, signal } from '@angular/core';
import { StrctCellDef, StrctDatagrid, StrctDatagridColumn } from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-bad-cell',
  imports: [StrctDatagrid, StrctCellDef],
  template: \`
    <strct-datagrid [columns]="cols" [rows]="vms()">
      <ng-template strctCell="name" [strctCellOf]="vms()" let-row>{{ row.nmae }}</ng-template>
    </strct-datagrid>
  \`,
})
export class BadCell {
  readonly vms = signal<Vm[]>([]);
  readonly cols: StrctDatagridColumn<Vm>[] = [{ key: 'name', label: 'Name' }];
}
`,
  },
  {
    file: 'bad-detail.ts',
    needle: "Property 'nmae' does not exist on type 'Vm'",
    claim: 'a misspelt property in a row-detail template fails the build',
    source: `
import { Component, signal } from '@angular/core';
import { StrctDatagrid, StrctDatagridColumn, StrctRowDetailDef } from 'strct';
${ROW_TYPES}
@Component({
  selector: 'tr-bad-detail',
  imports: [StrctDatagrid, StrctRowDetailDef],
  template: \`
    <strct-datagrid [columns]="cols" [rows]="vms()" expandable>
      <ng-template strctRowDetail [strctRowDetailOf]="vms()" let-row>{{ row.nmae }}</ng-template>
    </strct-datagrid>
  \`,
})
export class BadDetail {
  readonly vms = signal<Vm[]>([]);
  readonly cols: StrctDatagridColumn<Vm>[] = [{ key: 'name', label: 'Name' }];
}
`,
  },
  {
    file: 'bad-column.ts',
    needle: "Property 'nmae' does not exist on type 'Vm'",
    claim: 'a column callback reaching for a field the row has not got fails the build',
    source: `
import { StrctDatagridColumn } from 'strct';
${ROW_TYPES}
export const cols: StrctDatagridColumn<Vm>[] = [
  { key: 'cpu', label: 'CPU', sortValue: (row) => row.nmae },
];
export type Unused = Host;
`,
  },
];

const TSCONFIG = (include) =>
  JSON.stringify(
    {
      extends: '../tsconfig.json',
      compilerOptions: {
        rootDir: '..',
        outDir: '../out-tsc/typed-rows',
        noEmit: true,
        types: [],
      },
      angularCompilerOptions: { strictTemplates: true },
      include,
    },
    null,
    2,
  );

const cli = await import('@angular/compiler-cli');

/** Everything the compiler has to say about the fixtures, templates included. */
async function compile(config) {
  const cfg = cli.readConfiguration(config);
  if (cfg.errors.length) {
    console.error(cli.formatDiagnostics(cfg.errors));
    process.exit(1);
  }
  const options = { ...cfg.options, noEmit: true };
  const program = cli.createProgram({
    rootNames: cfg.rootNames,
    options,
    host: cli.createCompilerHost({ options }),
  });
  await program.loadNgStructureAsync();
  return [
    ...program.getTsSyntacticDiagnostics(),
    ...program.getTsSemanticDiagnostics(),
    ...program.getNgSemanticDiagnostics(),
    ...program.getNgStructuralDiagnostics(),
  ].map((d) => ({
    file: d.file?.fileName ?? '',
    code: d.code,
    text: ts.flattenDiagnosticMessageText(d.messageText, ' '),
  }));
}

const problems = [];
try {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });

  // ── The typed grid compiles, and the untyped one still does ─────────────
  writeFileSync(join(DIR, 'good.ts'), GOOD);
  writeFileSync(join(DIR, 'tsconfig.good.json'), TSCONFIG(['good.ts']));
  const good = await compile(join(DIR, 'tsconfig.good.json'));
  console.log(
    `  typed grid  ${good.length === 0 ? 'compiles clean' : good.length + ' diagnostic(s)'}` +
      ' — typed rows, outputs, callbacks, cell and detail templates, plus an untyped grid',
  );
  for (const d of good)
    problems.push(
      `the typed fixture should compile and did not: ${d.file.split('/').pop()} TS${d.code} ${d.text}`,
    );

  // ── And each mistake the request names is a compile error ───────────────
  for (const b of BAD) writeFileSync(join(DIR, b.file), b.source);
  writeFileSync(join(DIR, 'tsconfig.bad.json'), TSCONFIG(BAD.map((b) => b.file)));
  const bad = await compile(join(DIR, 'tsconfig.bad.json'));
  for (const b of BAD) {
    const hit = bad.find((d) => d.file.endsWith(b.file) && d.text.includes(b.needle));
    const any = bad.filter((d) => d.file.endsWith(b.file));
    console.log(
      `  ${b.file.replace(/^bad-|\.ts$/g, '').padEnd(8)}    ${hit ? 'TS' + hit.code + ' — ' + b.claim : 'NOT REJECTED'}`,
    );
    if (!hit)
      problems.push(
        `${b.claim}: the compiler should have refused ${b.file} with “${b.needle}”, and said ` +
          (any.length ? any.map((d) => `TS${d.code} ${d.text}`).join('; ') : 'nothing at all'),
      );
  }
} finally {
  rmSync(DIR, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('\n✓ the row type reaches the cells, the outputs and the callbacks.');
