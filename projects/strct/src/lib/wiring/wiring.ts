import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  Injector,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { strctLabels } from '../labels/labels';
import { StrctIcon } from '../icon/icon';
import { StrctStatus } from '../status';

/**
 * One port on a device — the thing a cable actually lands on.
 *
 * A wiring map is not a graph of boxes: the answer is always "which port on
 * this goes to which port on that", so the port, not the node, is the
 * endpoint.
 */
export interface StrctWiringPort {
  /** Stable identity; a link names two of these. */
  id: string;
  /** What the port is called — "SLOT 3 Port 1", "Eth1/14". */
  label: string;
  /** The reading beside it — "25G · RDMA", "PFC 3", "not heard". */
  meta?: string;
  /** Tone of the port's dot. */
  status?: StrctStatus;
  /**
   * The card behind this port: its model, address, driver, speed, the switch
   * port heard on it — shown on hover and on focus, and always readable as
   * text (FR-81-01). A port without one behaves exactly as before.
   */
  detail?: StrctWiringDetail;
  /**
   * What this port says when no drawn link lands on it, in place of the
   * component's `unlinkedText`. A port with no cable means different things
   * in different maps — "nothing heard from a switch" on a map built from
   * LLDP, "not patched" on one built from a CMDB — and only the consumer
   * knows which, so the library never asserts the stronger one (FR-72-02).
   */
  unlinked?: string;
}

/** One property row of a detail card, as a description list reads it. */
export interface StrctWiringDetailRow {
  /** What the property is called — "MAC", "Driver", "Switch port". */
  label: string;
  /** Its reading. */
  value: string;
  /** Set the value in the monospace face — an address, an id, a version. */
  mono?: boolean;
}

/**
 * The card behind a port or a device: what the operator asks next, without a
 * click that leaves the map (FR-81-01). Shown on hover and on focus, and
 * always present as text for a screen reader.
 */
export interface StrctWiringDetail {
  /** The card's title. Defaults to the port's or the device's own label. */
  title?: string;
  /** The rows, in the order they should be read. */
  rows: StrctWiringDetailRow[];
  /** A line under the rows — "Click to open it in Physical Adapters." */
  note?: string;
}

/** A device in the map: a host, a switch, a patch panel, a fabric. */
export interface StrctWiringNode {
  /** Stable identity (used as the @for track key). */
  id: string;
  /** Primary label — "HV-PRD-01", "tor-a". */
  label: string;
  /** The line beside it — "SETswitch", "Nexus 93180 · LLDP". */
  sublabel?: string;
  /**
   * Which column the device sits in. When no node declares one, the columns
   * are derived from the links: a device is one column to the right of the
   * furthest device that links into it.
   */
  column?: number;
  /** A leading glyph, where the kind of device is part of the answer. */
  icon?: string;
  /** Its ports, in the order they are read on the device. */
  ports: StrctWiringPort[];
  /** The card behind the device head — its type, who manages it, teaming. */
  detail?: StrctWiringDetail;
  /**
   * Draw the device as its head only: one line, no ports, its cables landing
   * on the head (FR-95-01). For a map with more devices than fit open at once.
   *
   * Setting it on any device, to `true` or `false`, makes every device head in
   * a `navigable` map something to activate — see `nodeActivate`.
   */
  collapsed?: boolean;
  /**
   * Tone of the dot a collapsed device draws. Defaults to the worst tone among
   * its ports, so a fault inside a closed device still shows.
   */
  status?: StrctStatus;
}

/** One cable between two ports. */
export interface StrctWiringLink {
  /** Stable identity — what `selected` holds and `linkActivate` emits. */
  id: string;
  /** Port id this end lands on. */
  from: string;
  /** Port id the other end lands on. */
  to: string;
  /** Tone of the line: what the two ends' disagreement is worth. */
  status?: StrctStatus;
  /** `dashed` for a link that is inferred rather than observed. */
  style?: 'solid' | 'dashed';
  /** A pill drawn on the line itself — "PFC 3 ≠ 4", "6 flaps in 1 h". */
  label?: string;
  /**
   * Draw the cable faint: thinner, at low opacity, without its label, still in
   * its tone (FR-95-03). For the cables that are not the ones being asked
   * about. A selected link is drawn at full strength whether or not it is
   * muted, and what a port says about its cables does not change.
   */
  muted?: boolean;
}

/** What a port's activation reports: the port, its device, and its links. */
export interface StrctWiringPortEvent {
  node: StrctWiringNode;
  port: StrctWiringPort;
  links: StrctWiringLink[];
}

/**
 * Painting order, so a problem is never drawn under a line that agrees.
 * The selected link is painted after all of them.
 */
const WEIGHT: Record<StrctStatus, number> = {
  neutral: 0,
  success: 1,
  accent: 2,
  warning: 3,
  critical: 4,
};

/** Where in its own strip a label may sit, as a share of the strip, best first. */
const TAG_SPOTS = [0.5, 0.37, 0.63, 0.26, 0.74];
/** Clear space kept around a placed label, in px. */
const TAG_PAD = 5;
/** The shortest a cable's horizontal reach may be before the curve kinks. */
const MIN_REACH = 18;
/**
 * A label is bounded by its own run, the way a bar's label is bounded by its
 * own band: it ends in an ellipsis rather than spilling over a device. Below
 * this much room there is nothing left to read, so it is not drawn — the
 * cable keeps its tone, and both of its ports still carry the words.
 */
const MIN_TAG = 44;
/** How long the pointer rests on a port before its card appears (FR-81-01). */
const DETAIL_DELAY = 300;
/** The grace the pointer has to travel from the port into the card. */
const DETAIL_GRACE = 160;
/** Clear space between the card and the thing it describes. */
const DETAIL_GAP = 10;
/** How far inside the viewport the card is kept. */
const DETAIL_EDGE = 8;
/** One id per component instance, so two maps on a page do not share one. */
let wiringSeq = 0;

interface Rect {
  l: number;
  t: number;
  r: number;
  b: number;
}

interface Cubic {
  x1: number;
  y1: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  x2: number;
  y2: number;
}

/** A clear vertical strip between two columns of devices. */
interface Gap {
  l: number;
  r: number;
}

/** Where a cable is drawn to: a port, or the head of a collapsed device. */
interface End {
  key: string;
  node: string;
}

/**
 * One drawn line. It is one cable, except between two ends of which at least
 * one is a collapsed device: every cable between that pair is the same line.
 */
interface DrawnLink {
  id: string;
  links: StrctWiringLink[];
  from: End;
  to: End;
  status: StrctStatus;
  dashed: boolean;
  muted: boolean;
  label: string;
}

/** A device head's key among the ports' ids, which are the consumer's own. */
const headKey = (nodeId: string): string => `\u0000${nodeId}`;

/** The worse of two tones, by the order the map paints them in. */
const worse = (a: StrctStatus, b: StrctStatus): StrctStatus => (WEIGHT[b] > WEIGHT[a] ? b : a);

interface LinkPath {
  id: string;
  /** The cables this line stands for. */
  ids: string[];
  d: string;
  status: StrctStatus;
  dashed: boolean;
  muted: boolean;
  curve: Cubic;
  /** The widest clear strip this cable crosses — where its label may live. */
  gap: Gap | null;
}

/** The `t` at which a cubic is nearest a given x — sampled, then bisected. */
function tAtX(c: Cubic, x: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const d = Math.abs(pointAt(c, t).x - x);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  let lo = Math.max(0, best - 1 / 60);
  let hi = Math.min(1, best + 1 / 60);
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (Math.abs(pointAt(c, lo).x - x) < Math.abs(pointAt(c, hi).x - x)) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

/** A point on a cubic Bézier at parameter `t`. */
function pointAt(c: Cubic, t: number): { x: number; y: number } {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return {
    x: a * c.x1 + b * c.cx1 + d * c.cx2 + e * c.x2,
    y: a * c.y1 + b * c.cy1 + d * c.cy2 + e * c.y2,
  };
}

/**
 * The widest clear strip a cable crosses: where a label on it can sit without
 * covering a device. A cable between neighbouring columns crosses exactly
 * one; a cable that skips a column crosses two, with a device card between
 * them, and the label belongs in whichever of them has the room.
 */
function widestGap(gaps: Gap[], c: Cubic): Gap | null {
  const lo = Math.min(c.x1, c.x2);
  const hi = Math.max(c.x1, c.x2);
  let best: Gap | null = null;
  for (const g of gaps) {
    const l = Math.max(g.l, lo);
    const r = Math.min(g.r, hi);
    if (r - l > (best ? best.r - best.l : 0)) best = { l, r };
  }
  // A cable that loops back into its own column has no strip inside its own
  // span: it uses the one it loops into.
  if (!best && hi - lo < 1) {
    for (const g of gaps) if (g.l >= lo - 1) return g;
  }
  return best;
}

/** How much of `a` and `b` overlap, in px² — 0 when they clear each other. */
function overlap(a: Rect, b: Rect): number {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return w > 0 && h > 0 ? w * h : 0;
}

const round = (n: number): number => Math.round(n * 100) / 100;

/**
 * A port-level wiring map: columns of devices, each device's ports in order,
 * and one curve per cable drawn **between the two ports** rather than between
 * the two boxes.
 *
 *   <strct-wiring
 *     [nodes]="nodes" [links]="links"
 *     [columns]="['Nodes · SET team', 'Switches']"
 *     navigable [(selected)]="link" />
 *
 * It answers the question every fabric review starts from — node port → switch
 * port, as LLDP heard them; initiator → target; patch panel A → B; vNIC → pNIC
 * — and it answers the second question too, which is whether the two ends
 * agree: a link carries a tone and a label that sits on the line itself.
 *
 * Selecting a link lifts it and its two ports and lets everything else recede
 * (`isolate`, on by default), because a wiring map is read one cable at a
 * time. The curve leaves and arrives horizontally, so a cable reads as a
 * cable; labels are placed from the rendered text and pushed along their own
 * line until they clear each other.
 *
 * Keyboard: the map is one tab stop. ↑ / ↓ walk the ports of a column,
 * → and ← **follow the cable** to the port at its far end, Home / End jump to
 * the column's ends, and Enter / Space selects the link the port is on.
 *
 * With more devices than fit open at once, `collapsed` draws a device as its
 * head and folds its cables into one line per device it reaches, `muted`
 * draws the cables nobody is asking about faint, and `nodeActivate` says
 * which device to open.
 */
@Component({
  selector: 'strct-wiring',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet, StrctIcon],
  template: `
    @if (!nodes().length) {
      <div class="strct-wiring__empty">{{ emptyText() }}</div>
    } @else {
      <div class="strct-wiring__map">
        <!-- The cables are geometry, not content: they are measured from the
             port rows after they render, and hidden from assistive tech, which
             is given each port and where it leads instead. The paths are a
             second way to reach a selection the ports already carry, so they
             take a pointer but never a tab stop. -->
        <svg class="strct-wiring__links" aria-hidden="true" [attr.viewBox]="viewBox()">
          @for (l of linkPaths(); track l.id) {
            <path
              class="strct-wiring__hit"
              [class.strct-wiring__hit--live]="navigable()"
              [attr.d]="l.d"
              fill="none"
              (click)="pickLink(l.id)"
            />
            <path
              class="strct-wiring__link strct-wiring__link--{{ l.status }}"
              [class.strct-wiring__link--dashed]="l.dashed"
              [class.strct-wiring__link--muted]="l.muted"
              [class.strct-wiring__link--on]="isDrawnOn(l.ids)"
              [attr.d]="l.d"
              fill="none"
            />
          }
        </svg>

        @for (col of columnsView(); track col.index) {
          <div class="strct-wiring__col" role="group" [attr.aria-label]="col.heading || null">
            @if (col.heading) {
              <div class="strct-wiring__colhead">{{ col.heading }}</div>
            }
            @for (node of col.nodes; track node.id) {
              <div
                class="strct-wiring__node"
                [class.strct-wiring__node--compact]="node.collapsed"
                [attr.data-wiring-node]="node.id"
              >
                @if (headsAreStops()) {
                  <!-- One element whether the device is open or closed, so
                       focus stays on it when the app opens the device. -->
                  <button
                    type="button"
                    class="strct-wiring__nodehead strct-wiring__nodehead--{{ nodeTone(node) }}"
                    [class.strct-wiring__nodehead--on]="headSide(node) !== null"
                    [class.strct-wiring__nodehead--on-start]="headSide(node) === 'start'"
                    [class.strct-wiring__nodehead--on-end]="headSide(node) === 'end'"
                    [attr.data-wiring-head]="node.id"
                    [attr.aria-expanded]="!node.collapsed"
                    [attr.tabindex]="isHeadCursor(node.id) ? 0 : -1"
                    (click)="activateNode(node)"
                    (focus)="onHeadFocus(node.id, $event)"
                    (blur)="leaveDetail()"
                    (pointerenter)="hoverDetail('node', node.id, $event)"
                    (pointerleave)="leaveDetail()"
                    (keydown)="onHeadKeydown($event, node)"
                  >
                    <ng-container
                      [ngTemplateOutlet]="headBody"
                      [ngTemplateOutletContext]="{ $implicit: node }"
                    />
                  </button>
                } @else {
                  <div
                    class="strct-wiring__nodehead strct-wiring__nodehead--{{ nodeTone(node) }}"
                    [class.strct-wiring__nodehead--on]="headSide(node) !== null"
                    [class.strct-wiring__nodehead--on-start]="headSide(node) === 'start'"
                    [class.strct-wiring__nodehead--on-end]="headSide(node) === 'end'"
                    (pointerenter)="hoverDetail('node', node.id, $event)"
                    (pointerleave)="leaveDetail()"
                  >
                    <ng-container
                      [ngTemplateOutlet]="headBody"
                      [ngTemplateOutletContext]="{ $implicit: node }"
                    />
                  </div>
                }
                @if (!node.collapsed) {
                  <ul class="strct-wiring__ports">
                    @for (p of node.ports; track p.id) {
                      <li class="strct-wiring__portrow">
                        @if (navigable()) {
                          <button
                            type="button"
                            class="strct-wiring__port strct-wiring__port--{{
                              p.status ?? 'neutral'
                            }}"
                            [class.strct-wiring__port--on]="isOn(p.id)"
                            [class.strct-wiring__port--on-start]="sideOf(p.id) === 'start'"
                            [class.strct-wiring__port--on-end]="sideOf(p.id) === 'end'"
                            [attr.data-wiring-port]="p.id"
                            [attr.tabindex]="isCursor(p.id) ? 0 : -1"
                            [attr.aria-describedby]="p.detail ? detailId(p.id) : null"
                            (click)="activatePort(node, p)"
                            (focus)="onPortFocus(p.id, $event)"
                            (blur)="leaveDetail()"
                            (pointerenter)="hoverDetail('port', p.id, $event)"
                            (pointerleave)="leaveDetail()"
                            (keydown)="onPortKeydown($event, node, p)"
                          >
                            <ng-container
                              [ngTemplateOutlet]="portBody"
                              [ngTemplateOutletContext]="{ $implicit: p, node }"
                            />
                          </button>
                        } @else {
                          <span
                            class="strct-wiring__port strct-wiring__port--{{
                              p.status ?? 'neutral'
                            }}"
                            [class.strct-wiring__port--on]="isOn(p.id)"
                            [class.strct-wiring__port--on-start]="sideOf(p.id) === 'start'"
                            [class.strct-wiring__port--on-end]="sideOf(p.id) === 'end'"
                            [attr.data-wiring-port]="p.id"
                            (pointerenter)="hoverDetail('port', p.id, $event)"
                            (pointerleave)="leaveDetail()"
                          >
                            <ng-container
                              [ngTemplateOutlet]="portBody"
                              [ngTemplateOutletContext]="{ $implicit: p, node }"
                            />
                          </span>
                        }
                        @if (p.detail) {
                          <span
                            class="strct-wiring__sr strct-wiring__detailsr"
                            [attr.id]="detailId(p.id)"
                            >{{ detailText(p.detail) }}</span
                          >
                        }
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          </div>
        }

        <!-- A link's label belongs on its link. These are HTML, not SVG text,
             so they take the page's type and can end in an ellipsis. -->
        <div class="strct-wiring__tags" aria-hidden="true">
          @for (t of tagsView(); track t.id) {
            <span
              class="strct-wiring__tag strct-wiring__tag--{{ t.status }}"
              [class.strct-wiring__tag--on]="isDrawnOn(t.ids)"
              [attr.data-wiring-tag]="t.id"
              [attr.title]="t.label"
              [style.left.px]="t.x"
              [style.top.px]="t.y"
              [style.max-width.px]="t.max"
              >{{ t.label }}</span
            >
          }
        </div>
      </div>

      <!-- One card at a time, fixed to the viewport so no scroller clips it,
           hidden from assistive tech because every port already carries the
           same rows as text (WCAG 1.4.13: hoverable, dismissible with
           Escape, and persistent while hovered or focused). -->
      @if (detailView(); as card) {
        <div
          class="strct-wiring__card"
          [class.strct-wiring__card--placed]="detailPlaced()"
          aria-hidden="true"
          [style.left.px]="detailPos().x"
          [style.top.px]="detailPos().y"
          (pointerenter)="holdDetail()"
          (pointerleave)="leaveDetail(true)"
        >
          <div class="strct-wiring__cardhead">{{ card.title }}</div>
          <dl class="strct-wiring__cardrows">
            @for (row of card.rows; track $index) {
              <dt class="strct-wiring__cardlabel">{{ row.label }}</dt>
              <dd class="strct-wiring__cardvalue" [class.strct-mono]="row.mono">
                {{ row.value }}
              </dd>
            }
          </dl>
          @if (card.note) {
            <p class="strct-wiring__cardnote">{{ card.note }}</p>
          }
        </div>
      }

      @if (label()) {
        <div class="strct-wiring__caption">{{ label() }}</div>
      }

      <ng-template #headBody let-node>
        @if (node.icon) {
          <strct-icon class="strct-wiring__nodeicon" [name]="node.icon" [size]="14" />
        }
        <span class="strct-wiring__nodelabel" [title]="node.label">{{ node.label }}</span>
        @if (node.collapsed) {
          <span class="strct-wiring__dot" aria-hidden="true"></span>
          <span class="strct-wiring__sr">{{ nodeSummary(node) }}</span>
        } @else if (node.sublabel) {
          <span class="strct-wiring__nodesub" [title]="node.sublabel">{{ node.sublabel }}</span>
        }
        @if (node.detail) {
          <span class="strct-wiring__sr strct-wiring__detailsr">{{ detailText(node.detail) }}</span>
        }
      </ng-template>

      <ng-template #portBody let-p let-node="node">
        <span class="strct-wiring__dot" aria-hidden="true"></span>
        <span class="strct-wiring__portlabel">{{ p.label }}</span>
        @if (p.meta) {
          <span class="strct-wiring__portmeta">{{ p.meta }}</span>
        }
        <span class="strct-wiring__sr">{{ portSummary(node, p) }}</span>
      </ng-template>
    }
  `,
  host: {
    class: 'strct-wiring',
    role: 'group',
    '[attr.aria-label]': 'ariaLabel()',
    '[class.strct-wiring--measured]': 'measured()',
    '[class.strct-wiring--isolated]': 'isolate() && activePorts().size > 0',
    // The selected cable's tone, so both of its ports wear the same one.
    '[style.--strct-wiring-on]': 'onTone().line',
    '[style.--strct-wiring-on-bg]': 'onTone().ground',
  },
  styles: [
    `
      .strct-wiring {
        display: block;
        container-type: inline-size;
      }
      .strct-wiring__map {
        position: relative;
        display: flex;
        align-items: flex-start;
        /* The run between the columns is the drawing. The columns take the
           width their own content needs and the space left over becomes the
           run, rather than the columns eating it and the cables turning into
           near-vertical jumps. */
        justify-content: space-between;
        gap: var(--strct-wiring-gap, 56px);
      }
      .strct-wiring__col {
        position: relative;
        flex: 0 1 auto;
        min-width: 0;
        max-width: var(--strct-wiring-col-max, 340px);
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
      }
      .strct-wiring__colhead {
        font-size: var(--text-xs);
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--t3);
      }

      /* ── The devices ─────────────────────────────────────────── */
      .strct-wiring__node {
        border: 1px solid var(--b2);
        border-radius: var(--radius-md);
        background: var(--bg-1);
        overflow: hidden;
      }
      /* BUG-72-03: the device's name is its identity and wins over its
         reading. The head wraps, so a sublabel too long to share the line
         takes its own instead of squeezing the name — which, with the name
         breakable at any glyph and the sublabel unable to shrink at all, put
         a 14-character host name down the card one letter a line. */
      .strct-wiring__nodehead {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: var(--space-1) var(--space-2);
        padding: var(--space-2) var(--space-3);
        border-block-end: 1px solid var(--b1);
      }
      button.strct-wiring__nodehead {
        width: 100%;
        border-width: 0 0 1px;
        border-style: solid;
        border-color: var(--b1);
        background: transparent;
        font: inherit;
        color: inherit;
        text-align: start;
        cursor: pointer;
      }
      button.strct-wiring__nodehead:hover {
        background-image: linear-gradient(var(--bg-h), var(--bg-h));
      }
      button.strct-wiring__nodehead:focus-visible {
        outline: 2px solid var(--acc);
        outline-offset: -2px;
      }
      /* FR-95-01: a device drawn as its head. 22px a card and 4px between two
         of them, so 32 hosts are a column of 828px; the pitch stays above the
         24px a pointer target needs. */
      .strct-wiring__node--compact + .strct-wiring__node--compact {
        margin-block-start: calc(var(--space-1) - var(--space-3));
      }
      .strct-wiring__node--compact .strct-wiring__nodehead {
        position: relative;
        flex-wrap: nowrap;
        align-items: center;
        padding: 2px var(--space-3);
        border-block-end: 0;
      }
      .strct-wiring__node--compact .strct-wiring__nodelabel {
        flex: 1 1 auto;
        font-size: var(--text-sm);
        line-height: 16px;
      }
      .strct-wiring__nodeicon {
        color: var(--t2);
        align-self: center;
        flex: none;
      }
      .strct-wiring__nodelabel {
        font-size: var(--text-md);
        font-weight: 600;
        color: var(--t1);
        min-width: 0;
        /* Never inside a word: a host name broken between two glyphs is not
           the host name. An ellipsis is the last resort, and the full name
           stays in the title and in the map's own summary. */
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .strct-wiring__nodesub {
        margin-inline-start: auto;
        min-width: 0;
        font-size: var(--text-sm);
        color: var(--t3);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .strct-wiring__ports {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      /* ── A port ──────────────────────────────────────────────── */
      .strct-wiring__port {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        width: 100%;
        padding: 6px var(--space-3);
        border: 0;
        /* The tone rides on a layer, so the row keeps the card's surface
           underneath it instead of replacing it. */
        background: transparent;
        font: inherit;
        font-size: var(--text-sm);
        color: var(--t1);
        text-align: start;
        /* The cable leaves the card's edge; the row must not round away
           from it. */
        border-radius: 0;
        position: relative;
      }
      .strct-wiring__dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        flex: none;
        background: var(--t4);
      }
      .strct-wiring__nodehead--accent .strct-wiring__dot,
      .strct-wiring__port--accent .strct-wiring__dot {
        background: var(--acc);
      }
      .strct-wiring__nodehead--success .strct-wiring__dot,
      .strct-wiring__port--success .strct-wiring__dot {
        background: var(--success);
      }
      .strct-wiring__nodehead--warning .strct-wiring__dot,
      .strct-wiring__port--warning .strct-wiring__dot {
        background: var(--warning);
      }
      .strct-wiring__nodehead--critical .strct-wiring__dot,
      .strct-wiring__port--critical .strct-wiring__dot {
        background: var(--critical);
      }
      .strct-wiring__portlabel {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .strct-wiring__portmeta {
        margin-inline-start: auto;
        padding-inline-start: var(--space-2);
        font-size: var(--text-xs);
        color: var(--t3);
        white-space: nowrap;
      }
      .strct-wiring__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      button.strct-wiring__port {
        cursor: pointer;
      }
      button.strct-wiring__port:hover {
        background-image: linear-gradient(var(--bg-h), var(--bg-h));
      }
      button.strct-wiring__port:focus-visible {
        outline: 2px solid var(--acc);
        outline-offset: -2px;
      }
      /* The port at an end of the selected cable. The tone layers over the
         card rather than replacing it, and the rail sits on the edge the
         cable itself uses — so the two rails and the curve between them read
         as one gesture instead of three marks. */
      .strct-wiring__nodehead--on,
      .strct-wiring__port--on {
        background-image: linear-gradient(
          var(--strct-wiring-on-bg, var(--acc-m)),
          var(--strct-wiring-on-bg, var(--acc-m))
        );
      }
      .strct-wiring__nodehead--on::after,
      .strct-wiring__port--on::after {
        content: '';
        position: absolute;
        inset-block: 0;
        width: 3px;
        background: var(--strct-wiring-on, var(--acc));
      }
      .strct-wiring__nodehead--on-start::after,
      .strct-wiring__port--on-start::after {
        inset-inline-start: 0;
      }
      .strct-wiring__nodehead--on-end::after,
      .strct-wiring__port--on-end::after {
        inset-inline-end: 0;
      }
      .strct-wiring__port--on .strct-wiring__portlabel {
        font-weight: 500;
      }

      /* ── The cables ──────────────────────────────────────────── */
      .strct-wiring__links {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .strct-wiring__link {
        /* A cable with nothing to say is still a cable: the resting stroke is
           a text tone, not a border tone, or an unremarked link reads as an
           absent one. */
        stroke: var(--t3);
        stroke-width: var(--data-stroke-sm);
        stroke-linecap: round;
        transition: opacity 120ms ease-out;
      }
      .strct-wiring__link--accent {
        stroke: var(--acc);
      }
      .strct-wiring__link--success {
        stroke: var(--success);
      }
      .strct-wiring__link--warning {
        stroke: var(--warning);
      }
      .strct-wiring__link--critical {
        stroke: var(--critical);
      }
      .strct-wiring__link--dashed {
        stroke-dasharray: 5 4;
      }
      /* FR-95-03: there, in its tone, and not what is being read. */
      .strct-wiring__link--muted:not(.strct-wiring__link--on) {
        stroke-width: 1;
        opacity: 0.35;
      }
      .strct-wiring__link--on {
        stroke-width: calc(var(--data-stroke-sm) + 1);
      }
      /* A wide transparent stroke so the cable is as easy to hit as it is to
         see. It is pointer-only on purpose: everything it does is also on the
         port buttons, which are the keyboard's way in. */
      .strct-wiring__hit {
        stroke: transparent;
        stroke-width: 14;
        fill: none;
      }
      .strct-wiring__hit--live {
        pointer-events: stroke;
        cursor: pointer;
      }

      /* ── A cable's label ─────────────────────────────────────── */
      .strct-wiring__tags {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .strct-wiring__tag {
        position: absolute;
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        transform: translate(-50%, -50%);
        padding: 1px var(--space-2);
        border: 1px solid var(--b2);
        border-radius: var(--radius-pill);
        background: var(--bg-1);
        font-size: var(--text-xs);
        line-height: 1.5;
        color: var(--t2);
        white-space: nowrap;
        /* Placed from its own rendered size, so it is not drawn until it has
           been measured. */
        opacity: 0;
      }
      .strct-wiring--measured .strct-wiring__tag {
        opacity: 1;
      }
      .strct-wiring__tag--accent {
        border-color: var(--acc30);
        color: var(--acc);
      }
      .strct-wiring__tag--success {
        border-color: var(--success);
        color: var(--success);
      }
      .strct-wiring__tag--warning {
        border-color: var(--warning);
        color: var(--warning);
      }
      .strct-wiring__tag--critical {
        border-color: var(--critical);
        color: var(--critical);
      }
      /* The tone layers over the pill's own surface instead of replacing it,
         so the label keeps a ground to be read against. */
      .strct-wiring__tag--on.strct-wiring__tag--success {
        background-image: linear-gradient(var(--success-bg), var(--success-bg));
      }
      .strct-wiring__tag--on.strct-wiring__tag--warning {
        background-image: linear-gradient(var(--warning-bg), var(--warning-bg));
      }
      .strct-wiring__tag--on.strct-wiring__tag--critical {
        background-image: linear-gradient(var(--critical-bg), var(--critical-bg));
      }
      .strct-wiring__tag--on.strct-wiring__tag--accent {
        background-image: linear-gradient(var(--acc-m), var(--acc-m));
      }

      /* ── One cable at a time ───────────────────────────────────
         Isolation acts on the drawing, never on the words. The cables and the
         dots recede, because what a line says is also written on both of its
         ports; no text is dimmed, because text taken out of contrast is not
         de-emphasised, it is unreadable — a warning label at 0.78 opacity
         measures 3.31:1 against a light surface, under the 4.5:1 it needs.
         The selection is lifted instead: a full-strength curve among faint
         ones, a thicker stroke, and both of its ports wearing its tone. */
      .strct-wiring--isolated .strct-wiring__link:not(.strct-wiring__link--on) {
        opacity: 0.3;
      }
      .strct-wiring--isolated .strct-wiring__port:not(.strct-wiring__port--on) .strct-wiring__dot {
        opacity: 0.4;
      }
      .strct-wiring__tag--on {
        font-weight: 500;
      }

      .strct-wiring__caption {
        margin-block-start: var(--space-3);
        font-size: var(--text-sm);
        color: var(--t3);
      }
      .strct-wiring__empty {
        padding: var(--space-3);
        border: 1px dashed var(--b2);
        border-radius: var(--radius-md);
        font-size: var(--text-sm);
        color: var(--t3);
      }

      /* FR-81-01: the card behind a port. Fixed, so no scrolling ancestor
         clips it; placed away from the cable it describes when there is room
         either side; and it keeps pointer events, because a card the pointer
         cannot enter is not hoverable (WCAG 1.4.13). */
      .strct-wiring__card {
        position: fixed;
        left: 0;
        top: 0;
        z-index: 40;
        min-width: 190px;
        max-width: 320px;
        padding: var(--space-3);
        background: var(--bg-1);
        border: 1px solid var(--b2);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-floating);
        /* Hidden until it has been measured and placed, so it never appears
           in a corner first and jumps to its port after. */
        visibility: hidden;
      }
      .strct-wiring__card--placed {
        visibility: visible;
      }
      .strct-wiring__cardhead {
        font-size: var(--text-sm);
        font-weight: 600;
        color: var(--t1);
        margin-block-end: var(--space-2);
      }
      .strct-wiring__cardrows {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 3px var(--space-3);
        margin: 0;
      }
      .strct-wiring__cardlabel {
        font-size: var(--text-xs);
        color: var(--t3);
        white-space: nowrap;
      }
      .strct-wiring__cardvalue {
        margin: 0;
        font-size: var(--text-xs);
        color: var(--t1);
        overflow-wrap: anywhere;
      }
      .strct-wiring__cardnote {
        margin: var(--space-2) 0 0;
        font-size: var(--text-xs);
        color: var(--t3);
      }

      /* Narrow: the columns stack and the cables go away, because a curve
         between stacked columns says nothing. Each port keeps its own
         "→ where it lands", which is the sentence the picture was drawing. */
      @container (max-width: 560px) {
        .strct-wiring__map {
          flex-direction: column;
          gap: var(--space-4);
          /* Stacked, the columns are rows of the page and take its width.
             flex-start would size each one to its widest card instead, and a
             device name is wider than a phone. */
          align-items: stretch;
        }
        /* The cap exists to leave room for the run, and there is no run. */
        .strct-wiring__col {
          max-width: none;
        }
        .strct-wiring__links,
        .strct-wiring__tags {
          display: none;
        }
        /* The sentence the cables were drawing, now written under its port. */
        .strct-wiring__port {
          flex-wrap: wrap;
        }
        .strct-wiring__node--compact .strct-wiring__nodehead {
          flex-wrap: wrap;
        }
        .strct-wiring__node--compact .strct-wiring__nodelabel {
          flex-basis: 0;
        }
        .strct-wiring__sr {
          position: static;
          flex: 1 0 100%;
          width: auto;
          height: auto;
          clip-path: none;
          white-space: normal;
          /* Under the label, past the dot. */
          padding-inline-start: calc(7px + var(--space-2));
          font-size: var(--text-xs);
          color: var(--t3);
        }
        .strct-wiring__sr:empty {
          display: none;
        }
        /* No pointer, no hover: the card's rows are written under the port
           instead, which is where its own sentence already goes. */
        .strct-wiring__detailsr {
          padding-inline-start: calc(7px + var(--space-2));
        }
        .strct-wiring__card {
          display: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .strct-wiring__link {
          transition: none;
        }
      }
    `,
  ],
})
export class StrctWiring {
  private readonly appText = strctLabels('wiring');

  /** The devices, each with its ports. */
  readonly nodes = input<readonly StrctWiringNode[]>([]);
  /** The cables between those devices' ports. */
  readonly links = input<readonly StrctWiringLink[]>([]);
  /** Column headings, in order. */
  readonly columns = input<readonly string[] | null>(null);
  /** Caption under the map. */
  readonly label = input('');
  /** What is said when there is nothing to draw. */
  readonly emptyText = input(this.appText.emptyText ?? 'No wiring to show.');
  /**
   * What a port with no drawn link says, unless it sets its own `unlinked`.
   * On a map read from a live protocol this is an unknown, not a fact:
   * `unlinkedText="nothing heard from a switch"` (FR-72-02).
   */
  readonly unlinkedText = input(this.appText.unlinkedText ?? 'not wired');
  /**
   * Makes the map one tab stop with the arrow keys inside it, the ports
   * buttons, and the cables clickable. Off by default, so a read-only diagram
   * keeps no tab stop at all.
   */
  readonly navigable = input(false, { transform: booleanAttribute });
  /**
   * While a link is selected, everything that is not on it recedes — a wiring
   * map is read one cable at a time. Pass `false` to keep a selection that
   * only marks a link.
   */
  readonly isolate = input(true, { transform: booleanAttribute });
  /** The selected link's id. Two-way: a click on a cable or a port sets it. */
  readonly selected = model<string | null>(null);
  /** The link a click, or Enter / Space on one of its ports, acted on. */
  readonly linkActivate = output<StrctWiringLink>();
  /** The port a click, or Enter / Space, acted on — with the links it carries. */
  readonly portActivate = output<StrctWiringPortEvent>();
  /**
   * The device whose head a click, or Enter / Space, acted on (FR-95-04). The
   * map opens nothing itself: set `collapsed` on the nodes you pass.
   *
   * Needs `navigable`, and at least one device that sets `collapsed`. A map
   * that never mentions it keeps plain heads and the arrow keys it had.
   */
  readonly nodeActivate = output<StrctWiringNode>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Where each port is, by id. */
  private readonly portIndex = computed(() => {
    const map = new Map<string, { node: StrctWiringNode; port: StrctWiringPort }>();
    for (const node of this.nodes()) {
      for (const port of node.ports ?? []) map.set(port.id, { node, port });
    }
    return map;
  });

  /**
   * Which column each device sits in: its own, or — when no device declares
   * one — one past the furthest device that links into it, so host → leaf →
   * spine falls out of the cabling rather than being spelled out.
   */
  private readonly columnOf = computed<Map<string, number>>(() => {
    const nodes = this.nodes();
    const out = new Map<string, number>();
    if (nodes.some((n) => n.column !== undefined)) {
      for (const n of nodes) out.set(n.id, n.column ?? 0);
      return out;
    }
    const ports = this.portIndex();
    const into = new Map<string, string[]>();
    for (const l of this.links()) {
      const a = ports.get(l.from)?.node.id;
      const b = ports.get(l.to)?.node.id;
      if (!a || !b || a === b) continue;
      into.set(b, [...(into.get(b) ?? []), a]);
    }
    const depth = (id: string, seen: Set<string>): number => {
      if (seen.has(id)) return 0;
      seen.add(id);
      const parents = into.get(id) ?? [];
      let d = 0;
      for (const p of parents) d = Math.max(d, depth(p, seen) + 1);
      seen.delete(id);
      return d;
    };
    for (const n of nodes) out.set(n.id, depth(n.id, new Set()));
    return out;
  });

  /** The columns as rendered: a heading (when given) and the devices in it. */
  protected readonly columnsView = computed(() => {
    const byColumn = new Map<number, StrctWiringNode[]>();
    for (const n of this.nodes()) {
      const c = this.columnOf().get(n.id) ?? 0;
      byColumn.set(c, [...(byColumn.get(c) ?? []), n]);
    }
    const headings = this.columns() ?? [];
    return [...byColumn.keys()]
      .sort((a, b) => a - b)
      .map((index, at) => ({
        index,
        heading: headings[at] ?? '',
        nodes: byColumn.get(index) ?? [],
      }));
  });

  /**
   * The lines the map draws, in the order the links came: one per cable, or
   * one per pair of ends when a collapsed device is one of them (FR-95-02).
   * A link naming a port that is not here is left out, and so is one inside a
   * single collapsed device, which would run from a head to itself.
   */
  private readonly drawn = computed<DrawnLink[]>(() => {
    const ports = this.portIndex();
    const out = new Map<string, DrawnLink>();
    for (const l of this.links()) {
      const a = ports.get(l.from);
      const b = ports.get(l.to);
      if (!a || !b) continue;
      const from: End = { key: this.stopOf(l.from), node: a.node.id };
      const to: End = { key: this.stopOf(l.to), node: b.node.id };
      const folds = !!a.node.collapsed || !!b.node.collapsed;
      if (folds && from.key === to.key) continue;
      // The dots of a collapsed device's ports are not drawn, so a port that
      // is in trouble tells it on the line that leaves the device.
      let status = l.status ?? 'neutral';
      for (const end of [a, b]) {
        const tone = end.port.status;
        if (end.node.collapsed && (tone === 'warning' || tone === 'critical'))
          status = worse(status, tone);
      }
      const pair = folds ? [from.key, to.key].sort().join('\u0001') : '';
      const line = folds ? out.get(pair) : undefined;
      if (line) {
        line.links.push(l);
        line.status = worse(line.status, status);
        line.dashed &&= l.style === 'dashed';
        line.muted &&= !!l.muted;
        // One cable's words on a line that is several cables would be said of
        // all of them, so they are kept only when all of them say it.
        if (line.label !== (l.label ?? '')) line.label = '';
      } else {
        out.set(folds ? pair : `link ${out.size}`, {
          id: l.id,
          links: [l],
          from,
          to,
          status,
          dashed: l.style === 'dashed',
          muted: !!l.muted,
          label: l.label ?? '',
        });
      }
    }
    return [...out.values()];
  });

  /** The drawn lines in paint order, problems last. */
  private readonly drawable = computed(() => {
    const sel = this.selected();
    const on = (d: DrawnLink) => (d.links.some((l) => l.id === sel) ? 1 : 0);
    return this.drawn()
      .map((d, i) => ({ d, i }))
      .sort((a, b) => {
        // The selected cable is painted over every other one; below it, a
        // muted cable goes under the ones being read, and then severity
        // decides, so a problem is never hidden under agreement.
        if (on(a.d) !== on(b.d)) return on(a.d) - on(b.d);
        if (a.d.muted !== b.d.muted) return a.d.muted ? -1 : 1;
        const wa = WEIGHT[a.d.status];
        const wb = WEIGHT[b.d.status];
        return wa !== wb ? wa - wb : a.i - b.i;
      })
      .map((e) => e.d);
  });

  /** Whether a drawn line stands for the selected link. */
  protected isDrawnOn(ids: string[]): boolean {
    const id = this.selected();
    return id !== null && ids.includes(id);
  }

  /** A port's own id, or its device's head when the device is collapsed. */
  private stopOf(portId: string): string {
    const node = this.portIndex().get(portId)?.node;
    return node?.collapsed ? headKey(node.id) : portId;
  }

  /** The tone of a collapsed device: its own, or the worst of its ports'. */
  protected nodeTone(node: StrctWiringNode): StrctStatus {
    return (
      node.status ??
      (node.ports ?? []).reduce<StrctStatus>((t, p) => worse(t, p.status ?? 'neutral'), 'neutral')
    );
  }

  /** The links a port is an end of. */
  private linksOf(portId: string): StrctWiringLink[] {
    return this.links().filter((l) => l.from === portId || l.to === portId);
  }

  /**
   * The two ports the selected link lands on — empty when the selection names
   * a link this map is not drawing, which is what keeps a filter that hides
   * the selected cable from dimming everything and lifting nothing.
   */
  protected readonly activePorts = computed(() => {
    const id = this.selected();
    const link = this.links().find((l) => l.id === id);
    return new Set(link ? [link.from, link.to] : []);
  });

  protected isOn(portId: string): boolean {
    return this.activePorts().has(portId);
  }

  /**
   * Which edge of its card each end of the selected cable leaves by. The rail
   * goes there, so it points at the run instead of away from it.
   */
  private readonly activeSides = computed(() => {
    const id = this.selected();
    const link = this.links().find((l) => l.id === id);
    const sides = new Map<string, 'start' | 'end'>();
    if (!link) return sides;
    const ports = this.portIndex();
    const columnOf = this.columnOf();
    const ca = columnOf.get(ports.get(link.from)?.node.id ?? '') ?? 0;
    const cb = columnOf.get(ports.get(link.to)?.node.id ?? '') ?? 0;
    if (cb > ca) {
      sides.set(link.from, 'end');
      sides.set(link.to, 'start');
    } else if (cb < ca) {
      sides.set(link.from, 'start');
      sides.set(link.to, 'end');
    } else {
      sides.set(link.from, 'end');
      sides.set(link.to, 'end');
    }
    return sides;
  });

  protected sideOf(portId: string): 'start' | 'end' | null {
    return this.activeSides().get(portId) ?? null;
  }

  /** The edge a collapsed device's head wears the selection on, if it does. */
  protected headSide(node: StrctWiringNode): 'start' | 'end' | null {
    if (!node.collapsed) return null;
    for (const p of node.ports ?? []) {
      const side = this.sideOf(p.id);
      if (side) return side;
    }
    return null;
  }

  /** The tone of the selected link, so its two ports wear the same one. */
  private readonly selectedStatus = computed(() => {
    const id = this.selected();
    return this.links().find((l) => l.id === id)?.status ?? 'accent';
  });

  /** The rail and the ground both ends of the selected cable wear. */
  protected readonly onTone = computed(() => {
    const tone = this.selectedStatus();
    return {
      line: tone === 'neutral' ? 'var(--t3)' : `var(--${tone === 'accent' ? 'acc' : tone})`,
      ground: tone === 'accent' || tone === 'neutral' ? 'var(--acc-m)' : `var(--${tone}-bg)`,
    };
  });

  constructor() {
    // The card's timers and its document listeners outlive a render, so they
    // are cleaned up with the component rather than with the observer.
    this.destroyRef.onDestroy(() => {
      this.clearTimers();
      this.unlisten();
    });
    afterNextRender(() => this.observe());
    effect(() => {
      // Re-measure when the data changes; the observer covers size changes.
      this.nodes();
      this.links();
      this.columns();
      this.navigable();
      queueMicrotask(() => this.measure());
    });
  }

  // ── Geometry ───────────────────────────────────────────────────

  /** Measured cable geometry — recomputed whenever the ports move or resize. */
  protected readonly linkPaths = signal<LinkPath[]>([]);
  protected readonly viewBox = signal('0 0 0 0');
  /** Label positions, by link id — set once the labels have been measured. */
  private readonly tagAt = signal<Map<string, { x: number; y: number }>>(new Map());
  /** Whether the labels have been placed from their own rendered size. */
  protected readonly measured = signal(false);

  /**
   * Every label that has room, with the tone of its own cable and the width
   * of the run it has to live in.
   */
  protected readonly tagsView = computed(() => {
    const at = this.tagAt();
    const strips = new Map(this.linkPaths().map((p) => [p.id, p.gap]));
    const room = (id: string) => {
      const g = strips.get(id);
      return g ? g.r - g.l - 2 * TAG_PAD : 0;
    };
    return this.drawn()
      .filter((l) => !!l.label && !l.muted && room(l.id) >= MIN_TAG)
      .map((l) => ({
        id: l.id,
        ids: l.links.map((k) => k.id),
        label: l.label,
        status: l.status,
        max: Math.round(room(l.id)),
        x: at.get(l.id)?.x ?? 0,
        y: at.get(l.id)?.y ?? 0,
      }));
  });

  private observe(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const map = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__map');
    if (!map) return;
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(map);
    // The port rows, not the labels: a label's position is written back, and
    // observing it would chase its own tail.
    for (const row of map.querySelectorAll('.strct-wiring__port')) ro.observe(row);
    this.destroyRef.onDestroy(() => ro.disconnect());
    this.measure();
  }

  /**
   * One curve per cable, from the real port rows: it leaves the device card's
   * inline edge at the port's own centre line, and arrives at the other port's
   * centre line. Both control points sit on those centre lines, so the cable
   * leaves and arrives horizontally instead of stabbing the card.
   */
  private measure(): void {
    const root = this.host.nativeElement;
    const map = root.querySelector<HTMLElement>('.strct-wiring__map');
    if (!map) {
      this.linkPaths.set([]);
      return;
    }
    const base = map.getBoundingClientRect();
    if (!base.width || !base.height) return; // not laid out yet
    this.viewBox.set(`0 0 ${round(base.width)} ${round(base.height)}`);

    // Read by attribute rather than through a selector: a port id is the
    // consumer's string, and CSS.escape is not everywhere (jsdom has none).
    const anchors = new Map<string, { left: number; right: number; y: number }>();
    for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-port]')) {
      const id = el.getAttribute('data-wiring-port');
      if (!id) continue;
      const card = el.closest<HTMLElement>('.strct-wiring__node') ?? el;
      const r = el.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      anchors.set(id, {
        left: c.left - base.left,
        right: c.right - base.left,
        y: r.top + r.height / 2 - base.top,
      });
    }

    // A collapsed device is one anchor: every cable of it lands on its head.
    for (const el of map.querySelectorAll<HTMLElement>('.strct-wiring__node--compact')) {
      const r = el.getBoundingClientRect();
      anchors.set(headKey(el.getAttribute('data-wiring-node') ?? ''), {
        left: r.left - base.left,
        right: r.right - base.left,
        y: r.top + r.height / 2 - base.top,
      });
    }

    // The clear strips: the devices occupy bands of x, and what is left
    // between them is where a label can live without covering anything. A
    // strip is defined by x alone, so a label narrower than its strip cannot
    // land on a device however tall the strip's neighbours are.
    const bands: Gap[] = [];
    for (const card of map.querySelectorAll<HTMLElement>('.strct-wiring__node')) {
      const r = card.getBoundingClientRect();
      bands.push({ l: r.left - base.left, r: r.right - base.left });
    }
    bands.sort((a, b) => a.l - b.l);
    const merged: Gap[] = [];
    for (const b of bands) {
      const last = merged[merged.length - 1];
      if (last && b.l <= last.r + 1) last.r = Math.max(last.r, b.r);
      else merged.push({ ...b });
    }
    const gaps: Gap[] = [];
    for (let i = 1; i < merged.length; i++) {
      if (merged[i].l - merged[i - 1].r > 1) gaps.push({ l: merged[i - 1].r, r: merged[i].l });
    }

    // Which way the inline axis runs in x. The columns are logical; a cable
    // leaving "the inline end" of a card leaves its left edge under RTL.
    const flow = getComputedStyle(map).direction === 'rtl' ? -1 : 1;
    const columnOf = this.columnOf();
    const paths: LinkPath[] = [];
    for (const link of this.drawable()) {
      const a = anchors.get(link.from.key);
      const b = anchors.get(link.to.key);
      if (!a || !b) continue;
      const ca = columnOf.get(link.from.node) ?? 0;
      const cb = columnOf.get(link.to.node) ?? 0;
      let x1: number;
      let x2: number;
      let k1: number;
      let k2: number;
      if (ca === cb) {
        // Same column: both ends leave by the inline end and the cable loops
        // back, so it is never drawn through the card it starts in.
        x1 = flow > 0 ? a.right : a.left;
        x2 = flow > 0 ? b.right : b.left;
        const reach = Math.max(MIN_REACH * 2, Math.abs(b.y - a.y) * 0.5);
        k1 = flow * reach;
        k2 = flow * reach;
      } else {
        // Which column is further along is logical; which way that is in x is
        // not, so the direction of travel is the two combined.
        const dir = cb > ca ? flow : -flow;
        x1 = dir > 0 ? a.right : a.left;
        x2 = dir > 0 ? b.left : b.right;
        const reach = Math.max(MIN_REACH, Math.abs(x2 - x1) * 0.5);
        k1 = dir * reach;
        k2 = -dir * reach;
      }
      const curve: Cubic = {
        x1: round(x1),
        y1: round(a.y),
        cx1: round(x1 + k1),
        cy1: round(a.y),
        cx2: round(x2 + k2),
        cy2: round(b.y),
        x2: round(x2),
        y2: round(b.y),
      };
      paths.push({
        id: link.id,
        ids: link.links.map((l) => l.id),
        d: `M ${curve.x1} ${curve.y1} C ${curve.cx1} ${curve.cy1}, ${curve.cx2} ${curve.cy2}, ${curve.x2} ${curve.y2}`,
        status: link.status,
        dashed: link.dashed,
        muted: link.muted,
        curve,
        gap: widestGap(gaps, curve),
      });
    }
    this.linkPaths.set(paths);
    // A label is sized by the run it was just given, so its placement waits
    // for the frame that applies that width — a microtask can run before
    // Angular has written it, and the label would then be measured at its
    // natural width and placed for a box it does not have.
    const place = () => this.placeTags(base.height);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else queueMicrotask(place);
  }

  /**
   * A label sits on its own cable, inside the clear strip that cable crosses,
   * at the first spot along it that clears every label already placed. The
   * worst links go first, so a critical label keeps the middle of its strip
   * and an agreeing one moves aside.
   */
  private placeTags(height: number): void {
    const map = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__map');
    if (!map) return;
    const curves = new Map(this.linkPaths().map((p) => [p.id, p.curve]));
    const strips = new Map(this.linkPaths().map((p) => [p.id, p.gap]));
    const sizes = new Map<string, { w: number; h: number }>();
    for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-tag]')) {
      const id = el.getAttribute('data-wiring-tag');
      if (!id) continue;
      const r = el.getBoundingClientRect();
      sizes.set(id, { w: r.width, h: r.height });
    }
    if (!sizes.size) {
      this.measured.set(true);
      return;
    }

    const order = this.drawn()
      .filter((l) => l.label && !l.muted && curves.has(l.id))
      .map((l, i) => ({ l, i }))
      .sort((a, b) => {
        const wa = WEIGHT[a.l.status];
        const wb = WEIGHT[b.l.status];
        return wa !== wb ? wb - wa : a.i - b.i;
      });

    const placed: Rect[] = [];
    const at = new Map<string, { x: number; y: number }>();
    for (const { l } of order) {
      const curve = curves.get(l.id);
      const strip = strips.get(l.id);
      const size = sizes.get(l.id);
      if (!curve || !strip || !size) continue;
      const halfW = size.w / 2 + TAG_PAD;
      const halfH = size.h / 2 + TAG_PAD;
      // Slide it along the cable, but only within its own strip, so it stays
      // on the line it describes and off every device.
      const lo = strip.l + halfW;
      const hi = Math.max(lo, strip.r - halfW);
      let best: { p: { x: number; y: number }; r: Rect } | null = null;
      let bestOverlap = Infinity;
      for (const spot of TAG_SPOTS) {
        const target = Math.min(Math.max(strip.l + (strip.r - strip.l) * spot, lo), hi);
        const p = pointAt(curve, tAtX(curve, target));
        const r = { l: p.x - halfW, t: p.y - halfH, r: p.x + halfW, b: p.y + halfH };
        if (r.t < 0 || r.b > height) continue;
        let ov = 0;
        for (const q of placed) ov += overlap(r, q);
        if (ov === 0) {
          best = { p, r };
          break;
        }
        if (ov < bestOverlap) {
          bestOverlap = ov;
          best = { p, r };
        }
      }
      if (!best) continue;
      placed.push(best.r);
      at.set(l.id, { x: round(best.p.x), y: round(best.p.y) });
    }
    // Written only when something moved, so a resize that changes nothing does
    // not re-render the labels.
    const prev = this.tagAt();
    const same =
      prev.size === at.size &&
      [...at].every(([id, p]) => prev.get(id)?.x === p.x && prev.get(id)?.y === p.y);
    if (!same) this.tagAt.set(at);
    this.measured.set(true);
  }

  // ── Selection and keyboard ─────────────────────────────────────

  /** Where the single tab stop is: a port's id, or a device head's key. */
  protected readonly cursor = signal<string | null>(null);

  /**
   * Whether a device head is something to activate. It is once the app says
   * which devices are collapsed; a map that never does keeps the heads it had
   * as plain text and the arrow keys on its ports.
   */
  protected readonly headsAreStops = computed(
    () => this.navigable() && this.nodes().some((n) => n.collapsed !== undefined),
  );

  /** The stop that is really on the page: a port whose device has since been
   *  collapsed hands the tab stop to its head, and a gone one to the first. */
  private readonly tabStop = computed(() => {
    const first = this.columnStops(this.columnsView()[0]?.index ?? 0)[0] ?? null;
    const at = this.cursor();
    if (at === null) return first;
    if (this.portIndex().has(at)) return this.stopOf(at);
    return this.headsAreStops() && this.nodes().some((n) => headKey(n.id) === at) ? at : first;
  });

  protected isCursor(portId: string): boolean {
    return this.tabStop() === portId;
  }

  protected isHeadCursor(nodeId: string): boolean {
    return this.tabStop() === headKey(nodeId);
  }

  /** A click on a line. On one that is several cables it is the worst of
   *  them, the one the line takes its tone from. */
  protected pickLink(id: string): void {
    if (!this.navigable()) return;
    const line = this.drawn().find((d) => d.id === id);
    if (!line) return;
    const link = line.links.reduce((a, b) =>
      WEIGHT[b.status ?? 'neutral'] > WEIGHT[a.status ?? 'neutral'] ? b : a,
    );
    this.selected.set(link.id);
    this.linkActivate.emit(link);
  }

  protected activateNode(node: StrctWiringNode): void {
    if (!this.headsAreStops()) return;
    this.cursor.set(headKey(node.id));
    this.nodeActivate.emit(node);
  }

  protected onHeadKeydown(event: KeyboardEvent, node: StrctWiringNode): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // Held down it would open and close the device as fast as keys repeat.
      if (!event.repeat) this.activateNode(node);
      return;
    }
    this.move(event, headKey(node.id));
  }

  protected activatePort(node: StrctWiringNode, port: StrctWiringPort): void {
    if (!this.navigable()) return;
    this.cursor.set(port.id);
    const links = this.linksOf(port.id);
    this.portActivate.emit({ node, port, links });
    // A port with one cable *is* that cable: selecting it is what both the
    // click on the line and the click on the port mean.
    if (links.length === 1) {
      this.selected.set(links[0].id);
      this.linkActivate.emit(links[0]);
    }
  }

  protected onPortKeydown(
    event: KeyboardEvent,
    node: StrctWiringNode,
    port: StrctWiringPort,
  ): void {
    if (!this.navigable()) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.activatePort(node, port);
      return;
    }
    this.move(event, port.id);
  }

  private move(event: KeyboardEvent, from: string): void {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const next = this.neighbour(from, event.key);
    if (next) this.focusStop(next);
  }

  /** Every stop of a column, in the order the columns stack them. */
  private columnStops(index: number): string[] {
    const col = this.columnsView().find((c) => c.index === index);
    const heads = this.headsAreStops();
    return (col?.nodes ?? []).flatMap((n) => [
      ...(heads ? [headKey(n.id)] : []),
      ...(n.collapsed ? [] : (n.ports ?? []).map((p) => p.id)),
    ]);
  }

  /**
   * Where a key leads. → and ← follow the cable to the port at its far end,
   * which is the question a wiring map is read to answer; with no cable that
   * way they fall through to the next column. ↑ / ↓ walk the column. From a
   * device's head they follow the first of its cables that goes that way.
   */
  private neighbour(stop: string, key: string): string | null {
    const ports = this.portIndex();
    const node = ports.get(stop)?.node ?? this.nodes().find((n) => headKey(n.id) === stop);
    if (!node) return null;
    const columnOf = this.columnOf();
    const col = columnOf.get(node.id) ?? 0;
    const inColumn = this.columnStops(col);
    const at = inColumn.indexOf(stop);
    const columns = this.columnsView().map((c) => c.index);
    const colAt = columns.indexOf(col);

    switch (key) {
      case 'ArrowDown':
        return inColumn[at + 1] ?? inColumn[0] ?? null;
      case 'ArrowUp':
        return inColumn[at - 1] ?? inColumn[inColumn.length - 1] ?? null;
      case 'Home':
        return inColumn[0] ?? null;
      case 'End':
        return inColumn[inColumn.length - 1] ?? null;
      default: {
        const forward = key === 'ArrowRight';
        const from = ports.has(stop) ? [stop] : (node.ports ?? []).map((p) => p.id);
        for (const id of from) {
          for (const l of this.linksOf(id)) {
            const far = l.from === id ? l.to : l.from;
            const farCol = columnOf.get(ports.get(far)?.node.id ?? '') ?? col;
            if (forward ? farCol > col : farCol < col) return this.stopOf(far);
          }
        }
        const next = columns[colAt + (forward ? 1 : -1)];
        return next === undefined ? null : (this.columnStops(next)[0] ?? null);
      }
    }
  }

  private focusStop(stop: string): void {
    this.cursor.set(stop);
    const el = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>(
        '[data-wiring-port], [data-wiring-head]',
      ),
    ].find(
      (n) =>
        (n.getAttribute('data-wiring-port') ??
          headKey(n.getAttribute('data-wiring-head') ?? '')) === stop,
    );
    el?.focus();
  }

  // ── The card behind a port, and behind a device (FR-81-01) ─────
  //
  // A port carries a label and a reading; what the operator asks next is the
  // card behind it — model, address, driver, the switch port heard on it —
  // and that was one click and a page away. The click is already taken
  // (`portActivate` opens the port's page), so the card is hover and focus,
  // and it answers WCAG 1.4.13 on all three counts: the pointer can travel
  // into it, Escape dismisses it, and it stays while hovered or focused.

  private readonly uid = ++wiringSeq;
  private readonly injector = inject(Injector);
  protected readonly detailAt = signal<{ kind: 'port' | 'node'; id: string } | null>(null);
  protected readonly detailPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  /** Placed, and therefore drawable: it is measured before it is shown. */
  protected readonly detailPlaced = signal(false);
  private detailAnchor: HTMLElement | null = null;
  private openTimer: ReturnType<typeof setTimeout> | null = null;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private inCard = false;
  private listening = false;

  /** The id of a port's always-present copy, unique per component instance. */
  protected detailId(portId: string): string {
    return `strct-wd-${this.uid}-${portId}`;
  }

  /** The card as a sentence — what a screen reader is handed, and what the
   *  stacked layout writes under the port, where there is no hover. */
  protected detailText(detail: StrctWiringDetail): string {
    const rows = (detail.rows ?? []).map((r) => `${r.label}: ${r.value}`).join(', ');
    return [rows, detail.note].filter(Boolean).join('. ');
  }

  private detailOf(kind: 'port' | 'node', id: string): StrctWiringDetail | null {
    if (kind === 'port') return this.portIndex().get(id)?.port.detail ?? null;
    return this.nodes().find((n) => n.id === id)?.detail ?? null;
  }

  /** The open card's title, rows and note — null when nothing is open. */
  protected readonly detailView = computed(() => {
    const at = this.detailAt();
    if (!at) return null;
    const detail = this.detailOf(at.kind, at.id);
    if (!detail) return null;
    const label =
      at.kind === 'port'
        ? (this.portIndex().get(at.id)?.port.label ?? '')
        : (this.nodes().find((n) => n.id === at.id)?.label ?? '');
    return { title: detail.title || label, rows: detail.rows ?? [], note: detail.note ?? '' };
  });

  protected hoverDetail(kind: 'port' | 'node', id: string, event: Event): void {
    if (!this.detailOf(kind, id)) return;
    const anchor = event.currentTarget as HTMLElement | null;
    this.clearTimers();
    const at = this.detailAt();
    if (at && at.kind === kind && at.id === id) return;
    this.openTimer = setTimeout(() => this.openDetail(kind, id, anchor), DETAIL_DELAY);
  }

  /** Focus is an intent, not a graze: the card appears without the delay. */
  protected onPortFocus(id: string, event: FocusEvent): void {
    this.cursor.set(id);
    if (!this.detailOf('port', id)) return;
    this.clearTimers();
    this.openDetail('port', id, event.currentTarget as HTMLElement | null);
  }

  protected onHeadFocus(id: string, event: FocusEvent): void {
    this.cursor.set(headKey(id));
    if (!this.detailOf('node', id)) return;
    this.clearTimers();
    this.openDetail('node', id, event.currentTarget as HTMLElement | null);
  }

  protected holdDetail(): void {
    this.inCard = true;
    this.clearTimers();
  }

  protected leaveDetail(fromCard = false): void {
    if (fromCard) this.inCard = false;
    if (this.inCard) return;
    // Persistent while focused: the pointer leaving a port the keyboard is
    // still on does not take the card away.
    if (
      this.detailAnchor &&
      typeof document !== 'undefined' &&
      document.activeElement === this.detailAnchor
    ) {
      return;
    }
    this.clearOpenTimer();
    this.closeTimer = setTimeout(() => this.closeDetail(), DETAIL_GRACE);
  }

  /** Dismissible, and closed by anything that moves the map under it. */
  protected closeDetail(): void {
    this.clearTimers();
    this.inCard = false;
    this.detailAnchor = null;
    this.detailPlaced.set(false);
    this.detailAt.set(null);
    this.unlisten();
  }

  private openDetail(kind: 'port' | 'node', id: string, anchor: HTMLElement | null): void {
    this.detailAnchor = anchor;
    this.detailPlaced.set(false);
    this.detailAt.set({ kind, id });
    this.listen();
    afterNextRender(() => this.placeDetail(), { injector: this.injector });
  }

  /**
   * Where the card goes: beside the port, on the side its cables do not
   * leave by when there is room there, and inside the viewport either way.
   */
  private placeDetail(): void {
    const anchor = this.detailAnchor;
    const card = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__card');
    if (!anchor || !card) return;
    const a = anchor.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = a.left - DETAIL_GAP - c.width;
    const right = a.right + DETAIL_GAP;
    const roomLeft = left >= DETAIL_EDGE;
    const roomRight = right + c.width <= vw - DETAIL_EDGE;
    const away = this.cableDirection(); // where this port's cables go
    const prefersLeft = away === 'right';
    let x: number;
    if (prefersLeft && roomLeft) x = left;
    else if (!prefersLeft && roomRight) x = right;
    else if (roomRight) x = right;
    else if (roomLeft) x = left;
    else x = Math.max(DETAIL_EDGE, Math.min(a.left, vw - DETAIL_EDGE - c.width));
    const y = Math.max(
      DETAIL_EDGE,
      Math.min(a.top + a.height / 2 - c.height / 2, vh - DETAIL_EDGE - c.height),
    );
    this.detailPos.set({ x: Math.round(x), y: Math.round(y) });
    this.detailPlaced.set(true);
  }

  /** Which way the open port's cables leave it, so the card goes the other. */
  private cableDirection(): 'left' | 'right' | null {
    const at = this.detailAt();
    if (!at || at.kind !== 'port') return null;
    const ports = this.portIndex();
    const here = ports.get(at.id);
    if (!here) return null;
    const columnOf = this.columnOf();
    const col = columnOf.get(here.node.id) ?? 0;
    for (const l of this.linksOf(at.id)) {
      const far = l.from === at.id ? l.to : l.from;
      const farCol = columnOf.get(ports.get(far)?.node.id ?? '') ?? col;
      if (farCol > col) return 'right';
      if (farCol < col) return 'left';
    }
    return null;
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.closeDetail();
  };
  private readonly onMoved = (): void => this.closeDetail();

  private listen(): void {
    if (this.listening || typeof document === 'undefined') return;
    this.listening = true;
    // On the document, because Escape has to dismiss a card the pointer
    // opened while focus is somewhere else entirely.
    document.addEventListener('keydown', this.onKey, true);
    window.addEventListener('scroll', this.onMoved, { capture: true, passive: true });
    window.addEventListener('resize', this.onMoved);
  }

  private unlisten(): void {
    if (!this.listening || typeof document === 'undefined') return;
    this.listening = false;
    document.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('scroll', this.onMoved, true);
    window.removeEventListener('resize', this.onMoved);
  }

  private clearOpenTimer(): void {
    if (this.openTimer) clearTimeout(this.openTimer);
    this.openTimer = null;
  }

  private clearTimers(): void {
    this.clearOpenTimer();
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.closeTimer = null;
  }

  // ── What it says ───────────────────────────────────────────────

  /** What a port tells assistive tech: where its cable lands, and how it is. */
  protected portSummary(node: StrctWiringNode, port: StrctWiringPort): string {
    const ports = this.portIndex();
    const out = this.linksOf(port.id)
      // A link whose far end is not on the map is not drawn, so it is not
      // announced either: the picture and the sentence say the same thing.
      .filter((l) => ports.has(l.from) && ports.has(l.to))
      .map((l) => {
        const far = l.from === port.id ? l.to : l.from;
        const end = ports.get(far);
        const where = end ? `${end.node.label} ${end.port.label}` : far;
        const tone = l.status && l.status !== 'neutral' ? `, ${l.status}` : '';
        return `${where}${tone}${l.label ? ` — ${l.label}` : ''}`;
      });
    if (!out.length) return port.unlinked ?? this.unlinkedText();
    return `→ ${out.join('; ')}`;
  }

  /**
   * What a collapsed device tells assistive tech in place of the ports it does
   * not draw: how it is, and one entry per device its cables reach.
   */
  protected nodeSummary(node: StrctWiringNode): string {
    const ports = this.portIndex();
    const reach = new Map<string, { label: string; n: number; tone: StrctStatus }>();
    for (const p of node.ports ?? []) {
      for (const l of this.linksOf(p.id)) {
        const far = ports.get(l.from === p.id ? l.to : l.from)?.node;
        if (!far || far.id === node.id) continue;
        const at = reach.get(far.id) ?? { label: far.label, n: 0, tone: 'neutral' };
        at.n++;
        at.tone = worse(at.tone, l.status ?? 'neutral');
        reach.set(far.id, at);
      }
    }
    const tone = this.nodeTone(node);
    const count = node.ports?.length ?? 0;
    const head = [
      node.sublabel,
      tone === 'neutral' ? '' : tone,
      `${count} port${count === 1 ? '' : 's'}`,
    ]
      .filter(Boolean)
      .join(', ');
    const ends = [...reach.values()].map(
      (r) =>
        `${r.label}, ${r.n} link${r.n === 1 ? '' : 's'}${r.tone === 'neutral' ? '' : `, ${r.tone}`}`,
    );
    return `${head} ${ends.length ? `→ ${ends.join('; ')}` : `— ${this.unlinkedText()}`}`;
  }

  /** A one-line summary of the whole map. */
  protected readonly ariaLabel = computed(() => {
    const given = this.label();
    const nodes = this.nodes().length;
    const ports = this.nodes().reduce((n, d) => n + (d.ports?.length ?? 0), 0);
    const links = this.links().length;
    const shape = `Wiring map: ${nodes} device${nodes === 1 ? '' : 's'}, ${ports} port${
      ports === 1 ? '' : 's'
    }, ${links} link${links === 1 ? '' : 's'}`;
    return given ? `${shape} — ${given}` : shape;
  });
}
