import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideStrctLabels } from './labels';
import { StrctSpinner } from '../spinner/spinner';
import { StrctSteps } from '../steps/steps';
import { StrctDatepicker } from '../datepicker/datepicker';
import { StrctFile } from '../forms/file';
import { StrctCommandPalette } from '../command-palette/command-palette';

@Component({ imports: [StrctSpinner], template: `<strct-spinner />` })
class PlainSpinner {}

@Component({ imports: [StrctSpinner], template: `<strct-spinner label="Bekleyin" />` })
class BoundSpinner {}

@Component({
  imports: [StrctSteps],
  template: `<strct-steps [steps]="[{ id: 'boot', label: 'Boot', state: 'done' }]" />`,
})
class PlainSteps {}

@Component({
  imports: [StrctSteps],
  template: `<strct-steps
    [steps]="[{ id: 'boot', label: 'Boot', state: 'done' }]"
    [labels]="{ done: 'TAMAM' }"
  />`,
})
class BoundSteps {}

const html = (f: { nativeElement: HTMLElement }) => f.nativeElement.innerHTML;

describe('text an app states once', () => {
  it('leaves the component’s English standing when nothing is provided', () => {
    const f = TestBed.createComponent(PlainSpinner);
    f.detectChanges();

    expect(html(f)).toContain('Loading');
  });

  it('takes the provided text as the default', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ spinner: { label: 'Yükleniyor' } })],
    });
    const f = TestBed.createComponent(PlainSpinner);
    f.detectChanges();

    expect(html(f)).toContain('Yükleniyor');
    expect(html(f)).not.toContain('Loading');
  });

  it('still lets one instance have the last word', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ spinner: { label: 'Yükleniyor' } })],
    });
    const f = TestBed.createComponent(BoundSpinner);
    f.detectChanges();

    expect(html(f)).toContain('Bekleyin');
  });

  it('translates what the app ships and leaves the rest in English', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ pagination: { prevLabel: 'Önceki sayfa' } })],
    });
    const f = TestBed.createComponent(PlainSpinner);
    f.detectChanges();

    // A key for another component changes nothing here.
    expect(html(f)).toContain('Loading');
  });
});

describe('text that arrives as one object', () => {
  it('takes the provided group over the built-in defaults', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ steps: { done: 'Bitti' } })],
    });
    const f = TestBed.createComponent(PlainSteps);
    f.detectChanges();

    expect(html(f)).toContain('Bitti');
  });

  it('keeps the instance’s own labels above the provided ones', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ steps: { done: 'Bitti' } })],
    });
    const f = TestBed.createComponent(BoundSteps);
    f.detectChanges();

    expect(html(f)).toContain('TAMAM');
    expect(html(f)).not.toContain('Bitti');
  });
});

describe('the three strings that could not be translated at all', () => {
  it('names the datepicker’s calendar button', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ datepicker: { openCalendarLabel: 'Takvimi aç' } })],
    });
    const f = TestBed.createComponent(StrctDatepicker);
    f.detectChanges();

    const button = f.nativeElement.querySelector('.strct-dp__icon') as HTMLElement;
    expect(button.getAttribute('aria-label')).toBe('Takvimi aç');
  });

  it('translates the conjunction between the file-drop labels', () => {
    TestBed.configureTestingModule({
      providers: [
        provideStrctLabels({
          file: {
            dropLabel: 'Dosyaları buraya sürükleyin',
            orLabel: 'veya',
            browseLabel: 'gözatın',
          },
        }),
      ],
    });
    const f = TestBed.createComponent(StrctFile);
    f.detectChanges();

    const prompt = f.nativeElement.querySelector('.strct-file__prompt') as HTMLElement;
    expect(prompt.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Dosyaları buraya sürükleyin veya gözatın',
    );
  });

  it('prints the dismiss key as the keyboard does', () => {
    TestBed.configureTestingModule({
      providers: [provideStrctLabels({ commandPalette: { escLabel: 'Échap' } })],
    });
    const f = TestBed.createComponent(StrctCommandPalette);
    f.componentRef.setInput('open', true);
    f.detectChanges();

    expect(html(f)).toContain('Échap');
    expect(html(f)).not.toContain('>Esc<');
  });
});
