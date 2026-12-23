import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  StrctAvatar,
  StrctBadge,
  StrctButton,
  StrctButtonGroup,
  StrctIcon,
  StrctProgress,
  StrctProgressMarker,
  StrctProgressSegment,
  StrctSpeedDial,
  StrctSpinner,
  StrctStatusDot,
  StrctTag,
  StrctTagLeading,
  StrctTooltip,
  StrctCopy,
  StrctSplitButton,
  StrctMenuItem,
} from 'strct';
import { DemoBlock, PageHeader } from '../ui/demo';

@Component({
  selector: 'app-controls-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    DemoBlock,
    StrctButton,
    StrctButtonGroup,
    StrctIcon,
    StrctBadge,
    StrctTag,
    StrctAvatar,
    StrctProgress,
    StrctSpinner,
    StrctSpeedDial,
    StrctTooltip,
    StrctCopy,
    StrctSplitButton,
    StrctStatusDot,
    StrctTagLeading,
  ],
  template: `
    <app-page-header title="Controls" subtitle="Buttons and at-a-glance status indicators." />

    <app-demo
      anchor="button"
      heading="Button"
      description="Weight carries rank — one filled action, one outlined, the rest as words. A disabled action is the lightest thing in the row, never the heaviest."
      code='<button strct-button variant="primary">Primary</button>'
    >
      <button strct-button variant="primary">Primary</button>
      <button strct-button>Neutral</button>
      <button strct-button variant="outline">Outline</button>
      <button strct-button variant="flat">Flat</button>
      <button strct-button variant="critical">Danger</button>
      <button strct-button variant="primary" disabled>Disabled</button>
    </app-demo>

    <app-demo
      anchor="button-link"
      owner="button"
      heading="Link variant"
      description='An action inside running text looks like a link and behaves like a button — “Show all”, a folder name in a cell, “Use another method”. A flat button is too heavy inline, and an <a> with a click handler and no href cannot be reached with Tab. variant="link" drops the padding, border and background, sits on the text baseline, underlines on hover and on focus, and scales only the font with size. It works on a real <a href> too, and a disabled one goes quiet (--t4) with no underline.'
      code='Nothing here yet — <button strct-button variant="link">create a view</button> to start.'
    >
      <div style="display: flex; flex-direction: column; gap: 10px; width: 100%;">
        <p style="margin: 0; font-size: 13px; color: var(--t2);">
          3 of 47 alarms shown.
          <button strct-button variant="link" (click)="lastLink.set('Show all')">Show all</button>
        </p>
        <p style="margin: 0; font-size: 13px; color: var(--t2);">
          Signed in as admin.
          <button
            strct-button
            variant="link"
            size="sm"
            (click)="lastLink.set('Use another method')"
          >
            Use another method
          </button>
          ·
          <button strct-button variant="link" disabled>Disabled</button>
        </p>
        <span class="echo">{{ lastLink() || 'click a link' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="button-solid"
      owner="button"
      heading="Solid (opt-in)"
      description="solid fills a neutral button — the one action a row is really for. On a primary or a critical it is a no-op, because those are filled already; it is kept so templates written before 7.0 still compile. It used to win on source order and paint them --bg-3 instead, which is the same grey as the solid neutral beside them."
      code='<button strct-button variant="primary" solid>Deploy</button>'
    >
      <button strct-button variant="primary" solid>Deploy</button>
      <button strct-button solid>Neutral</button>
      <button strct-button variant="critical" solid>Delete</button>
    </app-demo>

    <app-demo
      anchor="button-sizes"
      owner="button"
      heading="Button sizes"
      description="md (default), sm, mini."
    >
      <button strct-button variant="primary">Medium</button>
      <button strct-button variant="primary" size="sm">Small</button>
      <button strct-button variant="primary" size="mini">Mini</button>
    </app-demo>

    <app-demo
      anchor="button-disabled-reason"
      owner="button"
      heading="A disabled action owes its reason"
      description="disabledReason says why the action cannot be taken. The button keeps its tab stop and refuses through aria-disabled rather than the native attribute — a disabled button takes no focus, so the reason it carries could never be read — and the sentence appears on hover and on focus, as aria-describedby. Without a reason, [disabled] is the native attribute exactly as before."
      code='<button strct-button [disabled]="true" disabledReason="The cluster is already joined">Join</button>'
    >
      <button strct-button [disabled]="true" disabledReason="The cluster is already joined">
        Join
      </button>
      <button strct-button variant="primary" [disabled]="true">Join (no reason)</button>
    </app-demo>

    <app-demo
      anchor="badge"
      heading="Badge"
      description="A state said in words, with a 6px dot in the status tone — no box, on purpose: the outlined pill it replaced shared the button's border token, radius, transparent fill and text size, so a badge read as something to press. The buttons beside the badges here are the comparison. Add solid for the filled chip, where a block of weight is what the layout needs; a badge that carries its own strct-icon drops the dot."
      code='<strct-badge status="success">Active</strct-badge>'
    >
      <strct-badge>Neutral</strct-badge>
      <strct-badge status="accent">Accent</strct-badge>
      <strct-badge status="success">Active</strct-badge>
      <strct-badge status="warning">Pending</strct-badge>
      <strct-badge status="critical">Failed</strct-badge>
      <strct-badge status="accent" solid>Solid</strct-badge>
      <span style="display: inline-flex; gap: 8px; margin-inline-start: 12px">
        <button strct-button size="mini" variant="neutral">Restart</button>
        <button strct-button size="sm" variant="neutral">View alarms</button>
      </span>
    </app-demo>

    <app-demo
      anchor="badge-tone"
      owner="badge"
      heading="A tone of your own"
      description="The five statuses mean something: green, amber and red are a state. Where a badge says which product or tenant a row belongs to, give it a colour instead — [tone] takes a token or any CSS colour, and the dot takes it while the word stays in the reading tone. A rule that already selects the badges can set --strct-badge-fg (or --strct-badge-dot for the dot alone, --strct-badge-on for solid) instead. The colour is yours, so its contrast is yours to check — a dot is a graphic, so its bar is 3:1."
      code='<strct-badge tone="var(--prod-acc)">Backup</strct-badge>'
    >
      <strct-badge tone="var(--acc)">Manager</strct-badge>
      <strct-badge tone="var(--success)">Backup</strct-badge>
      <strct-badge tone="var(--warning)">Site Recovery</strct-badge>
      <strct-badge tone="var(--success)" solid>Backup</strct-badge>
    </app-demo>

    <app-demo
      anchor="buttongroup"
      heading="Button group"
      description="Segmented buttons joined into one control, plus square icon-only buttons."
      code="<strct-button-group>…</strct-button-group> · <button strct-button iconOnly>…</button>"
    >
      <strct-button-group>
        <button strct-button>Day</button>
        <button strct-button>Week</button>
        <button strct-button>Month</button>
      </strct-button-group>

      <strct-button-group>
        <button strct-button iconOnly aria-label="Previous">
          <strct-icon name="chevronLeft" />
        </button>
        <button strct-button iconOnly aria-label="Refresh">
          <strct-icon name="sync" />
        </button>
        <button strct-button iconOnly aria-label="Next">
          <strct-icon name="chevronRight" />
        </button>
      </strct-button-group>

      <button strct-button iconOnly variant="primary" solid aria-label="Add">
        <strct-icon name="upload" />
      </button>
    </app-demo>

    <app-demo
      anchor="speeddial"
      heading="Speed dial"
      description="A floating action button that fans out to reveal actions, each with an optional tooltip."
      code='<strct-speed-dial icon="ellipsis" direction="up">…</strct-speed-dial>'
    >
      <div class="sd-stage">
        <strct-speed-dial icon="ellipsis" direction="up">
          <button
            strct-button
            iconOnly
            variant="primary"
            solid
            strctTooltip="Snapshot"
            tooltipPosition="left"
          >
            <strct-icon name="snapshot" />
          </button>
          <button
            strct-button
            iconOnly
            variant="primary"
            solid
            strctTooltip="Restart"
            tooltipPosition="left"
          >
            <strct-icon name="sync" />
          </button>
          <button
            strct-button
            iconOnly
            variant="primary"
            solid
            strctTooltip="Migrate"
            tooltipPosition="left"
          >
            <strct-icon name="upload" />
          </button>
        </strct-speed-dial>

        <strct-speed-dial icon="ellipsis" direction="right">
          <button strct-button iconOnly><strct-icon name="search" /></button>
          <button strct-button iconOnly><strct-icon name="bell" /></button>
        </strct-speed-dial>
      </div>
    </app-demo>

    <app-demo
      anchor="tag"
      heading="Tag"
      description="Compact labels; add removable for a dismiss button."
      code='<strct-tag status="accent" removable (removed)="drop()">Frontend</strct-tag>'
    >
      <strct-tag>Plain</strct-tag>
      <strct-tag status="accent">Accent</strct-tag>
      <strct-tag status="success">Stable</strct-tag>
      @for (t of tags(); track t) {
        <strct-tag status="accent" removable (removed)="removeTag(t)">{{ t }}</strct-tag>
      }
    </app-demo>

    <app-demo
      anchor="tag-interactive"
      owner="tag"
      heading="A tag as a control"
      description='A tag is also the natural control for a thing you can reopen — a minimised console, a suggested question, a VM in a list — and removing it is a separate act. interactive makes the body activate on click, Enter or Space and emit (activated), while the × stays its own tab stop: two targets, two things to say. The body’s own name is its text — "Connected APP02", which says what the tag is, not what pressing it does — so activateLabel names the action ("Show the console of APP02") while the × keeps removeLabel. [strctTagLeading] projects a status dot or an icon before the text, shape="pill" rounds it fully, and mono is for names that are identifiers. The body carries role="button" rather than being a <button>, because a template can project the same content into only one place — the shape strct-list-item and strct-tree rows use.'
      code='<strct-tag interactive removable shape="pill" (activated)="restore(c)" (removed)="close(c)" activateLabel="Show the console of APP01" removeLabel="Close the console of APP01">&#10;  <strct-status-dot strctTagLeading status="success" size="sm" />&#10;  APP01&#10;</strct-tag>'
    >
      <div style="display: flex; flex-direction: column; gap: 14px; width: 100%;">
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          @for (c of consoles(); track c.name) {
            <strct-tag
              interactive
              removable
              shape="pill"
              [activateLabel]="'Show the console of ' + c.name"
              [removeLabel]="'Close the console of ' + c.name"
              (activated)="lastTagAction.set('opened ' + c.name)"
              (removed)="closeConsole(c.name)"
            >
              <strct-status-dot strctTagLeading [status]="c.status" size="sm" />
              <strct-icon strctTagLeading strictName="monitor" [size]="13" />
              {{ c.name }}
            </strct-tag>
          }
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <strct-tag mono>vm-8f3c2a1b</strct-tag>
          <strct-tag mono status="critical">stranded: db-02</strct-tag>
          <strct-tag
            shape="pill"
            interactive
            (activated)="lastTagAction.set('asked: why is it slow?')"
          >
            Why is this host slow?
          </strct-tag>
        </div>
        <span class="echo">{{ lastTagAction() || 'click a chip, or its ×' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="copy"
      heading="Copy"
      description="Click-to-copy with built-in feedback: the icon flips to a ✓ 'Copied' state and announces it to screen readers. The console workhorse for UUIDs, IPs and serials."
      code='<strct-copy text="172.16.75.100" />  ·  <strct-copy [text]="host.id" label="Copy ID" />'
    >
      <div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">
        <span style="font-family: var(--font-data); font-size: 13px; color: var(--t1);"
          >172.16.75.100 <strct-copy text="172.16.75.100"
        /></span>
        <span style="font-family: var(--font-data); font-size: 13px; color: var(--t1);"
          >KX-99213-AC <strct-copy text="KX-99213-AC"
        /></span>
        <strct-copy text="550e8400-e29b-41d4-a716-446655440000" label="Copy UUID" />
      </div>
    </app-demo>

    <app-demo
      anchor="avatar"
      heading="Avatar"
      description="Initials fallback, three sizes and an optional status dot."
      code='<strct-avatar name="Ada Lovelace" status="online" />'
    >
      <strct-avatar name="Ada Lovelace" size="sm" />
      <strct-avatar name="Grace Hopper" status="online" />
      <strct-avatar name="Linus Torvalds" status="busy" />
      <strct-avatar name="Margaret Hamilton" size="lg" status="offline" />
    </app-demo>

    <app-demo
      anchor="avatar-icon"
      owner="avatar"
      heading="Not every avatar is a person"
      description='A group is a square, an assistant is an icon, a brand mark is a tile. icon renders in place of initials (an src image still wins), shape="square" rounds to --radius-md instead of a circle, and tone paints the surface — accent-soft for the quiet accent tile a brand mark or an assistant wants.'
      code='<strct-avatar icon="users" shape="square" tone="neutral" name="Platform Admins" />'
    >
      <div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">
        <strct-avatar name="Ada Lovelace" />
        <strct-avatar name="Platform Admins" icon="users" shape="square" />
        <strct-avatar name="Assistant" icon="sparkles" tone="accent-soft" />
        <strct-avatar name="UIStruct" icon="layers" shape="square" tone="accent" size="lg" />
        <strct-avatar name="Alert owner" icon="bell" tone="critical" size="sm" />
      </div>
    </app-demo>

    <app-demo
      anchor="progress"
      heading="Progress"
      description="Value bar with a semantic status color."
      code='<strct-progress [value]="72" status="warning" />'
    >
      <div class="stack">
        <strct-progress [value]="38" />
        <strct-progress [value]="64" status="success" />
        <strct-progress [value]="82" status="warning" />
        <strct-progress [value]="96" status="critical" />
        <strct-progress [value]="12" status="neutral" />
      </div>
    </app-demo>

    <app-demo
      anchor="progress-markers"
      owner="progress"
      heading="A line that means something"
      description="thresholds recolours the fill; markers draws the line itself. A bar at 74% tinted warning says “too much” — a bar with a line at 70% says “four points past it”, which is the thing a capacity bar against a threshold is drawn for: the balancer's trigger, the cluster's N+1 line, a reservation, a quota. Each marker is { value, label, status? }, drawn in the track's own coordinates so it lands on its value whatever visibleLabel, caption or valuePosition do to the component's width — including inside a 120px table cell. It reaches 3px past the track on both sides and carries a hairline either side of it, so it is found against a fill of any tone as readily as on bare track. The label is spoken in the bar's own value text (“CPU 74%, balancer threshold 70%”) and the line is not a second thing for a screen reader to find. A marker's valueText says it in the axis's own units — a bar whose fill is time reads “6 min 12 s, usually at least 5 minutes, usually at most 14 minutes”, with no percentage anywhere in it (FR-80-04)."
      code='<strct-progress [value]="74" label="CPU" visibleLabel showValue [markers]="[{ value: 70, label: &apos;Balancer threshold&apos;, status: &apos;critical&apos; }]" />'
    >
      <div class="stack" style="max-width: 420px;">
        <strct-progress
          [value]="74"
          label="hv-01 · CPU"
          visibleLabel
          showValue
          status="warning"
          [markers]="cpuMark"
        />
        <strct-progress
          [value]="62"
          label="hv-01 · Memory"
          visibleLabel
          showValue
          [markers]="memMark"
        />
        <strct-progress
          label="hv-02 · CPU, with what would arrive"
          visibleLabel
          [segments]="loadSegments"
          [markers]="cpuMark"
          caption="A marker reads against a stacked fill as well as against bare track."
        />
      </div>
      <div class="stack" style="max-width: 420px; margin-top: 16px" data-progress="time">
        <strct-progress
          [value]="44"
          label="Test-Cluster"
          visibleLabel
          showValue
          valueText="6 min 12 s"
          [markers]="timeMark"
          caption="The fill is the time so far; the markers are the time such a run usually takes."
        />
      </div>
      <table class="marker-table">
        <tbody>
          @for (h of loadRows; track h.host) {
            <tr>
              <th scope="row">{{ h.host }}</th>
              <td>
                <strct-progress
                  [value]="h.cpu"
                  [ariaLabel]="h.host + ' CPU'"
                  showValue
                  valuePosition="end"
                  [status]="h.cpu >= 70 ? 'warning' : 'accent'"
                  [markers]="cpuMark"
                />
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-demo>

    <app-demo
      anchor="progress-unread"
      owner="progress"
      heading="A reading that was not taken"
      description='FR-84. [value] accepts null: the reading is not known. value was a number, so a fullness that failed to read arrived as value ?? 0 and was drawn as an empty bar — "0% used" on a volume nobody has measured, in the status colour of a healthy one. With null the track takes no fill and no tone, it is hatched so the difference survives a greyscale render and a colour-blind reader, unreadText (default "Not read") is what it prints and says, and aria-valuenow is left off so assistive tech reads the words instead of "0 percent". A real zero is still a real zero, and still says 0%.'
      code='<strct-progress [value]="null" label="Datastore" visibleLabel showValue />'
    >
      <div class="stack" style="max-width: 420px;" data-pu="demo">
        <strct-progress
          [value]="null"
          label="ds-04 — the read failed"
          visibleLabel
          showValue
          data-pu="unread"
        />
        <strct-progress
          [value]="0"
          label="ds-05 — measured, and empty"
          visibleLabel
          showValue
          data-pu="zero"
        />
        <strct-progress
          [value]="91"
          label="ds-06 — measured, and nearly full"
          status="critical"
          visibleLabel
          showValue
          data-pu="full"
        />
      </div>
    </app-demo>

    <app-demo
      anchor="progress-meter"
      owner="progress"
      heading="Meter mode"
      description="A capacity bar says what it measures and how much, next to the bar: visibleLabel puts the label at the start of a row above the track, showValue puts valueText at its end, and caption adds a quiet line under it. segments stacks more than one fill — what a host runs now, plus what would arrive if its neighbour failed — each with its own tone and its own name in the accessible text. indeterminate is a task that is running but reports no percentage; under prefers-reduced-motion it is a static striped fill instead of a sweep. ariaLabel names the bar apart from the visible label, so a column of per-cluster bars is not a column of “Memory”; captionStatus tones the caption, because “2 GB left after the tightest node” is the warning, not an aside; and valuePosition=“end” puts the number beside the track — what a bar inside a table cell wants, where there is no room above it. All of it is off by default."
      code='<strct-progress [value]="57" label="Memory" visibleLabel showValue valueText="293 GB of 512 GB" caption="219 GB free across 2 nodes" />'
    >
      <div class="stack" style="max-width: 420px;">
        <strct-progress
          [value]="57"
          label="Memory"
          visibleLabel
          showValue
          valueText="293 GB of 512 GB"
          caption="219 GB free across 2 nodes"
        />
        <strct-progress [value]="83" label="CPU" visibleLabel showValue status="warning" />
        <strct-progress
          label="Failover headroom"
          visibleLabel
          [segments]="failoverSegments"
          caption="Used now, plus what would arrive if hv-04 failed."
        />
        <strct-progress label="Reclaiming space" visibleLabel indeterminate status="neutral" />
        <strct-progress
          [value]="94"
          label="Capacity"
          ariaLabel="Capacity — cluster-03"
          visibleLabel
          status="critical"
          caption="2 GB left after the tightest node"
          captionStatus="critical"
        />
        <div class="cellbars">
          @for (b of cellBars; track b.name) {
            <span class="cellbars__name">{{ b.name }}</span>
            <strct-progress
              [value]="b.value"
              [ariaLabel]="'Disk — ' + b.name"
              showValue
              valuePosition="end"
              [status]="b.value > 90 ? 'critical' : 'neutral'"
            />
          }
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="spinner"
      heading="Spinner"
      description="Indeterminate loading ring in three sizes. A caption says what is being waited for, beside the ring — and becomes the spinner's accessible name, so it is not announced as “Loading” while it says something else."
      code='<strct-spinner caption="Reading…" />'
    >
      <strct-spinner size="sm" />
      <strct-spinner />
      <strct-spinner size="lg" />
      <strct-spinner caption="Reading…" />
    </app-demo>

    <app-demo
      anchor="split-button"
      heading="Split button"
      description="A primary action plus a chevron of variants: the main segment fires (action), menu entries fire (picked). Use when one action dominates but variants exist."
      code='<strct-split-button label="Deploy" solid [items]="variants" (action)="deploy()" (picked)="run($event)" />'
    >
      <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
        <strct-split-button
          label="Deploy"
          icon="rocket"
          solid
          [items]="deployVariants"
          (action)="sbLast.set('Deploy')"
          (picked)="sbLast.set($event.label ?? '')"
        />
        <strct-split-button
          label="Power on"
          [items]="powerVariants"
          (action)="sbLast.set('Power on')"
          (picked)="sbLast.set($event.label ?? '')"
        />
        @if (sbLast()) {
          <span class="echo">ran: {{ sbLast() }}</span>
        }
      </div>
    </app-demo>
  `,
  styles: [
    `
      /* A table-like row: the bar takes the rest of the line, its number
         beside it — valuePosition="end". */
      .cellbars {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: center;
        gap: 6px var(--space-3);
      }
      .cellbars__name {
        font-size: var(--text-sm);
        color: var(--t2);
      }
      .echo {
        font-size: 12.5px;
        color: var(--t2);
      }
    `,
    `
      /* A bar in a cell: the acceptance's own case, where the track no
         longer spans the component. */
      .marker-table {
        border-collapse: collapse;
        margin-block-start: var(--space-4);
      }
      .marker-table th {
        padding: 6px var(--space-3) 6px 0;
        font-size: var(--text-sm);
        font-weight: 400;
        color: var(--t2);
        text-align: start;
      }
      .marker-table td {
        width: 120px;
        padding: 6px 0;
      }
      .stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 420px;
      }
      .sd-stage {
        display: flex;
        gap: 70px;
        align-items: flex-end;
        padding: 80px 16px 10px;
      }
    `,
  ],
})
export class ControlsPage {
  protected readonly sbLast = signal('');
  protected readonly deployVariants: StrctMenuItem[] = [
    { label: 'Deploy with snapshot', icon: 'snapshot' },
    { label: 'Deploy paused', icon: 'paused' },
    { divider: true },
    { label: 'Force deploy', icon: 'warning', critical: true },
  ];
  protected readonly powerVariants: StrctMenuItem[] = [
    { label: 'Power on and open console' },
    { label: 'Power on all in cluster' },
  ];

  /** Used now, plus what would land here if a neighbour failed. */
  /** Bars in a cell: the number goes beside the track, not above it. */
  protected readonly cellBars = [
    { name: 'ds-prod-01', value: 92 },
    { name: 'ds-prod-02', value: 44 },
    { name: 'ds-archive', value: 61 },
  ];

  protected readonly failoverSegments: StrctProgressSegment[] = [
    { value: 61, status: 'accent', label: 'Used' },
    { value: 22, status: 'warning', label: 'Arriving' },
  ];

  // FR-78-01's own case: the balancer acts at 70% CPU and 80% memory, so the
  // bar's point is how far past that line a host is, not its colour.
  // FR-80-04 — a bar whose axis is time: the markers are minutes, not
  // positions on a track, and nothing in what is read out is a percentage.
  protected readonly timeMark: StrctProgressMarker[] = [
    { value: 28, label: 'usually at least', valueText: '5 minutes' },
    { value: 80, label: 'usually at most', valueText: '14 minutes' },
  ];
  protected readonly cpuMark: StrctProgressMarker[] = [
    { value: 70, label: 'Balancer threshold', status: 'critical' },
  ];
  protected readonly memMark: StrctProgressMarker[] = [
    { value: 80, label: 'Balancer threshold', status: 'critical' },
  ];
  // Arriving load carries it past the line, so the marker crosses a fill
  // rather than landing on bare track — which is the case worth gating.
  protected readonly loadSegments: StrctProgressSegment[] = [
    { value: 48, status: 'accent', label: 'Now' },
    { value: 26, status: 'warning', label: 'Arriving' },
  ];
  protected readonly loadRows = [
    { host: 'hv-01', cpu: 74 },
    { host: 'hv-02', cpu: 67 },
    { host: 'hv-03', cpu: 41 },
  ];

  protected readonly lastLink = signal('');
  protected readonly tags = signal(['Frontend', 'Design', 'Infra']);

  // FR-48-03 — minimised consoles: the body opens one, the × closes it.
  protected readonly consoles = signal<{ name: string; status: 'success' | 'warning' }[]>([
    { name: 'APP01', status: 'success' },
    { name: 'DB-PRIMARY', status: 'success' },
    { name: 'BUILD-07', status: 'warning' },
  ]);
  protected readonly lastTagAction = signal('');
  protected closeConsole(name: string): void {
    this.consoles.update((list) => list.filter((c) => c.name !== name));
    this.lastTagAction.set('closed ' + name);
  }

  protected removeTag(tag: string): void {
    this.tags.update((list) => list.filter((t) => t !== tag));
  }
}
