import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StrctCode, StrctFile, StrctPagination, provideStrctLabels } from 'strct';

/**
 * Three panels, one component tree each, so the precedence is visible rather
 * than described: the same `<strct-file>` and `<strct-pagination>` render in
 * English, then under a provider, then with one binding overriding it.
 *
 * The provider is given on the wrapper, not on the demo, which is the point —
 * it reaches every strct component below it in the tree without any of them
 * being told about it.
 */
@Component({
  selector: 'app-labels-demo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StrctFile, StrctPagination],
  template: `
    <strct-file />
    <strct-pagination [total]="96" [pageSize]="12" [(page)]="page" />
  `,
  styles: [
    `
      :host {
        display: grid;
        gap: 14px;
      }
    `,
  ],
})
export class LabelsDemo {
  readonly page = signal(2);
}

/**
 * One provider, used by both panels below, so the only difference between
 * "Provided" and "Bound" is the two attributes — not a shorter provider.
 */
const TURKISH = provideStrctLabels({
  file: {
    dropLabel: 'Dosyaları buraya sürükleyin',
    orLabel: 'veya',
    browseLabel: 'gözatın',
    removeLabel: 'Kaldır',
  },
  pagination: {
    pageLabel: 'Sayfa',
    prevLabel: 'Önceki sayfa',
    nextLabel: 'Sonraki sayfa',
    regionLabel: 'Sayfalama',
  },
});

@Component({
  selector: 'app-labels-turkish',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LabelsDemo],
  providers: [TURKISH],
  template: `<app-labels-demo />`,
})
export class LabelsTurkish {}

@Component({
  selector: 'app-labels-bound',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StrctFile, StrctPagination],
  providers: [TURKISH],
  template: `
    <strct-file browseLabel="dosya seçin" />
    <strct-pagination [total]="96" [pageSize]="12" [(page)]="page" pageLabel="Liste" />
  `,
  styles: [
    `
      :host {
        display: grid;
        gap: 14px;
      }
    `,
  ],
})
export class LabelsBound {
  readonly page = signal(2);
}

/**
 * Every string the library renders was already an `@Input()`, so one screen
 * could always restate it. What an app could not do was state it once.
 */
@Component({
  selector: 'app-labels-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LabelsDemo, LabelsTurkish, LabelsBound, StrctCode],
  template: `
    <h1 class="lb__title">Labels</h1>
    <p class="lb__lead">
      Every string the library renders is an <code>&#64;Input()</code>, so one screen could always
      restate it. What an app could not do was state it <em>once</em>: a Turkish application had to
      repeat <code>prevLabel</code>, <code>nextLabel</code>, <code>regionLabel</code> and
      <code>pageLabel</code> on every <code>&lt;strct-pagination&gt;</code> it rendered.
      <code>provideStrctLabels()</code> covers 240 keys across 72 components — and
      <code>StrctLabels</code> is the whole list, each key documented with the English it replaces.
    </p>

    <section class="lb__rules">
      <article class="lb__rule">
        <h2 class="lb__h">No provider</h2>
        <p class="lb__note">The component’s own English stands.</p>
        <div class="lb__demo"><app-labels-demo /></div>
      </article>

      <article class="lb__rule">
        <h2 class="lb__h">Provided</h2>
        <p class="lb__note">
          One <code>providers:</code> entry on an ancestor — neither component was told about it.
        </p>
        <div class="lb__demo"><app-labels-turkish /></div>
      </article>

      <article class="lb__rule">
        <h2 class="lb__h">Bound</h2>
        <p class="lb__note">
          The same provider as the middle panel, plus two attributes — which still have the last
          word: <code>browseLabel</code> and <code>pageLabel</code>.
        </p>
        <div class="lb__demo"><app-labels-bound /></div>
      </article>
    </section>

    <strct-code class="lb__code" [code]="code" language="ts" title="app.config.ts" copyable />

    <p class="lb__foot">
      Keys are optional at every level, so an app translates what it ships and leaves the rest in
      English. Five components take their text as one <code>labels</code> object instead of key by
      key — <code>strct-datagrid</code>, <code>strct-alert-bar</code>, <code>strct-steps</code>,
      <code>strct-window</code> and <code>strct-live-indicator</code> — and for those the provided
      group sits between the built-in defaults and the instance’s own, so the three rules above hold
      there too. <code>scripts/labels.mjs</code> asserts that every text input reads through the
      token and that no key is unused or missing: 327 problems on 8.0.0, none now.
    </p>
  `,
  styles: [
    `
      .lb__title {
        font-size: var(--text-2xl);
        margin: 0 0 8px;
      }
      .lb__lead {
        max-width: 68ch;
        color: var(--t2);
        margin: 0 0 28px;
      }
      .lb__rules {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
        margin-bottom: 28px;
      }
      .lb__rule {
        border: 1px solid var(--bd);
        border-radius: var(--radius-md);
        background: var(--bg-1);
        padding: 14px;
        display: grid;
        align-content: start;
        gap: 8px;
      }
      .lb__h {
        font-size: var(--text-lg);
        text-transform: uppercase;
        letter-spacing: 0.4px;
        margin: 0;
      }
      .lb__note {
        color: var(--t2);
        font-size: var(--text-sm);
        margin: 0;
        min-height: 3em;
      }
      .lb__demo {
        border-top: 1px solid var(--bd);
        padding-top: 12px;
      }
      .lb__code {
        display: block;
        margin-bottom: 24px;
      }
      .lb__foot {
        max-width: 68ch;
        color: var(--t2);
        margin: 0;
      }
    `,
  ],
})
export class LabelsPage {
  readonly code = `providers: [
  provideStrctLabels({
    pagination: { prevLabel: 'Önceki sayfa', nextLabel: 'Sonraki sayfa' },
    file: { dropLabel: 'Dosyaları buraya sürükleyin', orLabel: 'veya' },
  }),
]`;
}
