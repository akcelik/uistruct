import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctAnnouncer } from '../a11y/announcer';
import { StrctIcon } from '../icon/icon';
import { strctCheckHostDisplay } from '../util/host-check';
import { StrctAlert, StrctAlertActions, StrctAlertType } from './alert';

/** One alert in a bar. */
export interface StrctAlertBarItem {
  /**
   * Stable identity. With one, dismissing or adding an alert keeps the reader
   * on the alert they were reading; without one the bar falls back to the
   * object reference, then to the text.
   */
  id?: string | number;
  /** The message. */
  text: string;
  /** Severity. Defaults to `info`. */
  type?: StrctAlertType;
}

/** Localizable strings. Pass a `Partial` of this to `labels`. */
export interface StrctAlertBarLabels {
  region: string;
  ledger: string;
  prev: string;
  next: string;
  dismiss: string;
  position: (n: number, total: number) => string;
  severity: (name: string, count: number, total: number) => string;
  info: string;
  success: string;
  warning: string;
  critical: string;
}

export const STRCT_ALERT_BAR_LABELS: StrctAlertBarLabels = {
  region: 'Alerts',
  ledger: 'Jump to severity',
  prev: 'Previous alert',
  next: 'Next alert',
  dismiss: 'Dismiss',
  position: (n, total) => `Alert ${n} of ${total}`,
  severity: (name, count, total) => `${name}, ${count} of ${total}`,
  info: 'Info',
  success: 'Resolved',
  warning: 'Warning',
  critical: 'Critical',
};

/**
 * Severity order. `success` ranks below `info` because it is a resolution, not
 * a problem: a bar holding one success and one info is an informational bar.
 */
const RANK: Record<StrctAlertType, number> = { success: 0, info: 1, warning: 2, critical: 3 };

/** The ledger's reading order, worst first. */
const LEDGER_ORDER: readonly StrctAlertType[] = ['critical', 'warning', 'info', 'success'];

interface LedgerEntry {
  type: StrctAlertType;
  count: number;
  first: number;
  active: boolean;
  label: string;
}

function keyOf(item: StrctAlertBarItem): string {
  return item.id === undefined ? `t:${item.text}` : `i:${item.id}`;
}

function same(a: StrctAlertBarItem, b: StrctAlertBarItem): boolean {
  return a === b || keyOf(a) === keyOf(b);
}

/**
 * Several alerts in one bar, paged, instead of a stack of banners.
 *
 *     <strct-alert-bar [alerts]="alerts()" (dismissed)="drop($event)" />
 *
 * One alert is 37.5px tall. Five of them stacked at the stack's own 8px gap
 * stand 219.5px; the five on this library's own alert page, which use a 12px
 * gap and give one of them a button, stand 242px. The bar carrying the same
 * five stands 44px — 18.2 per cent of that stack, 198px back. Every one of
 * those figures is read out of Chrome by `scripts/alert-stack.mjs` rather
 * than computed from the CSS.
 *
 * The thing that makes one bar safe rather than a carousel that buries bad
 * news: **the rail, the tone and the leading icon always belong to the worst
 * alert present, whichever one is being read.** So a bar holding a critical
 * reads as critical at arm's length even while the reader is on an info note,
 * and the ledger beside it keeps the whole severity mix on screen. Nothing is
 * hidden; only the wording is paged.
 *
 * With exactly one alert the bar renders a plain `strct-alert` and no chrome:
 * paging controls for one item are noise, and this keeps the common case
 * identical to what it was before the bar existed.
 */
@Component({
  selector: 'strct-alert-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctAlert, StrctAlertActions, StrctIcon],
  template: `
    @if (one()) {
      <strct-alert
        [type]="one()!.type ?? 'info'"
        [closable]="closable()"
        [dismissLabel]="L().dismiss"
        (closed)="dismissAt(0)"
        >{{ one()!.text }}</strct-alert
      >
    } @else if (current()) {
      <!-- type is the WORST severity, not the current item's: the rail, the
           tone and the icon are the bar's standing claim about the page. The
           current item's own severity is the lit chip in the ledger. -->
      <strct-alert
        class="strct-alertbar__alert"
        [type]="worst()"
        [live]="false"
        [closable]="closable()"
        [dismissLabel]="L().dismiss"
        [attr.aria-label]="L().region"
        (closed)="dismissCurrent()"
      >
        <span class="strct-alertbar__msg">{{ current()!.text }}</span>

        <span strctAlertActions class="strct-alertbar__ctl">
          <span class="strct-alertbar__ledger" role="group" [attr.aria-label]="L().ledger">
            @for (s of ledger(); track s.type) {
              <button
                type="button"
                class="strct-alertbar__sev strct-alertbar__sev--{{ s.type }}"
                [class.strct-alertbar__sev--on]="s.active"
                [attr.aria-label]="s.label"
                [attr.aria-pressed]="s.active"
                (click)="jump(s.first)"
              >
                <strct-icon [name]="s.type" [size]="12" />
                <span>{{ s.count }}</span>
              </button>
            }
          </span>

          <span class="strct-alertbar__sep" aria-hidden="true"></span>

          <span class="strct-alertbar__nav">
            <button
              type="button"
              class="strct-alertbar__btn"
              [attr.aria-label]="L().prev"
              (click)="step(-1)"
            >
              <strct-icon name="chevronLeft" [size]="14" />
            </button>
            <span class="strct-alertbar__pos" [attr.aria-label]="positionLabel()">{{
              position()
            }}</span>
            <button
              type="button"
              class="strct-alertbar__btn"
              [attr.aria-label]="L().next"
              (click)="step(1)"
            >
              <strct-icon name="chevronRight" [size]="14" />
            </button>
          </span>
        </span>
      </strct-alert>
    }
  `,
  host: {
    class: 'strct-alertbar',
    '(keydown.arrowLeft)': 'onArrow($event, -1)',
    '(keydown.arrowRight)': 'onArrow($event, 1)',
  },
  styles: [
    `
      .strct-alertbar {
        display: block;
      }
      /* The bar is one line of controls, so the row centres instead of
         top-aligning the way a wrapping alert body does. */
      .strct-alertbar__alert .strct-alert__row {
        align-items: center;
      }
      /* Without min-width the message refuses to shrink and pushes the ledger
         off the end instead of truncating. */
      .strct-alertbar__alert .strct-alert__body {
        min-width: 0;
      }
      .strct-alertbar__msg {
        display: block;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 500;
      }
      .strct-alertbar__ctl {
        display: inline-flex;
        align-items: center;
        gap: var(--space-2);
      }
      .strct-alertbar__ledger {
        display: inline-flex;
        align-items: center;
        gap: var(--space-1);
      }
      .strct-alertbar__sev {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: var(--control-h-sm);
        padding: 0 7px;
        border: 1px solid var(--b2);
        border-radius: var(--radius-sm);
        background: var(--bg-3);
        color: var(--t1);
        font-family: var(--font);
        font-size: var(--text-sm);
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }
      .strct-alertbar__sev:hover {
        background: var(--bg-h);
      }
      /* Severity rides on the glyph's hue and, when this is the alert being
         read, on the chip's own edge — so the lit chip is not hue alone. */
      .strct-alertbar__sev--info strct-icon {
        color: var(--acc);
      }
      .strct-alertbar__sev--success strct-icon {
        color: var(--success);
      }
      .strct-alertbar__sev--warning strct-icon {
        color: var(--warning);
      }
      .strct-alertbar__sev--critical strct-icon {
        color: var(--critical);
      }
      .strct-alertbar__sev--on {
        background: var(--bg-a);
      }
      .strct-alertbar__sev--on.strct-alertbar__sev--info {
        border-color: var(--acc);
      }
      .strct-alertbar__sev--on.strct-alertbar__sev--success {
        border-color: var(--success);
      }
      .strct-alertbar__sev--on.strct-alertbar__sev--warning {
        border-color: var(--warning);
      }
      .strct-alertbar__sev--on.strct-alertbar__sev--critical {
        border-color: var(--critical);
      }
      .strct-alertbar__sep {
        width: 1px;
        height: 18px;
        background: var(--b2);
        flex: none;
      }
      .strct-alertbar__nav {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .strct-alertbar__btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: var(--control-h-sm);
        border: 0;
        border-radius: var(--radius-sm);
        background: transparent;
        color: var(--t2);
        cursor: pointer;
      }
      .strct-alertbar__btn:hover {
        background: var(--bg-3);
        color: var(--t1);
      }
      .strct-alertbar__pos {
        font-family: var(--font-data);
        font-size: var(--text-sm);
        color: var(--t2);
        min-width: 34px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      /* Narrow: the message keeps the line and the ledger drops to its own, so
         nothing is pushed off the end. */
      @media (max-width: 560px) {
        .strct-alertbar__alert .strct-alert__row {
          flex-wrap: wrap;
        }
        .strct-alertbar__ctl {
          order: 3;
          width: 100%;
          justify-content: flex-end;
        }
      }
    `,
  ],
})
export class StrctAlertBar {
  private readonly appText = strctLabels('alertBar');

  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly announcer = inject(StrctAnnouncer);

  constructor() {
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && ngDevMode) {
        strctCheckHostDisplay(this.hostEl.nativeElement, 'strct-alert-bar', 'block');
      }
    });

    // A critical that arrives while the reader is on another alert would
    // otherwise be silent: the bar is deliberately not a live region, so
    // nothing announces it. Paging is announced politely from the handlers,
    // where it belongs — an effect cannot tell a click from a list refresh.
    effect(() => {
      const items = this.alerts();
      const seen = new Set<string>();
      let fresh: StrctAlertBarItem | null = null;
      for (const item of items) {
        if ((item.type ?? 'info') !== 'critical') continue;
        const key = keyOf(item);
        seen.add(key);
        if (!this.announced.has(key) && !fresh) fresh = item;
      }
      this.announced = seen;
      // One announcement even when several land together: an assertive region
      // interrupts, so three at once would talk over each other.
      if (fresh) this.announcer.announce(fresh.text, 'assertive');
    });
  }

  /** Alerts to show, in the caller's own order (usually newest first). */
  readonly alerts = input<readonly StrctAlertBarItem[]>([]);
  /** Show the dismiss button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Localizable strings; merged over {@link STRCT_ALERT_BAR_LABELS}. */
  readonly labels = input<Partial<StrctAlertBarLabels>>({});
  /** The alert the reader dismissed. The caller owns the list, so it removes it. */
  readonly dismissed = output<StrctAlertBarItem>();
  /** The alert now being shown, after a page or a dismissal. */
  readonly shown = output<StrctAlertBarItem>();

  protected readonly L = computed(() => ({
    ...STRCT_ALERT_BAR_LABELS,
    ...this.appText,
    ...this.labels(),
  }));

  /** The lone alert, when there is exactly one: rendered with no chrome. */
  protected readonly one = computed(() => {
    const items = this.alerts();
    return items.length === 1 ? items[0] : null;
  });

  private announced = new Set<string>();

  /**
   * Where the reader is. Opens on the first alert of the worst severity, then
   * follows that alert: dismissing another one does not move the reader, and a
   * newly arrived critical does not yank the view out from under them — it is
   * announced and counted in the ledger instead.
   */
  private readonly index = linkedSignal<readonly StrctAlertBarItem[], number>({
    source: () => this.alerts(),
    computation: (items, previous) => {
      if (items.length === 0) return 0;
      if (previous) {
        const was = previous.source[previous.value];
        if (was) {
          const still = items.findIndex((item) => same(item, was));
          if (still >= 0) return still;
        }
        return Math.min(previous.value, items.length - 1);
      }
      return this.firstWorst(items);
    },
  });

  protected readonly current = computed(() => {
    const items = this.alerts();
    if (items.length < 2) return null;
    return items[Math.min(this.index(), items.length - 1)] ?? null;
  });

  /** The worst severity present — the bar's standing claim. */
  protected readonly worst = computed<StrctAlertType>(() => {
    let worst: StrctAlertType = 'info';
    let rank = -1;
    for (const item of this.alerts()) {
      const type = item.type ?? 'info';
      if (RANK[type] > rank) {
        rank = RANK[type];
        worst = type;
      }
    }
    return worst;
  });

  protected readonly ledger = computed<LedgerEntry[]>(() => {
    const items = this.alerts();
    const total = items.length;
    const cur = this.current();
    const curType = cur ? (cur.type ?? 'info') : null;
    const out: LedgerEntry[] = [];
    for (const type of LEDGER_ORDER) {
      let count = 0;
      let first = -1;
      items.forEach((item, i) => {
        if ((item.type ?? 'info') !== type) return;
        count += 1;
        if (first < 0) first = i;
      });
      if (count === 0) continue;
      out.push({
        type,
        count,
        first,
        active: type === curType,
        label: this.L().severity(this.L()[type], count, total),
      });
    }
    return out;
  });

  protected readonly position = computed(() => `${this.index() + 1} / ${this.alerts().length}`);

  protected readonly positionLabel = computed(() =>
    this.L().position(this.index() + 1, this.alerts().length),
  );

  protected step(delta: number): void {
    const total = this.alerts().length;
    if (total < 2) return;
    this.goTo((this.index() + delta + total) % total);
  }

  protected jump(to: number): void {
    this.goTo(to);
  }

  protected dismissCurrent(): void {
    const item = this.current();
    if (item) this.dismissed.emit(item);
  }

  protected dismissAt(i: number): void {
    const item = this.alerts()[i];
    if (item) this.dismissed.emit(item);
  }

  protected onArrow(event: Event, delta: number): void {
    if (this.alerts().length < 2) return;
    event.preventDefault();
    this.step(delta);
  }

  private goTo(to: number): void {
    const items = this.alerts();
    if (to < 0 || to >= items.length || to === this.index()) return;
    this.index.set(to);
    const item = items[to];
    // The reader asked for this one, so it is announced politely: an assertive
    // region would interrupt whatever they were already being read.
    this.announcer.announce(item.text, 'polite');
    this.shown.emit(item);
  }

  private firstWorst(items: readonly StrctAlertBarItem[]): number {
    let at = 0;
    let rank = -1;
    items.forEach((item, i) => {
      const r = RANK[item.type ?? 'info'];
      if (r > rank) {
        rank = r;
        at = i;
      }
    });
    return at;
  }
}
