import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, UrlTree } from '@angular/router';
import { StrctIcon } from '../icon/icon';
import { StrctStatus } from '../status';
import { StrctStatusDot } from '../status-dot/status-dot';

/** One row in a `StrctDescriptionList` when driven by the `items` input. */
export interface StrctDescItem {
  label: string;
  value?: string | number;
  /** Render the value in the monospace face. */
  mono?: boolean;
  /** Dim the value (secondary information). */
  muted?: boolean;
}

/**
 * Value alignment for the stacked (non-inline) layout. `grid` gives the list
 * one label column sized to its longest label, so every value starts on the
 * same vertical line — what a hand-built `auto 1fr` grid is usually for.
 */
export type StrctDescAlign = 'between' | 'start' | 'grid';

/**
 * Compact definition list: aligned `label : value` rows with an optional trailing
 * slot. The `inline` variant is the horizontal "stat strip" (label-value pairs in
 * a row). Replaces the hand-rolled `<dl>` + flex.
 *
 * Drive it with the `items` input, or project rows so a value can host a badge,
 * icon or any rich content. Inside a list, write each row as
 * **`<div strctDesc>`**: a `<dl>` allows only `dt` / `dd` pairs or `<div>`
 * wrappers as children, so a `<strct-desc>` element between them is invalid
 * and assistive tech loses the pairing (axe: `definition-list`, `dlitem`).
 * `<strct-desc>` is for a row rendered outside a list.
 *
 *   <strct-description-list>
 *     <div strctDesc label="IPv4" mono>172.16.75.100/24</div>
 *     <div strctDesc label="IPv6"><strct-badge status="success">Enabled</strct-badge></div>
 *   </strct-description-list>
 *
 *   <strct-description-list [items]="[{ label: 'Gateway', value: '172.16.75.2', mono: true }]" />
 */
@Component({
  selector: 'strct-description-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <dl class="strct-dl__list">
      @for (item of items(); track $index) {
        <div
          class="strct-desc"
          [class.strct-desc--mono]="item.mono"
          [class.strct-desc--muted]="item.muted"
        >
          <dt class="strct-desc__label">{{ item.label }}</dt>
          <dd class="strct-desc__value">{{ item.value }}</dd>
        </div>
      }
      <ng-content />
    </dl>
  `,
  host: {
    class: 'strct-dl',
    '[class.strct-dl--inline]': 'inline()',
    '[class.strct-dl--start]': "align() === 'start'",
    '[class.strct-dl--grid]': "align() === 'grid'",
    '[style.--strct-dl-label-w]': 'labelWidth()',
  },
  styles: [
    `
      .strct-dl {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .strct-dl__list {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        min-width: 0;
      }
      .strct-dl--inline .strct-dl__list {
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--space-3) var(--space-5);
        align-items: flex-start;
      }

      /* ── A single row / pair ──────────────────────────────────── */
      .strct-desc {
        display: flex;
        align-items: baseline;
        gap: var(--space-3);
        padding: 6px 0;
        font-size: var(--text-md);
        min-width: 0;
      }
      /* Stacked default: label left, value right. */
      .strct-dl:not(.strct-dl--inline) .strct-desc {
        justify-content: space-between;
      }
      .strct-dl:not(.strct-dl--inline) .strct-desc + .strct-desc {
        border-top: 1px solid var(--b1);
      }
      .strct-dl--start .strct-desc {
        justify-content: flex-start;
      }

      /* Inline stat strip: small label caption above the value. */
      .strct-dl--inline .strct-desc {
        flex-direction: column;
        align-items: flex-start;
        gap: 3px;
        padding: 0;
      }

      .strct-desc__label {
        color: var(--t3);
        font-size: var(--text-sm);
        font-weight: 500;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .strct-desc__value {
        margin: 0;
        color: var(--t1);
        min-width: 0;
        text-align: end;
      }
      .strct-dl--inline .strct-desc__value,
      .strct-dl--start .strct-desc__value {
        text-align: start;
      }
      .strct-desc--mono .strct-desc__value {
        font-family: var(--font-data);
        font-variant-numeric: tabular-nums;
        font-size: var(--text-sm);
      }
      .strct-desc--muted .strct-desc__value {
        color: var(--t3);
      }
      /* Collapse an empty value wrapper (e.g. items with no value). */
      .strct-desc__value:empty {
        display: none;
      }

      /* ── grid: one label column, every value on one line ─────────
         The rows go display:contents so their dt / dd become the grid's own
         items; the hairline moves onto them for the same reason. */
      .strct-dl--grid .strct-dl__list {
        display: grid;
        grid-template-columns: var(--strct-dl-label-w, max-content) minmax(0, 1fr);
        column-gap: var(--space-4);
      }
      .strct-dl--grid .strct-desc {
        display: contents;
      }
      .strct-dl--grid .strct-desc__label,
      .strct-dl--grid .strct-desc__value {
        padding: 6px 0;
        text-align: start;
      }
      .strct-dl--grid .strct-desc + .strct-desc > .strct-desc__label,
      .strct-dl--grid .strct-desc + .strct-desc > .strct-desc__value {
        border-top: 1px solid var(--b1);
      }

      /* ── a fact that carries its state and a short note ──────────── */
      .strct-desc__label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      /* The value is the link: the library's link tone and focus ring, and
         the value's own type stays (mono, muted) because the rules above
         select the cell, not its content. */
      .strct-desc__link {
        color: var(--acc);
        text-decoration: none;
        border-radius: var(--radius-sm);
      }
      .strct-desc__link:hover {
        text-decoration: underline;
      }
      .strct-desc__link:focus-visible {
        outline: 2px solid var(--acc);
        outline-offset: 2px;
      }
      .strct-desc__note {
        display: block;
        margin-top: 1px;
        font-size: var(--text-sm);
        color: var(--t3);
      }
      .strct-desc__note:empty {
        display: none;
      }
    `,
  ],
})
export class StrctDescriptionList {
  /** Rows, as an alternative to projecting `<strct-desc>` children. */
  readonly items = input<StrctDescItem[]>([]);
  /** Horizontal stat-strip layout instead of stacked rows. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Value alignment in stacked mode. */
  readonly align = input<StrctDescAlign>('between');
  /** Fixes the label column of `align="grid"` (e.g. `'160px'`). */
  readonly labelWidth = input<string | null>(null);
}

/**
 * One projected `label → value` row inside a `<strct-description-list>`. The
 * value is whatever you project, so it can host a badge, icon or formatted text.
 *
 * Use **`<div strctDesc>`** inside a list: `<dl>` allows only `dt` / `dd` pairs
 * or `<div>` wrappers as children, so a `<strct-desc>` element between them is
 * invalid and assistive tech loses the pairing. `<strct-desc>` still works for a
 * row rendered outside a list.
 */
@Component({
  // Both spellings. `<strct-desc>` is the readable one, but a custom element
  // between `<dl>` and its `dt` / `dd` breaks the content model — axe reports
  // definition-list and dlitem — so inside a list, use `<div strctDesc>`, which
  // the model does allow. (`StrctInput` gained `strct-input` the same way.)
  selector: 'strct-desc, div[strctDesc]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [StrctIcon, StrctStatusDot, NgTemplateOutlet, RouterLink],
  template: `
    <dt class="strct-desc__label">
      @if (status()) {
        <strct-status-dot size="sm" [status]="status()!" [label]="statusLabel()" />
      }
      @if (icon()) {
        <strct-icon [name]="icon()" [size]="14" />
      }
      {{ label() }}
    </dt>
    <dd class="strct-desc__value">
      <!-- One projection, drawn into whichever branch is alive: a node matches
           the first slot it fits, so two <ng-content>s would split the value. -->
      <ng-template #value><ng-content /></ng-template>
      @if (routerLink() !== null && routerLink() !== undefined) {
        <a
          class="strct-desc__link"
          [routerLink]="routerLink()"
          [queryParams]="queryParams()"
          [queryParamsHandling]="queryParamsHandling()"
          [fragment]="fragment() || undefined"
          [attr.target]="target() || null"
          [attr.rel]="relFor(target())"
        >
          <ng-container *ngTemplateOutlet="value" />
        </a>
      } @else if (href()) {
        <a
          class="strct-desc__link"
          [href]="href()"
          [attr.target]="target() || null"
          [attr.rel]="relFor(target())"
        >
          <ng-container *ngTemplateOutlet="value" />
        </a>
      } @else {
        <ng-container *ngTemplateOutlet="value" />
      }
      @if (note()) {
        <span class="strct-desc__note">{{ note() }}</span>
      }
    </dd>
  `,
  host: {
    class: 'strct-desc',
    '[class.strct-desc--mono]': 'mono()',
    '[class.strct-desc--muted]': 'muted()',
  },
})
export class StrctDesc {
  /** The row's label. */
  readonly label = input.required<string>();
  /** Render the projected value in the monospace face. */
  readonly mono = input(false, { transform: booleanAttribute });
  /** Dim the projected value. */
  readonly muted = input(false, { transform: booleanAttribute });
  /** A status dot before the label — "Agent · connected". */
  readonly status = input<StrctStatus | null>(null);
  /** Accessible text for that dot; empty falls back to the per-status default. */
  readonly statusLabel = input('');
  /** A leading icon before the label. */
  readonly icon = input('');
  /** A quiet second line under the value — "last seen 12 s ago". */
  readonly note = input('');
  /**
   * The value is a destination: the whole value becomes the link, with the
   * library's link and focus style. `href` for an address outside the app.
   */
  readonly href = input('');
  /** The same, routed — takes what `[routerLink]` takes. */
  readonly routerLink = input<string | readonly unknown[] | UrlTree | null>(null);
  /**
   * Query parameters for the routed destination: `/vms/vm-1?action=updates`
   * is `routerLink="/vms/vm-1"` with `[queryParams]="{ action: 'updates' }"`.
   * A `?` inside `routerLink` is part of the path, and encoded as one.
   */
  readonly queryParams = input<Record<string, unknown> | null>(null);
  /** What happens to the parameters already on the page. */
  readonly queryParamsHandling = input<'merge' | 'preserve' | '' | null>(null);
  /** The `#fragment` of the routed destination. */
  readonly fragment = input('');
  /** `target="_blank"` opens a new tab; the safe `rel` comes with it. */
  readonly target = input('');

  /** A new tab never gets a handle on the opener. */
  protected relFor(target: string): string | null {
    return target === '_blank' ? 'noopener noreferrer' : null;
  }
}
