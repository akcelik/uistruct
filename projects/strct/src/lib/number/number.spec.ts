import { Component, signal } from '@angular/core';
import { AbstractControl, FormsModule, NgModel } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StrctNumber } from './number';
import { StrctField } from '../forms/field';

type Fixture = ComponentFixture<StrctNumber>;

function create(setup?: (fixture: Fixture) => void): Fixture {
  const fixture = TestBed.createComponent(StrctNumber);
  if (setup) setup(fixture);
  fixture.detectChanges();
  return fixture;
}

function inputEl(fixture: Fixture): HTMLInputElement {
  return fixture.nativeElement.querySelector('.strct-num__input');
}

function buttons(fixture: Fixture): HTMLButtonElement[] {
  return [...fixture.nativeElement.querySelectorAll('.strct-num__btn')];
}

function type(fixture: Fixture, raw: string): void {
  const el = inputEl(fixture);
  el.value = raw;
  el.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function key(fixture: Fixture, keyName: string): void {
  inputEl(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: keyName }));
  fixture.detectChanges();
}

describe('StrctNumber', () => {
  it('renders the field and both step buttons', () => {
    const fixture = create();
    expect(inputEl(fixture)).toBeTruthy();
    expect(buttons(fixture).length).toBe(2);
  });

  it('round-trips a value through the CVA (writeValue → field, step → onChange)', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;
    const onChange = vi.fn();
    cmp.registerOnChange(onChange);

    cmp.writeValue(5);
    fixture.detectChanges();
    expect(inputEl(fixture).value).toBe('5');
    expect(cmp.value()).toBe(5);

    buttons(fixture)[1].click(); // +
    fixture.detectChanges();
    expect(onChange).toHaveBeenCalledWith(6);
    expect(inputEl(fixture).value).toBe('6');

    buttons(fixture)[0].click(); // −
    fixture.detectChanges();
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('allows free typing and emits parsed numbers; empty emits null', () => {
    const fixture = create((f) => f.componentRef.setInput('step', 0.1));
    const onChange = vi.fn();
    fixture.componentInstance.registerOnChange(onChange);

    type(fixture, '12.5');
    expect(onChange).toHaveBeenLastCalledWith(12.5);

    // An intermediate state is not a number this field takes, so the value
    // says so — the text stays, and the field marks it only on blur
    // (BUG-89-02).
    type(fixture, '-');
    expect(onChange).toHaveBeenLastCalledWith(NaN);
    expect(inputEl(fixture).value).toBe('-');
    expect(inputEl(fixture).getAttribute('aria-invalid')).toBeNull();

    type(fixture, '');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('clamps to min/max on blur', () => {
    const fixture = create((f) => {
      f.componentRef.setInput('min', 0);
      f.componentRef.setInput('max', 10);
    });
    const onChange = vi.fn();
    fixture.componentInstance.registerOnChange(onChange);

    type(fixture, '42');
    inputEl(fixture).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(onChange).toHaveBeenLastCalledWith(10);
    expect(inputEl(fixture).value).toBe('10');

    type(fixture, '-7');
    inputEl(fixture).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(inputEl(fixture).value).toBe('0');
  });

  it('keeps unreadable text on blur, marked, instead of putting the value back', () => {
    const fixture = create();
    const onChange = vi.fn();
    fixture.componentInstance.registerOnChange(onChange);
    fixture.componentInstance.writeValue(3);
    fixture.detectChanges();

    type(fixture, 'abc');
    inputEl(fixture).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    // Until 7.30.0 this restored '3' — which erased what the operator typed
    // before they could see which part of it the field would not take.
    expect(inputEl(fixture).value).toBe('abc');
    expect(onChange).toHaveBeenLastCalledWith(NaN);
    expect(inputEl(fixture).getAttribute('aria-invalid')).toBe('true');
  });

  it('steps by the step input via the buttons and clamps them immediately', () => {
    const fixture = create((f) => {
      f.componentRef.setInput('step', 2);
      f.componentRef.setInput('max', 5);
    });
    const onChange = vi.fn();
    const cmp = fixture.componentInstance;
    cmp.registerOnChange(onChange);
    cmp.writeValue(0);
    fixture.detectChanges();

    buttons(fixture)[1].click(); // + → 2
    buttons(fixture)[1].click(); // + → 4
    buttons(fixture)[1].click(); // + → clamped to 5
    fixture.detectChanges();
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(inputEl(fixture).value).toBe('5');
    expect(buttons(fixture)[1].disabled).toBe(true); // at max
  });

  it('steps from min (or 0) when the field is empty', () => {
    const fixture = create((f) => f.componentRef.setInput('min', 10));
    const onChange = vi.fn();
    fixture.componentInstance.registerOnChange(onChange);

    buttons(fixture)[1].click(); // + on empty → min
    fixture.detectChanges();
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it('supports keyboard: Arrow ±step, Page ±10×step, Home/End to min/max', () => {
    const fixture = create((f) => {
      f.componentRef.setInput('min', 0);
      f.componentRef.setInput('max', 100);
      f.componentRef.setInput('step', 2);
    });
    const cmp = fixture.componentInstance;
    cmp.writeValue(50);
    fixture.detectChanges();

    key(fixture, 'ArrowUp');
    expect(cmp.value()).toBe(52);
    key(fixture, 'ArrowDown');
    expect(cmp.value()).toBe(50);
    key(fixture, 'PageUp');
    expect(cmp.value()).toBe(70);
    key(fixture, 'PageDown');
    expect(cmp.value()).toBe(50);
    key(fixture, 'End');
    expect(cmp.value()).toBe(100);
    key(fixture, 'Home');
    expect(cmp.value()).toBe(0);
    expect(inputEl(fixture).value).toBe('0');
  });

  it('merges the static disabled input with setDisabledState (OR)', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;

    cmp.setDisabledState(true);
    fixture.detectChanges();
    expect(cmp.isDisabled()).toBe(true);
    expect(inputEl(fixture).disabled).toBe(true);
    expect(buttons(fixture)[0].disabled).toBe(true);

    // Releasing the form disable still honours the static input.
    cmp.setDisabledState(false);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(cmp.isDisabled()).toBe(true);
    expect(inputEl(fixture).disabled).toBe(true);
  });

  it('ignores steps while disabled', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;
    cmp.writeValue(1);
    cmp.setDisabledState(true);
    fixture.detectChanges();

    key(fixture, 'ArrowUp');
    expect(cmp.value()).toBe(1);
  });

  it('marks the control touched on blur and on button steps', () => {
    const fixture = create();
    const cmp = fixture.componentInstance;
    const onTouched = vi.fn();
    cmp.registerOnTouched(onTouched);

    buttons(fixture)[1].click();
    expect(onTouched).toHaveBeenCalledTimes(1);

    inputEl(fixture).dispatchEvent(new Event('blur'));
    expect(onTouched).toHaveBeenCalledTimes(2);
  });

  it('exposes spinbutton semantics with localizable button labels', () => {
    const fixture = create((f) => {
      f.componentRef.setInput('min', 0);
      f.componentRef.setInput('max', 10);
      f.componentRef.setInput('incrementLabel', 'Increase');
      f.componentRef.setInput('decrementLabel', 'Decrease');
    });
    fixture.componentInstance.writeValue(4);
    fixture.detectChanges();

    const el = inputEl(fixture);
    expect(el.getAttribute('role')).toBe('spinbutton');
    expect(el.getAttribute('aria-valuemin')).toBe('0');
    expect(el.getAttribute('aria-valuemax')).toBe('10');
    expect(el.getAttribute('aria-valuenow')).toBe('4');
    expect(buttons(fixture)[0].getAttribute('aria-label')).toBe('Decrease');
    expect(buttons(fixture)[1].getAttribute('aria-label')).toBe('Increase');
  });
});

// FR-49-10 — in a grid cell, outside strct-field, the value input had no name.
describe('StrctNumber — ariaLabel', () => {
  it('names the spinbutton when one is given, and says nothing otherwise', () => {
    const fixture = TestBed.createComponent(StrctNumber);
    fixture.detectChanges();
    const input = () =>
      (fixture.nativeElement as HTMLElement).querySelector('input[role=spinbutton]')!;
    expect(input().getAttribute('aria-label')).toBeNull();

    fixture.componentRef.setInput('ariaLabel', 'Port');
    fixture.detectChanges();
    expect(input().getAttribute('aria-label')).toBe('Port');
    // The stepper buttons keep their own names.
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    expect([...buttons].map((b) => b.getAttribute('aria-label'))).toEqual([
      'Decrement',
      'Increment',
    ]);
  });
});

// BUG-88-02 — a stored value outside [min, max] used to be clamped silently by
// writeValue, so the field showed the bound while the form held the original.
// These run through a real `ngModel` on purpose: the bug lived in the gap
// between what the form held and what the field showed, and only a form can
// hold the one while the field shows the other. The bounds are signals because
// under zoneless change detection a plain property mutated after the first
// detectChanges never reaches the binding at all — measured, not assumed.
@Component({
  imports: [StrctNumber, FormsModule],
  template: ` <strct-number [min]="min()" [max]="max()" [step]="4" [(ngModel)]="value" /> `,
})
class BoundHost {
  value: number | null = 100;
  readonly min = signal<number | null>(null);
  readonly max = signal<number | null>(64);
}

describe('StrctNumber — what the form holds', () => {
  type Host = ComponentFixture<BoundHost>;

  async function bind(setup?: (host: BoundHost) => void): Promise<Host> {
    const fixture = TestBed.createComponent(BoundHost);
    if (setup) setup(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const field = (fixture: Host): HTMLInputElement =>
    fixture.nativeElement.querySelector('.strct-num__input');
  const model = (fixture: Host): NgModel =>
    fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);
  const steppers = (fixture: Host): HTMLButtonElement[] => [
    ...fixture.nativeElement.querySelectorAll('.strct-num__btn'),
  ];
  async function settle(fixture: Host): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('shows the stored 100 under [max]=64, says it is invalid, and leaves the model alone', async () => {
    const fixture = await bind();

    // What the field shows is what the form holds — not the bound.
    expect(field(fixture).value).toBe('100');
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
    // And the form knows, in Angular's own error shape.
    expect(model(fixture).errors).toEqual({ max: { max: 64, actual: 100 } });
    expect(model(fixture).valid).toBe(false);
    expect(fixture.componentInstance.value).toBe(100);
  });

  it('leaves the stored value where it is when the operator only tabs through', async () => {
    const fixture = await bind();

    field(fixture).dispatchEvent(new Event('blur'));
    await settle(fixture);

    // The first Tab used to clamp this to 64 and tell the form nothing.
    expect(fixture.componentInstance.value).toBe(100);
    expect(field(fixture).value).toBe('100');
    expect(model(fixture).touched).toBe(true);
  });

  it('offers the operator only the way back into range: − lands on the bound, + is shut', async () => {
    const fixture = await bind();
    const [minus, plus] = steppers(fixture);

    // Above the ceiling there is no "up" — atMax already covers over-max, so
    // the FR's own test list was wrong to reach for +.
    expect(plus.disabled).toBe(true);
    expect(minus.disabled).toBe(false);

    minus.click();
    await settle(fixture);

    // One press, not nine: the step is clamped, so − from 100 lands on 64.
    expect(fixture.componentInstance.value).toBe(64);
    expect(field(fixture).value).toBe('64');
    // In range now, so nothing is marked wrong any more.
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();
    expect(model(fixture).errors).toBeNull();
  });

  it('clamps text the operator typed, on blur, and reports it', async () => {
    const fixture = await bind();
    const el = field(fixture);

    el.value = '70';
    el.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    el.dispatchEvent(new Event('blur'));
    await settle(fixture);

    expect(el.value).toBe('64');
    expect(fixture.componentInstance.value).toBe(64);
    expect(model(fixture).errors).toBeNull();
  });

  it('says nothing about a stored value that is in range', async () => {
    const fixture = await bind((host) => (host.value = 32));

    expect(field(fixture).value).toBe('32');
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();
    expect(model(fixture).errors).toBeNull();
    expect(model(fixture).valid).toBe(true);
  });

  it('re-asks the verdict when the bounds move under a value that did not', async () => {
    const fixture = await bind((host) => (host.value = 32));
    expect(model(fixture).valid).toBe(true);

    // A catalogue that narrows a range after load: the value never moved.
    fixture.componentInstance.max.set(16);
    await settle(fixture);

    expect(model(fixture).errors).toEqual({ max: { max: 16, actual: 32 } });
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.value).toBe(32);
  });

  it('reports a stored value below min the same way', async () => {
    const fixture = await bind((host) => {
      host.min.set(10);
      host.max.set(null);
      host.value = 2;
    });

    expect(field(fixture).value).toBe('2');
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
    expect(model(fixture).errors).toEqual({ min: { min: 10, actual: 2 } });
  });
});

// BUG-88-02, inside a field. `aria-invalid` on the control has one writer, the
// field — it already owns `id` and `aria-describedby` there. Before the shared
// verdict, giving the field an error and then clearing it stripped the
// number's own mark, and the out-of-range value sat there looking fine.
@Component({
  imports: [StrctNumber, StrctField, FormsModule],
  template: `
    <strct-field label="vCPUs" [error]="err()">
      <strct-number [max]="max()" [(ngModel)]="value" />
    </strct-field>
  `,
})
class FieldHost {
  value: number | null = 100;
  readonly max = signal<number | null>(64);
  readonly err = signal('');
}

describe('StrctNumber — inside a field', () => {
  type Host = ComponentFixture<FieldHost>;

  async function paint(fixture: Host): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    // afterNextRender — the field links to its control after the first paint.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  }

  const field = (fixture: Host): HTMLInputElement =>
    fixture.nativeElement.querySelector('.strct-num__input');

  it('keeps the out-of-range mark through a field error arriving and clearing', async () => {
    const fixture = TestBed.createComponent(FieldHost);
    await paint(fixture);

    // The field wrote it, from the number's verdict — the number itself is
    // silent inside a field, so there is exactly one writer.
    expect(field(fixture).value).toBe('100');
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');

    fixture.componentInstance.err.set('Server said no');
    await paint(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');

    // The form clears its error. The value is still 100 under [max]=64.
    fixture.componentInstance.err.set('');
    await paint(fixture);
    expect(field(fixture).value).toBe('100');
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
  });

  it('drops the mark when the value comes back into range', async () => {
    const fixture = TestBed.createComponent(FieldHost);
    await paint(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');

    const minus: HTMLButtonElement = fixture.nativeElement.querySelector('.strct-num__btn');
    minus.click();
    await paint(fixture);

    expect(field(fixture).value).toBe('64');
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();
  });

  it("still writes the field's own error onto a value that is in range", async () => {
    const fixture = TestBed.createComponent(FieldHost);
    fixture.componentInstance.value = 32;
    await paint(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();

    fixture.componentInstance.err.set('Server said no');
    await paint(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
  });
});

// BUG-89-02 — the field read its text with `Number()`, which reads what
// JavaScript means rather than what the operator meant: `4.096` became 4,
// `1,5` became 1, `0x10` became 16, `1e3` became 1000. HyperStruct's
// operators write 4.096 for four thousand and ninety-six, so a disk size in
// GB could hold a thousandth of what the screen showed. These run through a
// real `ngModel`, because the request is as much about what the *form* holds
// as about what is drawn, and `step` is a signal so one host can be a
// whole-number field and a thousandths field in turn.
@Component({
  imports: [StrctNumber, FormsModule],
  template: ` <strct-number [step]="step()" [min]="min()" [max]="max()" [(ngModel)]="value" /> `,
})
class TextHost {
  value: number | null = null;
  readonly step = signal(1);
  readonly min = signal<number | null>(null);
  readonly max = signal<number | null>(null);
}

describe('StrctNumber — what the text means', () => {
  type Host = ComponentFixture<TextHost>;

  async function bind(setup?: (host: TextHost) => void): Promise<Host> {
    const fixture = TestBed.createComponent(TextHost);
    if (setup) setup(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const field = (fixture: Host): HTMLInputElement =>
    fixture.nativeElement.querySelector('.strct-num__input');
  const model = (fixture: Host): NgModel =>
    fixture.debugElement.query(By.directive(NgModel)).injector.get(NgModel);

  async function settle(fixture: Host): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  async function write(fixture: Host, raw: string): Promise<void> {
    const el = field(fixture);
    el.value = raw;
    el.dispatchEvent(new Event('input'));
    await settle(fixture);
  }
  async function leave(fixture: Host): Promise<void> {
    field(fixture).dispatchEvent(new Event('blur'));
    await settle(fixture);
  }

  it('refuses a separator in a field that steps by whole numbers', async () => {
    const fixture = await bind();
    await write(fixture, '4.096');

    // The value itself says it, because an app that binds (ngModelChange)
    // into a signal never sees a validator.
    expect(fixture.componentInstance.value).toBeNaN();
    expect(model(fixture).control.errors).toEqual({ parse: { text: '4.096' } });

    await leave(fixture);
    expect(field(fixture).value).toBe('4.096');
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.value).toBeNaN();
  });

  it('does not clamp text it could not read', async () => {
    const fixture = await bind((h) => h.min.set(10));
    await write(fixture, '1.500');
    await leave(fixture);

    // 7.30.0 read this as 1.5, clamped it to the minimum and showed `10` —
    // one and a half thousand requests per minute became ten.
    expect(fixture.componentInstance.value).toBeNaN();
    expect(field(fixture).value).toBe('1.500');
  });

  it('takes a comma as the separator, within the step', async () => {
    const fixture = await bind((h) => h.step.set(0.1));
    await write(fixture, '1,5');

    expect(fixture.componentInstance.value).toBe(1.5);
    expect(model(fixture).control.errors).toBeNull();
  });

  it('refuses more fraction digits than the step has', async () => {
    const fixture = await bind((h) => h.step.set(0.1));
    await write(fixture, '1.000');

    expect(fixture.componentInstance.value).toBeNaN();
    expect(model(fixture).control.errors).toEqual({ parse: { text: '1.000' } });
  });

  it('reads 1.000 as 1 where the field really takes thousandths', async () => {
    const fixture = await bind((h) => h.step.set(0.001));
    await write(fixture, '1.000');

    expect(fixture.componentInstance.value).toBe(1);
    expect(model(fixture).control.errors).toBeNull();
  });

  it("refuses what JavaScript would have read and the field's user never typed", async () => {
    const fixture = await bind();
    for (const text of ['0x10', '1e3', '1 000', 'Infinity', '--3', '1,', '12,34,56']) {
      await write(fixture, text);
      expect(fixture.componentInstance.value, text).toBeNaN();
      expect(model(fixture).control.errors, text).toEqual({ parse: { text } });
    }
  });

  it('keeps empty and unreadable apart', async () => {
    const fixture = await bind();
    await write(fixture, '4.096');
    expect(fixture.componentInstance.value).toBeNaN();

    await write(fixture, '');
    // An empty field is a valid answer in many forms — "use the appliance's
    // limit" in HyperStruct — so unreadable text must never become it.
    expect(fixture.componentInstance.value).toBeNull();
    expect(model(fixture).control.errors).toBeNull();
    await leave(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();
  });

  it('still takes the numbers it always took', async () => {
    const fixture = await bind((h) => h.min.set(-10));
    await write(fixture, '-3');
    expect(fixture.componentInstance.value).toBe(-3);
    expect(model(fixture).control.errors).toBeNull();

    await write(fixture, '12');
    expect(fixture.componentInstance.value).toBe(12);

    await write(fixture, '');
    expect(fixture.componentInstance.value).toBeNull();
    expect(model(fixture).control.errors).toBeNull();
  });

  it('marks an in-between state only once the operator leaves it', async () => {
    const fixture = await bind((h) => h.step.set(0.1));
    await write(fixture, '1.');

    expect(fixture.componentInstance.value).toBeNaN();
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();

    await leave(fixture);
    expect(field(fixture).getAttribute('aria-invalid')).toBe('true');
    expect(field(fixture).value).toBe('1.');
  });

  it('writes a value from the form unchanged, with no error', () => {
    const fixture = create();
    fixture.componentInstance.writeValue(4096);
    fixture.detectChanges();

    expect(inputEl(fixture).value).toBe('4096');
    expect(inputEl(fixture).getAttribute('aria-invalid')).toBeNull();
    expect(
      fixture.componentInstance.validate({ value: 4096 } as unknown as AbstractControl),
    ).toBeNull();
  });

  it('steps from unreadable text the way it steps from an empty field', async () => {
    const fixture = await bind((h) => h.min.set(10));
    await write(fixture, '1.500');
    await leave(fixture);
    expect(fixture.componentInstance.value).toBeNaN();

    const plus: HTMLButtonElement = fixture.nativeElement.querySelectorAll('.strct-num__btn')[1];
    plus.click();
    await settle(fixture);

    // Not "NaN" in the field, and not NaN + 1 either.
    expect(fixture.componentInstance.value).toBe(10);
    expect(field(fixture).value).toBe('10');
    expect(field(fixture).getAttribute('aria-invalid')).toBeNull();
  });

  it('does not announce a value it has not got', async () => {
    const fixture = await bind();
    await write(fixture, '4.096');
    expect(field(fixture).getAttribute('aria-valuenow')).toBeNull();

    await write(fixture, '4096');
    expect(field(fixture).getAttribute('aria-valuenow')).toBe('4096');
  });
});
