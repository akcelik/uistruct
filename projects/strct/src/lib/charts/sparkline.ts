import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { isVal, segs } from './gaps';

/**
 * Chart / gauge / sparkline colour roles.
 *
 * Four of them carry health meaning. `neutral` carries none on purpose: it is
 * for the part of a picture that is context rather than news — "what is left
 * free" beside "what arrives" — and it is the one role that must not read as a
 * verdict. It comes from `--chart-neutral`, computed per palette and mode at
 * 3.2:1 against that theme's `--bg-1` (WCAG non-text), which is the floor a
 * filled area has to clear; see docs/chart-palette.md (FR-90-04).
 */
export type StrctChartStatus = 'accent' | 'success' | 'warning' | 'critical' | 'neutral';

const STROKE: Record<StrctChartStatus, string> = {
  accent: 'var(--acc)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  critical: 'var(--critical)',
  neutral: 'var(--chart-neutral)',
};

/**
 * Tiny inline trend line. `<strct-sparkline [data]="[3,5,4,8,6,9]" area />`.
 *
 * `data` takes `(number | null)[]`: `null` and `NaN` both mark a gap, the same
 * test `strct-chart` uses (`./gaps`). The line breaks there rather than
 * crossing it, `min` and `max` come from the real values only, and `x` stays
 * by index so ten silent minutes keep their width.
 *
 * Until 7.30.0 this took `number[]`, so a series with holes had three bad
 * options and no good one (FR-88-01, from HyperStruct): `null` went through
 * `Math.min` and `(v - min)` as **0**, drawing a dip to a reading nobody
 * made; `NaN` made every `y` NaN and erased the whole line; and filtering the
 * holes out spaced the survivors evenly, so the curve claimed the host was
 * read the whole hour. Plain `number[]` renders exactly as it did.
 */
@Component({
  selector: 'strct-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <svg
      class="strct-spark__svg"
      role="img"
      [attr.aria-label]="ariaLabel()"
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      [style.width.px]="width()"
      [style.height.px]="height()"
    >
      @if (area()) {
        @for (a of areaPoints(); track $index) {
          <polygon class="strct-spark__area" [attr.points]="a" [attr.fill]="color()" />
        }
      }
      <!-- One polyline per run of real values. A run of one is drawn as the
           same point twice: a one-point polyline paints nothing, and
           stroke-linecap: round turns a zero-length segment into a dot of the
           line's own weight — which is what a single reading between two gaps
           is. A <circle> would have to carry a radius in viewBox units, and
           preserveAspectRatio="none" scales x and y differently, so it would
           arrive as an ellipse. -->
      @for (line of linePoints(); track $index) {
        <polyline
          class="strct-spark__line"
          fill="none"
          [attr.points]="line"
          [attr.stroke]="color()"
        />
      }
    </svg>
  `,
  host: { class: 'strct-spark' },
  styles: [
    `
      .strct-spark {
        display: inline-block;
        line-height: 0;
      }
      .strct-spark__line {
        stroke-width: var(--data-stroke-sm);
        vector-effect: non-scaling-stroke;
        stroke-linejoin: round;
        stroke-linecap: round;
      }
      .strct-spark__area {
        opacity: 0.14;
      }
    `,
  ],
})
export class StrctSparkline {
  private readonly appText = strctLabels('sparkline');

  /** Data array; `null` (or `NaN`) marks a data gap — the line breaks, no interpolation. */
  readonly data = input.required<(number | null)[]>();
  /** Visual status color. */
  readonly status = input<StrctChartStatus>('accent');
  /** Fill the area under the line. */
  readonly area = input(false, { transform: booleanAttribute });
  /** Width (CSS length). */
  readonly width = input(100);
  /** Height in pixels. */
  readonly height = input(30);
  /** Accessible name for the chart (role="img"). */
  readonly ariaLabel = input(this.appText.ariaLabel ?? 'Sparkline chart');

  protected readonly color = computed(() => STROKE[this.status()]);

  /** A point per index, or null where the series has a gap. */
  private readonly points = computed(() => {
    const d = this.data();
    const real = d.filter(isVal);
    // No real values at all draws what an empty array draws: nothing, and no
    // NaN in any attribute. `Math.min()` of nothing is Infinity, so this
    // guard is what keeps that out of the DOM.
    if (!real.length) return [] as ({ x: number; y: number } | null)[];
    const min = Math.min(...real);
    const max = Math.max(...real);
    const span = max - min || 1;
    // Over `d.length`, not the real values: a gap keeps its width.
    const stepX = d.length > 1 ? 100 / (d.length - 1) : 0;
    return d.map((v, i) => (isVal(v) ? { x: i * stepX, y: 29 - ((v - min) / span) * 28 } : null));
  });

  private readonly runs = computed(() => segs(this.points()));

  /** One `points` string per run; a run of one repeats its point (see template). */
  protected readonly linePoints = computed(() =>
    this.runs().map((run) => {
      const pts = run.map((p) => `${p.x},${p.y}`);
      return pts.length === 1 ? `${pts[0]} ${pts[0]}` : pts.join(' ');
    }),
  );

  /**
   * One polygon per run, each closed down to the baseline at its own ends, so
   * no fill spans a gap. A run of one has no width to fill and is left to the
   * dot the line layer draws.
   */
  protected readonly areaPoints = computed(() =>
    this.runs()
      .filter((run) => run.length > 1)
      .map(
        (run) =>
          `${run[0].x},30 ${run.map((p) => `${p.x},${p.y}`).join(' ')} ${run[run.length - 1].x},30`,
      ),
  );
}
