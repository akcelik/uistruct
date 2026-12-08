import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctTable, StrctCellDef } from './table';

@Component({
  imports: [StrctTable, StrctCellDef],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-table [columns]="cols" [rows]="rows" [striped]="striped" [hover]="hover">
      <ng-template strctCell="name" let-row let-value="value">{{ value }}</ng-template>
    </strct-table>
  `,
})
class HostComponent {
  cols = [{ key: 'name', label: 'Name' }];
  rows = [{ name: 'A' }];
  striped = false;
  hover = false;
}

describe('StrctTable', () => {
  it('applies the base host class', () => {
    const fixture = TestBed.createComponent(StrctTable);
    fixture.componentRef.setInput('columns', [{ key: 'a', label: 'A' }]);
    fixture.componentRef.setInput('rows', [{ a: 1 }]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList).toContain('strct-table-host');
  });

  it('applies the striped modifier class', () => {
    const fixture = TestBed.createComponent(StrctTable);
    fixture.componentRef.setInput('columns', [{ key: 'a', label: 'A' }]);
    fixture.componentRef.setInput('rows', [{ a: 1 }]);
    fixture.componentRef.setInput('striped', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList).toContain('strct-table-host--striped');
  });

  it('applies the hover modifier class', () => {
    const fixture = TestBed.createComponent(StrctTable);
    fixture.componentRef.setInput('columns', [{ key: 'a', label: 'A' }]);
    fixture.componentRef.setInput('rows', [{ a: 1 }]);
    fixture.componentRef.setInput('hover', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList).toContain('strct-table-host--hover');
  });

  it('has a localizable region label (defaults to "Table")', () => {
    const fixture = TestBed.createComponent(StrctTable);
    fixture.componentRef.setInput('columns', [{ key: 'a', label: 'A' }]);
    fixture.componentRef.setInput('rows', [{ a: 1 }]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('aria-label')).toBe('Table');

    fixture.componentRef.setInput('label', 'Deployments');
    fixture.detectChanges();
    expect(host.getAttribute('aria-label')).toBe('Deployments');
  });
});

describe('StrctCellDef', () => {
  it('renders a custom cell template', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const cell = fixture.nativeElement.querySelector('td') as HTMLElement;
    expect(cell.textContent!.trim()).toBe('A');
  });
});

describe('StrctTable cell context', () => {
  @Component({
    imports: [StrctTable, StrctCellDef],
    template: `
      <strct-table [columns]="cols" [rows]="rows">
        <ng-template strctCell="a" let-implicit let-named="row"
          >{{ implicit['b'] }}|{{ named['b'] }}</ng-template
        >
      </strct-table>
    `,
  })
  class BothSpellingsHost {
    cols = [{ key: 'a', label: 'A' }];
    rows = [{ a: 1, b: 'same-row' }];
  }

  it('exposes the row both implicitly and as `row`', () => {
    const fixture = TestBed.createComponent(BothSpellingsHost);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody td').textContent.trim()).toBe(
      'same-row|same-row',
    );
  });
});

// FR-89-01 — `strctCellOf` exists so that a projected template can be told the
// grid's row type, and the request's promise is that nothing changes at run
// time. The type half is `scripts/typed-rows.mjs`, which compiles fixtures and
// reads the compiler's diagnostics; this half is the promise: an input the
// component never reads must not change what is drawn.
@Component({
  imports: [StrctTable, StrctCellDef],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <strct-table [columns]="cols" [rows]="rows">
      <ng-template strctCell="name" [strctCellOf]="rows" let-row let-value="value">
        {{ value }}/{{ row.name }}
      </ng-template>
    </strct-table>
  `,
})
class TypedHost {
  readonly cols = [{ key: 'name', label: 'Name' }];
  readonly rows: { name: string }[] = [{ name: 'sql-prd-01' }];
}

describe('StrctTable — the row type carrier', () => {
  it('draws the same cell whether or not the template asks for the type', () => {
    const typed = TestBed.createComponent(TypedHost);
    typed.detectChanges();
    expect(typed.nativeElement.querySelector('tbody td').textContent.trim()).toBe(
      'sql-prd-01/sql-prd-01',
    );

    // The same template without the carrier, for the comparison.
    const plain = TestBed.createComponent(HostComponent);
    plain.componentInstance.rows = [{ name: 'sql-prd-01' }];
    plain.detectChanges();
    expect(plain.nativeElement.querySelector('tbody td').textContent.trim()).toBe('sql-prd-01');
  });
});
