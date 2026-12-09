/**
 * App-wide text for every label the library renders.
 *
 * Each of these strings is already an `@Input()` on its component, so one
 * screen could always restate it. What an app could not do was state it
 * *once*: a Turkish app had to repeat `prevLabel` / `nextLabel` /
 * `regionLabel` / `pageLabel` on every `<strct-pagination>` it rendered.
 * 240 strings across 72 components carried an English default and not one of
 * them could be set app-wide — the three existing `provideStrct*Defaults`
 * functions cover density, height and orientation, no text at all.
 *
 * `provideStrctLabels` states them once, at the root:
 *
 *   providers: [
 *     provideStrctLabels({
 *       pagination: { prevLabel: 'Önceki sayfa', nextLabel: 'Sonraki sayfa' },
 *       wizard: { backLabel: 'Geri', nextLabel: 'İleri', finishLabel: 'Bitir' },
 *     }),
 *   ]
 *
 * Three rules, in this order:
 *
 *   1. A binding on the instance wins — `label="Bekleyin"` is final.
 *   2. With no binding, the provided value is the default.
 *   3. With no provider, the component's own English stands.
 *
 * Every key is optional at every level, so an app translates what it ships and
 * leaves the rest in English. Keys are grouped by component, and each key's doc
 * comment is the English it replaces — which makes this interface the whole
 * list of what there is to translate.
 *
 * measured: scripts/labels.mjs asserts every text input reads through this
 * token, and that no key here is unused or missing.
 */
import { InjectionToken, Provider, inject } from '@angular/core';
import type { StrctAlertBarLabels } from '../alert/alert-bar';
import type { StrctDatagridLabels } from '../datagrid/datagrid.types';
import type { StrctLiveLabels } from '../live-indicator/live-indicator';
import type { StrctStepsLabels } from '../steps/steps';
import type { StrctWindowLabels } from '../window/window';

export interface StrctLabels {
  /** `[strctAlertActions]` — StrctAlert */
  alert?: {
    /** `Dismiss` */ dismissLabel?: string;
  };

  /** `<strct-alert-bar>` — StrctAlertBar. Its 11 keys are {@link StrctAlertBarLabels}. */
  alertBar?: Partial<StrctAlertBarLabels>;

  /** `<strct-breadcrumb>` — StrctBreadcrumb */
  breadcrumb?: {
    /** `Breadcrumb` */ regionLabel?: string;
  };

  /** `<strct-card-header>` — StrctCardHeader */
  cardHeader?: {
    /** `Collapse` */ collapseLabel?: string;
    /** `Expand` */ expandLabel?: string;
  };

  /** `<strct-cascade-select>` — StrctCascadeSelect */
  cascadeSelect?: {
    /** `Select…` */ placeholder?: string;
  };

  /** `<strct-cell-status>` — StrctCellStatus */
  cellStatus?: {
    /** `Loading` */ loadingLabel?: string;
  };

  /** `<strct-chart>` — StrctChart */
  chart?: {
    /** `Total` */ totalLabel?: string;
    /** `selected` */ selectedLabel?: string;
    /** `No data` */ emptyText?: string;
    /** `no data` */ gapText?: string;
    /** `Reset zoom` */ resetLabel?: string;
    /** `now` */ nowLabel?: string;
  };

  /** `<strct-chat-composer>` — StrctChatComposer */
  chatComposer?: {
    /** `Message` */ label?: string;
    /** `Stop` */ stopLabel?: string;
    /** `Send` */ sendLabel?: string;
  };

  /** `[strctChatMessageActions]` — StrctChatThread */
  chatThread?: {
    /** `Conversation` */ label?: string;
    /** `Assistant is typing` */ typingLabel?: string;
  };

  /** `<strct-code>` — StrctCode */
  code?: {
    /** `Collapse` */ collapseLabel?: string;
    /** `Expand` */ expandLabel?: string;
    /** `code` */ regionLabel?: string;
  };

  /** `<strct-combobox>` — StrctCombobox */
  combobox?: {
    /** `No matches` */ emptyText?: string;
    /** `Clear selection` */ clearLabel?: string;
    /** `Remove` */ removeLabel?: string;
    /** `Use` */ customText?: string;
  };

  /** `<strct-command-palette>` — StrctCommandPalette */
  commandPalette?: {
    /** `Type a command or search…` */ placeholder?: string;
    /** `No matches for` */ emptyText?: string;
    /** `Searching…` */ loadingText?: string;
    /** `Esc` */ escLabel?: string;
  };

  /** `<strct-confirm-outlet>` — StrctConfirmOutlet */
  confirmOutlet?: {
    /** `Confirm` */ confirmLabel?: string;
    /** `Cancel` */ cancelLabel?: string;
    /** `Close` */ closeLabel?: string;
  };

  /** `<strct-copy>` — StrctCopy */
  copy?: {
    /** `Copy` */ copyLabel?: string;
    /** `Copied` */ copiedLabel?: string;
    /** `Copy failed` */ failedLabel?: string;
  };

  /** `<strct-datagrid>` — StrctDatagrid. Its 42 keys are {@link StrctDatagridLabels}. */
  datagrid?: Partial<StrctDatagridLabels> & {
    /** `No data` — the grid's own empty line, outside {@link StrctDatagridLabels}. */
    emptyText?: string;
  };

  /** `<strct-datepicker>` — StrctDatepicker */
  datepicker?: {
    /** `Select a date` */ placeholder?: string;
    /** `Previous month` */ prevMonthLabel?: string;
    /** `Next month` */ nextMonthLabel?: string;
    /** `Open calendar` */ openCalendarLabel?: string;
  };

  /** `<strct-datetime-picker>` — StrctDatetimePicker */
  datetimePicker?: {
    /** `Select a date` */ placeholder?: string;
    /** `Previous month` */ prevMonthLabel?: string;
    /** `Next month` */ nextMonthLabel?: string;
    /** `Hour` */ hourLabel?: string;
    /** `Minute` */ minuteLabel?: string;
  };

  /** `<strct-diff>` — StrctDiff */
  diff?: {
    /** `Diff` */ title?: string;
    /** `Before` */ beforeLabel?: string;
    /** `After` */ afterLabel?: string;
    /** `Copy new version` */ copyAfterLabel?: string;
    /** `unchanged lines` */ unchangedLabel?: string;
  };

  /** `[strctDrawerFooter]` — StrctDrawer */
  drawer?: {
    /** `Panel` */ ariaLabel?: string;
    /** `Close` */ closeLabel?: string;
  };

  /** `<strct-dropdown>` — StrctDropdown */
  dropdown?: {
    /** `Filters` */ popoverLabel?: string;
  };

  /** `<strct-file>` — StrctFile */
  file?: {
    /** `Drag files here` */ dropLabel?: string;
    /** `browse` */ browseLabel?: string;
    /** `or` */ orLabel?: string;
    /** `Remove` */ removeLabel?: string;
  };

  /** `<strct-filter-bar>` — StrctFilterBar */
  filterBar?: {
    /** `Search` */ placeholder?: string;
    /** `results` */ countLabel?: string;
    /** `Clear filters` */ clearLabel?: string;
    /** `Remove filter` */ removeLabel?: string;
  };

  /** `<strct-gauge>` — StrctGauge */
  gauge?: {
    /** `Gauge` */ ariaLabel?: string;
  };

  /** `[strctHeaderAction]` — StrctHeader */
  header?: {
    /** `Toggle navigation` */ drawerToggleAriaLabel?: string;
    /** `More` */ overflowLabel?: string;
  };

  /** `<strct-heatmap>` — StrctHeatmap */
  heatmap?: {
    /** `No data` */ emptyText?: string;
    /** `Heatmap` */ ariaLabel?: string;
  };

  /** `<strct-hotkeys-help>` — StrctHotkeysHelp */
  hotkeysHelp?: {
    /** `Keyboard shortcuts` */ title?: string;
    /** `No shortcuts registered.` */ emptyText?: string;
    /** `Close` */ closeLabel?: string;
  };

  /** `<strct-inline-edit>` — StrctInlineEdit */
  inlineEdit?: {
    /** `Empty` */ placeholder?: string;
    /** `Edit` */ editLabel?: string;
  };

  /** `<strct-live-indicator>` — StrctLiveIndicator. Its 9 keys are {@link StrctLiveLabels}. */
  liveIndicator?: Partial<StrctLiveLabels>;

  /** `<strct-login>` — StrctLogin */
  login?: {
    /** `Environment` */ bandLabel?: string;
  };

  /** `<strct-log-viewer>` — StrctLogViewer */
  logViewer?: {
    /** `Logs` */ title?: string;
    /** `Follow` */ followLabel?: string;
    /** `Wrap` */ wrapLabel?: string;
    /** `Line limit reached — wrapping disabled` */ wrapLimitNote?: string;
    /** `lines` */ linesLabel?: string;
    /** `No log lines.` */ emptyLabel?: string;
  };

  /** `<ng-template[strctMarkdownToken]>` — StrctMarkdown */
  markdown?: {
    /** ` (opens in a new tab)` */ newTabLabel?: string;
  };

  /** `<strct-menubar>` — StrctMenubar */
  menubar?: {
    /** `Application menu` */ ariaLabel?: string;
  };

  /** `[strctModalContent]` — StrctModal */
  modal?: {
    /** `Close` */ closeLabel?: string;
  };

  /** `<strct-notification-center>` — StrctNotificationCenter */
  notificationCenter?: {
    /** `Notifications` */ title?: string;
    /** `Clear all` */ clearLabel?: string;
    /** `Mark all read` */ markAllReadLabel?: string;
    /** `No notifications` */ emptyText?: string;
  };

  /** `<strct-number>` — StrctNumber */
  number?: {
    /** `Increment` */ incrementLabel?: string;
    /** `Decrement` */ decrementLabel?: string;
  };

  /** `<strct-pagination>` — StrctPagination */
  pagination?: {
    /** `Previous page` */ prevLabel?: string;
    /** `Next page` */ nextLabel?: string;
    /** `Pagination` */ regionLabel?: string;
    /** `Page` */ pageLabel?: string;
  };

  /** `<strct-password>` — StrctPassword */
  password?: {
    /** `Show password` */ showLabel?: string;
    /** `Hide password` */ hideLabel?: string;
    /** `Caps Lock is on` */ capsLockText?: string;
  };

  /** `<strct-popover>` — StrctPopover */
  popover?: {
    /** `Details` */ ariaLabel?: string;
  };

  /** `<strct-product-switcher>` — StrctProductSwitcher */
  productSwitcher?: {
    /** `switch product` */ switchLabel?: string;
  };

  /** `<strct-progress>` — StrctProgress */
  progress?: {
    /** `Not read` */ unreadText?: string;
  };

  /** `<strct-qr>` — StrctQr */
  qr?: {
    /** `QR code` */ label?: string;
  };

  /** `<strct-rail>` — StrctRail */
  rail?: {
    /** `Primary` */ ariaLabel?: string;
    /** `Expand navigation` */ expandAriaLabel?: string;
    /** `Collapse navigation` */ collapseAriaLabel?: string;
    /** `Collapse` */ collapseText?: string;
  };

  /** `<strct-rating>` — StrctRating */
  rating?: {
    /** `Rating` */ ariaLabel?: string;
  };

  /** `[strctResizeHandle]` — StrctResizeHandle */
  resizeHandle?: {
    /** `Collapsed` */ collapsedLabel?: string;
  };

  /** `<strct-searchbox>` — StrctSearchbox */
  searchbox?: {
    /** `Search` */ placeholder?: string;
    /** `Clear search` */ clearLabel?: string;
  };

  /** `<strct-section-menu>` — StrctSectionMenu */
  sectionMenu?: {
    /** `Sections` */ ariaLabel?: string;
  };

  /** `<strct-select>` — StrctSelect */
  select?: {
    /** `Select…` */ placeholder?: string;
    /** `No options` */ emptyText?: string;
  };

  /** `<strct-shell>` — StrctShell */
  shell?: {
    /** `Skip to main content` */ skipLinkLabel?: string;
    /** `Close navigation` */ closeNavLabel?: string;
  };

  /** `<strct-signpost>` — StrctSignpost */
  signpost?: {
    /** `Details` */ ariaLabel?: string;
  };

  /** `<strct-sparkline>` — StrctSparkline */
  sparkline?: {
    /** `Sparkline chart` */ ariaLabel?: string;
  };

  /** `<strct-speed-dial>` — StrctSpeedDial */
  speedDial?: {
    /** `Actions` */ ariaLabel?: string;
  };

  /** `<strct-spinner>` — StrctSpinner */
  spinner?: {
    /** `Loading` */ label?: string;
  };

  /** `<strct-split-button>` — StrctSplitButton */
  splitButton?: {
    /** `More actions` */ menuLabel?: string;
  };

  /** `<strct-splitter>` — StrctSplitter */
  splitter?: {
    /** `Resize panes` */ gutterLabel?: string;
    /** `Collapsed` */ collapsedLabel?: string;
  };

  /** `[strctRibbonActions]` — StrctStateRibbon */
  stateRibbon?: {
    /** `System state` */ label?: string;
  };

  /** `<strct-status-matrix>` — StrctStatusMatrix */
  statusMatrix?: {
    /** `No checks to show.` */ emptyText?: string;
    /** `Worst` */ rollupLabel?: string;
  };

  /** `<strct-steps>` — StrctSteps. Its 7 keys are {@link StrctStepsLabels}. */
  steps?: Partial<StrctStepsLabels>;

  /** `[strctCell]` — StrctTable */
  table?: {
    /** `No data` */ emptyText?: string;
    /** `Table` */ label?: string;
  };

  /** `[strctTagLeading]` — StrctTag */
  tag?: {
    /** `Remove` */ removeLabel?: string;
  };

  /** `<strct-theme-switcher>` — StrctThemeSwitcher */
  themeSwitcher?: {
    /** `Light` */ lightLabel?: string;
    /** `Dark` */ darkLabel?: string;
  };

  /** `<strct-time-range>` — StrctTimeRangePicker */
  timeRangePicker?: {
    /** `Time range` */ dialogLabel?: string;
    /** `Quick ranges` */ quickLabel?: string;
    /** `Absolute range` */ absoluteLabel?: string;
    /** `From` */ fromLabel?: string;
    /** `To` */ toLabel?: string;
    /** `Apply` */ applyLabel?: string;
    /** `Select time range` */ placeholderLabel?: string;
  };

  /** `<strct-toast-outlet>` — StrctToastOutlet */
  toastOutlet?: {
    /** `Notifications` */ regionLabel?: string;
    /** `Dismiss` */ dismissLabel?: string;
  };

  /** `[strctToolbarCaption]` — StrctToolbar */
  toolbar?: {
    /** `Toolbar` */ ariaLabel?: string;
    /** `Clear selection` */ clearLabel?: string;
  };

  /** `<strct-tour>` — StrctTour */
  tour?: {
    /** `Next` */ nextLabel?: string;
    /** `Back` */ backLabel?: string;
    /** `Skip` */ skipLabel?: string;
    /** `Done` */ doneLabel?: string;
  };

  /** `<strct-transfer>` — StrctTransfer */
  transfer?: {
    /** `Available` */ sourceLabel?: string;
    /** `Assigned` */ targetLabel?: string;
    /** `Search` */ searchPlaceholder?: string;
    /** `No items` */ emptyLabel?: string;
    /** `Assign selected` */ assignLabel?: string;
    /** `Unassign selected` */ unassignLabel?: string;
  };

  /** `<strct-tree>` — StrctTree */
  tree?: {
    /** `Loading…` */ loadingLabel?: string;
  };

  /** `<strct-tree-select>` — StrctTreeSelect */
  treeSelect?: {
    /** `Select…` */ placeholder?: string;
    /** `No items` */ emptyText?: string;
    /** `Clear selection` */ clearLabel?: string;
  };

  /** `<strct-vertical-nav>` — StrctVerticalNav */
  verticalNav?: {
    /** `Close navigation` */ closeLabel?: string;
  };

  /** `<strct-window>` — StrctWindow. Its 9 keys are {@link StrctWindowLabels}. */
  window?: Partial<StrctWindowLabels>;

  /** `<ng-template[strctWindowDockItem]>` — StrctWindowDock */
  windowDock?: {
    /** `Minimized windows` */ label?: string;
  };

  /** `<strct-wiring>` — StrctWiring */
  wiring?: {
    /** `No wiring to show.` */ emptyText?: string;
    /** `not wired` */ unlinkedText?: string;
  };

  /** `[strctWizardAside]` — StrctWizard */
  wizard?: {
    /** `Finish` */ finishLabel?: string;
    /** `Back` */ backLabel?: string;
    /** `Next` */ nextLabel?: string;
    /** `Cancel` */ cancelLabel?: string;
    /** `Submitting…` */ submittingLabel?: string;
    /** `completed` */ progressLabel?: string;
    /** `Steps` */ stepsLabel?: string;
    /** `skipped` */ skippedLabel?: string;
  };
}

export const STRCT_LABELS = new InjectionToken<StrctLabels>('STRCT_LABELS');

/**
 * Provide app-wide text for the labels the library renders. {@link StrctLabels}
 * is the full set of keys and the English each one replaces.
 */
export function provideStrctLabels(labels: StrctLabels): Provider {
  return { provide: STRCT_LABELS, useValue: labels };
}

/**
 * Read one component's provided labels — called once, in a field initialiser,
 * so the `input()` defaults below it can read from the result:
 *
 *   private readonly appText = strctLabels('pagination');
 *   readonly prevLabel = input(this.appText.prevLabel ?? 'Previous page');
 *
 * The English stays in the component, beside the input it belongs to. For a
 * component that takes its text as one `labels` object instead, the result
 * spreads between the built-in defaults and the instance's own:
 *
 *   { ...DG_LABELS, ...this.appText, ...this.labels() }
 *
 * With no provider it is an empty object, so every `??` and every spread falls
 * through to the English.
 */
export function strctLabels<G extends keyof StrctLabels>(group: G): NonNullable<StrctLabels[G]> {
  return (inject(STRCT_LABELS, { optional: true })?.[group] ?? {}) as NonNullable<StrctLabels[G]>;
}
