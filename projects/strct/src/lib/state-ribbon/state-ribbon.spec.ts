import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StrctStateRibbon, StrctStateRibbonActions } from './state-ribbon';
import { StrctShell, StrctHeader, StrctShellService } from '../layout/layout';
import { StrctAnnouncer } from '../a11y/announcer';

/**
 * 7.27.0. The ribbon's job is to look built into the frame rather than laid
 * across it. jsdom has no layout, so the pixel proof that its dividers land on
 * the body's own column edges lives in `scripts/state-ribbon.mjs`. What is
 * deterministic — what it draws given the frame's measurements, who owns the
 * rail, and what a screen reader is told — is pinned here.
 */
describe('StrctStateRibbon', () => {
  const el = (f: { nativeElement: unknown }) => f.nativeElement as HTMLElement;

  describe('on its own, outside a shell', () => {
    it('draws no column spacers and brings its own rule', () => {
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.detectChanges();
      const host = el(fixture);
      expect(host.querySelectorAll('.strct-ribbon__lead').length).toBe(0);
      // No header above means no rail to take over, so it draws one.
      expect(host.classList).toContain('strct-ribbon--own-rule');
    });

    it('is a named group, and never a live region', () => {
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.detectChanges();
      const host = el(fixture);
      expect(host.getAttribute('role')).toBe('group');
      expect(host.getAttribute('aria-label')).toBe('System state');
      // A role="status" here would fire on every tick of a relative timestamp,
      // and double up with the live indicator projected into it.
      expect(host.getAttribute('aria-live')).toBeNull();

      fixture.componentRef.setInput('label', 'Bağlantı durumu');
      fixture.detectChanges();
      expect(host.getAttribute('aria-label')).toBe('Bağlantı durumu');
    });

    it('applies the tone class', () => {
      const fixture = TestBed.createComponent(StrctStateRibbon);
      for (const tone of ['accent', 'success', 'warning', 'critical'] as const) {
        fixture.componentRef.setInput('tone', tone);
        fixture.detectChanges();
        expect(el(fixture).classList).toContain(`strct-ribbon--${tone}`);
      }
    });

    it('shows the separator only when there is a state to separate', () => {
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.detectChanges();
      expect(el(fixture).querySelector('.strct-ribbon__sep')).toBeNull();
      expect(el(fixture).querySelector('.strct-ribbon__state')).toBeNull();

      fixture.componentRef.setInput('state', 'Not current');
      fixture.detectChanges();
      expect(el(fixture).querySelector('.strct-ribbon__state')!.textContent!.trim()).toBe(
        'Not current',
      );
      expect(el(fixture).querySelector('.strct-ribbon__sep')).toBeTruthy();
    });

    /**
     * The tones are translucent layers. A rule that *replaces* --bg-2 with one
     * composites it over whatever is behind the strip rather than over the
     * strip — the bug strct-alert's own spec pins down. The shape is what is
     * easy to "simplify" back, so the shape is what is read.
     */
    it('layers its tint over its surface rather than replacing it', () => {
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.detectChanges();
      const css = [...document.querySelectorAll('style')]
        .map((s) => s.textContent ?? '')
        .join('\n');
      const base = /\.strct-ribbon\s*\{[^}]*\}/.exec(css)?.[0] ?? '';
      expect(base).toContain('background-color: var(--bg-2)');
      expect(base).toContain('background-image: linear-gradient(');

      for (const tone of ['warning', 'critical']) {
        const rule = new RegExp(`\\.strct-ribbon--${tone}\\s*\\{[^}]*\\}`).exec(css)?.[0] ?? '';
        expect(rule).toContain('--strct-ribbon-tint');
        expect(rule).not.toMatch(new RegExp(`background:\\s*var\\(--${tone}`));
      }
    });
  });

  describe('inside a shell', () => {
    @Component({
      imports: [StrctShell, StrctHeader, StrctStateRibbon, StrctStateRibbonActions],
      template: `
        <strct-shell>
          <strct-header accent="var(--acc)">App</strct-header>
          <strct-state-ribbon [tone]="tone()" state="Not current" [align]="align()">
            Appliance not answering since 03:56 PM
            <button type="button" strctRibbonActions class="read">Read now</button>
          </strct-state-ribbon>
          <main style="flex-grow: 1">body</main>
        </strct-shell>
      `,
    })
    class Host {
      tone = signal<'critical' | 'warning' | 'neutral'>('critical');
      align = signal<'content' | 'full'>('content');
    }

    it('draws one spacer per fixed column the frame reports, at its width', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const shell = fixture.debugElement
        .query((d) => d.nativeElement?.tagName?.toLowerCase() === 'strct-shell')
        .injector.get(StrctShellService);

      shell.leadColumns.set([70, 324]);
      fixture.detectChanges();

      const spacers = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
          '.strct-ribbon__lead',
        ),
      ];
      expect(spacers.map((s) => s.style.width)).toEqual(['70px', '324px']);
      // They are the layout showing through, not content.
      expect(spacers.every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true);
    });

    it('follows the frame when a sidebar resizes or collapses', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const shell = fixture.debugElement
        .query((d) => d.nativeElement?.tagName?.toLowerCase() === 'strct-shell')
        .injector.get(StrctShellService);
      const widths = () =>
        [
          ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
            '.strct-ribbon__lead',
          ),
        ].map((s) => s.style.width);

      shell.leadColumns.set([70, 324]);
      fixture.detectChanges();
      expect(widths()).toEqual(['70px', '324px']);

      shell.leadColumns.set([70, 240]);
      fixture.detectChanges();
      expect(widths()).toEqual(['70px', '240px']);

      // On a phone the drawer leaves the flow entirely.
      shell.leadColumns.set([]);
      fixture.detectChanges();
      expect(widths()).toEqual([]);
    });

    it('ignores the columns when aligned full', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const shell = fixture.debugElement
        .query((d) => d.nativeElement?.tagName?.toLowerCase() === 'strct-shell')
        .injector.get(StrctShellService);
      shell.leadColumns.set([70, 324]);
      fixture.componentInstance.align.set('full');
      fixture.detectChanges();
      expect(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.strct-ribbon__lead').length,
      ).toBe(0);
    });

    it('hands its tone to the header rail instead of drawing a second one', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      const ribbon = host.querySelector('strct-state-ribbon')!;
      const header = host.querySelector('strct-header') as HTMLElement;

      // The rail exists and is the critical tone, not the product accent.
      expect(header.classList).toContain('strct-header--accent');
      expect(header.style.getPropertyValue('--strct-header-accent')).toBe('var(--critical)');
      // And the ribbon adds no rule of its own.
      expect(ribbon.classList).not.toContain('strct-ribbon--own-rule');

      fixture.componentInstance.tone.set('warning');
      fixture.detectChanges();
      expect(header.style.getPropertyValue('--strct-header-accent')).toBe('var(--warning)');
    });

    it('gives the rail back when the tone is neutral', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.componentInstance.tone.set('neutral');
      fixture.detectChanges();
      const header = (fixture.nativeElement as HTMLElement).querySelector(
        'strct-header',
      ) as HTMLElement;
      // Back to the product accent the app asked for.
      expect(header.style.getPropertyValue('--strct-header-accent')).toBe('var(--acc)');
    });

    it('puts the ribbon in its own grid row, not inside the body', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const shellEl = (fixture.nativeElement as HTMLElement).querySelector('strct-shell')!;
      const ribbon = shellEl.querySelector('strct-state-ribbon')!;
      // A direct child of the shell: projected into the catch-all slot it
      // would have landed in .strct-shell__main and become a flex column
      // beside the sidebar.
      expect(ribbon.parentElement).toBe(shellEl);
      expect(shellEl.querySelector('.strct-shell__main strct-state-ribbon')).toBeNull();
    });

    it('projects actions at the end', () => {
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      const actions = (fixture.nativeElement as HTMLElement).querySelector(
        '.strct-ribbon__actions',
      )!;
      expect(actions.querySelector('.read')).toBeTruthy();
      expect(
        (fixture.nativeElement as HTMLElement)
          .querySelector('.strct-ribbon__detail')!
          .textContent!.trim(),
      ).toBe('Appliance not answering since 03:56 PM');
    });
  });

  describe('announcements', () => {
    it('announces a change of state once, politely', () => {
      const announcer = TestBed.inject(StrctAnnouncer);
      const spy = vi.spyOn(announcer, 'announce');

      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.componentRef.setInput('tone', 'critical');
      fixture.componentRef.setInput('state', 'Not current');
      fixture.detectChanges();
      expect(spy).toHaveBeenCalledWith('Not current', 'polite');
      expect(spy).toHaveBeenCalledTimes(1);

      // A re-render that changes nothing says nothing: the detail beside it
      // carries a relative time that ticks.
      fixture.detectChanges();
      expect(spy).toHaveBeenCalledTimes(1);

      fixture.componentRef.setInput('state', 'Reconnected');
      fixture.detectChanges();
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenLastCalledWith('Reconnected', 'polite');
    });

    it('announces when only the tone worsens', () => {
      const announcer = TestBed.inject(StrctAnnouncer);
      const spy = vi.spyOn(announcer, 'announce');
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.componentRef.setInput('tone', 'warning');
      fixture.componentRef.setInput('state', 'Degraded');
      fixture.detectChanges();
      fixture.componentRef.setInput('tone', 'critical');
      fixture.detectChanges();
      expect(spy).toHaveBeenCalledTimes(2);
    });

    it('stays silent when told to', () => {
      const announcer = TestBed.inject(StrctAnnouncer);
      const spy = vi.spyOn(announcer, 'announce');
      const fixture = TestBed.createComponent(StrctStateRibbon);
      fixture.componentRef.setInput('announce', false);
      fixture.componentRef.setInput('state', 'Not current');
      fixture.detectChanges();
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
