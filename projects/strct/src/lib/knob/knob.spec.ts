import { TestBed } from '@angular/core/testing';
import { StrctKnob } from './knob';
describe('StrctKnob', () => {
  it('is a focusable slider that reports its range and position', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const knob = fixture.nativeElement.querySelector('.strct-knob') as HTMLElement;
    expect(knob.getAttribute('role')).toBe('slider');
    // A slider with no tab stop and no values is a picture of a knob.
    expect(knob.getAttribute('tabindex')).toBe('0');
    expect(knob.getAttribute('aria-valuemin')).toBe(String(cmp.min()));
    expect(knob.getAttribute('aria-valuemax')).toBe(String(cmp.max()));
    expect(knob.getAttribute('aria-valuenow')).toBe(String(cmp.value()));
  });

  it('contains the strct-knob class in its template', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.strct-knob')).toBeTruthy();
  });

  it('moves to what the form writes, on the value a reader is told', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    // Pick a value inside whatever the default bounds are, so this measures
    // that writeValue reaches the DOM rather than what the defaults are.
    const mid = Math.round((cmp.min() + cmp.max()) / 2);
    cmp.writeValue(mid);
    fixture.detectChanges();
    const knob = fixture.nativeElement.querySelector('.strct-knob') as HTMLElement;
    expect(cmp.value()).toBe(mid);
    expect(knob.getAttribute('aria-valuenow')).toBe(String(mid));
  });

  it('binds the label input to aria-label', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    fixture.componentRef.setInput('label', 'Fan');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector('.strct-knob');
    expect(el.getAttribute('aria-label')).toBe('Fan');
  });

  it('does not emit NaN when step is 0', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    const cmp = fixture.componentInstance;
    fixture.componentRef.setInput('step', 0);
    fixture.detectChanges();
    const onChange = vi.fn();
    cmp.registerOnChange(onChange);
    const el: HTMLElement = fixture.nativeElement.querySelector('.strct-knob');
    el.dispatchEvent(new MouseEvent('pointerdown', { clientY: 100, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 25 }));
    window.dispatchEvent(new MouseEvent('pointerup'));
    expect(onChange).toHaveBeenCalled();
    const emitted = onChange.mock.calls[0][0] as number;
    expect(Number.isFinite(emitted)).toBe(true);
    expect(cmp.value()).toBe(emitted);
  });

  it('ends the drag on pointercancel', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    const cmp = fixture.componentInstance;
    fixture.detectChanges();
    const onTouched = vi.fn();
    cmp.registerOnTouched(onTouched);
    const el: HTMLElement = fixture.nativeElement.querySelector('.strct-knob');
    el.dispatchEvent(new MouseEvent('pointerdown', { clientY: 100, bubbles: true }));
    window.dispatchEvent(new MouseEvent('pointercancel'));
    expect(onTouched).toHaveBeenCalled();
  });

  it('removes window drag listeners when destroyed mid-drag', () => {
    const fixture = TestBed.createComponent(StrctKnob);
    fixture.detectChanges();
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const el: HTMLElement = fixture.nativeElement.querySelector('.strct-knob');
    el.dispatchEvent(new MouseEvent('pointerdown', { clientY: 100, bubbles: true }));
    fixture.destroy();
    expect(removeSpy).toHaveBeenCalledWith('pointermove', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointerup', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function));
    removeSpy.mockRestore();
  });
});
