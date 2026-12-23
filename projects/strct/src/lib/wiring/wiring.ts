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
  /**
   * The part of the device this port is on: "NIC1", "Slot 3" (FR-96-02). The
   * ports of a device that share a group are drawn inside one labelled box, in
   * their own order, where the first of them stands.
   */
  group?: string;
  /**
   * A shape that says the port's state without a colour (FR-96-05): a glyph
   * beside it, or for `hollow` the port itself drawn as an outline.
   */
  mark?: StrctWiringMark;
  /**
   * What the mark means, "Mismatch, expected LEAF-A Eth1/6". It is the mark's
   * hover text and is read out with the port. Without one the mark's own name
   * is read, which says little.
   */
  markLabel?: string;
}

/** A state drawn on a port as a shape. */
export type StrctWiringMark = 'alert' | 'unknown' | 'clock' | 'ring' | 'hollow';

/** How a cable is drawn when its line, not its colour, says its state. */
export type StrctWiringLine = 'solid' | 'dashed' | 'dotted' | 'thin-dashed';

/** One socket on a device's faceplate, whether or not anything is known of it. */
export interface StrctWiringSlot {
  /** The id of the port in this socket, if the map has one. */
  id?: string;
  /** What is printed under it: "1", "Eth1/49". */
  label?: string;
  /** Start a new block here, as the uplinks stand apart from the access ports. */
  gapBefore?: boolean;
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
  /**
   * Every socket the device has, in order (FR-96-03). A socket whose `id` is
   * one of `ports` is drawn filled and takes that port's cables; the others are
   * drawn empty and are not stops for the keyboard. A port that no socket names
   * is drawn after them, so a wrong list never hides a cable. Leave it out for
   * a device whose model is not known: only its ports are drawn.
   */
  faceplate?: { slots: StrctWiringSlot[] };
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
  /**
   * The line the cable is drawn with, for a state that must not be a colour
   * alone (FR-96-04). Wins over `style`.
   */
  line?: StrctWiringLine;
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
/** The widest a label may be on a cable that runs down, where no strip bounds it. */
const TAG_MAX = 200;
/** Clear space between two port labels drawn side by side, in px. */
const LABEL_GAP = 4;
/** A cell this wide still shows something of a label that ends in an ellipsis. */
const LABEL_CLIP = 40;
/** How far a cable between two devices of the same row bows out with no run beside it. */
const LOOP_ROOM = 96;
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

/**
 * A clear strip between two columns of devices, along the axis the cables run:
 * x in a horizontal map, y in a vertical one.
 */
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
  line: StrctWiringLine;
  muted: boolean;
  label: string;
}

/** One place on a device: a port, or a faceplate socket with none in it. */
interface Cell {
  key: string;
  port: StrctWiringPort | null;
  label: string;
  /** The first of a block of a faceplate that is not its first block. */
  gap: boolean;
  /** Its place among the device's cells, in the order they are drawn. */
  at: number;
}

/** Cells drawn together: the ports of one group, or a run that has none. */
interface Block {
  key: string;
  group: string;
  cells: Cell[];
}

/** Which of a device's port labels are drawn, when not all of them fit. */
interface LabelPlan {
  /** Cells whose label is left to hover, focus and the screen reader. */
  off: Set<number>;
  /** Cells whose label may be wider than the cell. */
  over: Set<number>;
  /** "49–54", under a block too narrow for more. */
  ranges: { text: string; x: number; y: number }[];
}

/** A device head's key among the ports' ids, which are the consumer's own. */
const headKey = (nodeId: string): string => `\u0000${nodeId}`;

/** The line a link asks for, by either of its two names. */
const lineOf = (l: StrctWiringLink): StrctWiringLine => l.line ?? l.style ?? 'solid';

/** The worse of two tones, by the order the map paints them in. */
const worse = (a: StrctStatus, b: StrctStatus): StrctStatus => (WEIGHT[b] > WEIGHT[a] ? b : a);

interface LinkPath {
  id: string;
  /** The cables this line stands for. */
  ids: string[];
  /** The devices at its two ends. */
  nodes: string[];
  d: string;
  status: StrctStatus;
  line: StrctWiringLine;
  muted: boolean;
  curve: Cubic;
  /** The widest clear strip this cable crosses — where its label may live. */
  gap: Gap | null;
}

/** The `t` at which a cubic is nearest a given x or y — sampled, then bisected. */
function tAt(c: Cubic, axis: 'x' | 'y', v: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const d = Math.abs(pointAt(c, t)[axis] - v);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  let lo = Math.max(0, best - 1 / 60);
  let hi = Math.min(1, best + 1 / 60);
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (Math.abs(pointAt(c, lo)[axis] - v) < Math.abs(pointAt(c, hi)[axis] - v)) hi = m;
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
function widestGap(gaps: Gap[], from: number, to: number, back = false): Gap | null {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  let best: Gap | null = null;
  for (const g of gaps) {
    const l = Math.max(g.l, lo);
    const r = Math.min(g.r, hi);
    if (r - l > (best ? best.r - best.l : 0)) best = { l, r };
  }
  // A cable that loops back into its own column has no strip inside its own
  // span: it uses the one it loops into.
  if (!best && hi - lo < 1) {
    if (back) return gaps.filter((g) => g.r <= lo + 1).pop() ?? null;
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
 *
 * `orientation="vertical"` turns it into a patch panel: the devices of a
 * column stand side by side in a row, their ports along the edge the cables
 * use, and the arrow keys turn with it.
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
              class="strct-wiring__link strct-wiring__link--{{ tint(l.status) }}"
              [class.strct-wiring__link--dashed]="l.line === 'dashed'"
              [class.strct-wiring__link--dotted]="l.line === 'dotted'"
              [class.strct-wiring__link--thin-dashed]="l.line === 'thin-dashed'"
              [class.strct-wiring__link--muted]="l.muted"
              [class.strct-wiring__link--picked]="isPickedLine(l.nodes)"
              [class.strct-wiring__link--on]="isDrawnOn(l.ids)"
              [attr.d]="l.d"
              fill="none"
            />
          }
        </svg>

        @for (col of columnsView(); track col.index) {
          <div
            class="strct-wiring__col"
            role="group"
            [attr.aria-label]="col.heading || null"
            [style.--strct-wiring-devices]="vertical() ? col.nodes.length : null"
          >
            @if (col.heading) {
              <div class="strct-wiring__colhead">{{ col.heading }}</div>
            }
            @for (node of col.nodes; track node.id) {
              <div
                class="strct-wiring__node"
                [class.strct-wiring__node--compact]="node.collapsed"
                [class.strct-wiring__node--faceplate]="!!node.faceplate && !node.collapsed"
                [class.strct-wiring__node--picked]="pickedNode() === node.id"
                [style.--strct-wiring-ports]="vertical() ? node.ports.length : null"
                [style.--strct-wiring-name]="vertical() ? node.label.length : null"
                [attr.data-wiring-node]="node.id"
              >
                @if (headsAreStops()) {
                  <!-- One element whether the device is open or closed, so
                       focus stays on it when the app opens the device. -->
                  <button
                    type="button"
                    class="strct-wiring__nodehead strct-wiring__nodehead--{{
                      tint(nodeTone(node))
                    }}"
                    [class.strct-wiring__nodehead--on]="headSide(node) !== null"
                    [class.strct-wiring__nodehead--on-start]="headSide(node) === 'start'"
                    [class.strct-wiring__nodehead--on-end]="headSide(node) === 'end'"
                    [attr.data-wiring-head]="node.id"
                    [attr.aria-expanded]="folds() ? !node.collapsed : null"
                    [attr.aria-pressed]="picks() ? pickedNode() === node.id : null"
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
                    class="strct-wiring__nodehead strct-wiring__nodehead--{{
                      tint(nodeTone(node))
                    }}"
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
                    @for (block of blocksOf(node); track block.key) {
                      @if (block.group) {
                        <li
                          class="strct-wiring__group"
                          [style.flex-grow]="vertical() ? block.cells.length : null"
                        >
                          <span class="strct-wiring__grouplabel" aria-hidden="true">{{
                            block.group
                          }}</span>
                          <ul class="strct-wiring__groupports" [attr.aria-label]="block.group">
                            @for (cell of block.cells; track cell.key) {
                              <ng-container
                                [ngTemplateOutlet]="cellRow"
                                [ngTemplateOutletContext]="{ $implicit: cell, node }"
                              />
                            }
                          </ul>
                        </li>
                      } @else {
                        @for (cell of block.cells; track cell.key) {
                          <ng-container
                            [ngTemplateOutlet]="cellRow"
                            [ngTemplateOutletContext]="{ $implicit: cell, node }"
                          />
                        }
                      }
                    }
                  </ul>
                  @for (r of rangesOf(node.id); track $index) {
                    <span
                      class="strct-wiring__range"
                      aria-hidden="true"
                      [style.left.px]="r.x"
                      [style.top.px]="r.y"
                      >{{ r.text }}</span
                    >
                  }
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
              class="strct-wiring__tag strct-wiring__tag--{{ tint(t.status) }}"
              [class.strct-wiring__tag--picked]="isPickedLine(t.nodes)"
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
        } @else {
          @if (node.sublabel) {
            <span class="strct-wiring__nodesub" [title]="node.sublabel">{{ node.sublabel }}</span>
          }
          @if (node.faceplate) {
            <span class="strct-wiring__sr">{{ faceplateSummary(node) }}</span>
          }
        }
        @if (node.detail) {
          <span class="strct-wiring__sr strct-wiring__detailsr">{{ detailText(node.detail) }}</span>
        }
      </ng-template>

      <!-- One place on a device: a port, or a socket with nothing in it. -->
      <ng-template #cellRow let-cell let-node="node">
        @if (cell.port; as p) {
          <li
            class="strct-wiring__portrow"
            [class.strct-wiring__portrow--marked]="p.mark && p.mark !== 'hollow'"
            [class.strct-wiring__portrow--gap]="cell.gap"
            [class.strct-wiring__portrow--over]="labelIs('over', node.id, cell.at)"
            [class.strct-wiring__portrow--off]="labelIs('off', node.id, cell.at)"
          >
            @if (navigable()) {
              <button
                type="button"
                class="strct-wiring__port strct-wiring__port--{{ tint(p.status) }}"
                [class.strct-wiring__port--on]="isOn(p.id)"
                [class.strct-wiring__port--on-start]="sideOf(p.id) === 'start'"
                [class.strct-wiring__port--on-end]="sideOf(p.id) === 'end'"
                [class.strct-wiring__port--hollow]="p.mark === 'hollow' || p.mark === 'unknown'"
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
                  [ngTemplateOutletContext]="{ $implicit: p, node, printed: cell.label }"
                />
              </button>
            } @else {
              <span
                class="strct-wiring__port strct-wiring__port--{{ tint(p.status) }}"
                [class.strct-wiring__port--on]="isOn(p.id)"
                [class.strct-wiring__port--on-start]="sideOf(p.id) === 'start'"
                [class.strct-wiring__port--on-end]="sideOf(p.id) === 'end'"
                [class.strct-wiring__port--hollow]="p.mark === 'hollow' || p.mark === 'unknown'"
                [attr.data-wiring-port]="p.id"
                (pointerenter)="hoverDetail('port', p.id, $event)"
                (pointerleave)="leaveDetail()"
              >
                <ng-container
                  [ngTemplateOutlet]="portBody"
                  [ngTemplateOutletContext]="{ $implicit: p, node, printed: cell.label }"
                />
              </span>
            }
            @if (p.detail) {
              <span class="strct-wiring__sr strct-wiring__detailsr" [attr.id]="detailId(p.id)">{{
                detailText(p.detail)
              }}</span>
            }
          </li>
        } @else {
          <li
            class="strct-wiring__portrow strct-wiring__portrow--empty"
            [class.strct-wiring__portrow--gap]="cell.gap"
            [class.strct-wiring__portrow--over]="labelIs('over', node.id, cell.at)"
            [class.strct-wiring__portrow--off]="labelIs('off', node.id, cell.at)"
          >
            <span class="strct-wiring__slot">
              <span
                class="strct-wiring__dot"
                aria-hidden="true"
                [attr.title]="cell.label || null"
              ></span>
              <span class="strct-wiring__portlabel" [attr.title]="cell.label || null">{{
                cell.label
              }}</span>
            </span>
          </li>
        }
      </ng-template>

      <ng-template #portBody let-p let-node="node" let-printed="printed">
        @if (portPath(node, p); as path) {
          <span class="strct-wiring__sr strct-wiring__path">{{ path }}</span>
        }
        <span class="strct-wiring__dot" aria-hidden="true" [attr.title]="portTitle(p)"></span>
        <span
          class="strct-wiring__portlabel"
          [class.strct-wiring__portlabel--own]="printed !== p.label"
          [attr.title]="portTitle(p)"
          >{{ p.label }}</span
        >
        @if (printed !== p.label) {
          <!-- The socket's number, where the port has a longer name of its own. -->
          <span
            class="strct-wiring__portlabel strct-wiring__portlabel--slot"
            aria-hidden="true"
            [attr.title]="portTitle(p)"
            >{{ printed }}</span
          >
        }
        @if (p.mark && p.mark !== 'hollow') {
          <!-- Read out by the port's own sentence, so not a second time here. -->
          <span
            class="strct-wiring__mark strct-wiring__mark--{{ p.mark }}"
            aria-hidden="true"
            [attr.title]="p.markLabel || null"
          >
            @switch (p.mark) {
              @case ('alert') {
                !
              }
              @case ('unknown') {
                ?
              }
              @case ('clock') {
                <svg viewBox="0 0 14 14"><path d="M7 3V7H10.2" fill="none" /></svg>
              }
            }
          </span>
        }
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
    '[class.strct-wiring--vertical]': 'vertical()',
    // A map that scrolls has to be reachable to be scrolled; a navigable one
    // already is, through its ports.
    '[attr.tabindex]': 'scrolls() && !navigable() ? 0 : null',
    '[class.strct-wiring--one-row]': 'vertical() && columnsView().length === 1',
    '[class.strct-wiring--toneless]': "tone() === 'none'",
    '[class.strct-wiring--picking]': 'isolate() && pickedNode() !== null',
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
        color: var(--t4);
        background: currentColor;
      }
      .strct-wiring__nodehead--accent .strct-wiring__dot,
      .strct-wiring__port--accent .strct-wiring__dot {
        color: var(--acc);
      }
      .strct-wiring__nodehead--success .strct-wiring__dot,
      .strct-wiring__port--success .strct-wiring__dot {
        color: var(--success);
      }
      .strct-wiring__nodehead--warning .strct-wiring__dot,
      .strct-wiring__port--warning .strct-wiring__dot {
        color: var(--warning);
      }
      .strct-wiring__nodehead--critical .strct-wiring__dot,
      .strct-wiring__port--critical .strct-wiring__dot {
        color: var(--critical);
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
      .strct-wiring__portlabel--slot {
        display: none;
      }

      /* ── A state said by shape (FR-96-05) ──────────────────────
         Text tones only: a mark that is told from the next one by its colour
         is not told from it in greyscale. */
      .strct-wiring__port--hollow .strct-wiring__dot {
        background: transparent;
        box-shadow: inset 0 0 0 1.5px currentColor;
      }
      .strct-wiring__mark {
        flex: none;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        width: 14px;
        height: 14px;
        border: 1.5px solid var(--t1);
        border-radius: 50%;
        background: var(--bg-1);
        color: var(--t1);
        font-size: var(--text-xs);
        font-weight: 700;
        line-height: 1;
      }
      .strct-wiring__mark--ring {
        width: 9px;
        height: 9px;
        background: transparent;
      }
      .strct-wiring__mark svg {
        display: block;
        /* Over the border, so the hands are drawn from the circle's centre. */
        width: 14px;
        height: 14px;
        margin: -1.5px;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      /* ── Ports of one part of a device (FR-96-02) ────────────── */
      .strct-wiring__group {
        margin: var(--space-2);
        border: 1px solid var(--b2);
        border-radius: var(--radius-sm);
        background: var(--bg-2);
      }
      .strct-wiring__group + .strct-wiring__group {
        margin-block-start: 0;
      }
      .strct-wiring__grouplabel {
        display: block;
        padding: var(--space-1) var(--space-3) 0;
        font-size: var(--text-xs);
        font-weight: 600;
        color: var(--t2);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .strct-wiring__groupports {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      /* ── A socket with no port in it (FR-96-03) ────────────────
         In a column it is a mark in the list, not a row to read. */
      .strct-wiring__slot {
        position: relative;
        display: flex;
        align-items: center;
        height: 9px;
        padding-inline: var(--space-3);
      }
      .strct-wiring__slot .strct-wiring__dot {
        color: var(--b3);
        background: transparent;
        box-shadow: inset 0 0 0 1px currentColor;
      }
      .strct-wiring__slot .strct-wiring__portlabel {
        position: absolute;
        width: 1px;
        height: 1px;
        clip-path: inset(50%);
      }
      .strct-wiring__portrow--gap {
        margin-block-start: var(--space-3);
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
      /* FR-96-04: told apart without a colour. The dots are the round caps of
         dashes shorter than the stroke is wide. */
      .strct-wiring__link--dotted {
        stroke-dasharray: 0.5 4.5;
      }
      .strct-wiring__link--thin-dashed {
        stroke-width: 0.9;
        stroke-dasharray: 4 5;
        stroke-linecap: butt;
      }
      .strct-wiring--toneless .strct-wiring__link {
        stroke: var(--t1);
      }
      .strct-wiring--toneless .strct-wiring__port .strct-wiring__dot,
      .strct-wiring--toneless .strct-wiring__nodehead .strct-wiring__dot {
        color: var(--t1);
      }
      /* FR-95-03: there, in its tone, and not what is being read. */
      .strct-wiring__link--muted:not(.strct-wiring__link--on) {
        stroke-width: 1;
        opacity: 0.35;
      }
      .strct-wiring__link--on {
        stroke-width: calc(var(--data-stroke-sm) + 1);
      }
      .strct-wiring__link--on.strct-wiring__link--thin-dashed {
        stroke-width: 1.6;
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

      /* ── One device at a time (FR-96-06) ───────────────────────
         Classes and paint only: nothing here moves a box, so picking a device
         measures nothing and redraws no cable. The selected cable stays, as it
         does among muted ones. */
      .strct-wiring__node--picked {
        border-color: var(--t1);
        box-shadow: 0 0 0 1.5px var(--t1);
      }
      .strct-wiring--picking .strct-wiring__link:not(.strct-wiring__link--on) {
        opacity: 0.1;
      }
      .strct-wiring__link.strct-wiring__link--picked:not(.strct-wiring__link--on) {
        stroke-width: calc(var(--data-stroke-sm) + 1);
      }
      .strct-wiring__link--picked.strct-wiring__link--thin-dashed:not(.strct-wiring__link--on) {
        stroke-width: 1.6;
      }
      .strct-wiring--picking
        .strct-wiring__link.strct-wiring__link--picked:not(.strct-wiring__link--on) {
        opacity: 1;
      }
      /* The words of a cable that has receded are still on both of its ports. */
      .strct-wiring--picking
        .strct-wiring__tag:not(.strct-wiring__tag--picked):not(.strct-wiring__tag--on) {
        opacity: 0;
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

      /* ── A patch panel (FR-96-01) ──────────────────────────────
         Rows of devices with the run between them. Only where there is room
         for a picture: under it the map is the same list a horizontal one
         becomes, so none of these rules has to be undone there. */
      @container (width > 560px) {
        .strct-wiring--vertical {
          /* More ports than the width holds scroll instead of overlapping. */
          overflow-x: auto;
          padding: 2px;
        }
        .strct-wiring--vertical .strct-wiring__map {
          flex-direction: column;
          align-items: stretch;
          gap: var(--strct-wiring-gap, 330px);
          min-width: min-content;
        }
        /* With one row there is no run, and a cable inside it still bows. */
        .strct-wiring--one-row .strct-wiring__map {
          padding-block-end: 80px;
        }
        .strct-wiring--vertical .strct-wiring__col {
          max-width: none;
          display: grid;
          grid-template-columns: repeat(var(--strct-wiring-devices), minmax(min-content, 1fr));
          align-items: start;
          gap: var(--space-2);
        }
        .strct-wiring--vertical .strct-wiring__col:first-of-type {
          align-items: end;
        }
        .strct-wiring--vertical .strct-wiring__colhead {
          grid-column: 1 / -1;
        }
        /* Below the top row the heading goes under the devices, off the run. */
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__colhead {
          grid-row: 2;
        }
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) {
          column-gap: var(--space-4);
        }

        /* The device. In the top row it is as wide as its ports ask for and
           stands in the middle of its share; below it a switch takes all. */
        .strct-wiring--vertical .strct-wiring__node {
          position: relative;
          display: flex;
          flex-direction: column;
          overflow: visible;
          margin: 0;
        }
        .strct-wiring--vertical
          .strct-wiring__col:first-of-type
          .strct-wiring__node:not(.strct-wiring__node--faceplate) {
          justify-self: center;
          width: 100%;
          min-width: fit-content;
          max-width: calc(var(--strct-wiring-ports, 1) * 52px);
        }
        .strct-wiring--vertical .strct-wiring__node.strct-wiring__node--compact {
          min-width: min-content;
          max-width: 180px;
        }
        .strct-wiring--vertical .strct-wiring__node--compact .strct-wiring__nodehead {
          min-width: min(calc(var(--strct-wiring-name, 8) * 1ch + 44px), 160px);
        }
        .strct-wiring--vertical .strct-wiring__nodehead {
          /* What tells hv-node-01 from hv-node-02 is the end of the name, so a
             name keeps its width, up to a limit: past it a long one ends in an
             ellipsis before it pushes the next device out of the row. */
          contain: inline-size;
          font-size: var(--text-md);
          min-width: min(calc(var(--strct-wiring-name, 8) * 1ch + 18px), 132px);
          box-sizing: border-box;
          align-items: center;
          justify-content: center;
          gap: 0 var(--space-2);
          padding: 6px var(--space-2);
          border-block-end: 0;
          border-radius: inherit;
          text-align: center;
        }
        .strct-wiring--vertical .strct-wiring__node--compact .strct-wiring__nodelabel {
          flex: 0 1 auto;
        }
        .strct-wiring--vertical .strct-wiring__nodesub {
          flex: 1 0 100%;
          margin: 0;
          line-height: 1.4;
        }
        /* The ports are on the edge that faces the run: the lower one in the
           top row, the upper one below it. */
        .strct-wiring--vertical
          .strct-wiring__col:not(:first-of-type)
          .strct-wiring__node:not(.strct-wiring__node--compact) {
          flex-direction: column-reverse;
        }
        .strct-wiring--vertical .strct-wiring__ports,
        .strct-wiring--vertical .strct-wiring__groupports {
          display: flex;
          align-items: stretch;
        }
        .strct-wiring--vertical .strct-wiring__col:first-of-type .strct-wiring__ports {
          gap: 4px;
          padding: 0 3px 3px;
        }
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__ports {
          gap: 4px 0;
        }
        .strct-wiring--vertical .strct-wiring__node--faceplate .strct-wiring__ports {
          gap: 0;
          padding-inline: 12px;
        }

        /* One group is one box, as wide as its share of the ports. */
        .strct-wiring--vertical .strct-wiring__group {
          flex: 1 1 0;
          min-width: min-content;
          margin: 0;
          border-radius: var(--radius-sm);
        }
        .strct-wiring--vertical .strct-wiring__grouplabel {
          contain: inline-size;
          padding: 5px 2px 0;
          text-align: center;
          font-size: var(--text-sm);
          color: var(--t1);
        }

        /* A port: its label over its socket, or under it below the top row.
           The label sits in the middle of the cell and the mark beside it, so
           a mark never moves the number it is about. */
        .strct-wiring--vertical .strct-wiring__portrow {
          display: flex;
          flex: 1 1 0;
          min-width: 14px;
        }
        .strct-wiring--vertical .strct-wiring__node--faceplate .strct-wiring__portrow {
          min-width: 7px;
        }
        /* Where the device is as wide as its labels, so is each of its cells. */
        .strct-wiring--vertical
          .strct-wiring__col:first-of-type
          .strct-wiring__node:not(.strct-wiring__node--faceplate)
          .strct-wiring__portrow {
          flex-basis: auto;
        }
        /* Room for a mark beside the number without covering the next one. */
        .strct-wiring--vertical .strct-wiring__portrow.strct-wiring__portrow--marked {
          min-width: 30px;
        }
        .strct-wiring--vertical .strct-wiring__portrow--gap {
          margin-block-start: 0;
          margin-inline-start: 16px;
        }
        .strct-wiring--vertical .strct-wiring__port,
        .strct-wiring--vertical .strct-wiring__slot {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, auto) minmax(0, 1fr);
          grid-template-rows: 16px auto;
          align-items: center;
          gap: 3px 1px;
          width: 100%;
          height: auto;
          padding: 5px 0 0;
        }
        .strct-wiring--vertical .strct-wiring__portrow .strct-wiring__dot {
          grid-column: 1 / -1;
          grid-row: 2;
          justify-self: center;
          width: min(12px, 71%);
          height: 20px;
          border-radius: var(--radius-xs);
        }
        .strct-wiring--vertical .strct-wiring__port--neutral .strct-wiring__dot {
          color: var(--t3);
        }
        .strct-wiring--vertical.strct-wiring--toneless
          .strct-wiring__port--neutral
          .strct-wiring__dot {
          color: var(--t1);
        }
        .strct-wiring--vertical .strct-wiring__portlabel,
        .strct-wiring--vertical .strct-wiring__slot .strct-wiring__portlabel {
          position: static;
          grid-column: 2;
          grid-row: 1;
          justify-self: center;
          max-width: 100%;
          width: auto;
          height: auto;
          clip-path: none;
          font-size: var(--text-sm);
          font-weight: 600;
          line-height: 16px;
        }
        .strct-wiring--vertical .strct-wiring__mark {
          /* Out of the flow, in its grid area: it asks for no width there. Both
             lines of the area are named, because out of the flow a missing one
             is the edge of the port and not the next line. */
          position: absolute;
          grid-column: 3 / 4;
          grid-row: 1 / 2;
          inset-block: 0;
          inset-inline-start: 0;
          margin-block: auto;
          z-index: 1;
        }
        /* The socket reaches the edge of the device, through the box it is
           in, because that is where the cable is. */
        .strct-wiring--vertical .strct-wiring__col:first-of-type .strct-wiring__port,
        .strct-wiring--vertical .strct-wiring__col:first-of-type .strct-wiring__slot {
          margin-block-end: -4px;
        }
        .strct-wiring--vertical
          .strct-wiring__col:first-of-type
          .strct-wiring__group
          .strct-wiring__port {
          margin-block-end: -5px;
        }

        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__port,
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__slot {
          grid-template-rows: auto 16px;
          align-content: start;
          padding-block: 4px 0;
        }
        .strct-wiring--vertical
          .strct-wiring__col:not(:first-of-type)
          .strct-wiring__portrow
          .strct-wiring__dot {
          grid-row: 1;
          height: 14px;
        }
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__portlabel,
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__mark {
          grid-row: 2 / 3;
        }
        .strct-wiring--vertical .strct-wiring__col:not(:first-of-type) .strct-wiring__portlabel {
          font-size: var(--text-xs);
          font-weight: 400;
          color: var(--t2);
        }
        /* A port heard on a switch is an outline, and a marked one is a broken
           outline. On a faceplate a port is the filled one among the empty. */
        .strct-wiring--vertical
          .strct-wiring__col:not(:first-of-type)
          .strct-wiring__node:not(.strct-wiring__node--faceplate)
          .strct-wiring__port
          .strct-wiring__dot {
          background: var(--bg-2);
          box-shadow: none;
          border: 1.2px solid currentColor;
          box-sizing: border-box;
        }
        .strct-wiring--vertical
          .strct-wiring__col:not(:first-of-type)
          .strct-wiring__node:not(.strct-wiring__node--faceplate)
          .strct-wiring__port--hollow
          .strct-wiring__dot {
          border-style: dashed;
        }
        .strct-wiring--vertical .strct-wiring__slot .strct-wiring__dot {
          color: var(--b3);
          background: var(--bg-2);
        }

        /* The name a socket's number stands for is read, not drawn; so is the
           reading beside a port, which has no room here. */
        .strct-wiring--vertical .strct-wiring__portlabel--slot {
          display: block;
        }
        .strct-wiring--vertical .strct-wiring__portmeta,
        .strct-wiring--vertical .strct-wiring__portlabel.strct-wiring__portlabel--own {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          overflow: hidden;
          clip-path: inset(50%);
        }

        /* Labels that do not all fit (FR-96-03). Transparent, not hidden: what
           is hidden is not part of the port's accessible name. */
        .strct-wiring--vertical .strct-wiring__portrow--over .strct-wiring__portlabel,
        .strct-wiring--vertical .strct-wiring__portrow--off .strct-wiring__portlabel {
          grid-column: 1 / -1;
          max-width: none;
          overflow: visible;
        }
        .strct-wiring--vertical .strct-wiring__portrow--off .strct-wiring__portlabel {
          opacity: 0;
          pointer-events: none;
        }
        .strct-wiring--vertical .strct-wiring__portrow--off:hover .strct-wiring__portlabel,
        .strct-wiring--vertical
          .strct-wiring__portrow--off
          .strct-wiring__port:focus-visible
          .strct-wiring__portlabel {
          opacity: 1;
          position: relative;
          z-index: 2;
          margin-inline: -4px;
          padding-inline: 4px;
          background: var(--bg-1);
          color: var(--t1);
        }
        .strct-wiring--vertical .strct-wiring__range {
          position: absolute;
          transform: translateX(-50%);
          font-size: var(--text-xs);
          line-height: 16px;
          color: var(--t2);
          white-space: nowrap;
          pointer-events: none;
        }
        .strct-wiring--vertical .strct-wiring__col:first-of-type .strct-wiring__range {
          font-size: var(--text-sm);
          font-weight: 600;
          color: var(--t1);
        }

        /* The rail of a selected port lies along the edge its cable uses. */
        .strct-wiring--vertical .strct-wiring__nodehead--on::after,
        .strct-wiring--vertical .strct-wiring__port--on::after {
          inset: auto 0;
          width: auto;
          height: 3px;
        }
        .strct-wiring--vertical .strct-wiring__nodehead--on-start::after,
        .strct-wiring--vertical .strct-wiring__port--on-start::after {
          inset-block-start: 0;
        }
        .strct-wiring--vertical .strct-wiring__nodehead--on-end::after,
        .strct-wiring--vertical .strct-wiring__port--on-end::after {
          inset-block-end: 0;
        }

        /* The cables run three times as far, and are drawn that much bolder. */
        .strct-wiring--vertical .strct-wiring__link {
          stroke-width: calc(var(--data-stroke-sm) * 1.5);
        }
        .strct-wiring--vertical .strct-wiring__link--muted:not(.strct-wiring__link--on) {
          stroke-width: 1;
        }
        .strct-wiring--vertical .strct-wiring__link--dashed {
          stroke-dasharray: 7 6;
          stroke-linecap: butt;
        }
        .strct-wiring--vertical .strct-wiring__link--dotted {
          stroke-dasharray: 1.5 6;
        }
        .strct-wiring--vertical .strct-wiring__link--thin-dashed {
          stroke-width: 1.1;
          opacity: 0.9;
        }
        .strct-wiring--vertical .strct-wiring__link.strct-wiring__link--picked,
        .strct-wiring--vertical .strct-wiring__link.strct-wiring__link--on {
          stroke-width: calc(var(--data-stroke-sm) + 2);
        }
        .strct-wiring--vertical
          .strct-wiring__link--thin-dashed.strct-wiring__link.strct-wiring__link--picked,
        .strct-wiring--vertical
          .strct-wiring__link--thin-dashed.strct-wiring__link.strct-wiring__link--on {
          stroke-width: 1.9;
        }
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
        /* Written on the device and on its box here, so only read. */
        .strct-wiring__sr.strct-wiring__path {
          position: absolute;
          width: 1px;
          height: 1px;
          clip-path: inset(50%);
        }
        /* Nothing to say about each of them; the device says how many. */
        .strct-wiring__portrow--empty {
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
  /**
   * Which way the cables run. `vertical` stands the devices of column 0 side
   * by side in the top row and those of column 1 in the row under it, with
   * their ports along the edge that faces the run (FR-96-01). ← and → then walk
   * a row, and ↑ and ↓ follow the cable.
   */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /**
   * `none` draws every cable, port and label in the text colour whatever its
   * `status` is, for a map whose lines and marks say the state (FR-96-04). The
   * status is still read out.
   */
  readonly tone = input<'status' | 'none'>('status');
  /**
   * The picked device's id (FR-96-06). Two-way. The cables that touch it are
   * drawn strong and the others recede, and its frame is drawn strong. Binding
   * it, to `null` or to an id, makes every device head in a `navigable` map
   * something to activate: activating one picks it, activating it again
   * clears it.
   */
  readonly picked = model<string | null | undefined>(undefined);
  /** The link a click, or Enter / Space on one of its ports, acted on. */
  readonly linkActivate = output<StrctWiringLink>();
  /** The port a click, or Enter / Space, acted on — with the links it carries. */
  readonly portActivate = output<StrctWiringPortEvent>();
  /**
   * The device whose head a click, or Enter / Space, acted on (FR-95-04). The
   * map opens nothing itself: set `collapsed` on the nodes you pass.
   *
   * Needs `navigable`, and either a device that sets `collapsed` or a bound
   * `picked`. A map with neither keeps plain heads and the arrow keys it had.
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

  protected readonly vertical = computed(() => this.orientation() === 'vertical');

  /** A tone as it is drawn: none of them, on a map that says it in shapes. */
  protected tint(status: StrctStatus | undefined): StrctStatus {
    return this.tone() === 'none' ? 'neutral' : (status ?? 'neutral');
  }

  /**
   * What each device draws, in order: its faceplate's sockets, or its ports,
   * with the ports of one group together where the first of them stands.
   */
  private readonly layout = computed(() => {
    const out = new Map<string, Block[]>();
    for (const node of this.nodes()) {
      const ports = node.ports ?? [];
      const blocks: Block[] = [];
      let at = 0;
      const cellOf = (port: StrctWiringPort): Cell => ({
        key: `port ${port.id}`,
        port,
        label: port.label,
        gap: false,
        at: 0,
      });
      if (node.faceplate) {
        const left = new Map(ports.map((p) => [p.id, p]));
        const cells = (node.faceplate.slots ?? []).map((slot, i): Cell => {
          const port = slot.id === undefined ? undefined : left.get(slot.id);
          if (port) left.delete(port.id);
          return {
            key: port ? `port ${port.id}` : `slot ${i}`,
            port: port ?? null,
            label: slot.label ?? port?.label ?? '',
            gap: i > 0 && !!slot.gapBefore,
            at: 0,
          };
        });
        // Heard on a socket the list does not have: drawn all the same.
        [...left.values()].forEach((p, i) =>
          cells.push({ ...cellOf(p), gap: i === 0 && cells.length > 0 }),
        );
        blocks.push({ key: 'faceplate', group: '', cells });
      } else {
        const boxes = new Map<string, Block>();
        for (const port of ports) {
          const group = port.group ?? '';
          let block = group ? boxes.get(group) : blocks[blocks.length - 1];
          if (!block || block.group !== group) {
            block = { key: group ? `group ${group}` : `run ${port.id}`, group, cells: [] };
            blocks.push(block);
            if (group) boxes.set(group, block);
          }
          block.cells.push(cellOf(port));
        }
      }
      for (const b of blocks) for (const c of b.cells) c.at = at++;
      out.set(node.id, blocks);
    }
    return out;
  });

  protected blocksOf(node: StrctWiringNode): Block[] {
    return this.layout().get(node.id) ?? [];
  }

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
        if (line.line !== lineOf(l)) line.line = 'solid';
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
          line: lineOf(l),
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

  /** Whether the app binds `picked`, which is what makes a head pick. */
  protected readonly picks = computed(() => this.picked() !== undefined);

  /** The picked device, or null when it names one this map is not drawing,
   *  so a page that no longer has it does not dim everything. */
  protected readonly pickedNode = computed(() => {
    const id = this.picked();
    return this.nodes().some((n) => n.id === id) ? (id ?? null) : null;
  });

  protected isPickedLine(nodes: string[]): boolean {
    const id = this.pickedNode();
    return id !== null && nodes.includes(id);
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
      // Down a page the two leave by the edge their ports are on.
      const side = this.vertical() && ca !== this.columnsView()[0]?.index ? 'start' : 'end';
      sides.set(link.from, side);
      sides.set(link.to, side);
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
    const none = this.tone() === 'none';
    const tone = none ? 'neutral' : this.selectedStatus();
    return {
      line: none
        ? 'var(--t1)'
        : tone === 'neutral'
          ? 'var(--t3)'
          : `var(--${tone === 'accent' ? 'acc' : tone})`,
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
      this.orientation();
      queueMicrotask(() => {
        this.watch();
        this.measure();
      });
    });
  }

  // ── Geometry ───────────────────────────────────────────────────

  /** Measured cable geometry — recomputed whenever the ports move or resize. */
  protected readonly linkPaths = signal<LinkPath[]>([]);
  protected readonly viewBox = signal('0 0 0 0');
  /** Label positions, by link id — set once the labels have been measured. */
  private readonly tagAt = signal<Map<string, { x: number; y: number }>>(new Map());
  /** Whether a vertical map holds more ports than its container is wide. */
  protected readonly scrolls = signal(false);
  /** Whether the labels have been placed from their own rendered size. */
  protected readonly measured = signal(false);

  /**
   * Every label that has room, with the tone of its own cable and the width
   * of the run it has to live in.
   */
  protected readonly tagsView = computed(() => {
    const at = this.tagAt();
    const strips = new Map(this.linkPaths().map((p) => [p.id, p.gap]));
    // The strip bounds a label by its width only where the cables run across.
    const down = this.vertical();
    const room = (id: string) => {
      const g = strips.get(id);
      return !g ? 0 : down ? TAG_MAX : g.r - g.l - 2 * TAG_PAD;
    };
    return this.drawn()
      .filter((l) => !!l.label && !l.muted && room(l.id) >= MIN_TAG)
      .map((l) => ({
        id: l.id,
        ids: l.links.map((k) => k.id),
        nodes: [l.from.node, l.to.node],
        label: l.label,
        status: l.status,
        max: Math.round(room(l.id)),
        x: at.get(l.id)?.x ?? 0,
        y: at.get(l.id)?.y ?? 0,
      }));
  });

  private sizes: ResizeObserver | null = null;
  private watched = new Set<Element>();

  private observe(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.sizes = new ResizeObserver(() => this.measure());
    this.destroyRef.onDestroy(() => this.sizes?.disconnect());
    this.watch();
    this.measure();
    // A label is measured in the face it is drawn in, which can arrive late.
    if (typeof document !== 'undefined' && document.fonts?.status === 'loading') {
      void document.fonts.ready.then(() => this.measure());
    }
  }

  /**
   * Observe what is on the page now. A map often gets its devices after it is
   * first drawn, and rows come and go with them. An element already observed is
   * left alone: observing it again reports it again.
   */
  private watch(): void {
    if (!this.sizes) return;
    const map = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__map');
    // The port rows, not the labels: a label's position is written back, and
    // observing it would chase its own tail.
    const now = new Set<Element>(
      map ? [map, ...map.querySelectorAll('.strct-wiring__port, .strct-wiring__slot')] : [],
    );
    for (const el of this.watched) if (!now.has(el)) this.sizes.unobserve(el);
    for (const el of now) if (!this.watched.has(el)) this.sizes.observe(el);
    this.watched = now;
  }

  /** Whether the container is too narrow for a picture, and the map a list. */
  private isStacked(map: HTMLElement): boolean {
    const svg = map.querySelector('.strct-wiring__links');
    return !!svg && getComputedStyle(svg).display === 'none';
  }

  /**
   * One curve per cable, from the real port rows: it leaves the device card's
   * inline edge at the port's own centre line, and arrives at the other port's
   * centre line. Both control points sit on those centre lines, so the cable
   * leaves and arrives horizontally instead of stabbing the card. A vertical
   * map is the same drawing with its axes swapped: `along` is the axis the
   * cables run on, `across` the one the ports are spread over.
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

    const down = this.vertical();
    const span = (r: DOMRect): Gap =>
      down
        ? { l: r.top - base.top, r: r.bottom - base.top }
        : { l: r.left - base.left, r: r.right - base.left };
    const across = (r: DOMRect): number =>
      down ? r.left + r.width / 2 - base.left : r.top + r.height / 2 - base.top;

    // Read by attribute rather than through a selector: a port id is the
    // consumer's string, and CSS.escape is not everywhere (jsdom has none).
    const anchors = new Map<string, Gap & { at: number }>();
    for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-port]')) {
      const id = el.getAttribute('data-wiring-port');
      if (!id) continue;
      const card = el.closest<HTMLElement>('.strct-wiring__node') ?? el;
      anchors.set(id, {
        ...span(card.getBoundingClientRect()),
        at: across(el.getBoundingClientRect()),
      });
    }

    // A collapsed device is one anchor: every cable of it lands on its head.
    for (const el of map.querySelectorAll<HTMLElement>('.strct-wiring__node--compact')) {
      const r = el.getBoundingClientRect();
      anchors.set(headKey(el.getAttribute('data-wiring-node') ?? ''), {
        ...span(r),
        at: across(r),
      });
    }

    // The clear strips: the devices occupy bands along the run, and what is
    // left between them is where a label can live without covering anything. A
    // strip is defined by that axis alone, so a label narrower than its strip
    // cannot land on a device however tall the strip's neighbours are.
    const bands: Gap[] = [];
    for (const card of map.querySelectorAll<HTMLElement>('.strct-wiring__node')) {
      bands.push(span(card.getBoundingClientRect()));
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
    // leaving "the inline end" of a card leaves its left edge under RTL. The
    // rows of a vertical map go down in either direction.
    const flow = !down && getComputedStyle(map).direction === 'rtl' ? -1 : 1;
    const columnOf = this.columnOf();
    const first = this.columnsView()[0]?.index ?? 0;
    const paths: LinkPath[] = [];
    for (const link of this.drawable()) {
      const a = anchors.get(link.from.key);
      const b = anchors.get(link.to.key);
      if (!a || !b) continue;
      const ca = columnOf.get(link.from.node) ?? 0;
      const cb = columnOf.get(link.to.node) ?? 0;
      let m1: number;
      let m2: number;
      let k1: number;
      let k2: number;
      let back = false;
      if (ca === cb) {
        // Same column: both ends leave by the inline end and the cable loops
        // back, so it is never drawn through the card it starts in. In a
        // vertical map they leave by the edge the ports are on, which is the
        // upper one below the top row, and bow no further than the run there.
        back = down && ca !== first;
        const out = back ? -1 : flow;
        m1 = out > 0 ? a.r : a.l;
        m2 = out > 0 ? b.r : b.l;
        let reach = Math.max(MIN_REACH * 2, Math.abs(b.at - a.at) * 0.5);
        if (down) {
          const run = back
            ? gaps.filter((g) => g.r <= Math.min(m1, m2) + 1).pop()
            : gaps.find((g) => g.l >= Math.max(m1, m2) - 1);
          reach = Math.min(reach, run ? run.r - run.l : LOOP_ROOM);
        }
        k1 = out * reach;
        k2 = out * reach;
      } else {
        // Which column is further along is logical; which way that is in x is
        // not, so the direction of travel is the two combined.
        const dir = cb > ca ? flow : -flow;
        m1 = dir > 0 ? a.r : a.l;
        m2 = dir > 0 ? b.l : b.r;
        const reach = Math.max(MIN_REACH, Math.abs(m2 - m1) * 0.5);
        k1 = dir * reach;
        k2 = -dir * reach;
      }
      const curve: Cubic = down
        ? {
            x1: round(a.at),
            y1: round(m1),
            cx1: round(a.at),
            cy1: round(m1 + k1),
            cx2: round(b.at),
            cy2: round(m2 + k2),
            x2: round(b.at),
            y2: round(m2),
          }
        : {
            x1: round(m1),
            y1: round(a.at),
            cx1: round(m1 + k1),
            cy1: round(a.at),
            cx2: round(m2 + k2),
            cy2: round(b.at),
            x2: round(m2),
            y2: round(b.at),
          };
      paths.push({
        id: link.id,
        ids: link.links.map((l) => l.id),
        nodes: [link.from.node, link.to.node],
        d: `M ${curve.x1} ${curve.y1} C ${curve.cx1} ${curve.cy1}, ${curve.cx2} ${curve.cy2}, ${curve.x2} ${curve.y2}`,
        status: link.status,
        line: link.line,
        muted: link.muted,
        curve,
        gap: down ? widestGap(gaps, curve.y1, curve.y2, back) : widestGap(gaps, curve.x1, curve.x2),
      });
    }
    this.linkPaths.set(paths);
    this.scrolls.set(down && root.scrollWidth > root.clientWidth + 1);
    this.planLabels(map);
    // A label is sized by the run it was just given, so its placement waits
    // for the frame that applies that width — a microtask can run before
    // Angular has written it, and the label would then be measured at its
    // natural width and placed for a box it does not have.
    const place = () => this.placeTags(base.width, base.height);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else queueMicrotask(place);
  }

  /**
   * A label sits on its own cable, inside the clear strip that cable crosses,
   * at the first spot along it that clears every label already placed. The
   * worst links go first, so a critical label keeps the middle of its strip
   * and an agreeing one moves aside.
   */
  private placeTags(width: number, height: number): void {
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

    const down = this.vertical();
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
      const half = down ? halfH : halfW;
      const lo = strip.l + half;
      const hi = Math.max(lo, strip.r - half);
      let best: { p: { x: number; y: number }; r: Rect } | null = null;
      let bestOverlap = Infinity;
      for (const spot of TAG_SPOTS) {
        const target = Math.min(Math.max(strip.l + (strip.r - strip.l) * spot, lo), hi);
        const p = pointAt(curve, tAt(curve, down ? 'y' : 'x', target));
        // A cable near the side of the map keeps its label inside the map.
        if (down) p.x = Math.max(halfW, Math.min(p.x, width - halfW));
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

  // ── Port labels side by side (FR-96-03) ────────────────────────
  //
  // Across a row the labels stand next to each other, and 48 of them do not
  // fit under 48 sockets. Which ones are drawn is read from their rendered
  // widths, in blocks; what is not drawn is still in the port's title, in its
  // sentence, and shown while it is hovered or focused.

  private readonly plans = signal<Map<string, LabelPlan>>(new Map());

  protected labelIs(what: 'off' | 'over', nodeId: string, at: number): boolean {
    return this.plans().get(nodeId)?.[what].has(at) ?? false;
  }

  protected rangesOf(nodeId: string): LabelPlan['ranges'] {
    return this.plans().get(nodeId)?.ranges ?? [];
  }

  private planLabels(map: HTMLElement): void {
    const plans = new Map<string, LabelPlan>();
    if (this.vertical() && !this.isStacked(map)) {
      for (const el of map.querySelectorAll<HTMLElement>('[data-wiring-node]')) {
        const id = el.getAttribute('data-wiring-node') ?? '';
        const rows = [...el.querySelectorAll<HTMLElement>('.strct-wiring__portrow')];
        if (rows.length) plans.set(id, this.planDevice(el, rows, this.layout().get(id) ?? []));
      }
    }
    // Written only when it says something else, so it settles in one pass.
    const text = (m: Map<string, LabelPlan>) =>
      JSON.stringify([...m].map(([id, p]) => [id, [...p.off], [...p.over], p.ranges]));
    if (text(plans) !== text(this.plans())) this.plans.set(plans);
  }

  private planDevice(el: HTMLElement, rows: HTMLElement[], blocks: Block[]): LabelPlan {
    const plan: LabelPlan = { off: new Set(), over: new Set(), ranges: [] };
    const card = el.getBoundingClientRect();
    /** Where the last label drawn on this device ends. */
    let end = -Infinity;
    for (const block of blocks) {
      // A faceplate's gap starts a run of its own.
      const runs: Cell[][] = [];
      for (const c of block.cells) {
        if (c.gap || !runs.length) runs.push([]);
        runs[runs.length - 1].push(c);
      }
      for (const run of runs) {
        const cells = run.flatMap((c) => {
          const row = rows[c.at];
          const label = row?.querySelector<HTMLElement>(
            '.strct-wiring__portlabel:not(.strct-wiring__portlabel--own)',
          );
          if (!row || !label) return [];
          const r = row.getBoundingClientRect();
          return [{ at: c.at, text: c.label, x: r.left + r.width / 2, r, w: label.scrollWidth }];
        });
        if (cells.length !== run.length) continue;
        const cell = cells[0].r.width;
        const last = cells[cells.length - 1];
        const widest = Math.max(...cells.map((c) => c.w));
        const box = (rows[run[0].at].closest('.strct-wiring__group') ?? el).getBoundingClientRect();
        // Under a right-to-left page the first cell is the rightmost one.
        const from = Math.min(cells[0].r.left, last.r.left);
        const to = Math.max(cells[0].r.right, last.r.right);
        if (widest + LABEL_GAP <= cell) {
          end = Math.max(end, to);
          continue;
        }

        // Not all of them: every n-th, spaced as a ruler is rather than as a
        // line of text, and always the first.
        const pitch = cells.length > 1 ? Math.abs(cells[1].x - cells[0].x) : cell;
        let step = 2;
        while (step < cells.length && step * pitch < widest * 4) step *= 2;
        if (step < cells.length) {
          const shown = cells.filter((_, i) => i === 0 || (i + 1) % step === 0);
          const clear = (a: { x: number; w: number }, b: { x: number; w: number }) =>
            Math.abs(a.x - b.x) >= (a.w + b.w) / 2 + LABEL_GAP;
          const inside = (c: { x: number; w: number }) =>
            c.x - c.w / 2 >= box.left && c.x + c.w / 2 <= box.right;
          if (!clear(shown[0], shown[1]) || !inside(shown[0])) shown.shift();
          if (shown.length && !inside(shown[shown.length - 1])) shown.pop();
          const keep = new Set(shown.map((c) => c.at));
          for (const c of cells) (keep.has(c.at) ? plan.over : plan.off).add(c.at);
          end = Math.max(end, ...shown.map((c) => c.x + c.w / 2));
          continue;
        }

        // Too few for a ruler: the block's two ends in one label, "49–54".
        const text = cells.length > 1 ? `${cells[0].text}–${last.text}` : cells[0].text;
        const wide = cells.length > 1 ? cells[0].w + last.w + 8 : cells[0].w;
        const mid = (from + to) / 2;
        const labelled = !!cells[0].text && !!last.text;
        if (
          labelled &&
          mid - wide / 2 >= Math.max(box.left, end + LABEL_GAP) &&
          mid + wide / 2 <= box.right &&
          (cells.length > 2 || cell < LABEL_CLIP)
        ) {
          for (const c of cells) plan.off.add(c.at);
          const y = rows[run[0].at]
            .querySelector('.strct-wiring__portlabel:not(.strct-wiring__portlabel--own)')!
            .getBoundingClientRect();
          plan.ranges.push({
            text,
            x: round(mid - card.left - el.clientLeft),
            y: round(y.top - card.top - el.clientTop),
          });
          end = mid + wide / 2;
        } else if (cell < LABEL_CLIP) {
          // No room for a word of any of them.
          for (const c of cells) plan.off.add(c.at);
        }
        // Otherwise each keeps its own cell and ends in an ellipsis.
      }
    }
    return plan;
  }

  // ── Selection and keyboard ─────────────────────────────────────

  /** Where the single tab stop is: a port's id, or a device head's key. */
  protected readonly cursor = signal<string | null>(null);

  /**
   * Whether a device head is something to activate. It is once the app says
   * which devices are collapsed, or binds `picked`; a map that does neither
   * keeps the heads it had as plain text and the arrow keys on its ports.
   */
  protected readonly headsAreStops = computed(
    () => this.navigable() && (this.folds() || this.picks()),
  );

  /** Whether the app opens and closes devices on this map. */
  protected readonly folds = computed(() => this.nodes().some((n) => n.collapsed !== undefined));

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
    if (this.picks()) this.picked.set(this.picked() === node.id ? null : node.id);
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
    const next = this.neighbour(from, this.logicalKey(event.key));
    if (next) this.focusStop(next);
  }

  /**
   * A key as `neighbour` reads it, which is in the terms of a horizontal map.
   * Down a page the two axes change places: ← and → walk the row, whichever
   * way it is written, and ↑ and ↓ follow the cable. A map too narrow to be a
   * picture is a list again, and its keys are a list's.
   */
  private logicalKey(key: string): string {
    const map = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__map');
    if (!this.vertical() || !map || this.isStacked(map)) return key;
    const rtl = getComputedStyle(map).direction === 'rtl';
    const turned: Record<string, string> = {
      ArrowRight: rtl ? 'ArrowUp' : 'ArrowDown',
      ArrowLeft: rtl ? 'ArrowDown' : 'ArrowUp',
      ArrowDown: 'ArrowRight',
      ArrowUp: 'ArrowLeft',
    };
    return turned[key] ?? key;
  }

  /** Every stop of a column, in the order it draws them. */
  private columnStops(index: number): string[] {
    const col = this.columnsView().find((c) => c.index === index);
    const heads = this.headsAreStops();
    return (col?.nodes ?? []).flatMap((n) => [
      ...(heads ? [headKey(n.id)] : []),
      ...(n.collapsed
        ? []
        : this.blocksOf(n).flatMap((b) => b.cells.flatMap((c) => (c.port ? [c.port.id] : [])))),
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
  /** Where the anchor was when the card was placed by it; null until then. */
  private placedBy: { x: number; y: number } | null = null;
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
    this.placedBy = null;
    this.detailPlaced.set(false);
    this.detailAt.set(null);
    this.unlisten();
  }

  private openDetail(kind: 'port' | 'node', id: string, anchor: HTMLElement | null): void {
    this.detailAnchor = anchor;
    this.placedBy = null;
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
    this.placedBy = { x: a.left, y: a.top };
    const c = card.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const map = this.host.nativeElement.querySelector<HTMLElement>('.strct-wiring__map');
    if (this.vertical() && map && !this.isStacked(map)) {
      // The cables leave up or down, so the card goes to the other side of the
      // port, or beside it where that side has no room.
      const at = this.detailAt();
      const node =
        at?.kind === 'port' ? this.portIndex().get(at.id)?.node.id : at ? at.id : undefined;
      const top = (this.columnOf().get(node ?? '') ?? 0) === (this.columnsView()[0]?.index ?? 0);
      const over = a.top - DETAIL_GAP - c.height;
      const under = a.bottom + DETAIL_GAP;
      const fits = top ? over >= DETAIL_EDGE : under + c.height <= vh - DETAIL_EDGE;
      const beside =
        a.right + DETAIL_GAP + c.width <= vw - DETAIL_EDGE
          ? a.right + DETAIL_GAP
          : a.left - DETAIL_GAP - c.width;
      const x = fits ? a.left + a.width / 2 - c.width / 2 : beside;
      const y = fits ? (top ? over : under) : top ? a.bottom - c.height : a.top;
      this.detailPos.set({
        x: Math.round(Math.max(DETAIL_EDGE, Math.min(x, vw - DETAIL_EDGE - c.width))),
        y: Math.round(Math.max(DETAIL_EDGE, Math.min(y, vh - DETAIL_EDGE - c.height))),
      });
      this.detailPlaced.set(true);
      return;
    }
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
  private readonly onResize = (): void => this.closeDetail();
  /**
   * Focus scrolls a port that is off screen into view, and the event for that
   * comes a frame later, when the card is open or about to be. So a scroll
   * closes the card only when it took the port away from it; a card that is
   * not placed yet will be placed where the port is by then.
   */
  private readonly onScroll = (): void => {
    const was = this.placedBy;
    if (!was || !this.detailAnchor) return;
    const now = this.detailAnchor.getBoundingClientRect();
    if (Math.abs(now.left - was.x) > 1 || Math.abs(now.top - was.y) > 1) this.closeDetail();
  };

  private listen(): void {
    if (this.listening || typeof document === 'undefined') return;
    this.listening = true;
    // On the document, because Escape has to dismiss a card the pointer
    // opened while focus is somewhere else entirely.
    document.addEventListener('keydown', this.onKey, true);
    window.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
    window.addEventListener('resize', this.onResize);
  }

  private unlisten(): void {
    if (!this.listening || typeof document === 'undefined') return;
    this.listening = false;
    document.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('scroll', this.onScroll, true);
    window.removeEventListener('resize', this.onResize);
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
        const where = end
          ? [end.node.label, end.port.group, end.port.label].filter(Boolean).join(' ')
          : far;
        const tone = l.status && l.status !== 'neutral' ? `, ${l.status}` : '';
        return `${where}${tone}${l.label ? ` — ${l.label}` : ''}`;
      });
    const leads = out.length ? `→ ${out.join('; ')}` : (port.unlinked ?? this.unlinkedText());
    return port.mark ? `${port.markLabel || port.mark}. ${leads}` : leads;
  }

  /**
   * Where a port is, read out before its label when the label alone does not
   * say: a "1" in a row of them is some device's NIC1, port 1.
   */
  protected portPath(node: StrctWiringNode, port: StrctWiringPort): string {
    return [this.vertical() ? node.label : '', port.group].filter(Boolean).join(', ');
  }

  /** A port's hover text, where the picture has no room for its words. A port
   *  with a card behind it shows that instead. */
  protected portTitle(port: StrctWiringPort): string | null {
    if (!this.vertical() || port.detail) return null;
    const name = [port.group, port.label].filter(Boolean).join(' ');
    return [name, port.meta, port.mark ? port.markLabel : ''].filter(Boolean).join(' · ');
  }

  /** What a faceplate says for the sockets it draws with nothing in them. */
  protected faceplateSummary(node: StrctWiringNode): string {
    const slots = node.faceplate?.slots?.length ?? 0;
    const ports = node.ports?.length ?? 0;
    return `${slots} slot${slots === 1 ? '' : 's'}, ${ports} port${ports === 1 ? '' : 's'}`;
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
