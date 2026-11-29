import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  DestroyRef,
} from '@angular/core';
import {
  StrctAlert,
  StrctBadge,
  StrctButton,
  StrctConfirmOutlet,
  StrctConfirmService,
  StrctEmptyState,
  StrctHero,
  StrctMetricTile,
  StrctNotificationCenter,
  StrctPopover,
  StrctPopoverTrigger,
  StrctSignpost,
  StrctSignpostTrigger,
  StrctSkeleton,
  StrctToastService,
  StrctTooltip,
  StrctTour,
  StrctTourStep,
  StrctAnnouncer,
  StrctHotkeysHelp,
  StrctHotkeysService,
  StrctAlertActions,
  StrctAlertBar,
  StrctAlertBarItem,
  StrctShell,
  StrctHeader,
  StrctStateRibbon,
  StrctStateRibbonActions,
  StrctLiveIndicator,
  StrctStatus,
} from 'strct';
import { DemoBlock, PageHeader } from '../ui/demo';

@Component({
  selector: 'app-feedback-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    DemoBlock,
    StrctAlert,
    StrctBadge,
    StrctButton,
    StrctConfirmOutlet,
    StrctHero,
    StrctMetricTile,
    StrctNotificationCenter,
    StrctPopover,
    StrctPopoverTrigger,
    StrctTooltip,
    StrctSignpost,
    StrctSignpostTrigger,
    StrctSkeleton,
    StrctEmptyState,
    StrctTour,
    StrctHotkeysHelp,
    StrctAlertActions,
    StrctAlertBar,
    StrctShell,
    StrctHeader,
    StrctStateRibbon,
    StrctStateRibbonActions,
    StrctLiveIndicator,
  ],
  template: `
    <app-page-header title="Feedback" subtitle="Contextual messages and hints." />

    <app-demo
      anchor="hero"
      heading="Hero"
      description="A page-level status summary with a leading icon chip, heading, description and optional right-aligned metadata / actions. A critical hero is role=“alert”, because it usually answers something the user did; a page that renders its verdict on navigation would interrupt on every load, so live=“polite” makes it a status instead — and live=“assertive” asks for alert whatever the status."
      code='<strct-hero status="success" icon="shield" heading="High availability is on">…</strct-hero>'
    >
      <div class="stack stack--wide">
        <strct-hero status="success" icon="shield" heading="Protected — high availability is on">
          The standby node keeps a live copy and can take over if this one fails.
          <div strctHeroMeta><strct-badge status="success">HA ON</strct-badge></div>
          <div strctHeroActions>
            <button strct-button size="sm" variant="neutral">Switch over</button>
          </div>
        </strct-hero>

        <strct-hero status="success" heading="All systems healthy">
          All services are responding and resources are within limits.
          <div strctHeroMeta>
            <strct-metric-tile label="Version" value="1.4.2" />
            <strct-metric-tile label="Uptime" value="6d 4h" />
          </div>
        </strct-hero>

        <strct-hero status="critical" live="polite" heading="This cluster is degraded" dense>
          Rendered on navigation, so it is announced politely rather than interrupting.
        </strct-hero>

        <strct-hero status="warning" dense heading="Clock drift detected">
          The system clock is 2.4s ahead of the NTP source.
          <div strctHeroActions>
            <button strct-button size="sm" variant="neutral">Re-sync</button>
          </div>
        </strct-hero>

        <strct-hero status="critical" heading="Standby node unreachable">
          Failover is not available until the standby node reconnects.
        </strct-hero>
      </div>
    </app-demo>

    <app-demo
      anchor="alert"
      heading="Alert"
      description="Four contextual types, optionally dismissible. A note that carries its own fix puts the control in [strctAlertActions], at the end of the alert's row — before the dismiss button, on the body's first line."
      code='<strct-alert type="warning">3 VMs differ from the policy&#10;  <button strctAlertActions strct-button size="sm">Remediate</button>&#10;</strct-alert>'
    >
      <div class="stack">
        <strct-alert type="info">Informational message with a neutral accent.</strct-alert>
        <strct-alert type="success">The operation completed successfully.</strct-alert>
        <strct-alert type="warning">Heads up — this needs your attention.</strct-alert>
        <strct-alert type="warning">
          3 VMs differ from the policy
          <button
            strctAlertActions
            strct-button
            size="sm"
            variant="neutral"
            (click)="remediated.set(remediated() + 1)"
          >
            Remediate
          </button>
        </strct-alert>
        @if (showDanger()) {
          <strct-alert type="critical" closable (closed)="showDanger.set(false)">
            Something went wrong. This one is dismissible.
          </strct-alert>
        } @else {
          <button strct-button variant="flat" size="sm" (click)="showDanger.set(true)">
            Restore dismissed alert
          </button>
        }
      </div>
    </app-demo>

    <app-demo
      anchor="alert-bar"
      heading="Alert bar"
      description="The five alerts above stand 242px tall and the page starts below them. The bar pages the same five through 44px — 18.2% of that, 198px back, measured in Chrome by the alert-stack gate. The rail, the tone and the icon always belong to the worst alert present — not to the one being read — and the ledger keeps the whole severity mix on screen, so a bar holding a critical still reads as critical while you are on an info note. Each ledger chip jumps to the first alert of its severity; the arrow keys page. Add a critical while reading another one: the view does not move, and a screen reader is told anyway."
      code='<strct-alert-bar [alerts]="alerts()" (dismissed)="drop($event)" />'
    >
      <div class="stack">
        <strct-alert-bar [alerts]="barAlerts()" (dismissed)="dropBarAlert($event)" />
        <div class="row">
          <button strct-button size="sm" variant="neutral" (click)="addBarAlert('critical')">
            Add a critical
          </button>
          <button strct-button size="sm" variant="neutral" (click)="addBarAlert('warning')">
            Add a warning
          </button>
          <button strct-button size="sm" variant="neutral" (click)="addBarAlert('info')">
            Add an info
          </button>
          <button strct-button size="sm" variant="flat" (click)="resetBarAlerts()">Reset</button>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="state-ribbon"
      heading="State ribbon"
      description="A condition the whole frame is in, on one full-bleed strip between the header and the body — not an alert. An alert is event vocabulary: act now. This persists, is already being retried, and has nothing to act on, so it speaks at chrome volume and stays legible the whole time it is true. Three things make it read as built in rather than laid across: it is full bleed, it draws no rule of its own (the header already paints one, and the ribbon hands its tone up so that line turns instead of gaining a second below it), and its dividers sit on the body's own column edges because the shell measures them. Narrow the panel and watch the divider go with it — nobody typed that width twice."
      code='<strct-state-ribbon tone="critical" state="Not current" pulse>Appliance not answering since 03:56 PM</strct-state-ribbon>'
    >
      <div class="stack">
        <div class="rf">
          <strct-shell style="height: 236px">
            <strct-header accent="var(--acc)"
              ><strong class="rf-brand">Manager</strong></strct-header
            >
            <strct-state-ribbon
              [tone]="ribbonTone()"
              [state]="ribbonState()"
              [pulse]="ribbonBusy()"
            >
              {{ ribbonDetail() }}
              <ng-container strctRibbonActions>
                @if (ribbonBusy()) {
                  <strct-live-indicator state="reconnecting" />
                }
                <button strct-button size="sm" variant="neutral">Read now</button>
              </ng-container>
            </strct-state-ribbon>
            <div class="rf-rail"></div>
            <div class="rf-panel" [style.width.px]="panelWidth()"></div>
            <main class="rf-content">
              <h3>pdashpvgenc201.gen.halkbank.local</h3>
            </main>
          </strct-shell>
        </div>
        <div class="row">
          <button strct-button size="sm" variant="neutral" (click)="setRibbon('critical')">
            Not answering
          </button>
          <button strct-button size="sm" variant="neutral" (click)="setRibbon('warning')">
            Degraded
          </button>
          <button strct-button size="sm" variant="neutral" (click)="setRibbon('success')">
            Live again
          </button>
          <button strct-button size="sm" variant="flat" (click)="togglePanel()">
            {{ panelWidth() > 120 ? 'Narrow the panel' : 'Widen the panel' }}
          </button>
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="alert-icon"
      owner="alert"
      heading="A note that says what kind of note it is"
      description="An alert's icon says what kind of note it is when the tone alone does not: a lock for a locked setting, a shield for a security note, a filter for a scoped list. icon overrides the one derived from type and changes nothing else. The layout also moved into an inner row, so setting the host's display for spacing — display:block with a margin, as an app does when it needs the gap — no longer puts the icon on its own line above the text."
      code='<strct-alert type="info" icon="lock">This setting is managed by the domain policy.</strct-alert>'
    >
      <div class="stack">
        <strct-alert type="info" icon="lock">
          This setting is managed by the domain policy and cannot be changed here.
        </strct-alert>
        <strct-alert type="warning" icon="shieldCheck">
          Certificate-based authentication is enforced for this endpoint.
        </strct-alert>
        <strct-alert type="info" icon="filter" style="display: block; margin-top: 8px">
          A host display of block, with a margin — the icon still sits beside the text.
        </strct-alert>
      </div>
    </app-demo>

    <app-demo
      anchor="confirm"
      heading="Confirm"
      description="Promise-based confirmation for destructive actions — render the outlet once, then await the service from anywhere; a new call cancels the pending one, and Cancel / X / Escape / backdrop all resolve false. The critical tone styles the confirm button as destructive and focus lands on Cancel, never on the destructive action."
      code='if (await inject(StrctConfirmService).confirm({ title: "…", message: "…", tone: "critical" })) { … }'
    >
      <button strct-button variant="critical" (click)="askDelete()">Delete cluster…</button>
      @if (confirmResult() !== null) {
        <span class="echo">confirmed: {{ confirmResult() }}</span>
      }
      <strct-confirm-outlet />
    </app-demo>

    <app-demo
      anchor="tooltip"
      heading="Tooltip"
      description="Hover or focus the buttons. Position is configurable."
      code='<button strct-button strctTooltip="More info">?</button>'
    >
      <button strct-button strctTooltip="Appears above" tooltipPosition="top">Top</button>
      <button strct-button strctTooltip="Appears below" tooltipPosition="bottom">Bottom</button>
      <button strct-button strctTooltip="Appears left" tooltipPosition="left">Left</button>
      <button strct-button strctTooltip="Appears right" tooltipPosition="right">Right</button>
    </app-demo>

    <app-demo
      anchor="signpost"
      heading="Signpost"
      description="A click-triggered popover with an arrow for richer contextual content."
      code='<strct-signpost position="right">…</strct-signpost>'
    >
      <strct-signpost position="bottom">
        <button strct-button size="sm" strctSignpostTrigger>Open below</button>
        <h4>About signposts</h4>
        <p>
          Any projected content fits here — text, lists or controls. Click outside or press Escape
          to close.
        </p>
      </strct-signpost>

      <strct-signpost position="right">
        <button strct-button size="sm" strctSignpostTrigger>Open right</button>
        <h4>Positioned right</h4>
        <p>The arrow follows the chosen position.</p>
      </strct-signpost>
    </app-demo>

    <app-demo
      anchor="popover"
      heading="Popover"
      description="The generic anchored panel behind menus, signposts and rich pickers — a trigger button plus any projected content, edge-flipped and scroll-tracked by the overlay. Plain popovers never steal focus; the trap variant moves focus inside on open, cycles Tab and hands focus back on close. maxWidth widens the panel past its 320px default — what an alarm list or a drift table needs — and --strct-popover-max-w is the same knob in CSS."
      code='<strct-popover placement="bottom-start"><button strctPopoverTrigger>…</button>…</strct-popover>'
    >
      <strct-popover placement="bottom-start" ariaLabel="Host details">
        <button strct-button size="sm" strctPopoverTrigger>Host details</button>
        <h4>hv-02.fra.corp</h4>
        <p>cluster-01 · 128 vCPUs · 768 GiB — any projected content fits here.</p>
      </strct-popover>

      <strct-popover placement="bottom-start" ariaLabel="Recent alarms" [maxWidth]="360">
        <button strct-button size="sm" strctPopoverTrigger>Recent alarms (360px)</button>
        <h4>Recent alarms</h4>
        <p>
          A list of alarms, each with a host and a time, needs more than a sentence's width — the
          default 320px wraps every row.
        </p>
      </strct-popover>

      <strct-popover placement="bottom-end" ariaLabel="Edit tags" trap>
        <button strct-button size="sm" strctPopoverTrigger>Edit tags (trap)</button>
        <h4>Tags</h4>
        <p>Focus is trapped — Tab cycles the controls, Escape closes.</p>
        <button strct-button size="sm" variant="primary">Save</button>
      </strct-popover>
    </app-demo>

    <app-demo
      anchor="toast"
      heading="Toast"
      description="Transient notifications queued through a service, auto-dismissed after a few seconds."
      code="inject(StrctToastService).success('Saved');"
    >
      <button strct-button (click)="toast.info('Build started')">Info</button>
      <button strct-button (click)="toast.success('Deployment complete')">Success</button>
      <button strct-button (click)="toast.warning('Disk space low')">Warning</button>
      <button strct-button (click)="toast.critical('Connection lost')">Danger</button>
    </app-demo>

    <app-demo
      anchor="notification-center"
      heading="Notification center"
      description="A bell with an unread badge that opens the persistent view of what the toasts announced transiently — every toast fired through StrctToastService lands in its capped history. Clicking an entry marks it read and emits it through (activated); 'mark all read' / 'clear all' act on the shared history."
      code='<strct-notification-center (activated)="open($event)" />  +  toast.success("Saved")'
    >
      <strct-notification-center (activated)="ncLast.set($event.message)" />
      <button strct-button (click)="toast.success('Snapshot completed')">Fire success</button>
      <button strct-button (click)="toast.warning('Datastore above 80%')">Fire warning</button>
      <button strct-button (click)="toast.critical('Host not responding')">Fire critical</button>
      @if (ncLast()) {
        <span class="echo">activated: "{{ ncLast() }}"</span>
      }
    </app-demo>

    <app-demo
      anchor="skeleton"
      heading="Skeleton"
      description="Shimmering placeholders for content that is still loading."
      code='<strct-skeleton width="60%" height="14px" />'
    >
      <div class="skel-card">
        <strct-skeleton circle width="44px" height="44px" />
        <div class="skel-lines">
          <strct-skeleton width="55%" height="13px" />
          <strct-skeleton width="80%" height="11px" />
          <strct-skeleton width="40%" height="11px" />
        </div>
      </div>
    </app-demo>

    <app-demo
      anchor="empty-state"
      heading="Empty state"
      description='Centered zero / permission / error states with an icon, copy and a call to action. size="sm" is the inline row a small frame wants — a 16px icon with the title on one line — and variant="loading" swaps the icon chip for a spinner and marks the region aria-busy, so a card that is still reading says so where the content will be. titleLevel says which heading element the title is; null renders a <p>, which is what a loading state inside a card wants — an outline that gains an h3 while data loads is noise.'
      code='<strct-empty-state size="sm" variant="loading" title="Reading…" />'
    >
      <div class="es-grid">
        <strct-empty-state
          size="sm"
          variant="loading"
          title="Reading…"
          [titleLevel]="null"
          description="Fetching the host's inventory."
        />
        <strct-empty-state size="sm" title="No alarms" description="Nothing needs attention." />
        <strct-empty-state
          variant="empty"
          title="No virtual machines"
          description="This cluster has no VMs yet. Create one to get started."
        >
          <button strct-button variant="primary" size="sm">New VM</button>
        </strct-empty-state>
        <strct-empty-state
          variant="denied"
          title="Insufficient privileges"
          description="You don't have access to this cluster. Ask an administrator for the Operator role."
        >
          <button strct-button variant="outline" size="sm">Request access</button>
        </strct-empty-state>
      </div>
    </app-demo>

    <app-demo
      anchor="tour"
      heading="Tour"
      description="Coach marks over live UI: each step spotlights its target with an accent ring and anchors a dialog card next to it. Arrows/buttons step, Escape dismisses; reopening restarts."
      code='<strct-tour [(open)]="tourOpen" [steps]="steps" (finished)="markSeen()" />'
    >
      <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
        <button strct-button variant="primary" id="tour-start" (click)="tourOpen.set(true)">
          Start tour
        </button>
        <strct-badge id="tour-badge" status="success">Deployment healthy</strct-badge>
        @if (tourMsg()) {
          <span class="echo">{{ tourMsg() }}</span>
        }
      </div>
      <strct-tour
        [(open)]="tourOpen"
        [steps]="tourSteps"
        (finished)="tourMsg.set('finished')"
        (dismissed)="tourMsg.set('dismissed')"
      />
    </app-demo>

    <app-demo
      anchor="announcer"
      heading="Announcer"
      description="Screen-reader announcements for state changes with no visible text — a root-provided service maintaining hidden polite/assertive live regions. Identical consecutive messages re-announce (clear-then-set)."
      code="inject(StrctAnnouncer).announce('12 rows loaded')  ·  .announce('disk failure', 'assertive')"
    >
      <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
        <button strct-button variant="neutral" (click)="announcePolite()">Announce politely</button>
        <button strct-button variant="neutral" (click)="announceAssertive()">
          Announce assertively
        </button>
        <span class="echo">{{ annMsg() || 'turn on a screen reader to hear it' }}</span>
      </div>
    </app-demo>

    <app-demo
      anchor="hotkeys"
      heading="Hotkeys"
      description="Centrally registered application hotkeys (Blueprint pattern): combos like mod+k (mod = Ctrl/⌘), plain keys suppressed while typing, and a ? cheatsheet overlay that lists everything. This docs site's ? runs on it — try pressing ?."
      code="hotkeys.register({ combo: 'mod+k', description: 'Open palette', group: 'Global', handler: open })  +  <strct-hotkeys-help />"
    >
      <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
        <button strct-button variant="primary" (click)="helpOpen.set(true)">
          Open cheatsheet (or press ?)
        </button>
        @if (hkMsg()) {
          <span class="echo">{{ hkMsg() }}</span>
        }
      </div>
      <strct-hotkeys-help [(open)]="helpOpen" />
    </app-demo>
  `,
  styles: [
    `
      .echo {
        font-size: 12.5px;
        color: var(--t2);
      }
      /* A real shell, not a picture of one: the ribbon's dividers are only
         worth showing if the frame under them is real. */
      .rf {
        width: 100%;
        border: 1px solid var(--b2);
        border-radius: 5px;
        overflow: hidden;
      }
      .rf-brand {
        font-size: 14px;
      }
      .rf-rail {
        flex: none;
        width: 44px;
        background: var(--bg-1);
        border-inline-end: 1px solid var(--b2);
      }
      .rf-panel {
        flex: none;
        background: var(--bg-2);
        border-inline-end: 1px solid var(--b2);
        transition: width 0.2s ease;
      }
      .rf-content {
        flex: 1 1 auto;
        min-width: 0;
        padding: 14px 16px;
      }
      /* The app tells the ribbon what its content gutter is, so the ribbon's
         words land under the page title rather than near it. */
      .rf strct-state-ribbon {
        --strct-ribbon-gutter: 16px;
      }
      .rf-content h3 {
        margin: 0;
        font-size: 16px;
        color: var(--t1);
      }
    `,
    `
      .es-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 14px;
        width: 100%;
      }
      .es-grid strct-empty-state {
        border: 1px solid var(--b2);
        border-radius: 5px;
        background: var(--bg-2);
      }
      .stack {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        max-width: 520px;
      }
      .stack--wide {
        max-width: 100%;
      }
      .skel-card {
        display: flex;
        gap: 14px;
        align-items: center;
        width: 100%;
        max-width: 320px;
      }
      .skel-lines {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
    `,
  ],
})
export class FeedbackPage {
  private readonly announcer = inject(StrctAnnouncer);
  private readonly hotkeys = inject(StrctHotkeysService);
  protected readonly annMsg = signal('');
  protected readonly helpOpen = signal(false);
  protected readonly hkMsg = signal('');

  protected announcePolite(): void {
    this.announcer.announce('12 rows loaded');
    this.annMsg.set('announced (polite): "12 rows loaded"');
  }
  protected announceAssertive(): void {
    this.announcer.announce('Fan redundancy lost on hv-02', 'assertive');
    this.annMsg.set('announced (assertive): "Fan redundancy lost on hv-02"');
  }

  constructor() {
    const dispose = this.hotkeys.register({
      combo: 'shift+d',
      description: 'Demo: deploy something',
      group: 'Demos',
      handler: () => this.hkMsg.set('shift+D fired'),
    });
    inject(DestroyRef).onDestroy(dispose);
  }

  protected readonly tourOpen = signal(false);
  protected readonly tourMsg = signal('');
  protected readonly tourSteps: StrctTourStep[] = [
    { target: '#tour-start', title: 'Start here', body: 'This button opened the tour you are on.' },
    { target: '#tour-badge', title: 'Live status', body: 'Badges carry deployment health.' },
    { target: null, title: 'All set', body: 'A targetless step centers the card.' },
  ];

  /**
   * The bar's list lives here, not in the bar: the caller owns it, so a
   * dismissal is a removal the app decides to make.
   */
  private static readonly BAR_SEED: StrctAlertBarItem[] = [
    { id: 'a1', text: 'esx-04 is unreachable', type: 'critical' },
    { id: 'a2', text: 'Datastore ds-prod-01 is at 91% capacity', type: 'warning' },
    { id: 'a3', text: '3 VMs differ from the policy', type: 'warning' },
    { id: 'a4', text: 'Backup window moved to 02:00 UTC', type: 'info' },
    { id: 'a5', text: 'Snapshot of vm-ci-12 completed', type: 'success' },
  ];

  protected readonly barAlerts = signal<StrctAlertBarItem[]>([...FeedbackPage.BAR_SEED]);
  private barSeq = 0;

  /** The ribbon demo: one mode drives the tone, the words and the activity. */
  private static readonly RIBBON: Record<
    string,
    { tone: StrctStatus; state: string; detail: string; busy: boolean }
  > = {
    critical: {
      tone: 'critical',
      state: 'Not current',
      detail: 'No answer since 03:56 PM \u00b7 4 min',
      busy: true,
    },
    warning: {
      tone: 'warning',
      state: 'Degraded',
      detail: 'Answering slowly \u00b7 last read 03:59 PM',
      busy: true,
    },
    success: {
      tone: 'success',
      state: 'Live',
      detail: 'Read just now',
      busy: false,
    },
  };
  private readonly ribbonMode = signal<'critical' | 'warning' | 'success'>('critical');
  protected readonly ribbonTone = computed(() => FeedbackPage.RIBBON[this.ribbonMode()].tone);
  protected readonly ribbonState = computed(() => FeedbackPage.RIBBON[this.ribbonMode()].state);
  protected readonly ribbonDetail = computed(() => FeedbackPage.RIBBON[this.ribbonMode()].detail);
  protected readonly ribbonBusy = computed(() => FeedbackPage.RIBBON[this.ribbonMode()].busy);
  protected readonly panelWidth = signal(150);
  protected setRibbon(mode: 'critical' | 'warning' | 'success'): void {
    this.ribbonMode.set(mode);
  }
  /** Proof the alignment is read, not declared: the divider follows. */
  protected togglePanel(): void {
    this.panelWidth.update((w) => (w > 120 ? 90 : 150));
  }

  protected dropBarAlert(item: StrctAlertBarItem): void {
    this.barAlerts.update((list) => list.filter((a) => a.id !== item.id));
  }

  protected addBarAlert(type: 'critical' | 'warning' | 'info'): void {
    this.barSeq += 1;
    const text = {
      critical: `esx-${10 + this.barSeq} stopped responding`,
      warning: `Datastore ds-arch-0${this.barSeq} is filling up`,
      info: `Policy scan ${this.barSeq} finished`,
    }[type];
    this.barAlerts.update((list) => [...list, { id: `n${this.barSeq}`, text, type }]);
  }

  protected resetBarAlerts(): void {
    this.barSeq = 0;
    this.barAlerts.set([...FeedbackPage.BAR_SEED]);
  }

  protected readonly showDanger = signal(true);
  /** How many times the alert's own fix was pressed. */
  protected readonly remediated = signal(0);
  protected readonly toast = inject(StrctToastService);

  private readonly confirm = inject(StrctConfirmService);
  protected readonly confirmResult = signal<boolean | null>(null);
  protected readonly ncLast = signal('');

  protected async askDelete(): Promise<void> {
    this.confirmResult.set(
      await this.confirm.confirm({
        title: 'Delete cluster?',
        message:
          'Deleting "Edge Cluster" removes its 3 hosts and all of their VMs. This cannot be undone.',
        confirmLabel: 'Delete',
        tone: 'critical',
      }),
    );
  }
}
