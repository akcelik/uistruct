import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  inject,
  input,
  model,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctIcon } from '../icon/icon';
import { StrctStatus } from '../status';

/**
 * Surface container. Compose with the header / block / footer pieces:
 *
 *   <strct-card status="warning" collapsible [(collapsed)]="hidden">
 *     <strct-card-header icon="host">Host hv-02</strct-card-header>
 *     <strct-card-block>…</strct-card-block>
 *     <strct-card-footer><button strct-button>OK</button></strct-card-footer>
 *   </strct-card>
 *
 * Rich options (all opt-in; defaults preserve the plain card):
 * - `status` — tone rail on the leading edge (same language as alert / hero).
 * - `interactive` — hover lift + accent border for clickable cards.
 * - `selected` — accent ring for picker layouts.
 * - `dense` — tighter paddings for dashboards.
 * - `loading` — indeterminate top bar + `aria-busy` (reduced-motion safe).
 * - `collapsible` + two-way `collapsed` — the header gains a chevron toggle;
 *   block and footer hide while collapsed.
 */
@Component({
  selector: 'strct-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content />`,
  host: {
    class: 'strct-card',
    '[class.strct-card--accent]': "status() === 'accent'",
    '[class.strct-card--success]': "status() === 'success'",
    '[class.strct-card--warning]': "status() === 'warning'",
    '[class.strct-card--critical]': "status() === 'critical'",
    '[class.strct-card--interactive]': 'interactive()',
    '[class.strct-card--selected]': 'selected()',
    '[class.strct-card--dense]': 'dense()',
    '[class.strct-card--loading]': 'loading()',
    '[class.strct-card--fill]': 'fill()',
    '[class.strct-card--collapsed]': 'collapsible() && collapsed()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
  styles: [
    `
      /* A card groups by tone, not by a second fence (FR-67-08). The header's
         rule and the footer's rule are gone; the footer's --bg-2 fill does the
         separating now that 7.0's ramp makes a fill visible on its own. A
         composed card drew eight border edges before its contents and draws
         four. */
      .strct-card {
        position: relative;
        display: block;
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-lg);
        box-shadow: var(--sh);
        overflow: hidden;
      }

      /* FR-49-09 — in a grid row the cards already stretch, but each footer
         sits straight under its own body, so a row of "Open …" buttons lands
         at four different heights. fill makes the card a column: the block
         takes the slack and the footer is pinned to the bottom edge. */
      .strct-card--fill {
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .strct-card--fill .strct-card__block {
        flex: 1;
      }
      .strct-card--fill .strct-card__footer {
        margin-block-start: auto;
      }

      /* Tone rail on the leading edge — same language as alert / hero: a
         straight bar inside the edge, clear of both corners. It was a 3px
         border until 8.10, which bent round the card's 10px corners. ::before
         is the loading bar's, so the rail is ::after. */
      .strct-card--accent::after,
      .strct-card--success::after,
      .strct-card--warning::after,
      .strct-card--critical::after {
        content: '';
        position: absolute;
        inset-block: min(calc(var(--radius-lg) + 2px), 25%);
        inset-inline-start: 0;
        border-inline-start: 3px solid var(--acc);
        border-start-end-radius: var(--radius-xs);
        border-end-end-radius: var(--radius-xs);
        pointer-events: none;
      }
      .strct-card--success::after {
        border-inline-start-color: var(--success);
      }
      /* Severity rides on surface and weight, not hue alone — the same
         language the alert took in 7.0 (FR-67-06). A card is a much bigger
         object than a banner, so the tone is the header's rather than the
         whole card's: a flooded 400px card shouts, and the point is that the
         worst thing on a screen is the first thing seen, not the loudest
         thing in the room. accent and success keep the plain 3px rail; they
         are not severities. */
      .strct-card--warning::after {
        border-inline-start: 4px solid var(--warning);
      }
      .strct-card--warning > strct-card-header {
        background: var(--warning-bg);
      }
      .strct-card--critical::after {
        border-inline-start: 5px solid var(--critical);
      }
      .strct-card--critical > strct-card-header {
        background: var(--critical-bg);
      }
      /* The header is already set in 600, so the weight step has to come from
         the body — which is where the alert puts it too. A critical card then
         reads heavier than a warning one with the hue taken out. */
      .strct-card--critical .strct-card__block {
        font-weight: 500;
      }

      /* Clickable affordance (style-only — wrap in <a>/<button> or handle click). */
      .strct-card--interactive {
        cursor: pointer;
        transition:
          border-color 0.14s ease,
          transform 0.14s ease,
          box-shadow 0.14s ease;
      }
      .strct-card--interactive:hover {
        border-color: var(--acc50);
        transform: translateY(-1px);
        box-shadow: var(--shh);
      }
      .strct-card--interactive:focus-within {
        border-color: var(--acc);
      }

      .strct-card--selected {
        border-color: var(--acc);
        box-shadow:
          0 0 0 1px var(--acc),
          var(--sh);
      }

      /* Density: the pieces read these vars (fallbacks keep standalone use intact). */
      .strct-card--dense {
        --strct-card-px: var(--space-3);
        --strct-card-py: var(--space-2);
        --strct-card-pb: var(--space-3);
      }

      /* Loading: indeterminate accent bar along the top. */
      .strct-card--loading::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        height: 2px;
        width: 40%;
        background: var(--acc);
        animation: strct-card-load 1.1s ease-in-out infinite;
        z-index: var(--z-base);
      }
      .strct-card--loading > strct-card-block,
      .strct-card--loading > strct-card-footer {
        opacity: 0.55;
        pointer-events: none;
      }
      @keyframes strct-card-load {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(280%);
        }
      }

      /* Collapsed: only the header stays. */
      .strct-card--collapsed > strct-card-block,
      .strct-card--collapsed > strct-card-footer {
        display: none;
      }
      .strct-card--collapsed > strct-card-header {
        border-bottom: 0;
      }

      @media (prefers-reduced-motion: reduce) {
        .strct-card--interactive {
          transition: none;
        }
        .strct-card--interactive:hover {
          transform: none;
        }
        .strct-card--loading::before {
          animation: none;
          width: 100%;
          opacity: 0.4;
        }
      }
    `,
  ],
})
export class StrctCard {
  /** Tone rail on the leading edge. */
  readonly status = input<StrctStatus>('neutral');
  /** Hover lift + accent border for clickable cards (style-only affordance). */
  readonly interactive = input(false, { transform: booleanAttribute });
  /** Accent ring — for picker / multi-select card layouts. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** Tighter paddings for dense dashboards. */
  readonly dense = input(false, { transform: booleanAttribute });
  /**
   * Fill the height the layout gives the card (a stretched grid cell) as a
   * column: the block takes the slack and the footer sits on the bottom edge,
   * so a row of cards has its actions on one line.
   */
  readonly fill = input(false, { transform: booleanAttribute });
  /** Indeterminate top bar + aria-busy; body/footer dim and ignore input. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Allow collapsing to just the header (a chevron appears in the header). */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /**
   * Opt-in: a click anywhere on `strct-card-header` toggles the card, which
   * is where an operator clicks — the title, not the chevron. A click on an
   * interactive descendant (a button, a link, a form control) keeps its own,
   * and so does the chevron, which would otherwise toggle twice and leave the
   * card closed while the consumer's state said open. The chevron stays the
   * keyboard control: a header is not a button.
   */
  readonly headerToggles = input(false, { transform: booleanAttribute });
  /** Collapsed state (two-way; only meaningful with `collapsible`). */
  readonly collapsed = model(false);

  toggle(): void {
    this.collapsed.update((v) => !v);
  }
}

/** Header section of a {@link StrctCard}. */
@Component({
  selector: 'strct-card-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon],
  template: `
    <span class="strct-card__hmain">
      <!-- Declared before the catch-all so the selector wins; CSS order keeps
           it first. A drag grip leads the title this way. -->
      <ng-content select="[strctCardHeaderLeading]" />
      @if (icon()) {
        <strct-icon class="strct-card__hicon" [name]="icon()" [size]="16" />
      }
      @if (heading()) {
        <!-- A card title belongs in the page outline when the consumer says
             where: level renders the real heading element, and the default
             stays a span so no app grows headings it did not ask for. -->
        @switch (level()) {
          @case (2) {
            <h2 class="strct-card__htitle">{{ heading() }}</h2>
          }
          @case (3) {
            <h3 class="strct-card__htitle">{{ heading() }}</h3>
          }
          @case (4) {
            <h4 class="strct-card__htitle">{{ heading() }}</h4>
          }
          @case (5) {
            <h5 class="strct-card__htitle">{{ heading() }}</h5>
          }
          @case (6) {
            <h6 class="strct-card__htitle">{{ heading() }}</h6>
          }
          @default {
            <span class="strct-card__htitle">{{ heading() }}</span>
          }
        }
      }
      <ng-content select="[strctCardHeaderMeta]" />
      <!-- Default slot: with no heading this renders exactly as before. -->
      <ng-content />
    </span>
    <span class="strct-card__hend">
      <ng-content select="[strctCardHeaderNote]" />
      <ng-content select="[strctCardHeaderActions]" />
    </span>
    @if (card?.collapsible()) {
      <button
        type="button"
        class="strct-card__collapse"
        [attr.aria-expanded]="!card!.collapsed()"
        [attr.aria-label]="card!.collapsed() ? expandLabel() : collapseLabel()"
        (click)="card!.toggle()"
      >
        <strct-icon
          name="chevronDown"
          [size]="14"
          [class.strct-card__chev--collapsed]="card!.collapsed()"
        />
      </button>
    }
  `,
  host: {
    class: 'strct-card__header',
    '[class.strct-card__header--overline]': "appearance() === 'overline'",
    '[class.strct-card__header--wrap]': 'wrap()',
    '[class.strct-card__header--toggles]': 'togglesOnClick()',
    '(click)': 'onHeaderClick($event)',
  },
  styles: [
    `
      .strct-card__header--toggles {
        cursor: pointer;
      }
      .strct-card__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-2);
        padding: var(--strct-card-py, var(--space-3)) var(--strct-card-px, var(--space-4));
        font-size: var(--text-md);
        font-weight: 600;
        color: var(--t1);
      }
      .strct-card__hmain {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
        /* The title is one step above the body it heads (8.10). At --text-md
           it was the size of the text under it, and only its weight said it
           was a title. Set here and not on the heading element, because a
           title is as often projected as passed in: both inherit it. What
           sits beside the title keeps the size it had. */
        font-size: var(--text-lg);
      }
      .strct-card__hmain > [strctCardHeaderMeta],
      .strct-card__header--overline .strct-card__hmain {
        font-size: var(--text-md);
      }
      .strct-card__hend {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
      }
      .strct-card__hend:empty {
        display: none;
      }
      .strct-card__htitle {
        min-width: 0;
        margin: 0;
        font: inherit;
        color: inherit;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* Beside a badge, "Host Update Manager" read "Host Update M…" in a 270px
         card. wrap gives the title its lines back; the header grows with it. */
      .strct-card__header--wrap {
        align-items: flex-start;
      }
      .strct-card__header--wrap .strct-card__htitle {
        overflow: visible;
        text-overflow: clip;
        white-space: normal;
      }
      .strct-card__header--wrap .strct-card__hmain {
        flex-wrap: wrap;
      }
      .strct-card__header--overline .strct-card__htitle {
        font-size: var(--text-xs);
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--t2);
      }
      [strctCardHeaderNote] {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 400;
        font-size: var(--text-sm);
        color: var(--t3);
      }
      .strct-card__hicon {
        color: var(--t2);
        flex-shrink: 0;
      }
      .strct-card__collapse {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin: -4px;
        margin-inline-start: 0;
        padding: 0;
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--t3);
        cursor: pointer;
        flex-shrink: 0;
      }
      .strct-card__collapse:hover {
        color: var(--t1);
        background: var(--bg-3);
      }
      .strct-card__collapse:focus-visible {
        outline: none;
        box-shadow: 0 0 0 2px var(--acc50);
      }
      .strct-card__collapse strct-icon {
        transition: transform 0.15s ease;
      }
      .strct-card__chev--collapsed {
        transform: rotate(-90deg);
      }
      @media (prefers-reduced-motion: reduce) {
        .strct-card__collapse strct-icon {
          transition: none;
        }
      }
    `,
  ],
})
export class StrctCardHeader {
  private readonly appText = strctLabels('cardHeader');

  /** Optional leading icon (StrctIcon set). */
  readonly icon = input('');
  /** Card title. Left empty, the default slot renders as before. */
  readonly heading = input('');
  /** `title` — as today; `overline` — uppercase, letter-spaced, quieter. */
  readonly appearance = input<'title' | 'overline'>('title');
  /**
   * Render `heading` as a real heading element at this level, so the card's
   * title joins the page outline. `null` (the default) keeps the span, which
   * is what a card inside an already-titled section wants.
   */
  readonly level = input<2 | 3 | 4 | 5 | 6 | null>(null);
  /** Let a long heading wrap instead of ending in an ellipsis. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Accessible labels for the collapse toggle (localizable). */
  readonly collapseLabel = input(this.appText.collapseLabel ?? 'Collapse');
  readonly expandLabel = input(this.appText.expandLabel ?? 'Expand');

  protected readonly card = inject(StrctCard, { optional: true });

  /** Only a collapsible card that asked for it toggles from its header. */
  protected togglesOnClick(): boolean {
    return !!this.card?.collapsible() && !!this.card?.headerToggles();
  }

  /**
   * Anything with a click of its own keeps it — including our own chevron,
   * whose click would otherwise bubble here and toggle a second time, leaving
   * the card closed while the consumer's state said open.
   */
  protected onHeaderClick(event: MouseEvent): void {
    if (!this.togglesOnClick()) return;
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [contenteditable]',
      )
    ) {
      return;
    }
    // Selecting the heading's text is not a click on the header.
    if (typeof getSelection === 'function' && getSelection()?.toString()) return;
    this.card?.toggle();
  }
}

/** Leads the card's heading — a drag grip, a status dot, an avatar. */
@Directive({ selector: '[strctCardHeaderLeading]' })
export class StrctCardHeaderLeading {}

/** Follows the card's heading on its line — a badge, a count. */
@Directive({ selector: '[strctCardHeaderMeta]' })
export class StrctCardHeaderMeta {}

/** Quiet text at the end of the header row, before the actions; ellipsised. */
@Directive({ selector: '[strctCardHeaderNote]' })
export class StrctCardHeaderNote {}

/** Buttons at the end of the header row. */
@Directive({ selector: '[strctCardHeaderActions]' })
export class StrctCardHeaderActions {}

/** Body section of a {@link StrctCard}. */
@Component({
  selector: 'strct-card-block',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content />`,
  host: { class: 'strct-card__block' },
  styles: [
    `
      .strct-card__block {
        display: block;
        padding: var(--strct-card-pb, var(--space-4)) var(--strct-card-px, var(--space-4));
        color: var(--t2);
        font-size: var(--text-md);
      }
    `,
  ],
})
export class StrctCardBlock {}

/** Footer section of a {@link StrctCard}. */
@Component({
  selector: 'strct-card-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<ng-content />`,
  host: { class: 'strct-card__footer' },
  styles: [
    `
      .strct-card__footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--space-2);
        padding: var(--strct-card-py, var(--space-3)) var(--strct-card-px, var(--space-4));
        background: var(--bg-2);
      }
    `,
  ],
})
export class StrctCardFooter {}
