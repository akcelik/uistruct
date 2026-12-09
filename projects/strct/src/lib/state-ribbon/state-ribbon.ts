import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctStatus } from '../status';
import { StrctStatusDot } from '../status-dot/status-dot';
import { StrctAnnouncer } from '../a11y/announcer';
import { StrctShellService } from '../layout/layout';
import { strctCheckHostDisplay } from '../util/host-check';

/** Controls at the ribbon's end — a live indicator, a "Read now" button. */
@Directive({ selector: '[strctRibbonActions]' })
export class StrctStateRibbonActions {}

/** Where the ribbon's words start. */
export type StrctStateRibbonAlign = 'content' | 'full';

const TONE_VAR: Record<StrctStatus, string | null> = {
  neutral: null,
  accent: 'var(--acc)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  critical: 'var(--critical)',
};

/**
 * A condition the whole frame is in, carried on one full-bleed strip between
 * the header and the body.
 *
 *   <strct-shell>
 *     <strct-header accent="var(--acc)">…</strct-header>
 *     <strct-state-ribbon tone="critical" state="Not current" pulse>
 *       Appliance not answering since 03:56 PM · 4 min
 *       <ng-container strctRibbonActions>
 *         <strct-live-indicator state="reconnecting" />
 *         <button type="button" strct-button size="sm">Read now</button>
 *       </ng-container>
 *     </strct-state-ribbon>
 *     <strct-vertical-nav>…</strct-vertical-nav>
 *     <main>…</main>
 *   </strct-shell>
 *
 * **It is not an alert, and that is the whole point.** An alert is event
 * vocabulary — assertive, tinted at 12%, an exclamation in a circle: *something
 * just happened, act on it*. A frame-level condition is the opposite: it
 * persists, it is usually already being retried, and there is nothing for the
 * reader to do. Dressed as an alert it reads as an emergency with no exit, and
 * within a minute it stops being read at all. So this says its piece at
 * chrome volume and stays legible the whole time it is true.
 *
 * **It is built on the frame rather than laid across it.** Three things do
 * that, and each is the difference between a strip that belongs and one that
 * looks pasted on:
 *
 * - It is full bleed. The frame is not inset, so neither is this.
 * - It draws no rule of its own. The header already paints a line under
 *   itself; the ribbon hands its tone up through {@link StrctShellService}
 *   and that one line turns. A ribbon with its own 3px edge would put two
 *   rules in two colours 1px apart.
 * - Its dividers sit on the body's own column edges, because the shell
 *   measures them and the ribbon draws on what it is given. Nobody types a
 *   sidebar width twice, so nothing can drift when one resizes, collapses
 *   into a drawer, or is swapped out.
 *
 * Set `--strct-ribbon-gutter` to the content column's own inline padding and
 * the ribbon's words land directly under the page title.
 *
 * Used outside a `strct-shell` it still works: there are no columns to line
 * up with, so it is one plain full-width strip and draws its own rule.
 *
 * **It is deliberately not a live region.** `role="status"` here would fire on
 * every tick of a relative timestamp, and the live indicator projected into it
 * is already its own `role="status"` — nesting the two announces twice. It is
 * a named `group`, and a real change of tone or state is announced once,
 * politely, through {@link StrctAnnouncer}.
 */
@Component({
  selector: 'strct-state-ribbon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctStatusDot],
  template: `
    <!-- One spacer per fixed region of the body, so the frame's own column
         edges continue through the strip. aria-hidden: they are the layout
         showing through, not content. -->
    @for (width of lead(); track $index) {
      <span class="strct-ribbon__lead" [style.width.px]="width" aria-hidden="true"></span>
    }
    <div class="strct-ribbon__body">
      <strct-status-dot [status]="tone()" size="sm" [pulse]="pulse()" />
      @if (state()) {
        <span class="strct-ribbon__state">{{ state() }}</span>
        <span class="strct-ribbon__sep" aria-hidden="true"></span>
      }
      <span class="strct-ribbon__detail"><ng-content /></span>
      <span class="strct-ribbon__actions">
        <ng-content select="[strctRibbonActions]" />
      </span>
    </div>
  `,
  host: {
    class: 'strct-ribbon',
    '[class.strct-ribbon--accent]': "tone() === 'accent'",
    '[class.strct-ribbon--success]': "tone() === 'success'",
    '[class.strct-ribbon--warning]': "tone() === 'warning'",
    '[class.strct-ribbon--critical]': "tone() === 'critical'",
    '[class.strct-ribbon--own-rule]': 'ownRule()',
    role: 'group',
    '[attr.aria-label]': 'label()',
  },
  styles: [
    `
      .strct-ribbon {
        display: flex;
        align-items: stretch;
        min-height: var(--strct-ribbon-h, 32px);
        /* The tint is a LAYER over the surface, never a replacement for it:
           these are translucent tones, so a rule that sets --bg-2 aside
           composites them over whatever is behind the strip instead of over
           the strip (the same shape strct-alert's spec pins down). */
        background-color: var(--bg-2);
        background-image: linear-gradient(
          var(--strct-ribbon-tint, transparent),
          var(--strct-ribbon-tint, transparent)
        );
        border-bottom: 1px solid var(--b2);
        color: var(--t1);
        font-size: var(--text-sm);
      }
      /* Chrome volume, not alert volume: 7% where strct-alert uses 12%. This
         one is on screen for as long as the condition lasts. */
      .strct-ribbon--accent {
        --strct-ribbon-tint: color-mix(in srgb, var(--acc) 7%, transparent);
      }
      .strct-ribbon--success {
        --strct-ribbon-tint: color-mix(in srgb, var(--success) 7%, transparent);
      }
      .strct-ribbon--warning {
        --strct-ribbon-tint: color-mix(in srgb, var(--warning) 7%, transparent);
      }
      .strct-ribbon--critical {
        --strct-ribbon-tint: color-mix(in srgb, var(--critical) 7%, transparent);
      }
      /* Only when there is no header above to hand the tone to. */
      .strct-ribbon--own-rule {
        border-top: 3px solid var(--strct-ribbon-rule, var(--b3));
      }
      .strct-ribbon__lead {
        flex: none;
        /* --b2, the same token the sidebar's own edge uses, so the two read as
           one line running down the page. */
        border-inline-end: 1px solid var(--b2);
      }
      .strct-ribbon__body {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--space-2);
        /* The gutter is the app's to state: "starts on the content column" is
           only half of looking built in — the words want to land under the
           page title, and only the app knows what padding its content has.
           Set --strct-ribbon-gutter to that and they line up exactly. */
        padding: var(--space-1) var(--strct-ribbon-gutter, var(--space-3));
      }
      .strct-ribbon__state {
        font-weight: 600;
        color: var(--t1);
        white-space: nowrap;
      }
      .strct-ribbon__sep {
        width: 1px;
        height: 12px;
        flex: none;
        background: var(--b3);
      }
      .strct-ribbon__detail {
        min-width: 0;
        color: var(--t2);
      }
      .strct-ribbon__actions {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        /* Pushed to the end, and it keeps its place when the detail wraps. */
        margin-inline-start: auto;
      }
      .strct-ribbon__actions:empty {
        display: none;
      }
    `,
  ],
})
export class StrctStateRibbon {
  private readonly appText = strctLabels('stateRibbon');

  private readonly shell = inject(StrctShellService, { optional: true });
  private readonly announcer = inject(StrctAnnouncer);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The condition's tone. Drives the tint, the dot and the frame's rail. */
  readonly tone = input<StrctStatus>('neutral');
  /**
   * The short headline — "Not current", "Read-only", "Maintenance". Kept to a
   * couple of words: it is the part read at arm's length, and it is what a
   * screen reader is given when the state changes.
   */
  readonly state = input('');
  /** Marks the dot as live, for a condition that is still being retried. */
  readonly pulse = input(false, { transform: booleanAttribute });
  /**
   * `content` (the default) starts the words on the body's content column, in
   * line with the page title under it. `full` starts them at the window edge,
   * for a frame with no sidebar or a condition that is about the whole window.
   */
  readonly align = input<StrctStateRibbonAlign>('content');
  /** The group's accessible name (localisable). */
  readonly label = input(this.appText.label ?? 'System state');
  /** Announce a change of state or tone politely. */
  readonly announce = input(true, { transform: booleanAttribute });

  /** The frame's fixed columns, or none when aligned full or used standalone. */
  protected readonly lead = computed(() =>
    this.align() === 'content' ? (this.shell?.leadColumns() ?? []) : [],
  );

  /** Without a header there is no rail to take over, so the ribbon draws one. */
  protected readonly ownRule = computed(() => !this.shell?.headerPresent());

  private announced: string | null = null;

  constructor() {
    // Hand the tone up to the frame's existing rail, and give it back on the
    // way out so the product accent returns the moment the ribbon goes.
    effect(() => {
      const tone = TONE_VAR[this.tone()];
      this.shell?.railTone.set(tone);
    });
    inject(DestroyRef).onDestroy(() => this.shell?.railTone.set(null));

    effect(() => {
      const message = this.state().trim();
      const key = `${this.tone()}|${message}`;
      if (!this.announce() || !message || key === this.announced) return;
      this.announced = key;
      untracked(() => this.announcer.announce(message, 'polite'));
    });

    afterNextRender(() =>
      strctCheckHostDisplay(this.hostEl.nativeElement, 'strct-state-ribbon', 'flex'),
    );
  }
}
