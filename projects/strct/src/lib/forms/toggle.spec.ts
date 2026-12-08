import { TestBed } from '@angular/core/testing';
import { StrctToggle } from './toggle';
describe('StrctToggle', () => {
  it('is a native checkbox announced as a switch, inside its label', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label.strct-tg') as HTMLElement;
    const native = label.querySelector('input.strct-tg__native') as HTMLInputElement;
    // A real checkbox carries the keyboard and the form; role="switch" is the
    // only thing that makes it read as a switch rather than a tick box.
    expect(native.type).toBe('checkbox');
    expect(native.getAttribute('role')).toBe('switch');
    expect(native.checked).toBe(false);
  });

  it('contains the strct-tg class in its template', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.strct-tg')).toBeTruthy();
  });

  it('reflects checked state via writeValue', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    const cmp = fixture.componentInstance;
    cmp.writeValue(true);
    fixture.detectChanges();
    const native = fixture.nativeElement.querySelector('.strct-tg__native') as HTMLInputElement;
    expect(native?.checked).toBe(true);
  });

  it('reports a flip to the form, and a blur as touched', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    let reported: boolean | null = null;
    let touched = false;
    cmp.registerOnChange((v: boolean) => (reported = v));
    cmp.registerOnTouched(() => (touched = true));
    const native = fixture.nativeElement.querySelector(
      'input.strct-tg__native',
    ) as HTMLInputElement;
    native.checked = true;
    native.dispatchEvent(new Event('change'));
    expect(reported).toBe(true);
    // Untouched until the operator leaves it: that is what decides whether a
    // form shows this field's error yet.
    expect(touched).toBe(false);
    native.dispatchEvent(new Event('blur'));
    expect(touched).toBe(true);
  });

  it('merges the static disabled input with the CVA disabled state', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const native = fixture.nativeElement.querySelector('.strct-tg__native') as HTMLInputElement;

    expect(cmp.isDisabled()).toBe(true);
    expect(native.disabled).toBe(true);

    // Static disable stays even if the form re-enables.
    cmp.setDisabledState(false);
    expect(cmp.isDisabled()).toBe(true);

    // A static input change must not clobber the forms-driven disabled state.
    cmp.setDisabledState(true);
    fixture.componentRef.setInput('disabled', false);
    fixture.detectChanges();
    expect(cmp.isDisabled()).toBe(true);
    expect(native.disabled).toBe(true);
  });

  it('renders a description inside its label and links it (FR-48-04)', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    fixture.componentRef.setInput('description', 'Hosts are put in maintenance one at a time.');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const desc = el.querySelector('.strct-tg__desc') as HTMLElement;
    expect(desc.textContent).toContain('maintenance');
    expect(el.querySelectorAll('label').length).toBe(1);
    expect(el.querySelector('input')?.getAttribute('aria-describedby')).toBe(desc.id);
  });
});

// FR-50-12 — a toggle in a grid cell has no visible label to borrow.
describe('StrctToggle — ariaLabel', () => {
  it('names the switch, and says nothing when it has none', () => {
    const fixture = TestBed.createComponent(StrctToggle);
    fixture.detectChanges();
    const input = () => (fixture.nativeElement as HTMLElement).querySelector('input')!;
    expect(input().getAttribute('aria-label')).toBeNull();

    fixture.componentRef.setInput('ariaLabel', 'Stateful');
    fixture.detectChanges();
    expect(input().getAttribute('aria-label')).toBe('Stateful');
  });
});
