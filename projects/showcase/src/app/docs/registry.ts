import { Type } from '@angular/core';

/** One row in an API reference table. */
export interface ApiRow {
  name: string;
  type: string;
  default?: string;
  description: string;
}

/** A single documented component. */
export interface DocComponent {
  /** Route slug under /components and the demo `owner` id. */
  id: string;
  title: string;
  /** CSS selector(s) the component is used through. */
  selector: string;
  /** Symbols to import from the package. */
  importNames: string[];
  /** One-line summary (sidebar tooltip / search / cards). */
  summary: string;
  /** Intro paragraph shown under the page title. */
  lead: string;
  inputs?: ApiRow[];
  outputs?: ApiRow[];
  methods?: ApiRow[];
  /** Utility entries (pipes / functions) are documented but not counted as components. */
  utility?: boolean;
  /** Usage guidance. */
  do?: string[];
  dont?: string[];
  a11y?: string[];
  /**
   * What a browser measured about this component, and when.
   *
   * These are **dated facts, not live counters**: each was read off a real
   * render by the named gate, in the release it shipped in. A live count
   * goes stale in silence — the lesson 7.23.0 learned with visual baselines
   * — while "4.74:1, measured in 7.23.0" stays true.
   *
   * `gate` names a file in `scripts/`, and `check-docs.mjs` fails if it does
   * not exist, so a renamed or deleted gate cannot leave a dead citation.
   */
  measured?: MeasuredFact[];
}

/** One reading, with the gate that took it and the release it shipped in. */
export interface MeasuredFact {
  /** The gate script's name, without `scripts/` or `.mjs`. */
  gate: string;
  /** What was asked of the component. */
  claim: string;
  /** What came back — keep the unit. */
  value: string;
  /** The version whose gate run produced it. */
  since: string;
}

/** A category groups components and knows how to lazy-load its live examples. */
export interface DocCategory {
  id: string;
  label: string;
  /** strct-icon name for the sidebar icon strip. */
  icon: string;
  /** Loads the page component that hosts the live examples for this category. */
  loadExamples: () => Promise<Type<unknown>>;
  components: DocComponent[];
}

const PKG = '@akcelik/strct';

export const PACKAGE_NAME = PKG;

const STATUS_VALUES = `'neutral' | 'accent' | 'success' | 'warning' | 'critical'`;
const CHART_STATUS = `'accent' | 'success' | 'warning' | 'critical'`;

/** Common row: the two-way value of a ControlValueAccessor control. */
const model = (type: string, desc: string): ApiRow => ({
  name: '[(ngModel)]',
  type,
  description: `${desc} Two-way bound via ControlValueAccessor (ngModel or a reactive formControl).`,
});
const disabledRow: ApiRow = {
  name: 'disabled',
  type: 'boolean',
  default: 'false',
  description: 'Disables interaction and dims the control.',
};
const controlSizeRow: ApiRow = {
  name: 'size',
  type: `'sm' | 'md' | 'lg'`,
  default: '—',
  description:
    'Control size, on the scale every single-line control shares, so this is exactly as tall as the buttons and fields beside it (`--control-h-sm` 26px, `-md` 32px, `-lg` 38px). Left unset it follows an enclosing `[strctControlSize]`, or the default height when there is none.',
};
const cvaA11y =
  'Implements ControlValueAccessor, so it participates in form validation, dirty/touched state and disabled handling.';

export const DOCS: DocCategory[] = [
  {
    id: 'controls',
    label: 'Controls',
    icon: 'layers',
    loadExamples: () => import('../pages/controls.page').then((m) => m.ControlsPage),
    components: [
      {
        id: 'button',
        measured: [
          {
            gate: 'weight-ladder',
            claim: 'Weight carries rank, and a field is a recess with an edge',
            value: '335 checks over 6 palettes',
            since: '7.8.0',
          },
          {
            gate: 'control-height',
            claim: 'Every control, and every icon in one, is the size it should be',
            value: 'measured in a browser rather than asserted in CSS',
            since: '7.5.0',
          },
        ],
        title: 'Button',
        selector: 'button[strct-button], a[strct-button]',
        importNames: ['StrctButton'],
        summary: 'Restrained, token-driven buttons in six variants and three sizes.',
        lead: 'Applies button styling to a native `<button>` or `<a>`, so it stays fully accessible and form-aware. Weight carries rank: `primary` and `critical` are filled, the default `neutral` is a solid with an edge, `outline` is quieter still, `flat` is a word, and a disabled action is the lightest thing in the row rather than the heaviest. A `<button strct-button>` that states no `type` is `type="button"` (8.11.0): the platform\u2019s default in a form is `submit`, and Enter in any field of that form presses the first one. A button that is meant to submit says `type="submit"`.',
        inputs: [
          {
            name: 'variant',
            type: `'primary' | 'critical' | 'outline' | 'flat' | 'neutral' | 'link'`,
            default: `'neutral'`,
            description:
              'Emphasis level. Primary/critical tint the border and text; outline/flat are neutral. `link` is an action inside running text — no padding, border or background, `--acc` text underlined on hover and on focus, `size` scaling only the font — for “Show all” or a folder name in a cell, where a flat button is too heavy and an `<a>` without `href` cannot be reached with Tab.',
          },
          {
            name: 'size',
            type: `'md' | 'sm' | 'mini'`,
            default: `'md'`,
            description: 'Control height and padding.',
          },
          {
            name: 'solid',
            type: 'boolean',
            default: 'false',
            description:
              'Opt in to a filled surface. Use sparingly, for the single primary action.',
          },
          {
            name: 'block',
            type: 'boolean',
            default: 'false',
            description: 'Stretch to the full width of the container.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description:
              'Disabled. Without a `disabledReason` it is the native attribute, exactly as before.',
          },
          {
            name: 'disabledReason',
            type: 'string',
            default: `''`,
            description:
              'Why the action cannot be taken. With one, the button keeps its tab stop and refuses through `aria-disabled` instead of the native attribute — a disabled button takes no focus, so a reason it carries can never be read — and the sentence appears on hover and on focus, as `aria-describedby`. The click is refused in the **capture** phase, before any listener on the element, so a `(click)` in your own template does not run either (since 5.29.0).',
          },
          {
            name: 'disabledReasonPosition',
            type: `'top' | 'bottom' | 'left' | 'right'`,
            default: `'top'`,
            description: 'Where the reason appears.',
          },
          {
            name: 'iconOnly',
            type: 'boolean',
            default: 'false',
            description: 'Square padding for a single-icon button. Pair with aria-label.',
          },
        ],
        do: [
          'Use exactly one primary (or solid) button per view to signal the main action.',
          'Give icon-only buttons an aria-label so they are announced.',
          'Reach for critical only on destructive actions.',
        ],
        dont: [
          'Avoid stacking several solid buttons side by side — emphasis is lost.',
          'Do not put long sentences inside a button; keep labels to 1–3 words.',
        ],
        a11y: [
          'Renders a real <button>/<a>, so keyboard focus, Enter/Space and form submission work natively.',
          'Disabled buttons drop to 45% opacity and set the disabled / aria-disabled state.',
        ],
      },
      {
        id: 'buttongroup',
        title: 'Button group',
        selector: 'strct-button-group',
        importNames: ['StrctButtonGroup', 'StrctButton'],
        summary: 'Joins adjacent buttons into a single segmented control.',
        lead: 'Segments a row of buttons into one joined control — useful for view switchers (Day / Week / Month) or icon toolbars. Project `strct-button` children; the group rounds the outer corners and collapses the shared borders.',
        do: [
          'Keep grouped buttons the same variant and size.',
          'Use for mutually related choices or a tight cluster of actions.',
        ],
        dont: ['Do not mix solid and outline buttons in one group.'],
        a11y: [
          'The host carries role="group"; label it with aria-label when the grouping is not obvious.',
        ],
      },
      {
        id: 'split-button',
        title: 'Split button',
        selector: 'strct-split-button',
        importNames: ['StrctSplitButton'],
        summary: 'Primary action + a chevron menu of variants.',
        lead: 'Fluent\u2019s split button: the main segment fires `(action)`; the chevron opens the variants (`StrctMenuItem[]` \u2014 icons, dividers, critical entries) and `(picked)` carries the chosen one. Use when one action dominates but variants exist \u2014 "Deploy \u25be Deploy with snapshot".',
        inputs: [
          { name: 'label', type: 'string', description: 'Main action label. Required.' },
          {
            name: 'items',
            type: 'StrctMenuItem[]',
            default: '[]',
            description:
              'Variant entries (label, icon?, critical?, disabled?, hint?, divider?). hint becomes the entry tooltip and description.',
          },
          {
            name: 'icon',
            type: 'string',
            default: `''`,
            description: 'Leading icon of the main segment.',
          },
          { name: 'solid', type: 'boolean', default: 'false', description: 'Filled accent look.' },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disable both segments.',
          },
          {
            name: 'menuLabel',
            type: 'string',
            default: `'More actions'`,
            description: 'Accessible name of the chevron.',
          },
        ],
        outputs: [
          { name: 'action', type: 'void', description: 'The main segment was clicked.' },
          { name: 'picked', type: 'StrctMenuItem', description: 'A variant was chosen.' },
        ],
        do: ['Make the main segment the safe, most common variant.'],
        dont: ['Do not hide the only action behind the chevron \u2014 use a dropdown then.'],
        a11y: [
          'The chevron is a separately-focusable labeled button with aria-haspopup/expanded; menu semantics come from strct-dropdown.',
        ],
      },
      {
        id: 'speeddial',
        title: 'Speed dial',
        selector: 'strct-speed-dial',
        importNames: ['StrctSpeedDial'],
        summary: 'Floating action button that fans out to reveal actions.',
        lead: 'A floating action button that expands to reveal a set of actions in one of four directions. Project icon buttons (optionally with `strctTooltip`) as the actions. Closes on outside click or Escape.',
        inputs: [
          {
            name: 'icon',
            type: 'string',
            default: `'ellipsis'`,
            description: 'Glyph shown on the trigger; rotates 45° when open.',
          },
          {
            name: 'direction',
            type: `'up' | 'down' | 'left' | 'right'`,
            default: `'up'`,
            description: 'Direction the actions fan out.',
          },
        ],
        methods: [
          {
            name: 'toggle()',
            type: '() => void',
            description: 'Programmatically open or close the dial.',
          },
        ],
        do: [
          'Keep the action count small (2–5).',
          'Add a tooltip to each action so its purpose is clear.',
        ],
        dont: ['Do not hide critical primary actions behind a speed dial.'],
        a11y: ['The trigger exposes aria-haspopup="menu" and aria-expanded.'],
      },
      {
        id: 'badge',
        title: 'Badge',
        selector: 'strct-badge',
        importNames: ['StrctBadge'],
        summary: 'A status word with a tone dot — no box.',
        lead: "A state said in words, with a 6 px dot in the status tone. It has no box on purpose: until 5.26.0 the outlined pill shared the button's border token, radius, transparent fill and text size, so a badge read as something to press. A badge that carries its own `strct-icon` drops the dot. Add `solid` for the filled chip, where a block of weight is what the layout needs.",
        inputs: [
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description: 'Semantic color.',
          },
          {
            name: 'solid',
            type: 'boolean',
            default: 'false',
            description:
              'The filled chip: a box with the status colour behind it and no dot — for the few places that want the weight of a block (a version on a header, a count on a tab).',
          },
          {
            name: 'tone',
            type: 'string',
            default: `''`,
            description:
              'A colour of your own — `tone="var(--prod-acc)"` — for a distinction the five statuses do not carry, such as which product a row belongs to. The dot takes it (and `solid` fills with it); the word stays in the reading tone. Overrides `status`. The same can be set from a stylesheet with `--strct-badge-fg` and `--strct-badge-on`, or the dot alone with `--strct-badge-dot`. The colour is yours, so its contrast is yours to check — a dot is a graphic, so its bar is 3:1.',
          },
        ],
        do: [
          'Use semantic status to mirror real state (success = healthy, critical = failed).',
          'Keep the label to a single short word.',
        ],
        dont: [
          'Do not use a badge as a button — it is not interactive, and since 5.26.0 it does not look like one either.',
          'Do not reach for `solid` to make a badge stand out in a table; the dot is the signal there.',
        ],
      },
      {
        id: 'tag',
        title: 'Tag',
        selector: 'strct-tag',
        importNames: ['StrctTag', 'StrctTagLeading'],
        summary: 'Compact, optionally removable chip.',
        lead: 'A compact label chip for categories, filters or applied facets. Add `removable` to show a dismiss button that emits `removed`.',
        inputs: [
          {
            name: 'href / target',
            type: 'string | null · string',
            default: 'null · ""',
            description:
              'The body becomes a real link — an object chip in a reply opens the object’s page. A middle click, a Ctrl/Cmd-click and "copy link address" all work, which a `role="button"` cannot give; `target="_blank"` adds the `rel` a new tab needs.',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description: 'Semantic color.',
          },
          {
            name: 'removable',
            type: 'boolean',
            default: 'false',
            description: 'Show a trailing remove button.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description:
              'The body becomes the control for the thing the tag names: pointer, hover, focus ring, and `(activated)` on click / Enter / Space. The × stays its own tab stop, so “open it” and “remove it” are two targets. The body carries `role="button"` rather than being a `<button>`, because a template can project the same content into only one place — the shape `strct-list-item` and `strct-tree` rows use.',
          },
          {
            name: 'activateLabel',
            type: 'string',
            default: `''`,
            description:
              'What activating the body does, for assistive tech: the body’s own name is its text — "Connected APP02", which says what the tag is, not what pressing it does. Applied only while `interactive`; the × keeps `removeLabel`.',
          },
          {
            name: 'shape',
            type: `'default' | 'pill'`,
            default: `'default'`,
            description: '`pill` rounds the tag fully — a chip for a thing, not a label on one.',
          },
          {
            name: 'mono',
            type: 'boolean',
            default: 'false',
            description: 'Monospace text, for names that are identifiers.',
          },
          {
            name: '[strctTagLeading]',
            type: 'slot',
            description: 'Rendered before the text, inside the body — a status dot or an icon.',
          },
        ],
        outputs: [
          {
            name: 'removed',
            type: 'void',
            description: 'Fired when the remove button is clicked.',
          },
          {
            name: 'activated',
            type: 'void',
            description: 'An `interactive` tag’s body was activated (click / Enter / Space).',
          },
        ],
        do: [
          'Use for user-applied, removable labels.',
          'Handle (removed) to update your model.',
          'Reach for `interactive` when the tag names something that can be reopened — a minimised console, a suggested question.',
        ],
        dont: [
          'Do not use tags to convey one-off status — prefer a badge.',
          'Do not build your own pill from a span and two buttons.',
        ],
      },
      {
        id: 'copy',
        title: 'Copy',
        selector: 'strct-copy',
        importNames: ['StrctCopy'],
        summary: 'Click-to-copy with ✓ feedback.',
        lead: 'An icon (or icon + label) button that writes `text` to the clipboard and flips to a ✓ "Copied" state for a moment, announcing it politely to screen readers. The console workhorse for UUIDs, IPs, serials and snippets.',
        inputs: [
          {
            name: 'text',
            type: 'string',
            description: 'The text written to the clipboard. Required.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description: 'Optional visible label next to the icon (icon-only by default).',
          },
          {
            name: 'copyLabel / copiedLabel / ariaLabel',
            type: 'string',
            default: `'Copy' / 'Copied' / ''`,
            description: 'Localizable strings.',
          },
        ],
        outputs: [
          {
            name: 'copied',
            type: 'string',
            description: 'Emitted after a successful copy, with the copied text.',
          },
        ],
        do: ['Place it right beside the value it copies (mono IDs, IPs).'],
        dont: ['Do not use it for actions other than copying — that is a button.'],
        a11y: ['A labeled button; the state change is announced via a polite live region.'],
      },
      {
        id: 'avatar',
        title: 'Avatar',
        selector: 'strct-avatar',
        importNames: ['StrctAvatar'],
        summary: 'Circular image or initials with an optional status dot.',
        lead: 'Shows a circular image when `src` is set, otherwise derives initials from `name`. An optional status dot marks presence.',
        inputs: [
          {
            name: 'src',
            type: 'string',
            default: `''`,
            description: 'Image URL. Falls back to initials when empty.',
          },
          {
            name: 'name',
            type: 'string',
            default: `''`,
            description: 'Full name; used for initials and the title tooltip.',
          },
          {
            name: 'size',
            type: `'sm' | 'md' | 'lg'`,
            default: `'md'`,
            description: 'Avatar diameter.',
          },
          {
            name: 'status',
            type: `'none' | 'online' | 'busy' | 'offline'`,
            default: `'none'`,
            description: 'Presence dot.',
          },
          {
            name: 'icon',
            type: 'string',
            default: `''`,
            description:
              'Renders an icon instead of initials — a group, an assistant, a brand mark. An `src` image still wins.',
          },
          {
            name: 'shape',
            type: `'circle' | 'square'`,
            default: `'circle'`,
            description: '`square` rounds to `--radius-md`, for a thing rather than a person.',
          },
          {
            name: 'tone',
            type: `StrctStatus | 'accent-soft'`,
            default: `'neutral'`,
            description:
              'Surface tone. `accent-soft` is the quiet accent tile a brand mark or an assistant wants; `neutral` keeps the default grey.',
          },
        ],
        do: ['Always pass name, even with an image, for the alt text and tooltip.'],
        dont: ['Do not rely on the status dot alone to convey critical state.'],
      },
      {
        id: 'progress',
        measured: [
          {
            gate: 'read-integrity',
            claim: 'A reading that was never taken is not a reading of zero',
            value: 'textured on 4.9% of the track’s width, against 0.2% for a measured zero',
            since: '7.23.0',
          },
          {
            gate: 'read-integrity',
            claim: 'An unread bar exposes no value',
            value: 'aria-valuenow, valuemin and valuemax all absent',
            since: '7.23.0',
          },
          {
            gate: 'progress-markers',
            claim: 'A threshold line is heard as well as seen',
            value: '18 checks',
            since: '7.16.0',
          },
        ],
        title: 'Progress',
        selector: 'strct-progress',
        importNames: ['StrctProgress'],
        summary: 'Horizontal value / usage bar with semantic color.',
        lead: 'A horizontal value bar for completion or resource usage. The value is clamped to 0–100 and the fill takes a semantic color.',
        inputs: [
          {
            name: '--strct-progress-value-w',
            type: 'length',
            default: '4ch',
            description:
              'The width of `valuePosition="end"`’s number, so a column of bars does not end ragged between "5%" and "100%". Tabular figures keep the digits in their columns.',
          },
          {
            name: 'ariaLabel',
            type: 'string',
            default: `''`,
            description:
              'The bar’s accessible name when the visible `label` is not it — a column of per-cluster memory bars would otherwise all be named "Memory". Defaults to `label`.',
          },
          {
            name: 'captionStatus',
            type: `'neutral' | 'accent' | 'success' | 'warning' | 'critical' | null`,
            default: 'null',
            description:
              'Tones the caption, as `strct-metric-tile` does: "2 GB left after the tightest node" is the warning, not an aside in `--t3`.',
          },
          {
            name: 'valuePosition',
            type: `'top' | 'end'`,
            default: `'top'`,
            description:
              'Where `showValue` puts the number: its own row above the track, or beside it — what a bar inside a table cell wants.',
          },
          {
            name: 'visibleLabel / showValue / valueText / caption',
            type: 'boolean / boolean / string / string',
            default: 'false / false / "" / ""',
            description:
              'Meter mode: the label at the start of a row above the track, the value at its end (valueText, else `${value}%`), and a quiet caption under it. `label` stays the accessible name whether visible or not; `valueText` becomes aria-valuetext.',
          },
          {
            name: 'segments',
            type: 'StrctProgressSegment[] | null',
            default: 'null',
            description:
              'Stack several fills — what a host runs now plus what would arrive if its neighbour failed. Widths are clamped so the total can never exceed the track, each segment carries its own tone, and their labels are joined into aria-valuetext ("Used 61%, Arriving 22%").',
          },
          {
            name: 'indeterminate',
            type: 'boolean',
            default: 'false',
            description:
              'Running, with no percentage to report: a sweeping fill, no aria-valuenow, and aria-valuetext "In progress". Under prefers-reduced-motion it is a static striped fill rather than a moving one.',
          },
          {
            name: 'value / unreadText',
            type: 'number | null \u00b7 string',
            default: "0 \u00b7 'Not read'",
            description:
              'Percentage 0–100 (clamped) — or `null`.\n\n`null` is **not zero** (7.23.0): the reading is not known. `value` used to be a number, so a fullness that failed to read arrived as `value ?? 0` and was drawn as an empty bar \u2014 "0% used" on a volume nobody has measured, in the status colour of a healthy one. With `null` the track draws no fill and takes **no status colour**, it is **hatched** so the difference is a texture rather than a hue (measured: textured on 4.9% of its own width against 0.2% for a measured-zero track, which a greyscale render and a colour-blind reader both keep), `valueText` falls back to `unreadText`, and `aria-valuenow` / `valuemin` / `valuemax` are left off so assistive tech reads the words instead of "0 percent". A real zero still draws its fill and still says `0%`.',
          },
          { name: 'status', type: CHART_STATUS, default: `'accent'`, description: 'Fill color.' },
          {
            name: 'thresholds',
            type: '{ warning?: number; critical?: number } | null',
            default: 'null',
            description:
              'When set, the bar derives its status from the value: ≥ critical → critical, ≥ warning → warning, else the healthy base (success). Explicit status still wins when no thresholds are set. It recolours the fill — to draw the line itself, use `markers`.',
          },
          {
            name: 'markers',
            type: 'StrctProgressMarker[] | null',
            default: 'null',
            description:
              '`{ value; label; status?; valueText? }[]` — a line across the track at a value that means something: the threshold a balancer acts at, an N+1 line, a reservation, a quota. A bar at 74% tinted `warning` says "too much"; a line at 70% says "four points past it". Drawn in the **track\u2019s** own coordinates, so it lands on its value whatever `visibleLabel`, `caption` or `valuePosition="end"` do to the component\u2019s width — measured at 0.01px in a 79px track inside a 120px table cell as well as at full width. Each `label` is spoken in the bar\u2019s own value text ("CPU 74%, Balancer threshold 70%") and the line adds no tab stop. `valueText` says the marker in the axis\u2019s own units instead of `${value}%`: a bar whose fill is time reads "6 min 12 s, usually at least 5 minutes, usually at most 14 minutes", with no percentage anywhere in it — the 28% and 80% the markers sit at are positions on the track, not quantities anyone asked for.',
          },
        ],
        do: [
          'Pass thresholds instead of computing status for every meter.',
          'Switch to warning / critical as usage crosses your thresholds.',
          'Use a marker where the line is the point of the bar. A colour says something is wrong; a line says how far past it you are.',
        ],
        dont: [
          'Do not use a determinate bar for unknown-duration work — use the spinner.',
          'Do not lean on a marker\u2019s `status` to make it visible. A critical line over a warning fill is 1.06:1 on its tint alone — what separates it is the hairline the component draws either side of it, measured at 5.01:1 light and 7.37:1 dark.',
        ],
        a11y: ['Exposes role="progressbar" with aria-valuenow / min / max.'],
      },
      {
        id: 'spinner',
        title: 'Spinner',
        selector: 'strct-spinner',
        importNames: ['StrctSpinner'],
        summary: 'Indeterminate loading ring in three sizes.',
        lead: 'An indeterminate loading ring for work of unknown duration. Honors prefers-reduced-motion by slowing the animation.',
        inputs: [
          {
            name: 'caption',
            type: 'string',
            default: '',
            description:
              'Visible text beside the ring — "Reading…". It becomes the accessible name too, so the spinner is not announced as "Loading" while it says something else. Without it the host is the ring exactly as before.',
          },
          {
            name: 'size',
            type: `'sm' | 'md' | 'lg'`,
            default: `'md'`,
            description: 'Ring diameter.',
          },
        ],
        do: ['Pair with a short label for screen readers when used as a page loader.'],
        dont: ['Do not use a spinner when you can show determinate progress.'],
        a11y: ['Carries role="progressbar" and aria-label="Loading".'],
      },
    ],
  },
  {
    id: 'forms',
    label: 'Forms',
    icon: 'form',
    loadExamples: () => import('../pages/forms.page').then((m) => m.FormsPage),
    components: [
      {
        id: 'field',
        title: 'Form field',
        selector: 'strct-field',
        importNames: [
          'StrctField',
          'StrctFieldPrefix',
          'StrctFieldSuffix',
          'StrctFieldHint',
          'StrctFieldGroup',
          'provideStrctFieldDefaults',
        ],
        summary: 'Label / required / hint / error wrapper.',
        lead: 'Wraps any form control with a label (and optional required marker), a hint and an error message. It auto-links the control via `aria-describedby` and toggles `aria-invalid`, so accessibility wiring is automatic.',
        inputs: [
          {
            name: '[strctFieldValue="control"]',
            type: 'slot',
            description:
              'The slot holds a control rather than text: it is centred where a real control in this column would be (`--strct-field-control-h`, 34px), instead of being pushed down by the padding that puts text on the label’s line.',
          },
          {
            name: '[strctFieldValue]',
            type: 'slot',
            description:
              'A value that is read-only here — a name, a badge, a switch that only shows state — in an inline field’s control column, on the label’s own line. Without it the text sits 9px above it, because the column centres on a 34px control.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description: 'Field label; rendered above the control.',
          },
          {
            name: 'required',
            type: 'boolean',
            default: 'false',
            description: 'Show a required asterisk.',
          },
          {
            name: 'hint',
            type: 'string',
            default: `''`,
            description: 'Helper text shown when there is no error.',
          },
          {
            name: 'error',
            type: 'string | string[] | null',
            default: 'null',
            description:
              'Error message (first of an array). Truthy puts the field in the invalid state.',
          },
          {
            name: 'validationState',
            type: `{ status: 'idle' | 'checking' | 'ok' | 'warning' | 'error'; message? } | null`,
            default: 'null',
            description:
              'Async-validation affordance: a trailing spinner/check/warning adornment plus its message in the hint/error slot (aria-live). An explicit error takes precedence.',
          },
          {
            name: 'layout',
            type: `'stacked' | 'inline'`,
            default: `'stacked'`,
            description:
              '`inline` puts the label and its hint in a fixed-width column (`--strct-field-label-w`, 220px) and the control beside them — how a long settings form reads — with a hairline between consecutive settings and the error under the control. Below 480px of field width it falls back to stacked; the width is fixed rather than a custom property because a container query cannot read one.',
          },
          {
            name: 'density',
            type: `'comfortable' | 'compact'`,
            default: `'comfortable'`,
            description:
              'For `layout="inline"`. `compact` takes a row with a 28–34px control and a one-line hint from 73px of pitch to 42px: the separator between two rows is one `--space-2` instead of 24px of margin plus padding, and the label+hint stack in the label column becomes exactly as tall as the control beside it. A hint too wide for the label column goes under the control instead of wrapping to a second and third line under the label — measured in the component, because CSS cannot ask whether a line wrapped — and stays the control’s `aria-describedby` wherever it lands. Left unset it follows `provideStrctFieldDefaults({ density: \'compact\' })`, so a settings form states it once; an explicit `comfortable` opts one row back out.',
          },
          {
            name: '[strctFieldPrefix] / [strctFieldSuffix]',
            type: 'slots',
            description:
              'Rendered inside the control’s border: the field takes the border, radius and focus ring over from the input, so one ring covers the value and its unit. A text addon joins the control’s description (“Minimum memory, MB”); an addon holding its own control, such as a send button, stays its own tab stop and is left out of the description.',
          },
          {
            name: '[strctFieldHint]',
            type: 'ng-template',
            description:
              'A hint with markup in it. Renders where the string `hint` renders, in the same style, and carries the same id, so it stays the control’s description. Takes precedence over `hint`.',
          },
          {
            name: '[strctFieldGroup]',
            type: 'directive (wrapper)',
            description:
              'On an element wrapping a run of `layout="inline"` fields: drops the hairlines between them, for settings that read as one block.',
          },
        ],
        do: [
          'Wrap each form control in a field for consistent labels and messaging.',
          'Bind `error` to your validation state.',
          'Use `layout="inline"` for long settings forms, and keep the stacked default for short dialogs.',
          "State `provideStrctFieldDefaults({ density: 'compact' })` once for a settings window rather than repeating `density` on sixteen rows.",
          'Put a unit in `[strctFieldSuffix]` rather than beside the box.',
        ],
        dont: [
          'Do not also set aria-describedby / aria-invalid by hand — the field manages them.',
          'Do not draw your own box around an input and a button — give the field a suffix instead.',
          'Do not put a rich hint in a loose paragraph under the field; it stops being the control’s description.',
        ],
        a11y: [
          'Links the control to its hint/error via aria-describedby and sets aria-invalid when errored.',
          'A text prefix/suffix is added to the control’s description; one holding a control is not, and stays its own tab stop.',
          'A projected hint carries the same id as the string hint, so it is announced the same way.',
        ],
      },
      {
        id: 'input',
        measured: [
          {
            gate: 'control-boundary',
            claim: 'Every control has a boundary that can be found',
            value: '1,590 controls on 129 pages in 6 schemes, the weakest edge 3.12:1',
            since: '8.10.0',
          },
          {
            gate: 'control-boundary',
            claim:
              'Focus is a second pixel of edge and an invalid field is one too, so neither rests on a hue',
            value:
              'under an app\u2019s own accent 12 focused controls show it by more than the edge\u2019s colour; invalid alone moves the edge 1.32:1 at worst, so the edge is 2px; a select\u2019s chevron is 6.74:1 or more on its fill (8.10.0: a fixed #888, 2.83:1 in the light themes)',
            since: '8.11.0',
          },
        ],
        title: 'Input',
        selector: 'input[strctInput], textarea[strctInput], select[strctInput]',
        importNames: ['StrctInput'],
        summary: 'Shared field style for native inputs.',
        lead: 'A directive that applies the shared control style to native input, textarea and select elements — no wrapper component, full native behaviour and form integration. It has no inputs of its own; use the native element’s attributes and `ngModel` / `formControl`.',
        do: [
          'Pair every field with a <label> (or aria-label).',
          'Use native attributes (type, placeholder, required) as usual.',
        ],
        dont: ['Do not wrap it in a custom component just to restyle — the directive is enough.'],
        a11y: [
          'Keeps the native element, so labels, validation and keyboard behaviour are unchanged.',
        ],
      },
      {
        id: 'textarea',
        title: 'Textarea',
        selector: 'textarea[strctInput]',
        importNames: ['StrctInput'],
        summary: 'Multi-line, vertically resizable text field.',
        lead: 'The same `strctInput` directive on a `<textarea>`, vertically resizable. Set `rows` natively.',
        do: ['Set a sensible rows value for the expected content length.'],
        dont: ['Do not disable resizing unless the layout truly requires it.'],
      },
      {
        id: 'inline-edit',
        title: 'Inline edit',
        selector: 'strct-inline-edit',
        importNames: ['StrctInlineEdit'],
        summary: 'Click-to-edit text.',
        lead: 'Display text that swaps to an input on click (or via the pencil affordance that appears on hover/focus). Enter commits, Escape cancels, blur commits; the committed value is announced in a live region. ControlValueAccessor-compatible over `string`.',
        inputs: [
          controlSizeRow,
          {
            name: 'mono',
            type: 'boolean',
            default: 'false',
            description:
              'Monospace text with tabular figures — a PEM block, a `key=value` mapping, an identifier. `.strct-control--mono` is the class, for a control the directive does not own.',
          },
          model('string', 'Committed value.'),
          {
            name: 'placeholder',
            type: 'string',
            default: `'Empty'`,
            description: 'Muted text shown when the value is empty (localizable).',
          },
          {
            name: 'editLabel',
            type: 'string',
            default: `'Edit'`,
            description: 'Accessible label of the edit button and the input (localizable).',
          },
          {
            name: 'announcement',
            type: '(value: string) => string',
            default: `'Changed to …'`,
            description: 'Builds the live-region announcement after a commit (localizable).',
          },
          disabledRow,
        ],
        do: [
          'Use for rename-style edits — VM names, descriptions — where a full form is overkill.',
        ],
        dont: [
          'Do not use for values that need validation before commit — use a field with error messaging.',
        ],
        a11y: [
          cvaA11y,
          'The display value is a real button; Escape cancels without bubbling to an enclosing dialog; a commit is announced via a live region and focus returns to the display value.',
        ],
      },
      {
        id: 'select',
        title: 'Select',
        selector: 'strct-select',
        importNames: ['StrctSelect', 'StrctOption'],
        summary: 'Select-only combobox with a token-styled listbox.',
        lead: 'A single choice from a fixed list, rendered as a button trigger opening a token-styled listbox — so the options match the theme instead of the OS popup a native `<select>` shows. The current choice carries a leading ✓ and gets the highlight when reopening. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          {
            name: 'ariaLabel',
            type: 'string | null',
            default: 'null',
            description:
              'The control’s accessible name where it is not inside a `strct-field`. ARIA does not let a `combobox` take its name from its content, so a bare select — a filter above a list, a cell editor — has none without this.',
          },
          model('unknown', 'Selected option value.'),
          {
            name: 'options',
            type: 'StrctOption[]',
            default: '[]',
            description:
              'Items to choose from. `StrctOption = { value: unknown; label: string; disabled?: boolean }` — disabled options gray out and are skipped by keyboard navigation.',
          },
          {
            name: 'placeholder',
            type: 'string',
            default: `'Select…'`,
            description: 'Muted text while no value is selected (localizable).',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Static disable flag; forms also drive it via setDisabledState.',
          },
        ],
        do: [
          'Use for short, mutually exclusive option lists.',
          'Wrap in strct-field — the label and hint/error aria links are wired automatically.',
        ],
        dont: [
          'Do not use for searchable or large lists — reach for the combobox.',
          'Do not use for hierarchical values — that is the cascade select.',
        ],
        a11y: [
          cvaA11y,
          'APG select-only combobox: ArrowDown/Up and Enter/Space open, arrows move (skipping disabled options), Home/End jump, typing jumps to the matching label, Enter/Space commit, Escape closes without committing — with aria-activedescendant.',
        ],
      },
      {
        id: 'native-select',
        title: 'Native select',
        selector: 'select[strctInput]',
        importNames: ['StrctInput'],
        summary: 'Native select with a custom chevron.',
        lead: 'A native `<select>` styled with `strctInput` and a custom chevron. The option popup is OS-drawn — keep it for dense or system-form contexts; prefer `strct-select` elsewhere.',
        do: ['Use where native platform behaviour matters more than themed options.'],
        dont: ['Do not use for searchable or large lists — reach for the combobox.'],
      },
      {
        id: 'checkbox',
        title: 'Checkbox',
        selector: 'strct-checkbox',
        importNames: ['StrctCheckbox', 'StrctControlDescription'],
        summary: 'Custom checkbox with form binding.',
        lead: 'A custom-drawn checkbox that is ControlValueAccessor-compatible, so it works with ngModel and reactive forms. Project the label as content.',
        inputs: [
          controlSizeRow,
          model('boolean', 'Checked state.'),
          {
            name: 'description',
            type: 'string',
            default: `''`,
            description:
              'A sentence under the label explaining the option’s consequence. It renders inside the component’s own `<label>` — so clicking the sentence still toggles the option — and is linked with `aria-describedby`, while the accessible name stays the label. `[strctControlDescription]` projects one with markup in it.',
          },
          disabledRow,
        ],
        do: [
          'Use for independent on/off options.',
          'Put the consequence in `description` rather than in a paragraph beside the control.',
        ],
        dont: [
          'Do not use a single checkbox where a toggle reads better (e.g. settings).',
          'Do not wrap the control in your own <label> to add a sentence — that nests a label inside the component’s own and doubles the accessible name.',
        ],
        a11y: [
          cvaA11y,
          'Space toggles the box; the projected label is clickable.',
          'A description is linked with aria-describedby; the accessible name stays the label alone, although both share the `<label>`.',
        ],
      },
      {
        id: 'toggle',
        title: 'Toggle',
        selector: 'strct-toggle',
        importNames: ['StrctToggle', 'StrctControlDescription'],
        summary: 'On / off switch.',
        lead: 'A binary on/off switch, ControlValueAccessor-compatible. Best for immediately-applied settings.',
        inputs: [
          {
            name: 'ariaLabel',
            type: 'string | null',
            default: 'null',
            description: 'The switch’s accessible name, where no visible label gives it one.',
          },
          model('boolean', 'On/off state.'),
          {
            name: 'description',
            type: 'string',
            default: `''`,
            description:
              'A sentence under the label explaining the option’s consequence. It renders inside the component’s own `<label>` — so clicking the sentence still toggles the option — and is linked with `aria-describedby`, while the accessible name stays the label. `[strctControlDescription]` projects one with markup in it.',
          },
          disabledRow,
        ],
        do: [
          'Use for settings that take effect immediately.',
          'Explain what turning it on does in `description`.',
        ],
        dont: ['Do not use a toggle inside a form that needs an explicit Save — use a checkbox.'],
        a11y: [
          cvaA11y,
          'A description is linked with aria-describedby; the accessible name stays the label alone.',
        ],
      },
      {
        id: 'radio',
        title: 'Radio group',
        selector: 'strct-radio-group, strct-radio',
        importNames: ['StrctRadioGroup', 'StrctRadio', 'StrctControlDescription'],
        summary: 'Single choice from a set — plain or as cards.',
        lead: 'A radio group for a single choice from a small set. Bind the group with ngModel; each `strct-radio` carries its own `value`. `variant="card"` turns each option into a tile with room for an icon and a sentence, while the markup stays a native radio group.',
        inputs: [
          model('unknown', 'Selected value (set on `strct-radio-group`).'),
          {
            name: 'value',
            type: 'unknown',
            description: 'On `strct-radio`: the value contributed when selected. Required.',
          },
          {
            name: 'variant',
            type: `'default' | 'card'`,
            default: `'default'`,
            description:
              'On `strct-radio-group`: `card` renders each option as a tile — a card look over radio semantics, for a choice between a few kinds of thing that each need a sentence. The tiles lay out as many `--strct-radio-card-min` (220px) columns as fit, and stack below that (measured: two side by side down to 448px).',
          },
          {
            name: 'description',
            type: 'string',
            default: `''`,
            description:
              'On `strct-radio`: a sentence under the label. It renders inside the component’s own `<label>`, so clicking it still picks the option, and is linked with `aria-describedby` while the name stays the label.',
          },
          {
            name: 'icon',
            type: 'StrctIconName',
            description: 'On `strct-radio`, card variant only: a leading icon in the tile.',
          },
          {
            name: '[strctControlDescription]',
            type: 'slot',
            description:
              'A description with markup in it, in place of the `description` string. The same slot works on `strct-checkbox` and `strct-toggle`.',
          },
          disabledRow,
        ],
        do: [
          'Use for 2–5 mutually exclusive options that should all be visible.',
          'Reach for `variant="card"` when each option needs a sentence to explain it.',
        ],
        dont: [
          'Do not use radios for many options — use a select or combobox.',
          'Do not build tiles from buttons: screen readers then hear unrelated buttons instead of one choice, and the arrow keys do nothing.',
        ],
        a11y: [
          cvaA11y,
          'Arrow keys move between options within the group, cards included — the markup stays a native radio group.',
          'A description is linked with aria-describedby; the accessible name stays the label alone, although both share the `<label>`.',
        ],
      },
      {
        id: 'segmented',
        title: 'Segmented',
        selector: 'strct-segmented',
        importNames: ['StrctSegmented', 'StrctSegmentedOption'],
        summary: 'One-of-N as a joined segmented control.',
        lead: 'A single-select segmented control with managed selected state — distinct from `StrctTabs` (panel switching) and a button group (visual cluster only). Reach for it for mode pickers and list filters. CVA-compatible.',
        inputs: [
          controlSizeRow,
          {
            name: 'options[].count / countStatus / countLabel',
            type: 'number · StrctStatus · (count) => string',
            description:
              'How much is behind each view — "History 14". Muted and tabular by default; `countStatus` is for a count that is itself the news ("Failed 3" in critical); `countLabel` puts it in the option’s accessible name ("History, 14 runs").',
          },
          {
            name: 'options',
            type: 'StrctSegmentedOption[]',
            default: '[]',
            description: '`{ value; label; icon?; disabled? }[]`.',
          },
          model('unknown', 'Selected segment value.'),
          {
            name: 'size',
            type: `'sm' | 'md'`,
            default: `'md'`,
            description: 'Segment size.',
          },
          {
            name: 'block',
            type: 'boolean',
            default: 'false',
            description: 'Stretch to the full width of the container.',
          },
          disabledRow,
        ],
        do: [
          'Use for 2–4 short, mutually exclusive choices that fit on one line.',
          'Reach for it for mode pickers and list filters.',
        ],
        dont: ['Do not use it to switch page panels — that is what tabs are for.'],
        a11y: [cvaA11y, 'role="radiogroup" with roving tabindex; arrow keys move the selection.'],
      },
      {
        id: 'range',
        title: 'Slider',
        selector: 'strct-range',
        importNames: ['StrctRange'],
        summary: 'Range input with a filled track.',
        lead: 'A range slider with a filled track and an optional live value readout. ControlValueAccessor-compatible.',
        inputs: [
          {
            name: 'valueFormat',
            type: '((value: number) => string) | null',
            default: 'null',
            description:
              'How the shown value reads: memory is "4 GB" and a weight is "20%", not 4 and 20. It formats the label only — the model stays the number.',
          },
          model('number', 'Current value.'),
          { name: 'min', type: 'number', default: '0', description: 'Lower bound.' },
          { name: 'max', type: 'number', default: '100', description: 'Upper bound.' },
          { name: 'step', type: 'number', default: '1', description: 'Increment.' },
          {
            name: 'showValue',
            type: 'boolean',
            default: 'false',
            description: 'Render the current value beside the track.',
          },
          disabledRow,
        ],
        do: ['Use for approximate, continuous values where exactness is not critical.'],
        dont: ['Do not use a slider when a precise number entry is expected.'],
        a11y: [cvaA11y, 'Arrow keys adjust by step; built on a native range input.'],
      },
      {
        id: 'number',
        title: 'Number',
        selector: 'strct-number',
        importNames: ['StrctNumber'],
        summary: 'Numeric stepper with − / + buttons.',
        lead: 'A numeric stepper: − / + buttons flanking a text field, with a `number | null` value (null = empty, `NaN` = the text is not a number this field takes). Typed text follows one grammar: an optional `-`, digits, and at most one separator — `.` or `,` — with no more fraction digits than `step` has. So `4.096` is refused where `step` is 1 and read as 4.096 where it is 0.001, `1,5` is 1.5 where `step` is 0.1, and `1 000`, `0x10`, `1e3` and `Infinity` are refused everywhere. Rejected text holds `NaN`, reports `{ parse: { text } }` through `NG_VALIDATORS`, and stays on screen after blur with the field marked, so the operator can see what was not taken. What the operator types clamps to `min`/`max` on blur; the buttons and keyboard clamp immediately. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          {
            name: 'ariaLabel',
            type: 'string',
            default: `''`,
            description:
              'The spinbutton’s accessible name where the control is not inside a `strct-field` — in a grid cell, or beside a label it does not own.',
          },
          model('number | null', 'Current value; null means empty.'),
          {
            name: 'min',
            type: 'number | null',
            default: 'null',
            description: 'Lower bound; null = unbounded.',
          },
          {
            name: 'max',
            type: 'number | null',
            default: 'null',
            description: 'Upper bound; null = unbounded.',
          },
          {
            name: 'step',
            type: 'number',
            default: '1',
            description:
              'Increment for the buttons and Arrow keys (PageUp/Down use 10×) — and the precision of what may be typed: the text may have no more fraction digits than `step` has, so with the default of 1 a separator is an error.',
          },
          { name: 'placeholder', type: 'string', default: `''`, description: 'Empty-state hint.' },
          {
            name: 'incrementLabel / decrementLabel',
            type: 'string',
            default: `'Increment' / 'Decrement'`,
            description: 'Accessible labels of the ± buttons (localizable).',
          },
          disabledRow,
        ],
        do: ['Set min / max / step to the unit the value is measured in (vCPUs, GB, replicas).'],
        dont: ['Do not use for approximate continuous values — a slider fits those better.'],
        a11y: [
          cvaA11y,
          'The field exposes role="spinbutton" with aria-valuemin/max/now; ArrowUp/Down step, PageUp/Down step ×10, Home/End jump to min/max; the ± buttons disable at the bounds.',
        ],
      },
      {
        id: 'combobox',
        title: 'Combobox',
        selector: 'strct-combobox',
        importNames: ['StrctCombobox', 'StrctOption'],
        summary: 'Type to filter; single or multiple, groups, icons, custom values.',
        measured: [
          {
            gate: 'combobox-multi',
            claim: 'A multiple field is as tall as the chips it holds, and they stay inside it',
            value:
              '7 chips over 2 rows in a 57px field (content 55px, control height 32px); at 420px, 3 rows in 83px (7.28.0: 32px holding 47px, with a chip ending 16px below the field and 5 outside it at 420px)',
            since: '7.29.0',
          },
          {
            gate: 'combobox-multi',
            claim: 'A click on the caret closes an open list',
            value:
              'a click at the caret\u2019s own coordinates shuts the list (7.28.0: pointer-events: none, so the click landed on the field and only re-focused an already focused input)',
            since: '7.29.0',
          },
        ],
        lead: 'A filterable select: type to narrow the list — the match is emphasised in each label — and click or press Enter to choose. An aligned ✓ lead slot marks the current choice. `multiple` switches the value to an array with removable chips; options can carry `group` headers, `disabled`, a leading `icon` and a secondary `description` line. `allowCustomValue` lets the typed text itself be committed as a free-form value. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('unknown', 'Selected value — an array when `multiple` is set.'),
          {
            name: 'options',
            type: 'StrctOption[]',
            default: '[]',
            description:
              'Items to choose from. `StrctOption = { value: unknown; label: string; disabled?: boolean; group?: string; icon?: StrctIconName; description?: string }` — disabled options gray out and are skipped; options sharing a group label render under one header; `icon` leads the row (and the chip) and `description` adds a secondary line.',
          },
          { name: 'placeholder', type: 'string', default: `''`, description: 'Empty-state hint.' },
          {
            name: 'multiple',
            type: 'boolean',
            default: 'false',
            description:
              'Multi-select: the value becomes an array, picks render as removable chips, the list stays open while picking and Backspace on an empty query removes the last chip.',
          },
          {
            name: 'clearable',
            type: 'boolean',
            default: 'false',
            description: 'Show an × that resets the selection (null, or [] when multiple).',
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Skeleton placeholder while options load.',
          },
          {
            name: 'allowCustomValue',
            type: 'boolean',
            default: 'false',
            description:
              'Pin a `Use "…"` row to the list end while typing: Enter or click commits the raw text as a free-form value (appended to the array when `multiple`). Hidden on an exact label match or an already-picked text.',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No matches'`,
            description:
              'Text when the filter matches nothing (localizable; `clearLabel` / `removeLabel` label the × buttons, `customText` is the verb of the free-form row).',
          },
          {
            name: 'error',
            type: 'string | null',
            default: 'null',
            description:
              'The read failed, and what to say (7.23.0). A read that fails must never look like a read that found nothing: on an error a consumer hands the grid an empty array, the grid draws `emptyText`, and the operator is told "This VM has no recovery point" when the question was never answered. With **no rows** it replaces `emptyText` under a different icon and the critical tone (measured 4.74:1 against the surface). With **rows** it keeps them, under a one-line band \u2014 a consumer holding its last good read should go on showing it and say only that this attempt failed. Either way the footer\u2019s refresh stays reachable, and the sentence is announced once as a `role="status"`, never once per row. `labels.readFailed` names the band for a screen reader.',
          },
        ],
        outputs: [
          {
            name: 'unpicked',
            type: 'string',
            description:
              'Fires when the list closes (Tab, Escape, a click elsewhere) over text that was typed and neither picked nor committed, with that text trimmed (8.11.0). The box goes back to its value as it always has, and the form is told nothing \u2014 silent where an empty value means something ("no object" = every object). What to do with the text is yours: warn, put it back into `query`, refuse to save. Not fired when the text is the value\u2019s own label.',
          },
        ],
        do: [
          'Use for medium-to-large option lists where typing speeds selection.',
          'Use `multiple` for tag/label-style membership editing inline in a form.',
        ],
        dont: [
          'Do not use for a handful of options — a select is simpler.',
          'Do not use `multiple` for large two-sided membership editing — that is the transfer list.',
        ],
        a11y: [
          cvaA11y,
          'Full keyboard support: ↑/↓ move (skipping disabled options), Home/End jump, Enter picks, Esc closes, Backspace removes the last chip — with aria-activedescendant and aria-multiselectable. The free-form `Use "…"` row joins the arrow-key order at the list end.',
        ],
      },
      {
        id: 'datepicker',
        title: 'Date picker',
        selector: 'strct-datepicker',
        importNames: ['StrctDatepicker'],
        summary: 'Calendar popover; ISO date value.',
        lead: 'A calendar popover whose value is an ISO date string (`YYYY-MM-DD`). ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string', 'Selected date as an ISO string.'),
          {
            name: 'placeholder',
            type: 'string',
            default: `'Select a date'`,
            description: 'Empty-state hint.',
          },
        ],
        do: ['Use ISO strings end-to-end to avoid timezone surprises.'],
        dont: ['Do not use for free-form approximate dates — use a text input.'],
        a11y: [cvaA11y, 'Calendar is keyboard navigable (arrows / PageUp-Down / Enter).'],
      },
      {
        id: 'datetime-picker',
        title: 'Date-time picker',
        selector: 'strct-datetime-picker',
        importNames: ['StrctDatetimePicker'],
        summary: 'Date + time in one control; ISO local value.',
        lead: 'A composition over `strct-datepicker` plus hour/minute selects sharing one field skin. The value is an ISO local datetime string (`YYYY-MM-DDTHH:mm`); picking a time before a date keeps the value empty until a date is picked. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string', 'Selected date + time as an ISO local string.'),
          {
            name: 'placeholder',
            type: 'string',
            default: `'Select a date'`,
            description: 'Empty-state hint of the date input.',
          },
          {
            name: 'minuteStep',
            type: 'number',
            default: '1',
            description: 'Minute granularity of the minute select (1 = every minute).',
          },
          {
            name: 'weekStart',
            type: 'number',
            default: '0',
            description: 'First day of the week: 0 = Sunday, 1 = Monday.',
          },
          {
            name: 'monthNames / weekdayNames / weekdayNamesFull',
            type: 'string[]',
            default: 'English',
            description: 'Calendar localization, passed through to the embedded datepicker.',
          },
          {
            name: 'hourLabel / minuteLabel',
            type: 'string',
            default: `'Hour' / 'Minute'`,
            description: 'Accessible labels of the time selects (localizable).',
          },
          disabledRow,
        ],
        do: [
          'Use ISO local strings end-to-end; convert to UTC only at the API boundary.',
          'Set minuteStep to the granularity your backend actually accepts (e.g. 15).',
        ],
        dont: ['Do not use for date-only values — use the date picker.'],
        a11y: [
          cvaA11y,
          'The calendar keeps the date picker’s keyboard grid; each time select is a labelled native control.',
        ],
      },
      {
        id: 'password',
        title: 'Password',
        selector: 'strct-password',
        importNames: ['StrctPassword'],
        summary: 'Reveal toggle and optional strength meter.',
        lead: 'A password field with a show/hide toggle and an optional strength meter. It also says when **Caps Lock** is on — a browser cannot be asked for that state, only told it by a key event, so nothing is said until something has been typed into the field. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string', 'Password value.'),
          { name: 'placeholder', type: 'string', default: `''`, description: 'Empty-state hint.' },
          {
            name: 'meter',
            type: 'boolean',
            default: 'false',
            description: 'Show a strength meter under the field.',
          },
          {
            name: 'capsLockText',
            type: 'string',
            default: `'Caps Lock is on'`,
            description:
              'What the field says while Caps Lock is on. An empty string draws nothing, for a consumer that puts its own words somewhere else from `(capsLock)`.',
          },
          disabledRow,
        ],
        outputs: [
          {
            name: 'capsLock',
            type: 'boolean',
            description:
              'Caps Lock went on or off — once per change, not once per key. Nothing is emitted before a key is typed into the field, because only a key event carries the state.',
          },
        ],
        do: [
          'Enable the meter on sign-up / change-password flows.',
          'Leave the Caps Lock hint on. A sign-in page that does not say it makes the operator guess why the password was refused.',
        ],
        dont: [
          'Do not block paste — it harms password-manager users.',
          'Do not put the Caps Lock words in the surrounding field’s `hint`. The field has no way to know, and the hint it already carries is about the value, not the keyboard.',
        ],
        a11y: [
          cvaA11y,
          'The reveal toggle is a labelled button.',
          'The Caps Lock hint is announced politely when it appears, and is the control’s own `aria-describedby` — a surrounding `strct-field` keeps it beside its own hint rather than replacing it.',
        ],
      },
      {
        id: 'file',
        title: 'File upload',
        selector: 'strct-file',
        importNames: ['StrctFile'],
        summary: 'Drag-and-drop or browse; File[] value.',
        lead: 'A drag-and-drop or browse file field whose value is a `File[]`. ControlValueAccessor-compatible.',
        inputs: [
          model('File[]', 'Selected files.'),
          {
            name: 'multiple',
            type: 'boolean',
            default: 'false',
            description: 'Allow selecting more than one file.',
          },
          {
            name: 'accept',
            type: 'string',
            default: `''`,
            description: 'Native accept filter (e.g. "image/*").',
          },
          disabledRow,
        ],
        do: ['Set accept to guide users to valid file types.'],
        dont: ['Do not rely on accept for security — validate on the server too.'],
        a11y: [cvaA11y, 'The drop zone is also a clickable, focusable browse target.'],
      },
      {
        id: 'colorpicker',
        title: 'Color picker',
        selector: 'strct-color-picker',
        importNames: ['StrctColorPicker'],
        summary: 'Preset swatches plus a hex field.',
        lead: 'A color picker with preset swatches and a hex input; value is a `#rrggbb` string. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string', 'Selected color as #rrggbb.'),
          {
            name: 'swatches',
            type: 'string[]',
            default: 'DEFAULT_SWATCHES',
            description: 'Preset colors offered above the hex field.',
          },
        ],
        do: ['Provide a brand-aligned swatches list for quick picks.'],
        dont: [
          'Do not use for picking from a continuous spectrum where a native input fits better.',
        ],
        a11y: [cvaA11y],
      },
      {
        id: 'cascade',
        title: 'Cascade select',
        selector: 'strct-cascade-select',
        importNames: ['StrctCascadeSelect', 'StrctCascadeOption'],
        summary: 'Pick a leaf from nested groups.',
        lead: 'Selects a leaf value from nested groups — e.g. a port group under a virtual switch. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('unknown', 'Selected leaf value.'),
          {
            name: 'options',
            type: 'StrctCascadeOption[]',
            default: '[]',
            description: 'Tree of `{ label; value?; children? }` nodes.',
          },
          {
            name: 'placeholder',
            type: 'string',
            default: `'Select…'`,
            description: 'Empty-state hint.',
          },
        ],
        do: ['Use when options have a natural one-to-two-level hierarchy.'],
        dont: ['Do not nest more than a couple of levels — it gets hard to scan.'],
        a11y: [cvaA11y],
      },
      {
        id: 'tree-select',
        title: 'Tree select',
        selector: 'strct-tree-select',
        importNames: ['StrctTreeSelect'],
        summary: 'Tree picker in a dropdown.',
        lead: 'A trigger button that opens an overlay panel hosting a data-driven `strct-tree`. Single-selects a node key (`id`, falling back to `label`); the trigger shows the selected node’s full label path (`Parent / Child`). ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string | null', 'Selected node key; null means empty.'),
          {
            name: 'nodes',
            type: 'StrctTreeNodeData[]',
            default: '[]',
            description: 'Root nodes rendered by the embedded tree.',
          },
          {
            name: 'placeholder',
            type: 'string',
            default: `'Select…'`,
            description: 'Empty-state hint.',
          },
          {
            name: 'clearable',
            type: 'boolean',
            default: 'false',
            description: 'Show an × that resets the selection.',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No items'`,
            description: 'Shown when `nodes` is empty (localizable).',
          },
          disabledRow,
        ],
        do: [
          'Use for deep hierarchies — datacenter / cluster / host — where the path matters.',
          'Add `clearable` when the selection is optional.',
        ],
        dont: [
          'Do not use it for one-to-two-level groups — the cascade select is easier to scan there.',
        ],
        a11y: [
          cvaA11y,
          'ArrowDown/Enter/Space open from the trigger; inside, the tree’s ARIA pattern applies (arrows rove, Right/Left expand/collapse, typeahead jumps, Enter picks); Escape closes and focus returns to the trigger.',
        ],
      },
      {
        id: 'rating',
        title: 'Rating',
        selector: 'strct-rating',
        importNames: ['StrctRating'],
        summary: 'Star rating with clear-on-repeat.',
        lead: 'A star rating control; click the active star again to clear. ControlValueAccessor-compatible.',
        inputs: [
          model('number', 'Number of selected stars.'),
          { name: 'max', type: 'number', default: '5', description: 'Total number of stars.' },
          { name: 'size', type: 'number', default: '18', description: 'Star size in pixels.' },
          {
            name: 'readonly',
            type: 'boolean',
            default: 'false',
            description: 'Display-only mode.',
          },
        ],
        do: ['Use readonly to display an aggregate score.'],
        dont: ['Do not use stars for non-subjective data — prefer a number.'],
        a11y: [cvaA11y, 'Keyboard adjustable; stars are focusable.'],
      },
      {
        id: 'transfer',
        title: 'Transfer',
        selector: 'strct-transfer',
        importNames: ['StrctTransfer', 'StrctTransferItem'],
        summary: 'Dual-list picklist \u2014 assign items to a set.',
        lead: '"Assign hosts to the cluster": available items on the left, the chosen set on the right, checkbox multi-select and move buttons between, a searchbox per side. `items` stays the single source-of-truth list; `assigned` is the two-way id set.',
        inputs: [
          {
            name: 'items',
            type: 'StrctTransferItem[]',
            description: '`{ id; label; icon?; disabled?; data? }[]`. Required.',
          },
          {
            name: 'assigned',
            type: 'string[]',
            default: '[]',
            description: 'Assigned ids, two-way (`[(assigned)]`).',
          },
          {
            name: 'sourceLabel / targetLabel / searchPlaceholder / emptyLabel / assignLabel / unassignLabel',
            type: 'string',
            description: 'Localizable strings.',
          },
        ],
        outputs: [
          {
            name: 'moved',
            type: `{ direction: 'assign' | 'unassign'; ids: string[] }`,
            description: 'A move happened.',
          },
        ],
        do: ['Use for membership editing with more items than a multi-select handles well.'],
        dont: ['Do not use it for a handful of options \u2014 checkboxes are simpler.'],
        a11y: [
          'Both lists are labeled listboxes; every checkbox carries the item label; move buttons are labeled and disabled until a selection exists.',
        ],
      },
      {
        id: 'chips',
        title: 'Chips',
        selector: 'strct-chips',
        importNames: ['StrctChips'],
        summary: 'Free-text tags; string[] value.',
        lead: 'Free-text tag entry: type and press Enter to add, Backspace to remove the last. Value is a `string[]`. ControlValueAccessor-compatible.',
        inputs: [
          model('string[]', 'Current tags.'),
          { name: 'placeholder', type: 'string', default: `''`, description: 'Empty-state hint.' },
          {
            name: 'allowDuplicates',
            type: 'boolean',
            default: 'false',
            description: 'Permit repeated tag values.',
          },
        ],
        do: ['Use for open-ended labels like tags or recipients.'],
        dont: ['Do not use when values must come from a fixed list — use a multi-select.'],
        a11y: [cvaA11y, 'Backspace removes the last chip; each chip has a remove control.'],
      },
      {
        id: 'otp',
        title: 'Input OTP',
        selector: 'strct-input-otp',
        importNames: ['StrctInputOtp'],
        summary: 'One-time-password boxes.',
        lead: 'Segmented one-time-password boxes with auto-advance, backspace and paste support. Value is the concatenated string. ControlValueAccessor-compatible.',
        inputs: [
          {
            name: 'fill',
            type: 'boolean',
            default: 'false',
            description:
              'Span the full width, so the code lines up with a full-width button under it rather than huddling at the start of the row. The cells grow with the row up to a cap (48px, 58px at size="lg") and keep their portrait ratio the whole way; the width past the cap goes into the gaps, so the first and the last cell still sit on the row\u2019s edges.',
          },
          {
            name: 'align',
            type: `'start' | 'center' | 'end'`,
            default: `'start'`,
            description:
              'Where the row sits in the width the host is given. A code entry is one control, and on a card whose title, button and recovery link are centred, a row at the left edge reads as misplaced. The default leaves the host inline, so nothing that exists moves; with fill the row already spans its field, so align has nothing left to place.',
          },
          {
            name: 'size',
            type: `'md' | 'lg'`,
            default: `'md'`,
            description:
              'The cell: 40\u00d746 with an 18px glyph, or 48\u00d756 with a 22px one \u2014 a larger code row without a stretched one.',
          },
          {
            name: 'autofocus',
            type: 'boolean',
            default: 'false',
            description:
              'Focus box 0 on first render — the "second-factor step just appeared" case.',
          },
          {
            name: 'groupSize',
            type: 'number',
            default: '0',
            description:
              'Insert a separator every N boxes (3 ⇒ "nnn – nnn"), mirroring authenticator apps. 0 disables.',
          },
          model('string', 'Entered code.'),
          { name: 'length', type: 'number', default: '6', description: 'Number of boxes.' },
          {
            name: 'masked',
            type: 'boolean',
            default: 'false',
            description: 'Obscure entered characters.',
          },
        ],
        methods: [
          {
            name: 'focus(index = 0)',
            type: 'void',
            description:
              'Move the caret programmatically — e.g. back to box 0 after a rejected code.',
          },
        ],
        do: [
          'Match length to the code your backend issues.',
          'Allow pasting a full code.',
          'On a centred card, centre the row with align="center", or fill it to the width of the button under it.',
        ],
        dont: [
          'Do not use for secrets longer than a short code — use a password field.',
          'Do not stretch the cells to fill a wide card by hand: fill keeps them upright for you.',
        ],
        a11y: [cvaA11y, 'Backspace moves to the previous box; paste fills all boxes.'],
      },
      {
        id: 'knob',
        title: 'Knob',
        selector: 'strct-knob',
        importNames: ['StrctKnob'],
        summary: 'Rotary dial — drag, keys or scroll.',
        lead: 'A rotary dial adjustable by drag, arrow keys or scroll. ControlValueAccessor-compatible.',
        inputs: [
          model('number', 'Current value.'),
          { name: 'min', type: 'number', default: '0', description: 'Lower bound.' },
          { name: 'max', type: 'number', default: '100', description: 'Upper bound.' },
          { name: 'step', type: 'number', default: '1', description: 'Increment.' },
          { name: 'size', type: 'number', default: '96', description: 'Diameter in pixels.' },
          { name: 'thickness', type: 'number', default: '9', description: 'Arc stroke width.' },
          {
            name: 'status',
            type: CHART_STATUS,
            default: 'null',
            description:
              'Arc colour. Left unset the gauge states no verdict: neutral on its own, ' +
              'and success when thresholds are given and the value is under them.',
          },
          { name: 'label', type: 'string', default: `''`, description: 'Caption under the value.' },
        ],
        do: ['Use for a compact, glanceable single value (fan %, temperature).'],
        dont: ['Do not use a knob where exact entry matters more than the visual.'],
        a11y: [cvaA11y, 'Arrow keys adjust by step when focused.'],
      },
      {
        id: 'inputmask',
        title: 'Input mask',
        selector: 'strct-input-mask',
        importNames: ['StrctInputMask'],
        summary: 'Formatted entry with mask tokens.',
        lead: 'Formatted text entry. Mask tokens: `9` = digit, `A` = letter, `*` = alphanumeric, `H` = hex; everything else is a literal. ControlValueAccessor-compatible.',
        inputs: [
          controlSizeRow,
          model('string', 'Raw or formatted value.'),
          {
            name: 'mask',
            type: 'string',
            description: 'Mask pattern. Required, e.g. "(999) 999 99 99".',
          },
          { name: 'placeholder', type: 'string', default: `''`, description: 'Empty-state hint.' },
          {
            name: 'uppercase',
            type: 'boolean',
            default: 'false',
            description: 'Force entered letters to uppercase (e.g. MAC / WWPN).',
          },
        ],
        do: ['Use for fixed-format fields: phone, IDs, MAC / WWPN, cards.'],
        dont: ['Do not use a mask for variable-length free text.'],
        a11y: [cvaA11y],
      },
    ],
  },
  {
    id: 'surfaces',
    label: 'Surfaces',
    icon: 'sidebar',
    loadExamples: () => import('../pages/surfaces.page').then((m) => m.SurfacesPage),
    components: [
      {
        id: 'page-header',
        title: 'Page header',
        selector: 'strct-page-header',
        importNames: ['StrctPageHeader', 'StrctPageHeaderCrumbs', 'StrctPageHeaderActions'],
        summary: 'Console page top: crumbs, title, actions.',
        lead: 'The top of every console object page: an optional breadcrumb row (`strctPageHeaderCrumbs`), an h1 `title` + `subtitle`, actions aligned to the end (`strctPageHeaderActions`) and default content projected below (status badges, meta strips). The doc pages themselves run on it.',
        inputs: [
          {
            name: 'level',
            type: '1 | 2 | 3',
            default: '1',
            description:
              'Heading element — the document outline. A page header can be a page’s h1 or a pane’s h2; the level moves independently of `size`.',
          },
          {
            name: 'size',
            type: "'page' | 'pane'",
            default: 'page',
            description:
              '`page` as today; `pane` is the smaller header a side pane or dialog section wants — an 18px/600 title on one row with its actions.',
          },
          {
            name: 'icon',
            type: 'string',
            default: '',
            description:
              'Leading icon, e.g. the kind of object the page is about; sits before the title at its cap height.',
          },
          {
            name: '[strctPageHeaderTitleMeta]',
            type: 'slot',
            description:
              'Projected beside the title, on its baseline — a state badge, a version. `[strctPageHeaderActions]` still goes to the far end.',
          },
          { name: 'title', type: 'string', description: 'Page title (an h1). Required.' },
          {
            name: 'subtitle',
            type: 'string',
            default: `''`,
            description: 'One-line description under the title.',
          },
          {
            name: 'divider',
            type: 'boolean',
            default: 'false',
            description: 'Hairline divider under the header.',
          },
        ],
        do: ['Keep actions to the two or three that matter; overflow the rest into a menu.'],
        dont: ['Do not nest another h1 inside the projected content.'],
        a11y: ['Renders the title as the page h1; actions are real buttons in source order.'],
      },
      {
        id: 'card',
        title: 'Card',
        selector: 'strct-card',
        importNames: [
          'StrctCard',
          'StrctCardHeader',
          'StrctCardBlock',
          'StrctCardFooter',
          'StrctCardHeaderLeading',
        ],
        summary: 'Rich surface container: status rail, selection, loading, collapse.',
        lead: 'A surface container composed from `strct-card-header`, `strct-card-block` and an optional `strct-card-footer`. Beyond plain composition it now carries rich, opt-in states: a `status` tone rail (same language as alert/hero), `interactive` hover lift for clickable cards, a `selected` ring for pickers, `dense` paddings, a `loading` bar with `aria-busy`, and `collapsible` with a two-way `collapsed` model — the header grows a chevron toggle.',
        inputs: [
          {
            name: 'heading',
            type: 'string',
            default: '',
            description:
              'On `strct-card-header`: the card’s title. Left empty, whatever you project renders as before.',
          },
          {
            name: 'appearance',
            type: "'title' | 'overline'",
            default: 'title',
            description:
              'On `strct-card-header`: `overline` is the uppercase, letter-spaced, quieter treatment — the same word `strct-section-header` uses.',
          },
          {
            name: 'level',
            type: '2 | 3 | 4 | 5 | 6 | null',
            default: 'null',
            description:
              'On `strct-card-header`: render `heading` as that heading element, so the card’s title joins the page outline. `null` keeps a span — what a card inside an already-titled section wants.',
          },
          {
            name: 'wrap',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-card-header`: a long title wraps instead of ellipsising beside its badge.',
          },
          {
            name: 'fill',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-card`: fill the height the layout gives the card as a column — the block takes the slack and the footer sits on the bottom edge, so a row of cards has its actions on one line.',
          },
          {
            name: '[strctCardHeaderLeading] / [strctCardHeaderMeta] / [strctCardHeaderNote] / [strctCardHeaderActions]',
            type: 'slots',
            description:
              'Header row order: leading (a grip, a status dot) · icon · heading · meta · flexible space · note (quiet, ellipsised) · actions. Every card in an app then lines up without consumer CSS.',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description: 'Tone rail on the leading edge.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description: 'Hover lift + accent border for clickable cards (style-only affordance).',
          },
          {
            name: 'selected',
            type: 'boolean',
            default: 'false',
            description: 'Accent ring — card-picker layouts.',
          },
          {
            name: 'dense',
            type: 'boolean',
            default: 'false',
            description: 'Tighter paddings across header/block/footer.',
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Indeterminate top bar + aria-busy; body/footer dim and ignore input.',
          },
          {
            name: 'collapsible / collapsed',
            type: 'boolean / boolean',
            default: 'false / false',
            description: 'Header gains a chevron toggle; `[(collapsed)]` hides block + footer.',
          },
          {
            name: 'headerToggles',
            type: 'boolean',
            default: 'false',
            description:
              'With `collapsible`: a click anywhere on `strct-card-header` folds the card — where an operator actually clicks. A button, a link or a form control in the header keeps its own click, and so does the chevron, which would otherwise toggle a second time and leave the card closed while your state said open. The chevron stays the keyboard control: a header is not a button.',
          },
          {
            name: 'icon',
            type: 'string',
            description: 'On `strct-card-header`: optional leading icon.',
          },
        ],
        do: [
          'Compose only the pieces you need; all are optional except the card itself.',
          'Use status + collapsible for scan-then-drill dashboards.',
        ],
        dont: ['Do not nest cards deeply — flatten the hierarchy instead.'],
        a11y: [
          'The collapse chevron is a labeled button with aria-expanded; loading sets aria-busy; motion honours prefers-reduced-motion.',
        ],
      },
      {
        id: 'media-frame',
        title: 'Media frame',
        selector: 'strct-media-frame',
        importNames: ['StrctMediaFrame', 'StrctMediaState'],
        summary: 'A fixed-ratio frame with placeholder states.',
        lead: 'A live picture — a console thumbnail, a camera — sits in a fixed-ratio frame; and when there is no picture yet, or none at all, the frame says why **in its own small space**, because an empty state is too large for a 240px card.',
        inputs: [
          {
            name: 'fit',
            type: `'cover' | 'contain'`,
            default: `'cover'`,
            description:
              'How the media fills the frame. `contain` shows all of it — what a console thumbnail needs, since the corner `cover` would crop is where the error is.',
          },
          {
            name: 'ratio',
            type: 'string',
            default: `'4 / 3'`,
            description: 'The frame\u2019s aspect ratio, as a CSS `aspect-ratio` value.',
          },
          {
            name: 'state',
            type: `'content' | 'loading' | 'empty' | 'off' | 'error'`,
            default: `'content'`,
            description:
              'What the frame shows: the projected picture, or why there is none. `off` goes black, because that reads as a screen; `error` tints the placeholder critical.',
          },
          {
            name: 'message / icon',
            type: 'string',
            default: `''`,
            description:
              'The placeholder\u2019s line, and an icon override (otherwise derived from `state`).',
          },
          {
            name: 'interactive / activateLabel',
            type: 'boolean · string',
            default: 'false',
            description:
              'The whole frame becomes one tab stop that emits `(activated)` — the thumbnail is the button that opens the console. Its name falls back to `message`.',
          },
        ],
        outputs: [
          { name: 'activated', type: 'void', description: 'An `interactive` frame was activated.' },
        ],
        do: [
          'Give a thumbnail a ratio so the layout does not jump when the picture arrives.',
          'Say why there is no picture in `message`.',
        ],
        dont: ['Do not put a full empty state in a 240px card — that is what this frame is for.'],
        a11y: [
          'An interactive frame is a single button over the whole frame, named by `activateLabel` or `message`.',
        ],
      },
      {
        id: 'accordion',
        title: 'Accordion',
        selector: 'strct-accordion',
        importNames: ['StrctAccordion', 'StrctAccordionPanel', 'StrctAccordionPanelMeta'],
        summary: 'Independently collapsible panels.',
        lead: 'A stack of independently collapsible panels. Each `strct-accordion-panel` manages its own expanded state.',
        inputs: [
          {
            name: 'heading',
            type: 'string',
            description: 'On `strct-accordion-panel`: the panel title. Required.',
          },
          {
            name: 'expanded',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-accordion-panel`: two-way open state (`[(expanded)]`).',
          },
          {
            name: 'appearance',
            type: `'boxed' | 'quiet'`,
            default: `'boxed'`,
            description:
              'On `strct-accordion-panel`: `quiet` is a fold in running text — no border or background, a `--text-sm` summary in `--t2` with a chevron, the body indented. It reads like a raw `<details>` while keeping the button + region semantics.',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description:
              'On `strct-accordion-panel`: a tone rail on the leading edge, the same language `strct-card [status]` uses — the result of what the panel reports, said in colour as well as in words.',
          },
          {
            name: '[strctAccordionPanelMeta]',
            type: 'content slot',
            description:
              'Badges or tags after the title, projected into the header but kept outside its button: the button stays called by its heading alone, and the meta is read after it through `aria-describedby`. A badge inside the name would make the button "Cluster time Failed", and a tag you can click cannot live inside another button at all.',
          },
        ],
        do: [
          'Use for optional or secondary detail that benefits from progressive disclosure.',
          'Put a run of results in one — a panel per test, its result in the header.',
        ],
        dont: ['Do not hide critical, always-needed information inside a collapsed panel.'],
        a11y: [
          'The chevron rotates with state; the header is a focusable toggle.',
          'Meta content is outside the button and reaches a screen reader as its description.',
        ],
      },
      {
        id: 'tabs',
        title: 'Tabs',
        selector: 'strct-tabs',
        importNames: ['StrctTabs', 'StrctTab'],
        summary: 'Tabbed content from projected children.',
        lead: 'A tab group built from projected `strct-tab` children. Each tab carries a `label` and may be disabled.',
        inputs: [
          {
            name: 'label',
            type: 'string',
            description: 'On `strct-tab`: the tab title. Required.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-tab`: disable selection.',
          },
        ],
        do: ['Use for peer views of the same object (Summary / Activity / Settings).'],
        dont: ['Do not use tabs for a sequential flow — use a wizard.'],
        a11y: ['ARIA tablist with arrow / Home / End navigation and roving tabindex.'],
      },
      {
        id: 'tree',
        measured: [
          {
            gate: 'tree-state',
            claim: 'An object with nothing wrong draws nothing at all',
            value: '0 marks, and no description',
            since: '7.18.0',
          },
          {
            gate: 'tree-state',
            claim: 'A health nobody has read is told from an alarm by shape, not hue',
            value: 'the ring encloses 16.3% of its box; the triangle and the diamond 0.0%',
            since: '7.22.0',
          },
          {
            gate: 'tree-state',
            claim: 'A reading that is not current recedes, but less than one nobody can reach',
            value: '6.20:1, between a live row at 17.49:1 and an unreachable one at 5.13:1',
            since: '7.22.0',
          },
          {
            gate: 'tree-state',
            claim: 'No state mark is too small to read on the tree’s 18px glyph',
            value: 'smallest 11.0px, against a floor of 11px',
            since: '7.18.0',
          },
          {
            gate: 'tree-state',
            claim: 'A closed node’s rollup stays with the name',
            value: '14.0px after it, and 117px short of the row’s end',
            since: '7.19.0',
          },
        ],
        title: 'Tree',
        selector: 'strct-tree',
        importNames: [
          'StrctTree',
          'StrctTreeNode',
          'StrctTreeNodeData',
          'StrctTreeNodeMenuFn',
          'StrctTreeDropEvent',
          'StrctTreeDropRefusal',
          'StrctTreeStateWords',
          'StrctTreeReach',
          'StrctTreePower',
          'StrctTreeHealth',
          'StrctTreeRollup',
        ],
        summary: 'Nested, expandable nodes with icons.',
        lead: 'Nested, expandable nodes with optional icons, status badges and active state. Compose `strct-tree-node` manually, or pass `[nodes]` for a fully data-driven, self-recursing tree of any depth. Add `[nodeMenu]` for a per-node right-click menu.',
        inputs: [
          {
            name: 'nodes',
            type: 'StrctTreeNodeData[]',
            default: 'null',
            description:
              'On `strct-tree`: data-driven node list (`{ id?; label; icon?; reach?; power?; health?; rollup?; mode?; badge?; stateLabel?; active?; expanded?; children?; meta?; tag?; hasChildren?; loading?; data? }`). When set, projected content is ignored and the tree recurses itself. An `id` gives each node a stable key (trackBy + expansion state + a `data-node-id` attribute); it falls back to `label`. `meta` is a quiet trailing word and `tag: { label; status? }` a trailing badge — what `[strctTreeTrailing]` is for a projected node. `hasChildren: true` gives the row its chevron and `aria-expanded` before `children` arrives, so a listing can be read on expand (`(nodeToggled)`); `loading: true` puts one captioned row under it and `aria-busy` on it, and a node that turns out to be empty (`hasChildren: false`, `children: []`) loses its chevron again.',
          },
          {
            name: 'nodes[].reach / power / health / rollup',
            type: `'ok' | 'stale' | 'unreachable' | 'orphaned' \u00b7 'on' | 'off' | 'suspended' \u00b7 'ok' | 'unknown' | 'warning' | 'critical' \u00b7 { warning?; critical?; unknown? }`,
            default: `'ok' \u00b7 'on' \u00b7 'ok' \u00b7 null`,
            description:
              'An inventory object is in four states at once, and they are four different questions \u2014 so each has its own place and none takes another\u2019s turn. **reach** is drawn on the ROW: `unreachable` and `orphaned` draw the label back to `--t3`, dim the glyph (not the marks on it) and cut it, because whether the object can be reached is what decides whether the rest of the row can be trusted. **health** takes the glyph\u2019s TOP corner \u2014 where vCenter puts an object\u2019s alarm \u2014 and tones the glyph itself with it. **power** takes the BOTTOM corner (`off`, `suspended`; `on` draws nothing, because a tree where every normal row carries a mark is a tree with no marks), which **mode** shares: a host has a mode, a machine has a power state, and a mode wins when both are set. **rollup** brings the worst of what is under a closed node up to it as a toned count beside its name \u2014 not on the glyph, which goes on saying what the object itself is, so a host drained for patching keeps its barrier tile and still shows the two critical VMs under it (an open node stops repeating its children). Every mark is at least 11px on an 18px glyph, because an 8px dot is a smudge on a 1920\u00d71080 screen. `aria-description` says the same, in the same order \u2014 "Not reachable, Off, Critical" \u2014 and the label stays the label, so the type-ahead is never asked to match a state. A tree written against the single `badge` slot keeps working: an explicit `badge` still wins.\n\n**What the tree does not know, and what it read a while ago (7.22.0).** A display may not let a value that is not known, or not current, look normal. `health: \'unknown\'` is the case where the alarms were never read or the read failed — a tree that can only say "no mark" reports it as healthy, which is the one answer it does not have. It draws a **ring** in the health corner: the only health mark with a hole in it (16.3% of its box is enclosed background, against 0.0% for the triangle and the diamond), so it is neither no-mark nor an alarm, and it never takes an alarm’s hue, because not read is not a fault. `reach: \'stale\'` is the rung below `unreachable`: the object answered, but the reading is older than the consumer’s threshold, so the row recedes and the glyph is **not** cut — nobody is saying it is down. An alarm that is stale keeps its own tone and shape; twenty minutes old is still an alarm, and the receded row is what says how old. `rollup.unknown` is counted in the node’s description only, never as a chip — a number beside the name would read as that many more alarms.',
          },
          {
            name: 'stale',
            type: 'string | null',
            default: 'null',
            description:
              "On `strct-tree` (7.22.0): the whole tree is out of date, and why \u2014 `[stale]=\"'Not current since 14:02'\"`. Every row recedes the way one `reach: 'stale'` row does and the axes keep their last value (the tree is old, not empty). The sentence is drawn **once** at the top, out of the accessibility tree, and carried **once** on the tree itself as `aria-description` \u2014 a reader walking two thousand rows must not hear it two thousand times.",
          },
          {
            name: 'canDrag',
            type: '((node: StrctTreeNodeData) => boolean) | null',
            default: 'null',
            description:
              'Which nodes can be picked up. Default none, so a tree without it behaves exactly as before. Asked again whenever `nodes` changes, because a refresh can make a node movable.',
          },
          {
            name: 'canDrop',
            type: '((source, target) => boolean | string) | null',
            default: 'null',
            description:
              "Where the dragged node may land, asked during `dragover` with BOTH nodes — a browser will not let `dragover` read the drag's data, so the tree keeps the source for you. Without it nothing accepts a drop: the tree owns the gesture, you own the rule. Return a **string** instead of `false` to refuse with a reason: the sentence appears beside the pointer, is announced politely once per target, and arrives on `(dropRefused)` while `(nodeDrop)` stays silent. Two rules are built in whatever you return — a node is never dropped on itself, and never into its own subtree (a folder into its own subfolder is a cycle).",
          },
          {
            name: 'dragExpandDelay',
            type: 'number',
            default: '700',
            description:
              'How long a collapsed node must be hovered mid-drag before it expands, so a target that is not yet visible can be reached — the normal case in a big inventory.',
          },
          {
            name: 'nodeMenu',
            type: '(node) => StrctMenuItem[]',
            default: 'null',
            description:
              'On `strct-tree`: resolver that returns the right-click menu items for a given node. The tree wires a `[strctContextMenu]` trigger on every node row; nodes whose result is empty open no menu.',
          },
          {
            name: 'expandedIds',
            type: 'string[] | null',
            default: 'null',
            description:
              'On `strct-tree`: controlled expansion (two-way, `[(expandedIds)]`). When non-null it is the single source of truth — node open state derives from it and toggles write back — so save/restore is a one-liner. When null, expansion is uncontrolled (seeded from each node’s `expanded` flag).',
          },
          {
            name: 'density',
            type: `'compact' | 'comfortable'`,
            default: `'compact'`,
            description:
              'On `strct-tree`: row density. `compact` is the dense inventory layout (13px text / 16px icons); `comfortable` relaxes to 14px text / 18px icons with taller rows — for touch-friendly or low-density consoles.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description: 'On `strct-tree-node`: node text (content mode).',
          },
          {
            name: 'icon',
            type: 'string | undefined',
            default: 'undefined',
            description: 'On `strct-tree-node`: optional leading icon.',
          },
          {
            name: 'mode',
            type: `'none' | 'maintenance' | 'maintenanceEntering'`,
            default: `'none'`,
            description:
              "On `strct-tree-node` (or `StrctTreeNodeData.mode`): a mode the operator chose — drained for patching — drawn in the icon's own top-end corner, so health keeps the bottom one and a host that is both in maintenance and alarmed shows both.",
          },
          {
            name: 'stateLabel',
            type: 'string',
            description:
              "On `StrctTreeNodeData` (or `strct-tree-node`): what a reader hears after the node's label. Built from the mode and the badge when absent (\"In maintenance, Warning\"); `''` says nothing, for a tree that already puts the words in the label. It goes in `aria-description`, so the name — and the tree's type-ahead — is untouched.",
          },
          {
            name: 'badge',
            type: 'StrctIconBadge',
            default: `'none'`,
            description:
              'On `strct-tree-node`: status badge on the icon, color-blind safe in two families. Lifecycle (vCenter media language): green disc ▶ running · amber disc ⏸ paused · grey disc ■ off. Health (silhouette-coded): circle ✓ success · triangle ! warning · diamond × critical · circle i info · wrench maintenance.',
          },
          {
            name: 'active',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-tree-node`: highlight as selected.',
          },
          {
            name: 'expanded',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-tree-node`: two-way open state (`[(expanded)]`).',
          },
          {
            name: 'stateWords',
            type: 'StrctTreeStateWords',
            default: "the library's English words",
            description:
              'On `strct-tree`: what each badge and mode state is called in a node\'s `aria-description` — `{ maintenance: "In maintenance", critical: "Critical", … }`. Translated once per tree.',
          },
          {
            name: 'loadingLabel',
            type: 'string',
            default: "'Loading…'",
            description:
              'On `strct-tree`: wording of the row drawn under a node with `loading: true` — localizable, and the row’s accessible name.',
          },
        ],
        outputs: [
          {
            name: 'dropRefused',
            type: 'StrctTreeDropRefusal',
            description:
              '`{ source; target; reason }`, emitted once per target when `canDrop` refuses with a sentence — the same sentence the operator is shown and a screen reader hears.',
          },
          {
            name: 'nodeDrop',
            type: 'StrctTreeDropEvent',
            description:
              "`{ source; target; position: 'into' }` for an accepted drop only. Moving the node is yours to do; `position` exists so before/after reordering can be added later without changing the event.",
          },
          {
            name: 'nodeActivated',
            type: 'StrctTreeNodeData',
            description: 'On `strct-tree`: fired when any data-driven node is clicked.',
          },
          {
            name: 'expandedChange',
            type: 'string[]',
            description:
              'On `strct-tree`: the full set of expanded node ids, emitted on every expand / collapse.',
          },
          {
            name: 'nodeToggled',
            type: '{ node; expanded }',
            description: 'On `strct-tree`: fired per toggle with the node and its new open state.',
          },
          {
            name: 'nodeMenuSelect',
            type: 'StrctTreeMenuEvent',
            description:
              "On `strct-tree`: fired with `{ node, item }` when a node's right-click menu item is chosen.",
          },
          {
            name: 'activated',
            type: 'void',
            description: 'On `strct-tree-node`: fired when a content-mode node is clicked.',
          },
          {
            name: 'framed',
            type: 'boolean',
            default: 'false',
            description:
              'A bordered surface around the tree (`--b2`, `--radius-md`, `--bg-1`) — for a picker inside a dialog, drawn from tokens instead of an inline-styled wrapper with hard-coded dark colours.',
          },
          {
            name: 'maxHeight',
            type: 'number | null',
            default: 'null',
            description:
              'Caps the height in px; the tree scrolls inside its frame and keyboard navigation scrolls the focused node into view there, not the page.',
          },
        ],
        do: [
          'Use `[nodes]` for dynamic / deep inventory trees.',
          'Give nodes a stable `id` and use `[(expandedIds)]` to persist / restore expansion.',
          'Use node `badge` to show object state on the node.',
          'Use `[nodeMenu]` for per-object right-click actions.',
          'Read a subtree on expand: `hasChildren: true` up front, `loading: true` while it is read, then the `children`.',
        ],
        dont: ['Do not use a tree for flat lists.'],
      },
      {
        id: 'window',
        title: 'Window',
        selector: 'strct-window, strct-window-dock',
        importNames: ['StrctWindow', 'StrctWindowDock', 'StrctWindowBounds', 'StrctWindowService'],
        summary: 'Non-modal, draggable, resizable, minimisable.',
        lead: 'Some work lives in a window beside the page: a VM console stays open while the operator browses. It can be moved, resized and minimised, and it comes back from the dock. A modal blocks the page and a drawer is pinned to an edge \u2014 neither is a window.',
        inputs: [
          {
            name: 'data',
            type: 'unknown',
            default: 'null',
            description:
              'Whatever the consumer needs to recognise this window elsewhere — a session id, the object it shows. The dock passes it to `[strctWindowDockItem]` as `let-data`.',
          },
          {
            name: 'restoreLabel',
            type: '(w: StrctWindow) => string',
            description:
              'On `strct-window-dock`: what restoring a chip does — "Show the console of APP02". The window is passed, so its `data` can shape the sentence.',
          },
          {
            name: 'icon',
            type: 'string',
            default: `''`,
            description: 'A leading icon in the title bar, as `strct-page-header [icon]` has.',
          },
          {
            name: 'titleDblclick',
            type: `'maximize' | 'none'`,
            default: `'maximize'`,
            description:
              'What a double-click on the title bar does. `none` leaves it to the consumer — a console whose content has a real full screen of its own — while `(titleDblclicked)` fires either way.',
          },
          {
            name: 'labels.minimizeHint / maximizeHint / restoreHint / closeHint',
            type: 'string',
            default: `''`,
            description:
              'A tooltip per control, for what the name cannot carry: the console\u2019s minimise means "the session stays connected". Empty shows none.',
          },
          {
            name: 'restoreMode',
            type: `'dock' | 'request'`,
            default: `'dock'`,
            description:
              'On `strct-window-dock`: who restores a window when its chip is pressed. `request` only emits `(restoreRequest)`, so an app that allows one open window at a time can close the other first.',
          },
          {
            name: '[strctWindowDockItem]',
            type: 'template',
            description:
              'What a dock chip shows, when the heading is not enough — a status dot, an icon, a count. The window is the template\u2019s context.',
          },
          {
            name: 'open / minimized / maximized',
            type: 'boolean',
            default: 'false',
            description:
              'All two-way. `maximized` fills the viewport (not browser fullscreen); `minimized` sends the window to the dock, and `open` survives it.',
          },
          {
            name: 'bounds',
            type: 'StrctWindowBounds | null',
            default: 'null',
            description:
              '`{ x; y; width; height }` in viewport px, two-way — so a window\u2019s place can be persisted. Null lets the window place itself.',
          },
          {
            name: 'heading',
            type: 'string',
            default: `''`,
            description:
              'The title-bar heading, the window\u2019s accessible name, and its dock entry.',
          },
          {
            name: 'resizable / minWidth / minHeight',
            type: 'boolean · number',
            default: 'true · 480 · 320',
            description:
              'Corner grips, and the size they stop at. The grips are focusable: arrows resize by 16px, Shift+arrows by 64px.',
          },
          {
            name: 'palette',
            type: `'inherit' | 'dark' | 'light'`,
            default: `'inherit'`,
            description:
              'Forces a scheme inside the window while keeping the palette in force outside — what a console wants.',
          },
          {
            name: 'closeOnOutside',
            type: `'none' | 'minimize'`,
            default: `'none'`,
            description:
              'What a click beside the window does. A window is not dismissed like a modal.',
          },
          {
            name: '[strctWindowTitleMeta] / [strctWindowActions] / [strctWindowStatus]',
            type: 'slots',
            description:
              'A badge beside the heading, controls at the title bar\u2019s end, and a status bar under the content.',
          },
        ],
        outputs: [
          {
            name: 'outsidePointer',
            type: 'StrctWindowOutsidePointer',
            description:
              'A pointer landed outside the window while `closeOnOutside="minimize"`, before it is acted on. `cancel()` keeps the window as it is. Anything stacked at or above the window — a menu, a modal, a toast it opened — is already treated as its own and never reaches this.',
          },
          { name: 'closed', type: 'void', description: 'The window was closed.' },
        ],
        do: [
          'Use a window for work that continues while the user browses elsewhere.',
          'Persist `bounds` if the window should come back where it was.',
          'Put `strct-window-dock` in a toolbar or status bar.',
        ],
        dont: [
          'Do not use a window for a decision the user must make now — that is a modal.',
          'Do not stack more than a handful; the dock is not a task manager.',
        ],
        a11y: [
          'role="dialog" with aria-modal="false" on its own `--z-window` layer (500), between the tour and the modal — so a modal opened from inside a window still comes up over it.',
          'Focus moves to the title bar on open and returns to the opener on close; Escape minimises rather than closing, because a window is not dismissed.',
          'The title bar moves with Alt+arrows (Shift for a larger step) and every resize grip is focusable.',
        ],
      },
      {
        id: 'modal',
        title: 'Modal',
        selector: 'strct-modal',
        importNames: ['StrctModal'],
        summary: 'Overlay dialog with focus trap.',
        measured: [
          {
            gate: 'glass-readable',
            claim: 'A light glass can still be read through, and a frosted one still hides',
            value:
              '13px text keeps 7.0% of its stroke detail through the light glass in the dark schemes and 20.8% in the light ones, against 1.2% and 3.8% frosted — 5.1x to 5.8x more, read off the composited pixels in all six schemes',
            since: '8.5.0',
          },
          {
            gate: 'glass-readable',
            claim: 'It sits on the readable side of the boundary the filed report drew by eye',
            value:
              'it keeps 2.8x to 4.1x what the blur that report looked at and rejected keeps, composited the same way on the same page',
            since: '8.5.0',
          },
          {
            gate: 'glass-readable',
            claim: 'The glass has a sheen and an edge, and a modal nobody may close has no X',
            value:
              'a gradient across the sheet and an inset line at each edge on both strengths, no animation on either, 0 close buttons in the document',
            since: '8.5.0',
          },
          {
            gate: 'combobox-multi',
            claim: 'A popup opened inside the dialog closes on a click elsewhere in it',
            value:
              "a click on the dialog's heading closes an open combobox list and an open dropdown, and leaves the dialog open (7.28.0: both stayed open — the dialog stopped every click before it reached document)",
            since: '7.29.0',
          },
        ],
        lead: 'An overlay dialog with two-way `open` and a focus trap that restores focus on close. By default it closes only via its X or an action button — a click outside (or Escape) does not dismiss it; opt in with `dismissible`. Project the footer through `strctModalFooter`. Plain projected content is created with the parent, so it exists — and costs — even while the modal is closed; wrap an expensive body in `<ng-template strctModalContent>` to build it only while open (destroyed on close, so state does not survive).',
        inputs: [
          {
            name: 'closeOnEscape / closeOnBackdrop',
            type: 'boolean | null',
            default: 'null (follows dismissible)',
            description:
              'Apart, so a window can close on Escape — nothing is lost — without closing on a stray click outside it. An Escape a focused control already handled (`defaultPrevented`: an IME composition, a searchbox that clears) is left alone.',
          },
          {
            name: 'chromeless',
            type: 'boolean',
            default: 'false',
            description:
              'Wizard-hosting mode: no head, no body padding, no footer. The dialog sizes from the wizard geometry — rail + --strct-wiz-content-min (default 864px) [+ aside] — and `size` is ignored (dev mode warns). To change the width, set --strct-wiz-content-min on the strct-modal or an ancestor: the dialog reads it on itself, so setting it on the strct-wizard inside does not reach it (dev mode warns about that too). title still names the dialog for assistive tech; keep the wizard cancelable since the X is gone.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Two-way open state (`[(open)]`).',
          },
          {
            name: 'query',
            type: 'string',
            default: `''`,
            description:
              'Typed text, two-way (`[(query)]`) — observe it to serve results from an API. Resets on open.',
          },
          {
            name: 'filter',
            type: 'boolean',
            default: 'true',
            description:
              'Internal ranked filtering. `false` = "render `items` in the order given, I already filtered them".',
          },
          {
            name: 'loading / loadingText',
            type: 'boolean / string',
            default: `false / 'Searching…'`,
            description: 'Politely-announced "searching" row while server results are in flight.',
          },
          {
            name: 'title',
            type: 'string',
            default: `''`,
            description: 'Header title (also the aria-labelledby target).',
          },
          {
            name: 'size',
            type: `'sm' | 'md' | 'lg' | 'xl'`,
            default: `'sm'`,
            description: 'Fixed dialog width: sm 480 · md 640 · lg 860 · xl 1080 (px).',
          },
          {
            name: 'hideFooter',
            type: 'boolean',
            default: 'false',
            description: 'Hide the footer region.',
          },
          {
            name: 'dismissible',
            type: 'boolean',
            default: 'false',
            description:
              'Allow closing via a backdrop click / Escape. Off by default, so a modal closes only via its X or an action button.',
          },
          {
            name: 'draggable',
            type: 'boolean',
            default: 'false',
            description:
              'Reposition the dialog by dragging its header (mouse + touch). Clamped to the viewport, never starts from the close button, and every open re-centers. Keyboard/AT flows are unaffected.',
          },
          {
            name: 'panelClass',
            type: 'string',
            default: `''`,
            description:
              'Extra class(es) appended to the dialog panel — style custom looks from app-global CSS instead of piercing internal class names with `::ng-deep`.',
          },
          {
            name: 'backdropClass',
            type: 'string',
            default: `''`,
            description: 'Extra class(es) appended to the backdrop / overlay.',
          },
          {
            name: 'variant',
            type: `'solid' | 'glass'`,
            default: `'solid'`,
            description:
              'Built-in look. `glass` is a theme-aware frosted preset: translucent panel + blurred backdrop. `panelClass` / `backdropClass` remain the escape hatch for full control.',
          },
          {
            name: 'glassStrength',
            type: `'light' | 'frosted'`,
            default: `'frosted'`,
            description:
              'How much the glass hides. `frosted` blurs by 10px over a 38% black wash — a glass meant to **hide** what is behind it while a question is answered. `light` blurs by 1.5px over an 18% wash of the theme’s own ground: a glass meant to be **read through**, for a modal that stands for a state of the whole app — an appliance that has stopped answering — where the last-known values behind it are what the operator still needs. Both carry the sheen and the edge highlight, and nothing in either moves.',
          },
          {
            name: 'shape',
            type: `'dialog' | 'capsule'`,
            default: `'dialog'`,
            description:
              '`capsule` drops the dialog’s border for a `--radius-2xl` panel with an inset rim, so it reads as an object floating on the glass rather than as a dialog cut into it.',
          },
          {
            name: 'closable',
            type: 'boolean',
            default: 'true',
            description:
              'Whether the **person** may close it. `false` removes the head’s X, so a modal that must not be closed no longer has to go `chromeless` to lose it — and does not then inherit the wizard’s width. It does not disarm `close()`: that is the **app’s** own call, and the app closes such a modal through `[(open)]`. A separate question from `dismissible`, which is off by default and governs only the backdrop and Escape.',
          },
        ],
        outputs: [{ name: 'closed', type: 'void', description: 'Fired when the dialog closes.' }],
        methods: [
          {
            name: 'close()',
            type: '() => void',
            description: 'Close the dialog programmatically.',
          },
        ],
        do: ['Reserve modals for focused, must-answer interactions.', 'Give the dialog a title.'],
        dont: ['Do not stack modals on top of each other.'],
        a11y: [
          'role="dialog", aria-modal, aria-labelledby; focus is trapped and restored on close; Escape closes when dismissible.',
          "Drag and drop is a pointer shortcut: every drop should also have a keyboard route (a node context menu). The tree announces 'Dragging <label>' and 'Dropped <label> on <target>' politely, and rows stay treeitems with their roving tabindex.",
        ],
      },
      {
        id: 'drawer',
        title: 'Drawer',
        selector: 'strct-drawer',
        importNames: ['StrctDrawer', 'StrctDrawerFooter'],
        summary: 'Edge-anchored slide-out panel.',
        lead: 'A slide-out overlay panel anchored to an edge of the viewport — ideal for inspecting or editing a record without losing the underlying table’s scroll position or selection. Project a footer with `strctDrawerFooter`.',
        inputs: [
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Open state, two-way (`[(open)]`).',
          },
          {
            name: 'side',
            type: `'start' | 'end' | 'top' | 'bottom'`,
            default: `'end'`,
            description: 'Edge the panel slides in from.',
          },
          {
            name: 'size',
            type: `'sm' | 'md' | 'lg'`,
            default: `'md'`,
            description: 'Extent along the sliding axis.',
          },
          { name: 'title', type: 'string', default: `''`, description: 'Header title.' },
          {
            name: 'dismissable',
            type: 'boolean',
            default: 'true',
            description: 'Show the close button and allow backdrop / Esc dismissal.',
          },
        ],
        methods: [
          {
            name: 'close()',
            type: '() => void',
            description: 'Close the drawer programmatically.',
          },
        ],
        do: [
          'Use a drawer for contextual detail / edit panels beside a list or grid.',
          'Anchor to `end` for inspectors; `bottom` for transient consoles.',
        ],
        dont: ['Do not use a drawer for a focused, must-answer decision — use a modal.'],
        a11y: [
          'role="dialog", aria-modal, aria-label from the title; backdrop and Escape close it when dismissable.',
        ],
      },
      {
        id: 'dropdown',
        title: 'Dropdown',
        selector: 'strct-dropdown',
        importNames: [
          'StrctDropdown',
          'StrctDropdownItem',
          'StrctDropdownGroup',
          'StrctDropdownItemLabel',
          'StrctDropdownItemDescription',
          'StrctDropdownItemIcon',
        ],
        summary: 'Click-to-open menu.',
        lead: 'A click-to-open menu that closes on outside click. Mark the trigger with `strctDropdownTrigger`; project `strct-dropdown-item` entries (which can be `critical` or `disabled`). With `popover` the panel holds form controls instead of menu items: inner clicks never close it (only outside click / Escape do) and it announces as a labeled `role="dialog"` — the filter/settings-panel pattern without hand-rolling `strctOverlay`.',
        inputs: [
          {
            name: 'focusable',
            type: 'boolean',
            default: 'false',
            description:
              'Only with `popover`: the panel\u2019s rows are controls in their own right — a theme switcher, a filter — so they keep a real tab stop instead of the `tabindex="-1"` a menu\u2019s items carry, which put them out of keyboard reach entirely.',
          },
          {
            name: 'align',
            type: `'start' | 'end'`,
            default: `'start'`,
            description: 'Which edge the menu aligns to.',
          },
          {
            name: 'popover',
            type: 'boolean',
            default: 'false',
            description:
              'Panel-of-form-controls mode: inner clicks do not close; semantics switch from menu to dialog.',
          },
          {
            name: 'popoverLabel',
            type: 'string',
            default: `'Filters'`,
            description: 'Accessible name of the popover dialog (localizable).',
          },
          {
            name: 'selected',
            type: 'boolean | null',
            default: 'null',
            description:
              'On `strct-dropdown-item`: bind for select-like menus — the item becomes a `menuitemradio` with `aria-checked`, a leading ✓ marks the current choice (aligned lead slot), and reopening focuses it. Leave unbound for action items.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description:
              'On `strct-dropdown-group`: what the group of rows is — "Create" above the create actions. It is a heading, not an item: the arrows pass over it, and a screen reader reads it when it enters the group (`role="group"` + `aria-labelledby`).',
          },
          {
            name: '[strctDropdownItemDescription] / [strctDropdownItemLabel]',
            type: 'content slots',
            description:
              'A second, quieter line under a row\u2019s label — "● 2 VMs past RPO" under "HyperStruct Backup". A row is read in DOM order, so wrap the label in `[strctDropdownItemLabel]` when you use a description; dev mode warns when it is missing.',
          },
          {
            name: '[strctDropdownItemIcon] (tone)',
            type: 'content slot (string)',
            description:
              'A leading icon for a row, with a colour of its own: `<strct-icon strctDropdownItemIcon tone="var(--prod-acc)" …/>`.',
          },
          {
            name: 'critical',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-dropdown-item`: destructive styling.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-dropdown-item`: disable the entry.',
          },
          {
            name: 'hint',
            type: 'string | null',
            default: 'null',
            description:
              'On `strct-dropdown-item`: a short explanation — typically why a disabled entry is unavailable. Shown as the tooltip and read as its description; never inline. A disabled item with a hint stays keyboard-reachable (and hoverable, so the tooltip can show) while activation stays blocked; without one it is skipped as before.',
          },
          {
            name: '[strctDropdownItemAction]',
            type: 'slot (directive)',
            description:
              'A second action at the end of an item — "delete this saved view" beside "open it". Its click stays with it: the item is not activated and the menu stays open. It is out of the Tab order; the right arrow reaches it from its item, the left arrow returns, and Delete on the item triggers it, as the WAI-ARIA pattern for a secondary action does.',
          },
        ],
        do: ['Use for a short list of actions tied to a trigger.'],
        dont: [
          'Do not use a dropdown for primary navigation.',
          'For form VALUES prefer strct-select / strct-combobox; the dropdown is an action menu — `selected` covers light view-switch choices.',
        ],
        a11y: [
          'Full APG menu keyboarding: ArrowDown on the trigger opens; arrows rove (skipping disabled), Home/End jump, Enter/Space activate, Tab closes; Escape and selection restore focus to the trigger.',
          'A click on menu padding or a divider does NOT close the menu — only a real item activation does, so a 2px miss never throws the interaction away.',
        ],
      },
      {
        id: 'splitter',
        measured: [
          {
            gate: 'grip-visible',
            claim: 'A handle can be seen before the pointer finds it',
            value: '164 checks with a real pointer, in 6 schemes',
            since: '8.10.0',
          },
        ],
        title: 'Splitter',
        selector: 'strct-splitter',
        importNames: ['StrctSplitter'],
        summary: 'Two resizable panes with a draggable gutter.',
        lead: 'Master/detail layouts where the split is the user\u2019s to own: project `strctPaneStart` / `strctPaneEnd`, bind `[(split)]` (start pane %, persistable) and clamp with `min`/`max`. The gutter is a keyboard `role="separator"`: arrows nudge by `step`, Home/End jump to the bounds.',
        inputs: [
          {
            name: 'split',
            type: 'number',
            default: '50',
            description: 'Start pane share in percent, two-way.',
          },
          {
            name: 'min / max',
            type: 'number',
            default: '15 / 85',
            description: 'Clamp bounds (%).',
          },
          {
            name: 'provideStrctWizardDefaults({ vertical })',
            type: 'Provider',
            description:
              'Flip the default app-wide ("steps are always vertical" as a house rule) — a bound [vertical] on an instance still wins. Tests: provide the same defaults in any spec that renders a component using strct-wizard, or it renders the horizontal layout — a different DOM, no rail, no title.',
          },
          {
            name: 'vertical',
            type: 'boolean',
            default: 'false',
            description: 'Stack panes vertically.',
          },
          { name: 'step', type: 'number', default: '3', description: 'Keyboard nudge (%).' },
          {
            name: 'gutterLabel',
            type: 'string',
            default: `'Resize panes'`,
            description: 'Accessible separator name.',
          },
          {
            name: 'unit',
            type: `'percent' | 'px'`,
            default: `'percent'`,
            description:
              'What `split`, `minSize` and `maxSize` are measured in. A sidebar is 280px, not 22%: `px` sizes and drags the start pane in pixels, and the arrow keys step by `step × 8`px.',
          },
          {
            name: 'minSize / maxSize',
            type: 'number | null',
            default: 'null',
            description:
              'Bounds for the start pane in `unit`; they win over the percent `min` / `max`.',
          },
          {
            name: 'collapsible / collapsed',
            type: 'boolean',
            default: 'false',
            description:
              'Enter (or Space) on the gutter folds the start pane away and brings it back; the gutter says which with `aria-expanded`, and `collapsed` is two-way. A drag or an arrow key restores it.',
          },
          {
            name: '[strctResizeHandle]',
            type: `'x' | 'y'`,
            default: `'x'`,
            description:
              'The same gutter, standalone, for a layout the splitter does not own — a shell grid, a docked panel. It draws the grip and brings the separator semantics: `role="separator"`, a tab stop, arrows that step by `step` (Shift × 4), Home / End for the bounds, Enter to collapse. Takes `[(size)]` in px, `min`, `max`, `side` and `collapsible`; the consumer owns the size.',
          },
        ],
        do: ['Persist `split` next to your other user preferences.'],
        dont: ['Do not nest splitters more than one level deep \u2014 use a real layout then.'],
        a11y: ['The gutter exposes aria-valuenow/min/max and is fully keyboard-operable.'],
      },
      {
        id: 'watermark',
        title: 'Watermark',
        selector: 'strct-watermark',
        importNames: ['StrctWatermark'],
        summary: 'Repeating diagonal text overlay (compliance).',
        lead: 'A pointer-transparent tiled SVG layer over its content \u2014 "CONFIDENTIAL", "user@corp \u00b7 2026-07-21" \u2014 for classified / internal consoles. Content below stays fully interactive and selectable; the layer is aria-hidden and text is XML-escaped.',
        inputs: [
          { name: 'text', type: 'string', description: 'The repeated mark. Required.' },
          {
            name: 'opacity',
            type: 'number',
            default: '0.06',
            description: 'Layer opacity (0\u20131).',
          },
          { name: 'angle', type: 'number', default: '-24', description: 'Rotation in degrees.' },
          { name: 'gap', type: 'number', default: '220', description: 'Tile size (px).' },
          { name: 'fontSize', type: 'number', default: '15', description: 'Mark font size (px).' },
        ],
        do: ['Stamp who/when for screenshot traceability.'],
        dont: [
          'Do not raise opacity until text contrast suffers \u2014 it is a deterrent, not a lock.',
        ],
        a11y: ['Purely decorative: aria-hidden and pointer-events: none.'],
      },
      {
        id: 'wizard',
        measured: [
          {
            gate: 'wizard-skipped',
            claim: 'A skipped step says so, and focus follows the step the user moved to',
            value: '7 checks, with real clicks and key events',
            since: '7.16.0',
          },
        ],
        title: 'Wizard',
        selector: 'strct-wizard',
        importNames: ['StrctWizard', 'StrctStep'],
        summary: 'Multi-step flow with Back / Next / Finish.',
        lead: 'A multi-step flow with built-in Back / Next / Finish controls. Each `strct-step` carries a `label` and can gate progress with `[canAdvance]`; the wizard emits `finished` on completion and supports a busy submit state and an optional Cancel.',
        inputs: [
          {
            name: 'provideStrctWizardDefaults({ vertical })',
            type: 'Provider',
            description:
              'Flip the default app-wide ("steps are always vertical" as a house rule) — a bound [vertical] on an instance still wins. Tests: provide the same defaults in any spec that renders a component using strct-wizard, or it renders the horizontal layout — a different DOM, no rail, no title.',
          },
          {
            name: 'vertical',
            type: 'boolean',
            default: 'false',
            description:
              'Steps become a left rail: dashed-ring states (idle / active / done ✓), a progress bar with an n/N counter, and click-back navigation to visited steps. Under ~720px of component width the rail collapses to a compact vertical ring column — it never flips horizontal.',
          },
          {
            name: 'title',
            type: 'string',
            default: `''`,
            description:
              'Rail heading above the progress bar. Vertical mode only — the horizontal layout has no title band, and dev mode warns when a title is set there.',
          },
          {
            name: 'strct-step [description]',
            type: 'string',
            default: `''`,
            description:
              'Rail sublabel revealed while the step is active, and the content header lede (vertical mode).',
          },
          {
            name: 'strct-step [skipped]',
            type: 'boolean',
            default: 'false',
            description:
              'The path taken left this step out: it is drawn neither done nor current (a dashed ring, a struck label), it is not a `goTo` target by click or by call, and a screen reader is told "Validate, skipped". A wizard with branches otherwise reaches its last step with every step below it checked, which says a validation was made that was not.',
          },
          {
            name: 'skippedLabel',
            type: 'string',
            default: `'skipped'`,
            description: 'The word a skipped step is said with, for localisation.',
          },
          {
            name: 'contentHeader',
            type: 'boolean',
            default: 'true',
            description:
              'Name the content pane after the active step (label as heading, description as lede) — in the compact narrow rail this is the only visible step name. [contentHeader]="false" opts out.',
          },
          {
            name: '[strctWizardAside]',
            type: 'slot',
            description:
              'Optional right column beside a vertical wizard — live summaries, impact meters (padded like the rail; renders only when projected). Hidden automatically as the component narrows.',
          },
          {
            name: '--strct-wiz-header-h',
            type: 'CSS token',
            default: '64px',
            description:
              'Shared height of the header band: the rail title band and the content header occupy the same extent, so the progress line and the header divider land on ONE baseline — step description or not (FR-18-01). A long lede truncates rather than breaking the band.',
          },
          {
            name: '--strct-wiz-content-min',
            type: 'CSS token',
            default: '864px',
            description:
              'Guaranteed minimum width of the vertical content column (864px since 4.0; 480px before). Under a chromeless dialog the form width is IDENTICAL with or without an aside — the aside adds to the total, it never carves the form (FR-17-03). The layout breakpoints are tuned to the default: the aside yields below a 1376px container and the column shrinks below 1096px. Container queries cannot read custom properties, so an override keeps those breakpoints.',
          },
          {
            name: 'flush',
            type: 'boolean',
            default: 'false',
            description:
              'The wizard IS the surface: drops the vertical card (border/radius/background) and fills its host — pair with strct-modal chromeless. Size the host with width/height only; never override its display.',
          },
          {
            name: 'progressLabel / stepsLabel / cancelLabel / submittingLabel',
            type: 'string',
            description: 'Localizable strings (rail counter suffix, rail aria name, buttons).',
          },
          {
            name: 'label',
            type: 'string',
            description: 'On `strct-step`: the step title. Required.',
          },
          {
            name: 'canAdvance',
            type: 'boolean',
            default: 'true',
            description: 'On `strct-step`: when false, Next / Finish is disabled on this step.',
          },
          {
            name: 'submitting',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-wizard`: disable Finish and show a busy label during an async submit.',
          },
          {
            name: 'cancelable',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-wizard`: show a Cancel button.',
          },
          {
            name: 'finishLabel',
            type: 'string',
            default: `'Finish'`,
            description: 'On `strct-wizard`: label for the final-step button.',
          },
        ],
        outputs: [
          {
            name: 'finished',
            type: 'void',
            description: 'Fired when the final step is completed.',
          },
          { name: 'cancelled', type: 'void', description: 'Fired when Cancel is clicked.' },
          {
            name: 'stepChange',
            type: 'number',
            description: 'Emits the new step index after a Back / Next move.',
          },
        ],
        methods: [
          {
            name: 'goTo(index)',
            type: 'void',
            description:
              'Jump to a visited step (what rail clicks call). Forward moves still go through Next, so canAdvance gating holds; a step marked `[skipped]` is refused.',
          },
          {
            name: 'focusCurrentTitle()',
            type: 'void',
            description:
              'Put focus on the step\u2019s title (the content header, or the pane itself when the header is off). Called for you when the app changes `current` from inside a step\u2019s content \u2014 the pressed button goes with the content it sits in, so focus would otherwise fall to `<body>`. Call it yourself after any other move that takes the focused element away.',
          },
        ],
        do: [
          'Use for a linear, sequential task with a clear end.',
          'Gate each step with [canAdvance] tied to its form validity.',
        ],
        dont: ['Do not use a wizard for non-sequential, browsable sections — use tabs.'],
      },
      {
        id: 'divider',
        title: 'Divider',
        selector: 'strct-divider',
        importNames: ['StrctDivider'],
        summary: 'Separator rule, optional label, vertical mode.',
        lead: 'A separator rule, optionally with a centered label (projected content) or in vertical inline mode.',
        inputs: [
          {
            name: 'provideStrctWizardDefaults({ vertical })',
            type: 'Provider',
            description:
              'Flip the default app-wide ("steps are always vertical" as a house rule) — a bound [vertical] on an instance still wins. Tests: provide the same defaults in any spec that renders a component using strct-wizard, or it renders the horizontal layout — a different DOM, no rail, no title.',
          },
          {
            name: 'vertical',
            type: 'boolean',
            default: 'false',
            description: 'Render as a vertical rule for inline separation.',
          },
        ],
        do: ['Use a labelled divider to introduce an alternative ("or").'],
        dont: ['Do not overuse dividers — whitespace often separates content well enough.'],
      },
    ],
  },
  {
    id: 'navigation',
    label: 'Navigation',
    icon: 'compass',
    loadExamples: () => import('../pages/navigation.page').then((m) => m.NavigationPage),
    components: [
      {
        id: 'breadcrumb',
        title: 'Breadcrumb',
        selector: 'strct-breadcrumb, strct-breadcrumb-item',
        importNames: ['StrctBreadcrumb', 'StrctBreadcrumbItem'],
        summary: 'Hierarchical location trail.',
        lead: 'A trail of links showing the current location within a hierarchy. Project `strct-breadcrumb-item` entries; mark the last one `current`. A trail that does not route — a folder path inside a view — uses `interactive` crumbs and `(activated)` instead of links.',
        inputs: [
          {
            name: 'current',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-breadcrumb-item`: render as the non-link current page.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-breadcrumb-item`: the crumb itself is the control — a tab stop that answers Enter and Space and emits `(activated)` — for a trail that moves the view rather than the URL. It is stated rather than inferred from `(activated)` having a listener, which Angular’s output API does not expose; `strct-list-item` and `strct-tag` read the same way.',
          },
        ],
        outputs: [
          {
            name: 'activated',
            type: 'void',
            description: 'An `interactive` crumb was activated (click / Enter / Space).',
          },
        ],
        do: [
          'Mark the final item current so it is not a link.',
          'Use `interactive` crumbs for a path that does not route.',
        ],
        dont: [
          'Do not use a breadcrumb when the hierarchy is only one level deep.',
          'Do not put an `<a>` with a click handler and no `href` in a crumb — no keyboard can reach it.',
        ],
        a11y: [
          'Use within a nav landmark; the current item should not be a link.',
          'An interactive crumb carries role="button" and a tab stop, so it answers Enter and Space.',
        ],
      },
      {
        id: 'menubar',
        title: 'Menubar',
        selector: 'strct-menubar',
        importNames: ['StrctMenubar', 'StrctMenubarItem'],
        summary: 'Horizontal application-menu strip.',
        lead: 'The "VM \u00b7 Host \u00b7 Cluster" application-menu strip for dense tool-style consoles. Click or Enter/Down opens a menu; Left/Right move across the bar and, while open, switch the open menu (APG menubar). `(picked)` carries `{ menu, item }`.',
        inputs: [
          {
            name: 'menus',
            type: 'StrctMenubarItem[]',
            description: '`{ id; label; items: StrctMenuItem[] }[]`. Required.',
          },
          {
            name: 'ariaLabel',
            type: 'string',
            default: `'Application menu'`,
            description: 'Accessible bar name.',
          },
        ],
        outputs: [
          { name: 'picked', type: '{ menu; item }', description: 'A menu entry was chosen.' },
        ],
        do: ['Group verbs by object (VM / Host / Cluster) the way vSphere does.'],
        dont: ['Do not use it for site navigation \u2014 that is the header / rail\u2019s job.'],
        a11y: [
          'role="menubar" with roving tabindex; menus are labeled role="menu"; Escape and outside click close.',
        ],
      },
      {
        id: 'pagination',
        title: 'Pagination',
        selector: 'strct-pagination',
        importNames: ['StrctPagination'],
        summary: 'Page navigation for long lists.',
        lead: 'Page navigation for long lists, with previous / next and numbered pages. The current page is two-way bound.',
        inputs: [
          { name: 'total', type: 'number', description: 'Total item count. Required.' },
          { name: 'pageSize', type: 'number', default: '10', description: 'Items per page.' },
          {
            name: 'page',
            type: 'number',
            default: '1',
            description: 'Current page (1-based), two-way (`[(page)]`).',
          },
        ],
        do: ['Keep pageSize consistent with what your data source returns.'],
        dont: ['Do not paginate very short lists.'],
        a11y: ['Page controls are buttons; the active page is indicated.'],
      },
      {
        id: 'rail',
        title: 'Rail',
        selector: 'strct-rail',
        importNames: ['StrctRail', 'StrctRailItem'],
        summary: 'Collapsible icon navigation rail.',
        lead: 'A data-driven primary navigation rail for an application shell. Each item is an icon + label + optional status badge; collapsing shrinks it to an icon-only rail where badges become dots and labels become tooltips.',
        inputs: [
          {
            name: 'items',
            type: 'StrctRailItem[]',
            description:
              'Navigation entries: `{ id, label, icon, badge?, badgeStatus?, disabled?, placement?, routerLink?, href?, dot?, dotStatus?, trailingIcon? }`. `placement: "bottom"` pins the item to the foot of the rail under a divider (e.g. Administration). `routerLink` / `href` render the item as a real `<a>` — middle-click, ⌘/Ctrl-click and "open in new tab" work; `(select)` still fires on plain activation. `dot` + `dotStatus` show a small trailing status dot; `trailingIcon` a muted trailing glyph. Required.',
          },
          {
            name: 'activeId',
            type: 'string | null',
            default: 'null',
            description: 'Active item id, two-way (`[(activeId)]`).',
          },
          {
            name: 'collapsed',
            type: 'boolean',
            default: 'false',
            description: 'Icon-only state, two-way (`[(collapsed)]`).',
          },
          {
            name: 'collapsible',
            type: 'boolean',
            default: 'true',
            description: 'Show the collapse toggle at the foot of the rail.',
          },
          {
            name: 'ariaLabel',
            type: 'string',
            default: `'Primary'`,
            description: 'Accessible label for the nav landmark.',
          },
        ],
        outputs: [
          { name: 'select', type: 'StrctRailItem', description: 'Emitted when an item is chosen.' },
        ],
        do: [
          'Give items a status badge to surface health / alert counts at a glance.',
          'Collapse the rail on smaller screens to reclaim horizontal space.',
          'Use routerLink items for the app’s primary categories so browser affordances (new tab, middle-click) keep working.',
          'Pin utility destinations (Administration, Settings) with placement: "bottom".',
        ],
        dont: ['Do not exceed ~8 top-level items; group deeper navigation elsewhere.'],
        a11y: [
          'Renders a nav landmark; the active item gets aria-current. Collapsed items expose their label as a tooltip. Link items are real anchors, so assistive tech announces them as links.',
        ],
      },
      {
        id: 'command-palette',
        title: 'Command palette',
        selector: 'strct-command-palette',
        importNames: ['StrctCommandPalette', 'StrctCommandItem'],
        summary: '⌘/Ctrl-K spotlight over app commands.',
        lead: 'A spotlight search over commands or pages. Mount once near the app root, feed it `items` and act on `(picked)`. Opens via the two-way `open` model or the built-in ⌘/Ctrl-K hotkey. Ranked filtering (label prefix > word start > substring > keywords), full keyboard support, and focus restore on close. For server-backed search (RBAC-filtered inventories, thousands of objects) bind the two-way `query`, pass `[filter]="false"` and flip `loading` while results are in flight. This docs site itself runs on it — press ⌘K.',
        inputs: [
          {
            name: 'items',
            type: 'StrctCommandItem[]',
            default: '[]',
            description:
              '`{ id; label; group?; section?; badge?; description?; icon?; hint?; keywords?; data? }[]`. `section` groups results under a heading; `badge` is `{ label, status?, tone? }`, drawn before the tag; `description` is a muted second line.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Two-way open state (`[(open)]`).',
          },
          {
            name: 'query',
            type: 'string',
            default: `''`,
            description:
              'Typed text, two-way (`[(query)]`) — observe it to serve results from an API. Resets on open.',
          },
          {
            name: 'filter',
            type: 'boolean',
            default: 'true',
            description:
              'Internal ranked filtering. `false` = "render `items` in the order given, I already filtered them".',
          },
          {
            name: 'loading / loadingText',
            type: 'boolean / string',
            default: `false / 'Searching…'`,
            description: 'Politely-announced "searching" row while server results are in flight.',
          },
          {
            name: 'sectionOrder',
            type: 'readonly string[]',
            default: '[]',
            description:
              'The order the sections are drawn in — the product you are in first. Sections not named here follow, in the order their first result arrives. Results stay grouped, and how well a result matched still orders it inside its section.',
          },
          {
            name: 'hotkey',
            type: 'boolean',
            default: 'true',
            description: 'Built-in ⌘/Ctrl-K toggle.',
          },
          {
            name: 'placeholder / emptyText',
            type: 'string',
            description: 'Localizable strings.',
          },
          {
            name: 'maxResults',
            type: 'number',
            default: '50',
            description:
              'Cap on rendered results (also with `filter=false` — it caps rendering, not selection).',
          },
        ],
        outputs: [
          {
            name: 'picked',
            type: 'StrctCommandItem',
            description: 'Chosen command (Enter or click); the palette closes itself.',
          },
        ],
        do: [
          'Give items stable ids and act on (picked) — navigation, actions, theme toggles.',
          'Add keywords for synonyms users will actually type.',
        ],
        dont: ['Do not use it as a form control — it is a launcher, not a select.'],
        a11y: [
          'ARIA combobox/listbox pattern with aria-activedescendant; arrows/Home/End/Enter/Escape; focus returns to the trigger on close; reduced-motion safe.',
        ],
      },
      {
        id: 'searchbox',
        title: 'Searchbox',
        selector: 'strct-searchbox',
        importNames: ['StrctSearchbox'],
        summary: 'Compact search pill — input or palette trigger.',
        lead: 'The docs-header search pattern as a component: a leading search icon, a label / input and an optional keyboard-hint chip. Default mode is a real search field (two-way `value`, CVA-compatible, Enter emits `(search)`, Escape / × clears). `trigger` mode renders a button that only emits `(activated)` — the classic "fake search that opens the command palette" header pattern. The docs header itself runs on it.',
        inputs: [
          controlSizeRow,
          {
            name: 'placeholder',
            type: 'string',
            default: `'Search'`,
            description: 'Placeholder text (and the trigger mode’s label).',
          },
          {
            name: 'hint',
            type: 'string',
            default: `''`,
            description: 'Keyboard-hint chip (e.g. "⌘K"); hidden while typing.',
          },
          {
            name: 'trigger',
            type: 'boolean',
            default: 'false',
            description:
              'Render as an activation button instead of a real input — pair with the command palette.',
          },
          {
            name: 'clearable',
            type: 'boolean',
            default: 'true',
            description: 'Show the × clear button while there is a value.',
          },
          {
            name: 'value',
            type: 'string',
            default: `''`,
            description: 'Current text, two-way (`[(value)]`); also the CVA value.',
          },
          {
            name: 'ariaLabel / clearLabel',
            type: 'string',
            default: `'' / 'Clear search'`,
            description: 'Accessible labels (localizable); ariaLabel falls back to placeholder.',
          },
        ],
        outputs: [
          {
            name: 'search',
            type: 'string',
            description: 'Enter pressed in input mode — run the search with the current text.',
          },
          {
            name: 'activated',
            type: 'void',
            description: 'Trigger mode clicked — open your command palette / search surface.',
          },
        ],
        methods: [
          {
            name: 'focus() / clear()',
            type: '() => void',
            description: 'Focus the input (e.g. from a global shortcut) / clear the text.',
          },
        ],
        do: [
          'Pair trigger mode with strct-command-palette and show its hotkey in `hint`.',
          'Use input mode for list filtering; act on `(search)` or live `[(value)]`.',
        ],
        dont: ['Do not register a second global hotkey here — the palette owns ⌘K.'],
        a11y: [
          'Input mode is a labeled role="searchbox"; Escape clears; the × is a labeled button. Trigger mode is a real button with a visible focus ring.',
        ],
      },
      {
        id: 'kbd',
        title: 'Kbd',
        selector: 'strct-kbd',
        importNames: ['StrctKbd'],
        summary: 'Inline keyboard-key chip.',
        lead: 'A small key chip for shortcut hints: `<strct-kbd>⌘K</strct-kbd>`. Used by the command palette; handy in menus, tooltips and docs.',
        do: ['Keep contents short — a key or a chord.'],
        dont: ['Do not use it for non-keyboard labels — that is a badge.'],
      },
      {
        id: 'product-switcher',
        title: 'Product switcher',
        selector: 'strct-product-switcher',
        importNames: ['StrctProductSwitcher', 'StrctProductItem'],
        summary: 'Where am I, and where else can I go.',
        lead: 'The chip every multi-product console grows beside its logo: it says which product you are in and opens the ones you may use, each with a line of health, with the shared platform after a divider. Rows are `menuitemradio` entries — the one you are in is checked — and real links where the product has an address, so middle-click and "open in a new tab" work. `(opened)` fires once per opening, so an app reads the health lines then and the menu never waits for them. A person offered one product sees a plain chip, not a menu of one.',
        inputs: [
          {
            name: 'items',
            type: 'StrctProductItem[]',
            default: '[]',
            description:
              '`{ id, name, label?, shortLabel?, icon?, description?, status?, tone?, routerLink?, href?, disabled? }[]`. `routerLink` takes a path, a command array, or a `UrlTree` — which is what a switcher that reopens each product where it was left holds (`/migrate/runs?run=9`). `name` is the row\u2019s label and what a reader hears; `label` is what the chip shows; `description` + `status` are the health line and its dot; `tone` colours the icons (see the product accent example).',
          },
          {
            name: 'footerItems',
            type: 'StrctProductItem[]',
            default: '[]',
            description: 'Entries after a divider — the shared platform, administration.',
          },
          {
            name: 'current',
            type: 'string | null',
            default: 'null',
            description: 'Which product you are in, two-way (`[(current)]`).',
          },
          {
            name: 'shortLabelWidth',
            type: 'number',
            default: '600',
            description:
              'Below this width the chip shows each item\u2019s `shortLabel`. An icon alone does not say whether you are in Backup or in Site Recovery, while a short word fits; the full name stays in the accessible name.',
          },
          {
            name: 'switchLabel',
            type: 'string',
            default: `'switch product'`,
            description:
              'What the chip is for, after the product\u2019s name: "HyperStruct Backup — switch product" (localisable).',
          },
        ],
        outputs: [
          {
            name: 'opened',
            type: 'void',
            description: 'The menu has opened — read the health lines now, not before.',
          },
          {
            name: 'select',
            type: 'StrctProductItem',
            description:
              'A product was chosen. A modified or non-primary click on a link is left to the browser and emits nothing.',
          },
        ],
        do: [
          'Give each product a short label: an icon alone does not say where you are.',
          'Load the health lines on (opened), not with the page.',
        ],
        dont: [
          'Do not draw a menu of one — pass a single item and the component draws a plain chip.',
        ],
        a11y: [
          'The chip keeps the product\u2019s name in its accessible name; rows are menuitemradio with the current one checked.',
          'Enter / Space / ArrowDown open, the arrows rove, Home and End jump, Escape closes and returns focus to the chip.',
        ],
      },
      {
        id: 'section-menu',
        measured: [
          {
            gate: 'settings-density',
            claim: 'Two densities, each line saying what its section is set to',
            value: '29 checks',
            since: '7.19.0',
          },
          {
            gate: 'settings-density',
            claim: 'A scrollable menu brings its active item into view without moving the page',
            value: '10 checks in three kinds of parent',
            since: '8.8.0',
          },
        ],
        title: 'Section menu',
        selector: 'strct-section-menu',
        importNames: ['StrctSectionMenu', 'StrctMenuSection', 'StrctMenuLink'],
        summary: 'Two-level category / item menu.',
        lead: 'A two-level navigation menu — categories (level 1) each holding a flat list of items (level 2); not a tree. Categories can be collapsible (chevrons) or static section labels, and category / item icons can be hidden.',
        inputs: [
          {
            name: 'sections',
            type: 'StrctMenuSection[]',
            description:
              'Categories with items: `{ label, icon?, expanded?, items: StrctMenuLink[] }`. Each item is `{ id, label, value?, icon?, disabled?, badge?, badgeStatus?, dot?, dotStatus?, trailingIcon?, routerLink?, href? }` — `value` is what the section is **set to**, as muted trailing text ("8 vCPU", "64 GB static"), `badge` renders a trailing count chip, `dot` a small status dot (e.g. "unsaved changes"), `trailingIcon` a muted glyph (e.g. "restart required"). `value` coexists with all of them and joins the line’s accessible name after a comma ("Processor, 8 vCPU"); it is also the part that ellipsises first, so the label keeps eight characters before either does. Use it rather than `badge` for a value: sixteen accent chips down a settings menu read as sixteen alerts. An item with `routerLink` or `href` is drawn as a real link (middle-click, ⌘-click, "copy link address", `aria-current` from the router) and still emits `(select)` on a plain activation — the rail\u2019s contract; without one it stays a `<button>`. Same status vocabulary as the rail (`StrctRailStatus`). Required.',
          },
          {
            name: 'activeId',
            type: 'string | null',
            default: 'null',
            description: 'Active item id, two-way (`[(activeId)]`).',
          },
          {
            name: 'collapsible',
            type: 'boolean',
            default: 'true',
            description:
              'Categories collapse via a chevron; `false` renders static uppercase section labels (always open).',
          },
          {
            name: 'showIcons',
            type: 'boolean',
            default: 'true',
            description: 'Show category / item icons.',
          },
          {
            name: 'density',
            type: `'comfortable' | 'compact'`,
            default: `'comfortable'`,
            description:
              '`compact` is a 26px item and a 22px category head in place of 31px and 31px — for a settings window where the menu is one of two columns and sixteen sections have to fit beside the form, which at the comfortable step costs 565px of a 760px window before a single setting is drawn.',
          },
          {
            name: 'scrollable',
            type: 'boolean',
            default: 'false',
            description:
              'Scroll the menu inside its own box when it is taller than the room it has: the rest of a flex column, or a parent with a set height. In any other parent, give the element a `max-height`. The active item is brought into view when it changes, without moving the page. Off, the menu is as tall as its items.',
          },
          {
            name: 'ariaLabel',
            type: 'string',
            default: `'Sections'`,
            description: 'Accessible label for the nav landmark.',
          },
        ],
        outputs: [
          { name: 'select', type: 'StrctMenuLink', description: 'Emitted when an item is chosen.' },
        ],
        do: [
          'Use it for a grouped side navigation that is at most two levels deep.',
          'Reach for the tree instead when you need arbitrary nesting.',
        ],
        dont: ['Do not nest sections — items are a flat list under each category.'],
        a11y: [
          'Renders a nav landmark; the active item gets aria-current and collapsible categories expose aria-expanded.',
          'An item with a destination is an anchor, so it is announced as a link and can be opened in a new tab.',
        ],
      },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    icon: 'chart',
    loadExamples: () => import('../pages/data.page').then((m) => m.DataPage),
    components: [
      {
        id: 'status-dot',
        title: 'Status dot',
        selector: 'strct-status-dot',
        importNames: ['StrctStatusDot'],
        summary: 'State dot that never relies on color alone.',
        lead: 'A small status dot whose tone is painted in CSS while the state is also rendered as visually-hidden text — screen readers (and anyone copying text) get "Warning", not just a yellow circle. Uses the canonical `StrctStatus` vocabulary: OK maps to `success`, info to `accent` (there is no `ok` / `info`).',
        inputs: [
          {
            name: 'variant',
            type: `'solid' | 'ring'`,
            default: `'solid'`,
            description:
              'A ring — a 2px outline with a transparent centre — for a state that is **not** an outcome: "Inconclusive", "Not applicable", "Unknown". They must not read as Warning or Passed with only the colour to tell them apart, so the shape carries the difference (WCAG 1.4.1).',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description: 'Status tone.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description:
              'Accessible state text (localizable); empty falls back to a per-status default ("OK", "Warning", …).',
          },
          {
            name: 'size',
            type: `'sm' | 'md'`,
            default: `'md'`,
            description: 'Dot size; `sm` for dense rows (tables, menus).',
          },
          {
            name: 'pulse',
            type: 'boolean',
            default: 'false',
            description:
              'Something happening *now* — a task running, a live chart. The halo pulses once a second and the dot itself never changes size, so a column of dots does not jitter; under `prefers-reduced-motion` the halo is a static ring.',
          },
        ],
        do: [
          'Use inside avatars, menu rows and metric tiles — anywhere a bare colored dot would carry meaning.',
          'Pass a specific `label` when the state needs context ("Node unreachable").',
          'Reach for `pulse` only while something is actually happening.',
        ],
        dont: [
          'Do not stretch a dot into a status pill — use a badge when a label should be visible.',
          'Do not write a "Live · updates every 5 s" caption beside a dot by hand — that is `strct-live-indicator`.',
        ],
        a11y: [
          'The state is always exposed as (visually hidden) text, so the dot is never color-only.',
        ],
      },
      {
        id: 'live-indicator',
        title: 'Live indicator',
        selector: 'strct-live-indicator',
        importNames: ['StrctLiveIndicator', 'StrctLiveState', 'StrctLiveLabels'],
        summary: 'Live · reconnecting · paused · last updated, as one state.',
        lead: 'A dot that is live and a dot that is merely green are different facts. "Live · updates every 5 s", "Reconnecting…" and "Last updated 3 min ago" are states of one indicator, not three captions written beside three hand-rolled dots. The relative time re-renders every 30 s on its own.',
        inputs: [
          {
            name: 'state',
            type: `'live' | 'connecting' | 'reconnecting' | 'paused' | 'stale'`,
            default: `'live'`,
            description:
              'What the view is doing. It picks the wording and the tone: success (pulsing) for live, accent for connecting, warning for reconnecting and stale, neutral for paused.',
          },
          {
            name: 'interval',
            type: 'number | null',
            default: 'null',
            description: 'Refresh period in ms — turns "Live" into "Live · updates every 5 s".',
          },
          {
            name: 'updatedAt',
            type: 'Date | number | null',
            default: 'null',
            description:
              'When the data last arrived; drives the relative time of `stale` ("just now", "3 min ago", "2 h ago").',
          },
          {
            name: 'labels',
            type: 'Partial<StrctLiveLabels>',
            default: '{}',
            description: 'Every string, for localisation — including the relative-time builders.',
          },
        ],
        do: [
          'Use one indicator for the whole live view, near its heading or in its footer.',
          'Pass `interval` when the refresh period is worth saying.',
        ],
        dont: ['Do not pulse a dot that is not actually receiving data.'],
        a11y: [
          'A polite role="status": a change of state is announced once, and the relative-time tick never is.',
          'The dot inside carries the tone; the sentence is the text, so it is not read twice.',
        ],
      },
      {
        id: 'reorder',
        title: 'Reorder',
        selector: '[strctReorder] + [strctReorderItem]',
        importNames: ['StrctReorder', 'StrctReorderItem', 'StrctReorderEvent'],
        utility: true,
        summary: 'List drag-reorder primitive \u2014 you own the array.',
        lead: 'Two directives: the container emits `(reordered) { from, to }` and the consumer applies the move \u2014 the primitive never touches your data. Items are HTML5-draggable and keyboard-movable (Alt+\u2191/\u2193 on the focused row); the `.strct-reorder--dragging` / `--over` states are styled from the tokens (a lifted shadow on the dragged row, an accent inset on the target), and the classes stay open for your own. `reorderDisabled` turns the list display-only: no tab stop, no `sortable` announcement, no drag.',
        inputs: [
          {
            name: 'reorderDisabled',
            type: 'boolean',
            default: 'false',
            description: 'Display-only mode.',
          },
        ],
        outputs: [
          {
            name: 'reordered',
            type: 'StrctReorderEvent',
            description: '`{ from, to }` \u2014 splice your array accordingly.',
          },
          {
            name: '[strctReorderGroup] + listId',
            type: 'directive · string',
            description:
              'Connects several lists, so a card moves between the columns of a board. The group emits `(moved) { item, fromList, toList, fromIndex, toIndex }` for a move across lists; a move within one list stays on that list\u2019s `(reordered)`.',
          },
          {
            name: '[strctReorderHandle]',
            type: 'directive',
            description:
              'When an item contains one, only the handle starts a drag — so text selection or a chart brush inside the card cannot begin a move.',
          },
          {
            name: 'moveAnnouncement',
            type: '(label, list, position, total) => string',
            description:
              'What a move between lists says in the live region, with the column\u2019s name ("Moved Capacity to right, position 1 of 2").',
          },
        ],
        do: ['Keep rows homogeneous \u2014 boot orders, priority lists, pipeline steps.'],
        dont: ['Do not use it for cross-list moves \u2014 that is strct-transfer\u2019s job.'],
        a11y: ['Rows are focusable, aria-roledescription="sortable", and fully keyboard-movable.'],
      },
      {
        id: 'list',
        title: 'List',
        selector: 'strct-list',
        importNames: [
          'StrctList',
          'StrctListItem',
          'StrctListItemLeading',
          'StrctListItemDescription',
          'StrctListItemMeta',
          'StrctListItemTrailing',
        ],
        summary: 'Short list of things with a status.',
        lead: 'Short lists of things with a status are lists, not tables: a leading marker, a title, a secondary line, a quiet meta and a control at the end. A table needs a header row and columns, a timeline implies time order, and an alert per item is too heavy. `interactive` makes the row itself open — click, Enter or Space — while `[strctListItemTrailing]` stays a separate tab stop, so "open this alarm" and "acknowledge it" are two targets rather than one.',
        inputs: [
          {
            name: 'disabled / disabledReason',
            type: 'boolean · string',
            default: 'false · ""',
            description:
              'On `strct-list-item`: the row cannot be activated — a conversation that cannot be switched away from while a reply arrives. It keeps its tab stop and says `aria-disabled` with its reason as the description, where a `title` is something a keyboard or touch user never sees.',
          },
          {
            name: 'flush',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-list`: drop the rows’ inline padding, so a list of statements lines up with the paragraphs around it instead of sitting 12px inside them.',
          },
          {
            name: 'dense',
            type: 'boolean',
            default: 'false',
            description: 'On `strct-list`: 32px rows instead of 44px.',
          },
          {
            name: 'dividers',
            type: 'boolean',
            default: 'true',
            description: 'On `strct-list`: hairline between rows.',
          },
          {
            name: 'emptyText / label',
            type: 'string',
            default: "''",
            description:
              "On `strct-list`: the line shown when there are no items, and the list's accessible name.",
          },
          {
            name: 'interactive / selected',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-list-item`: the row activates (and emits `activated`), and marks itself current with `aria-current`. The row carries `role="button"` rather than being a `<button>`, because a template can project the same content into only one place — the same shape `strct-tree` rows use.',
          },
          {
            name: 'status',
            type: 'StrctStatus | null',
            default: 'null',
            description:
              'On `strct-list-item`: a leading rail, as `strct-card [status]` draws one.',
          },
          {
            name: 'wrap',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-list` (every row) or on `strct-list-item` (one row): the title and description wrap instead of ending in an ellipsis — for rows that carry a sentence. The leading marker stays on the title’s first line, and `dense` still means 32px for a one-line row.',
          },
          {
            name: '[strctListItemLeading] / [strctListItemDescription] / [strctListItemMeta] / [strctListItemTrailing]',
            type: 'slots',
            description:
              'Row layout: leading · title / description · meta · trailing. Below a 360px container the meta drops under the description instead of squeezing the title.',
          },
        ],
        outputs: [
          { name: 'activated', type: 'void', description: 'An `interactive` row was activated.' },
        ],
        do: [
          'Use for a handful of rows that each carry a state — alarms, findings, members.',
          'Put row-level actions in `[strctListItemTrailing]` so they stay their own tab stop.',
        ],
        dont: [
          'Do not use it where columns need headers and sorting — that is `strct-table` or `strct-datagrid`.',
        ],
        a11y: [
          'role="list" with role="listitem" rows; an interactive row is a role="button" target reachable by Tab, activated by Enter or Space, and `selected` sets aria-current.',
        ],
      },
      {
        id: 'description-list',
        title: 'Description list',
        selector: 'strct-description-list, strct-desc',
        importNames: ['StrctDescriptionList', 'StrctDesc', 'StrctDescItem'],
        summary: 'Aligned label → value pairs (+ inline stat strip).',
        lead: 'Inside a list, write each row as **`<div strctDesc>`**: a `<dl>` allows only `dt` / `dd` pairs or `<div>` wrappers as children, so a `<strct-desc>` element between them is invalid and assistive tech loses the pairing (`<strct-desc>` still works for a row rendered outside a list). A compact definition list: aligned `label : value` rows with an optional trailing slot. The `inline` variant is the horizontal "stat strip". Drive it with the `items` input, or project `<strct-desc label="…">` rows so a value can host a badge, icon or rich content.',
        inputs: [
          {
            name: 'items',
            type: 'StrctDescItem[]',
            default: '[]',
            description: '`{ label; value?; mono?; muted? }[]`. Alternative to projected rows.',
          },
          {
            name: 'inline',
            type: 'boolean',
            default: 'false',
            description: 'Horizontal stat-strip layout instead of stacked rows.',
          },
          {
            name: 'align',
            type: `'between' | 'start'`,
            default: `'between'`,
            description: 'Value alignment in stacked mode.',
          },
          {
            name: 'strct-desc label',
            type: 'string',
            description: 'Projected-row label. Add `mono` / `muted` to style its value.',
          },
          {
            name: 'align',
            type: `'between' | 'start' | 'grid'`,
            default: `'between'`,
            description:
              '`grid` gives the list one label column sized to its longest label, so every value starts on the same vertical line — what a hand-built `auto 1fr` grid is usually for. The rows go `display: contents` so their `dt` / `dd` become the grid\u2019s own items.',
          },
          {
            name: 'labelWidth',
            type: 'string | null',
            default: 'null',
            description:
              'Fixes the label column of `align="grid"` (e.g. `\'160px\'`) — for several lists that should agree.',
          },
          {
            name: 'status / statusLabel / icon / note',
            type: 'StrctStatus | null · string',
            description:
              'On `strct-desc`: a status dot and an icon before the label, and a quiet second line under the value — so "Agent · connected · last seen 12 s ago" is one row rather than three.',
          },
          {
            name: 'href / routerLink / target',
            type: 'string · string | unknown[] | null · string',
            description:
              'On `strct-desc`: the value is a destination, so the whole value becomes the link, with the library\'s link and focus style — instead of an `<a>` hand-made inside the value slot. `target="_blank"` brings `rel="noopener noreferrer"` with it.',
          },
          {
            name: 'queryParams / queryParamsHandling / fragment',
            type: "Record<string, unknown> | null · 'merge' | 'preserve' | null · string",
            description:
              'On `strct-desc`, beside `routerLink`: `/vms/vm-1?action=updates#now` is `routerLink="/vms/vm-1"` with `[queryParams]="{ action: \'updates\' }"` and `fragment="now"`. A `?` written inside `routerLink` is part of the path, and encoded as one.',
          },
        ],
        do: [
          'Use the items input for plain text pairs; project strct-desc when a value needs a badge or icon.',
          'Use inline for a horizontal stat strip of a few key facts.',
        ],
        dont: ['Do not use it for editable fields — that is what strct-field is for.'],
      },
      {
        id: 'markdown',
        title: 'Markdown',
        selector: 'strct-markdown',
        importNames: ['StrctMarkdown', 'StrctMarkdownToken'],
        summary: 'A model’s reply, drawn as components — never as HTML.',
        lead: 'Model replies are Markdown: as plain text they leave tables as rows of pipes and `**` everywhere, and an app that reaches for a Markdown library ends up handing the browser HTML (`innerHTML` plus a sanitiser), which a sealed, reviewed build cannot accept. This reads the source into a tree of plain objects and draws it with ordinary bindings, so **every word reaches the page as a text node** and raw HTML is shown as the characters it is. Paragraphs, headings, fenced code (as `strct-code`), lists, quotes, rules, GFM tables with alignment, emphasis, strikethrough, inline code, links and autolinks.',
        inputs: [
          {
            name: 'source',
            type: 'string',
            default: `''`,
            description: 'The Markdown to read.',
          },
          {
            name: 'streaming',
            type: 'boolean',
            default: 'false',
            description:
              'The reply is still arriving: an unterminated fence is already a code block, so streamed code never flashes as a paragraph first, and the caret sits at the end of the last inline run rather than after the last block.',
          },
          {
            name: 'headingOffset',
            type: 'number',
            default: '2',
            description:
              'How far the model’s headings are pulled down. A message is a region inside a dialog, so `#` should not be the page’s `h1`: the default makes it an `h3`.',
          },
          {
            name: 'linkPolicy',
            type: '((href) => "external" | "internal" | null) | null',
            default: 'null',
            description:
              'What a link may do. By default http(s) and `mailto:` open in a new tab with `rel="noopener noreferrer"` and an external mark, a `/path` is handed to `(navigate)`, and anything else — `javascript:`, `data:`, `//host`, a relative path — **stays the text the model wrote**. Images are never loaded: an image renders as its alt text.',
          },
          {
            name: 'breaks',
            type: 'boolean',
            default: 'false',
            description:
              'A single newline is a line break, the way a comment box reads — a model writing "Host: X\\nCPU: 40 %" means two lines. Off by default, which is CommonMark.',
          },
          {
            name: 'newTabLabel',
            type: 'string',
            default: `' (opens in a new tab)'`,
            description:
              'What a screen reader hears after an external link; the icon beside it is decorative (localisable).',
          },
          {
            name: 'tokens / [strctMarkdownToken]',
            type: '(text) => Token[] · template',
            description:
              'Claim runs of plain text and draw them yourself — an inventory identifier becomes an object chip — without forking the reader. Overlapping claims are dropped, and a tokenizer that throws leaves the text alone.',
          },
        ],
        outputs: [
          { name: 'navigate', type: 'string', description: 'An in-app link was followed.' },
        ],
        do: [
          'Pass the raw reply; let the component read it.',
          'Use `tokens` for app-specific spans rather than pre-processing the text.',
        ],
        dont: ['Do not pass HTML — it is shown as characters, which is the point.'],
        a11y: [
          'Headings are pulled under the surrounding outline; external links carry a visible mark as well as the new-tab behaviour.',
        ],
      },

      {
        id: 'code',
        title: 'Code',
        selector: 'strct-code',
        importNames: ['StrctCode'],
        summary: 'Copyable mono code / config block.',
        lead: 'The component form of the `<details><pre>` pattern: a mono block with a header row (optional `title`, uppercase `language` tag, built-in copy button), optional line numbers in an uncopyable gutter, a `maxHeight` scroll region and a `collapsible` mode that folds to the header.',
        inputs: [
          {
            name: 'code',
            type: 'string',
            description: 'The code / rendered config text (copied verbatim). Required.',
          },
          {
            name: 'title / language',
            type: 'string',
            default: `'' / ''`,
            description: 'Header title (e.g. a filename) and a small uppercase language tag.',
          },
          {
            name: 'copyable',
            type: 'boolean',
            default: 'true',
            description: 'Show the copy button (a `strct-copy`).',
          },
          {
            name: 'collapsible / collapsed',
            type: 'boolean',
            default: 'false / false',
            description: 'Fold to just the header; `collapsed` is two-way.',
          },
          {
            name: 'lineNumbers',
            type: 'boolean',
            default: 'false',
            description: 'Line-number gutter; numbers are never copied — `code` is.',
          },
          {
            name: 'wrap',
            type: 'boolean',
            default: 'false',
            description:
              'Soft-wrap long unbroken text (PEM/CSR, base64, one-liner commands) — no horizontal scroll in dialogs. Takes precedence over `lineNumbers`.',
          },
          {
            name: 'maxHeight',
            type: 'number | null',
            default: 'null',
            description: 'Scroll the body past this height (px).',
          },
        ],
        do: ['Use it for rendered configs, snippets and logs excerpts.'],
        dont: ['Do not put interactive content inside — it is a text surface.'],
        a11y: [
          'The body is a keyboard-focusable, labeled scroll region; the collapse toggle exposes aria-expanded.',
        ],
      },
      {
        id: 'filter-bar',
        title: 'Filter bar',
        selector: 'strct-filter-bar',
        importNames: ['StrctFilterBar', 'StrctFilterChip'],
        summary: 'Search + filter chips + result count.',
        lead: 'The standard strip above a data grid: a `strct-searchbox`, removable filter chips, a clear-all action and a live result count. The bar owns no filtering logic — it renders your state and announces intent through outputs.',
        inputs: [
          {
            name: 'query',
            type: 'string',
            default: `''`,
            description: 'Search text, two-way (`[(query)]`).',
          },
          {
            name: 'filters',
            type: 'StrctFilterChip[]',
            default: '[]',
            description: '`{ id, label, data? }[]` — the active filter chips.',
          },
          {
            name: 'count',
            type: 'number | null',
            default: 'null',
            description: 'Result count shown at the end; null hides it.',
          },
          {
            name: 'placeholder / countLabel / clearLabel / removeLabel',
            type: 'string',
            description: 'Localizable strings.',
          },
        ],
        outputs: [
          { name: 'search', type: 'string', description: 'Enter pressed in the search field.' },
          { name: 'removed', type: 'StrctFilterChip', description: 'A chip’s × was clicked.' },
          { name: 'cleared', type: 'void', description: '"Clear filters" was clicked.' },
        ],
        do: [
          'Feed (removed)/(cleared) straight back into your filter state.',
          'Pair with the datagrid and keep `count` in sync with the filtered rows.',
        ],
        dont: ['Do not filter inside the bar — it is presentation for your query state.'],
        a11y: [
          'Chip removers are labeled buttons; the count is a polite live region; the search field is a labeled searchbox.',
        ],
      },
      {
        id: 'table',
        title: 'Table',
        selector: 'strct-table',
        importNames: ['StrctTable', 'StrctColumn', 'StrctCellDef'],
        summary: 'Lightweight styled table.',
        lead: 'A lightweight, token-styled table for simple tabular data. Pass `columns` and `rows`; values are looked up by column `key`. Cells render as text by default — supply a `*strctCell="key"` template (context: `let-row` or `let-row="row"`, `let-value="value"`, `let-column="column"`) for custom content. Add `[strctCellOf]="rows"` to that template and `let-row` is the row type the table is bound to, so a misspelt property fails the build; without it the row is unchecked, as before.',
        inputs: [
          {
            name: 'columns',
            type: 'StrctColumn[]',
            description: '`{ key; label; align? }[]`. Required.',
          },
          {
            name: 'rows',
            type: 'T[]',
            description:
              'The rows. Required. `T` is the row type, inferred from this binding: bind a `Vm[]` and every output and callback below speaks `Vm`, with no cast. It defaults to `StrctRow` (`Record<string, unknown>`), which is what a grid that states nothing gets, exactly as before. A projected cell template is typed by `[strctCellOf]`.',
          },
          {
            name: 'striped',
            type: 'boolean',
            default: 'false',
            description: 'Alternating row backgrounds.',
          },
          {
            name: 'hover',
            type: 'boolean',
            default: 'false',
            description: 'Highlight rows on hover.',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No data'`,
            description: 'Shown when rows is empty.',
          },
        ],
        do: ['Use for read-only, lightweight tabular data.'],
        dont: ['Do not use the simple table when you need sorting / selection — use the datagrid.'],
      },
      {
        id: 'toolbar',
        title: 'Toolbar',
        selector: 'strct-toolbar, strct-toolbar-spacer',
        importNames: ['StrctToolbar', 'StrctToolbarSpacer'],
        summary: 'Action bar with a selection chip.',
        lead: 'An action bar for datagrid / card tops: left-aligned projected actions with an optional "N selected" chip and a × that emits `(cleared)`. Drop `strct-toolbar-spacer` between actions to push the following ones to the far end.',
        inputs: [
          {
            name: 'ariaLabel',
            type: 'string',
            default: `'Toolbar'`,
            description: 'Accessible name of the bar (localizable).',
          },
          {
            name: 'orientation',
            type: `'horizontal' | 'vertical'`,
            default: `'horizontal'`,
            description: 'Roving axis: horizontal bars use Left/Right, vertical use Up/Down.',
          },
          {
            name: 'selectionCount',
            type: 'number',
            default: '0',
            description: 'Selected row/item count; > 0 shows the selection chip + clear ×.',
          },
          {
            name: 'divided',
            type: 'boolean',
            default: 'false',
            description: 'Subtle bottom divider — the classic "actions above the grid" look.',
          },
          {
            name: 'selectionLabel',
            type: '(n: number) => string',
            default: '`${n} selected`',
            description: 'Builds the selection-chip label from the count (localizable).',
          },
        ],
        outputs: [
          {
            name: 'cleared',
            type: 'void',
            description: 'The × was pressed — clear your selection state.',
          },
        ],
        do: [
          'Bind `selectionCount` to the grid selection and handle `(cleared)` to reset it.',
          'Keep actions to icon buttons and short labels; overflow belongs in a dropdown.',
        ],
        dont: ['Do not use it for site or app navigation — that is the menubar / rail’s job.'],
        a11y: [
          'role="toolbar" with APG roving: Arrow keys move across the projected controls (mirrored in RTL), Home/End jump to the ends.',
          'The selection count is announced via a polite live region; the clear × has an accessible label.',
        ],
      },
      {
        id: 'datagrid',
        measured: [
          {
            gate: 'grid-in-a-form',
            claim:
              'Enter in a cell commits the cell and submits nothing, and the grid\u2019s own defaults hold',
            value:
              '39 checks with real keys: text, number and select cells in a form, an action bar with 8px gaps and equal tops, a blank cell on its column\u2019s line, a 20-column chooser inside a 760px window, a bare bounded grid clipped at 9px',
            since: '8.11.0',
          },
          {
            gate: 'perf-grid',
            claim:
              'The virtual scroll track is as long as the rows really are, at the pitch they render at',
            value: '20.000 rows × 58px = 1.160.038px of track (7.27.1: 760.478px)',
            since: '7.28.0',
          },
          {
            gate: 'perf-grid',
            claim: 'A viewport of scrolling moves a viewport of rows, so paging skips none',
            value: '7 rows advanced against 6.55 on screen (7.27.1: 9.5 against 6.55)',
            since: '7.28.0',
          },
          {
            gate: 'perf-grid',
            claim: 'The DOM stays the same size after five far jumps, and holds different rows',
            value: '19 of 20.000 rows mounted before and after; 433 nodes in the grid',
            since: '7.28.0',
          },
          {
            gate: 'read-integrity',
            claim: 'A read that failed does not look like a read that found nothing',
            value: 'a different glyph and a different tone, 4.74:1 against the surface',
            since: '7.23.0',
          },
          {
            gate: 'read-integrity',
            claim: 'Rows kept beside an error stay, under one line',
            value: '2 rows still drawn, the band 1 line, its text 14.21:1 on its own fill',
            since: '7.23.0',
          },
          {
            gate: 'read-integrity',
            claim: 'The refresh stays reachable while the read is failing',
            value: 'present and enabled in all three cases',
            since: '7.23.0',
          },
          {
            gate: 'fill-height',
            claim: 'A grid asked to fill its frame is the frame’s height, at any frame height',
            value: '398px in a 398px frame, 248 in 248, 598 in 598 — with 0, 1 and 200 rows',
            since: '8.4.0',
          },
          {
            gate: 'fill-height',
            claim:
              'Its horizontal scrollbar and its footer sit at the frame’s bottom, not mid-frame',
            value:
              'both edges within 1px of the frame’s own, in a frame that clips; 29 of 90 checks fail on 8.3.1',
            since: '8.4.0',
          },
          {
            gate: 'fill-height',
            claim: 'A grid capped with `fill` ends where its pane ends, and the rows scroll',
            value: 'the pane does not scroll at either of two window heights',
            since: '7.6.0',
          },
          {
            gate: 'grid-layout',
            claim: 'The grid’s own layout',
            value: '17 checks',
            since: '7.9.0',
          },
        ],
        title: 'Datagrid',
        selector: 'strct-datagrid',
        importNames: ['StrctDatagrid', 'StrctDatagridColumn', 'StrctCellDef'],
        summary: 'Selectable, expandable data grid.',
        lead: 'A richer grid with sorting, selection, batch actions, pagination and expandable rows. Columns can be `sortable` and aligned. Use `*strctCell="key"` templates for custom cells (status pills, links, action buttons), and set `rowId` so selection / expansion survive live data refreshes. The grid carries its row type: bind `[rows]` to a `Vm[]` and every output and callback speaks `Vm`, while `[strctCellOf]="vms()"` on a cell template (or `[strctRowDetailOf]` on the detail template) carries that type into the template.',
        inputs: [
          {
            name: 'selection / paging / pane / virtual / grouping / filtering / state',
            type: 'StrctDatagridSelection · StrctDatagridPaging · StrctDatagridPane · StrctDatagridVirtual · StrctDatagridGrouping · StrctDatagridFiltering · StrctDatagridState',
            default: '{}',
            description:
              '**The grid\'s features, as objects (5.30.0).** 54 inputs are more than a template can read, so each cluster of related ones became a single object: `[selection]="{ enabled: true, mode: \'single\', column: \'none\', rowSelectable, groupSelect, initial }"`, `[paging]="{ mode, pageSize, hasMore, loadingMore, moreTotal, lazy, total }"`, `[pane]="{ enabled, listWidth, takeoverWidth }"`, `[virtual]="{ enabled, viewportHeight, rowHeight }"`, `[grouping]="{ by, groups, showEmpty, childrenKey }"`, `[filtering]="{ quick, fields, align }"`, `[state]="{ key, sync }"`.\n\n`paging` still takes the mode on its own, and `pane` / `virtual` still take the bare attribute. The **flat inputs below keep working through 5.x** and are removed in 6.0; a development build names each one in use, once per app run, with the object it has moved into (see `docs/migration-6.md`).\n\nWhat stays flat on purpose: the two-way state (`[(selectedIds)]`, `[(filters)]`, `[(columnState)]`, `[(collapsedGroups)]`, `[(quickFilter)]`, `[(activeRowId)]`, `[(selectedId)]`), since `[(…)]` cannot bind through a property of an object — and the grid\'s core (`columns`, `rows`, `rowId`, `labels`) with the look flags.',
          },
          {
            name: 'groups / showEmptyGroups / [(collapsedGroups)]',
            type: 'StrctDatagridGroup[] | null · boolean · unknown[]',
            default: 'null · false · []',
            description:
              'The groups themselves, beside `groupBy`: `{ value, label?, status?, note?, collapsed?, count? }` in the order they are given — a triage page orders by urgency, not alphabetically. Values no group mentions follow, as before. A declared group with no rows is dropped unless `showEmptyGroups`. `[(collapsedGroups)]` lets a summary counter elsewhere open the group it counts, and `<ng-template strctGroupHeader let-group let-count="count">` draws the row (the button, its `aria-expanded` and the keyboard stay the library’s).',
          },
          {
            name: 'paneListWidth / paneTakeoverWidth / [(activeRowId)] / columns[].keepInPane',
            type: 'string · number · unknown · boolean',
            default: '"260px" · 900 · null · false',
            description:
              'A usable master–detail: the list keeps the width you give it and the columns that ask to stay (260px and one column cut a long name in half and hid its status); `[(activeRowId)]` opens a row’s pane from elsewhere — a chip, a URL fragment — and `null` closes it; below `paneTakeoverWidth` **of the grid’s own width** the pane replaces the list with a way back. Enter or Space opens a row, the arrows move the active row while the pane is open, Escape closes it.',
          },
          {
            name: '[strctDetailPaneTitle] / [strctDetailPaneMeta] / [strctDetailPaneActions]',
            type: 'slots',
            description:
              'The pane header’s title, what the row is (status, category, nodes) and its controls. The close button stays the library’s.',
          },
          {
            name: 'columns[].sortValue / columns[].comparator',
            type: '(row) => unknown / (a, b) => number',
            description:
              'What a column sorts by when the cell does not show it: "1.5 TB" by its bytes, a formatted date by its timestamp. `comparator` takes full control and wins. `null` and `""` are unread — neither smallest nor largest — so they sort **last in both directions**.',
          },
          {
            name: 'columns[].exportValue',
            type: '(row) => unknown',
            description:
              'What `toCSV()` / `toXLSX()` write for this column; the stored value by default. A templated cell shows "2 h 15 m" and stores 8100 — the export carried the seconds.',
          },
          {
            name: 'columns[].hidden',
            type: 'boolean',
            default: 'false',
            description:
              'The column starts hidden and the chooser lists it unticked — the default for a column no persisted or bound `columnState` mentions, so a list can show five of twenty without seeding state or reaching into the library’s storage key.',
          },
          {
            name: 'columns[].editorOptions',
            type: 'StrctOption[] | ((row) => StrctOption[])',
            description:
              'The choices an `editor: "select"` offers. A function is asked **per row**, so a rule that holds a value the host no longer reports lists it for that row only, rather than every row’s picker carrying every other row’s.',
          },
          {
            name: 'selectionMode',
            type: "'none' | 'multiple' | 'single'",
            default: 'none',
            description:
              'How many rows a user may pick. `selectable` remains the boolean spelling of `multiple`, so nothing changes for a grid that already uses it. `single` draws a native radio group (one name per grid), so the arrow keys move between rows and Space picks — instead of a radio column wired by hand outside the grid. Clicking anywhere on the row picks it, and (selectionChange) still fires with a one-element array.',
          },
          {
            name: 'interactionMode',
            type: `'table' | 'grid'`,
            default: `'table'`,
            description:
              '`grid` is the APG grid pattern: the whole grid is **one tab stop** instead of two per row, the cursor row carries it, ↑/↓ move it, Home/End jump, →/← step through that row\u2019s own controls and Escape comes back out, Space picks and Enter activates. It also sets `role="grid"`, which is what makes a selected row announce itself — `aria-selected` on a row reaches no screen reader outside one. Opt-in, because it changes what Tab does inside the table.',
          },
          {
            name: 'selectionColumn',
            type: `'auto' | 'none'`,
            default: `'auto'`,
            description:
              '`none` drops the tick / radio column while selection keeps working — a file list selects by clicking the row, not a control in it. Pair it with `interactionMode="grid"`, so the row is reachable from the keyboard.',
          },
          {
            name: 'selectedId',
            type: 'unknown (two-way)',
            default: 'null',
            description: 'The picked row id (per `rowId`) in `single` mode, or null.',
          },
          {
            name: 'rowSelectable',
            type: '((row) => boolean | string) | null',
            default: 'null',
            description:
              "Whether a row may be picked. Return false to lock it, or a string to lock it AND say why: the reason becomes the row's tooltip and the control's aria-description. A locked row keeps its normal colours — a locked candidate is still worth reading — is skipped by select-all, and stays reachable so its reason can be read.",
          },
          {
            name: 'groupSelect',
            type: 'boolean',
            default: 'false',
            description:
              'With `groupBy` and multiple selection, a tri-state checkbox on each group header: checked when every selectable row of the group is selected, indeterminate when only some are, and it ignores locked rows.',
          },
          {
            name: 'columns',
            type: 'StrctDatagridColumn[]',
            description: '`{ key; label; sortable?; align? }[]`. Required.',
          },
          {
            name: 'rows',
            type: 'T[]',
            description:
              'The rows. Required. `T` is the row type, inferred from this binding — bind a `Vm[]` and `(selectionChange)`, `(rowActivate)`, `rowId`, `rowActions`, `selection.rowSelectable` and a typed column\u2019s callbacks all speak `Vm`, with no cast. A grid that states its row type states its column type too (`StrctDatagridColumn<Vm>[]`). Defaults to `StrctRow` (`Record<string, unknown>`), which is what every grid had before 7.31.0.',
          },
          {
            name: 'rowId',
            type: 'string | ((row) => unknown)',
            default: 'null',
            description:
              'Stable row identity (property key or function). Set it for live-refreshing data so selection, expansion and the active detail row survive re-fetches. Defaults to object identity — also per row whenever `rowId` resolves to null/undefined, so rows missing the field never share one identity. 0 and "" are valid ids.',
          },
          {
            name: 'pageSize',
            type: 'number',
            default: '0',
            description: 'Rows per page; 0 disables pagination.',
          },
          {
            name: 'selectable',
            type: 'boolean',
            default: 'false',
            description:
              'Show selection checkboxes + batch action bar. Shift-clicking a row checkbox applies that box’s new state to every row between it and the last one toggled on its own — so Shift-click selects a block, and Shift-clicking a checked box clears one.',
          },
          {
            name: 'initialSelection',
            type: 'readonly unknown[] | null',
            default: 'null',
            description:
              'Seed the selected rows (values are row ids matching `rowId`); requires `selectable`. Assigning a new array re-seeds — e.g. open a picker dialog with the current members already checked — while the user’s later toggles are preserved until it changes.',
          },
          {
            name: 'selectedIds',
            type: 'readonly unknown[] | null',
            default: 'null',
            description:
              'The selection itself, two-way (`[(selectedIds)]`), for `selectionMode="multiple"` — what `selectedId` is for single mode. Write it and the grid checks those rows and counts them, firing no `selectionChange`; the user’s own picks write back in the order they were made. `null` means the consumer does not drive the selection, so a grid that only seeds with `initialSelection` is unchanged.',
          },
          {
            name: 'expandable',
            type: 'boolean',
            default: 'false',
            description: 'Allow rows to expand an inline detail (with `strctRowDetail`).',
          },
          {
            name: 'detailPane',
            type: 'boolean',
            default: 'false',
            description: 'Master/detail mode — see the Detail pane page.',
          },
          { name: 'compact', type: 'boolean', default: 'false', description: 'Denser row height.' },
          {
            name: 'singleLine',
            type: 'boolean',
            default: 'false',
            description:
              'Keep every row exactly one line tall: cell content never wraps — long values truncate with an ellipsis — so tall content can’t distort the grid. Hovering a cell whose content is actually clipped reveals the full text as a native title (hover-lazy — no render cost); cells that fit get none.',
          },
          {
            name: 'virtual / viewportHeight / rowHeight',
            type: 'boolean / number / number',
            default: 'false / 360 / measured',
            description:
              'Virtual scrolling for large sets: only the rows in the viewport (plus a small overscan) are in the DOM — 20k+ rows stay smooth, with a sticky header. Not combinable with `expandable`.\n\n**`rowHeight` is measured, not assumed (7.28.0).** The window, both spacers and the whole scroll track are computed from one height, so a figure the rows contradict makes the track the wrong length: at 38px — the old default — this page’s own 20.000-row demo had a 760.478px track for 1.160.038px of rows, and a viewport of scrolling moved 9.5 rows past a viewport showing 6.5. The grid now takes the distance between two consecutive rows’ top edges and re-reads it when the density, the one-line rule, the columns or the rows change; 38 remains only as the figure to use before there is any layout to read. Pass `rowHeight` yourself and it is used exactly as given — a development build then says so if the rows disagree with it.',
          },
          {
            name: 'lazy / total',
            type: 'boolean / number | null',
            default: 'false / null',
            description:
              'Server-side mode: the grid never sorts or slices `rows` itself — it emits `(lazyLoad)` with `{ page, pageSize, sortKey, sortDir }` whenever the user pages or sorts (and once on init); `total` drives the pager and count.',
          },
          {
            name: 'stateKey / columnState',
            type: 'string | null / StrctDatagridColumnState',
            default: 'null / null',
            description:
              'Column-preference persistence (widths from resize, hidden from the chooser, order from drag-reorder). `stateKey` auto-persists to localStorage (`strct-dg:<key>`) and restores on init; `[(columnState)]` gives full two-way control.',
          },
          {
            name: 'reorderable',
            type: 'boolean',
            default: 'false',
            description:
              'Drag column headers to reorder data columns; the order persists through `columnState` / `stateKey`.',
          },
          {
            name: 'groupBy',
            type: 'string | null',
            default: 'null',
            description:
              'Group rows by a column key: a collapsible header row per distinct value with a count; sorting applies within groups. Paging is bypassed while grouped; not combinable with `virtual`.',
          },
          {
            name: 'columns[].sticky',
            type: 'boolean',
            default: 'false',
            description:
              'Freeze leading columns against horizontal scroll (utility columns freeze automatically alongside). Give every sticky column except the last an explicit px `width`.',
          },
          {
            name: 'columns[].filterable / columns[].filterOptions',
            type: 'boolean / unknown[]',
            description:
              'Header filter popover: contains-text, or a checkbox value set when `filterOptions` is given.',
          },
          {
            name: 'filters',
            type: 'StrctDatagridFilters',
            default: '{}',
            description:
              'Two-way per-column filter state (`[(filters)]`): key → text or checked value set. Filters AND together, reset paging, and ride on `(lazyLoad)` in server mode.',
          },
          {
            name: 'quickFilter',
            type: 'string',
            default: `''`,
            description:
              'Global quick filter, two-way (`[(quickFilter)]`): one term OR-substring-matched across `quickFilterFields`. ANDs with the per-column filters, resets paging, rides on `(lazyLoad)`.',
          },
          {
            name: 'quickFilterFields',
            type: 'string[] | null',
            default: 'null',
            description:
              'Columns the quick term scans (default: every column key) — skip opaque ids here.',
          },
          {
            name: 'quickFilterable',
            type: 'boolean',
            default: 'false',
            description:
              'Render the built-in quick-filter searchbox in the toolbar, with a "filtered / total" count while narrowing.',
          },
          {
            name: 'quickFilterAlign',
            type: `'start' | 'end'`,
            default: `'end'`,
            description:
              'Toolbar placement of the built-in box. The default follows console convention: action verbs lead, view controls sit at the far right.',
          },
          {
            name: 'childrenKey',
            type: 'string | null',
            default: 'null',
            description:
              'Tree grid: the row property holding children. Indent + carets, per-level sorting, aria-level; an active filter shows matches with ancestors force-expanded. Not combinable with `groupBy` / `lazy`.',
          },
          {
            name: 'columns[].editable',
            type: 'boolean',
            default: 'false',
            description:
              'Inline cell editing: double-click opens an editor; Enter / blur commit via `(cellEdit)`, Escape cancels. A mouse is not required — the grid’s editable cells are one roving tab stop: the arrow keys move between them, Enter or F2 opens the editor, Escape closes it, focus comes back to the cell either way, and while an editor is open Tab commits it and opens the next cell.',
          },
          {
            name: 'columns[].editor',
            type: `'text' | 'number' | 'select'`,
            default: `'text'`,
            description:
              'Which editor the cell opens. `select` renders `strct-select` over `editorOptions` — the cell reads as the option’s label at rest and choosing is the commit. `number` renders `strct-number`, committing on Enter or blur, and the grid clamps to the column’s bounds (the component itself only clamps on blur).',
          },
          {
            name: 'columns[].editorOptions',
            type: 'StrctOption[]',
            description:
              'Options for `editor: "select"` — the library’s own `{ value, label }` shape, as `strct-select` and `strct-combobox` take.',
          },
          {
            name: 'columns[].editorMin / editorMax / editorStep',
            type: 'number',
            description:
              'Bounds and step for `editor: "number"`. They reach assistive tech as the spinbutton’s aria-valuemin / aria-valuemax, and a commit outside them is clamped.',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No data'`,
            description: 'Shown when rows is empty.',
          },
          {
            name: 'resizable',
            type: 'boolean',
            default: 'false',
            description: 'Enable column resizing by dragging column headers.',
          },
          {
            name: 'columnChooser',
            type: 'boolean',
            default: 'false',
            description: 'Show a column visibility toggle button in the footer.',
          },
          {
            name: 'sync',
            type: 'boolean',
            default: 'false',
            description: 'Show a refresh button in the footer action group.',
          },
          {
            name: 'footerActionsDisabled',
            type: 'boolean',
            default: 'false',
            description: 'Disable all footer action buttons (sync, column chooser).',
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Show skeleton rows while data is loading.',
          },
          {
            name: 'rowActions',
            type: '(row) => StrctMenuItem[]',
            default: 'null',
            description:
              'Per-row action menu resolver. When set, each row gets a trailing actions column with a vertical-dots (kebab) button that opens that row’s data-driven menu.',
          },
        ],
        outputs: [
          {
            name: 'selectionChange',
            type: 'T[]',
            description:
              'Emits the selected rows when selection changes \u2014 typed by `[rows]`, so a handler can be written `(rows: Vm[])`.',
          },
          {
            name: 'rowActivate',
            type: 'T',
            description:
              'The row was opened: a double-click, or Enter on the focused row in grid mode. Selection is "which rows do I mean"; activation is "go". With `detailPane` it opens the row\u2019s pane as well.',
          },
          {
            name: 'loadMore',
            type: 'void',
            description: 'With `paging="more"`: the user asked for the next slice.',
          },
          {
            name: 'cellEdit',
            type: '{ row; column; value: string; typedValue: unknown; previous }',
            description:
              'An editable cell was committed. `value` is the text form (what a `text` editor produces); `typedValue` is the number a `number` editor holds or the option’s `value` a `select` editor chose. The grid never mutates rows — apply the change and pass the updated array back in.',
          },
          {
            name: 'syncChange',
            type: 'void',
            description: 'Emitted when the refresh button is clicked.',
          },
          {
            name: 'rowAction',
            type: '{ row; item: StrctMenuItem }',
            description: 'Emitted when a row’s action-menu item is chosen.',
          },
          {
            name: 'lazyLoad',
            type: 'StrctDatagridLazyState',
            description:
              'Server-side data request (`lazy` mode): `{ page, pageSize, sortKey, sortDir }` — fetch that window from your API and set `rows`.',
          },
        ],
        methods: [
          {
            name: 'sortBy(key)',
            type: '(key: string) => void',
            description: 'Toggle sort on a column (asc → desc → none).',
          },
          {
            name: 'toXLSX() / downloadXLSX(filename?)',
            type: '() => Uint8Array / (name?) => void',
            description:
              'Export the grid as a real .xlsx workbook — dependency-free SpreadsheetML, numeric cells stay numeric; opens in Excel, LibreOffice and Google Sheets.',
          },
          {
            name: 'toCSV() / downloadCSV(filename?)',
            type: '() => string / (name?) => void',
            description:
              'Export the grid as CSV: header labels + every non-hidden column, all rows in the current order (with proper quoting) — `downloadCSV` also triggers the file download.',
          },
          {
            name: 'flush',
            type: 'boolean',
            default: 'false',
            description:
              'Drops the outer border, radius and shadow — for a grid inside a panel that already has them, instead of a stylesheet reaching into `.strct-dg-host`.',
          },
          {
            name: 'caption',
            type: 'string',
            default: `''`,
            description:
              'The grid\u2019s title, rendered above the header as a `<caption>` and used as the table\u2019s accessible name (`aria-labelledby`).',
          },
          {
            name: 'columns[].mono / muted / numeric',
            type: 'boolean',
            default: 'false',
            description:
              'The look of a cell is column metadata, not a cell template: a GUID column is monospace, a note is `--t3`, a counter aligns to the end with tabular figures.',
          },
          {
            name: 'columns[].emptyText / emptyLabel',
            type: 'string',
            description:
              'What a blank cell shows (an em dash, in `--t3`) and what assistive tech hears instead of that glyph ("not read"). Without `emptyText` a blank cell stays blank, as before.',
          },
          {
            name: 'columns[].descriptionKey',
            type: 'string',
            description: 'A quiet second line in the cell, from `row[descriptionKey]`.',
          },
          {
            name: 'editHint',
            type: 'boolean',
            default: 'false',
            description:
              'A pencil on an editable cell when it is hovered or focused — nothing else says that a cell can be edited.',
          },
          {
            name: 'maxHeight',
            type: `number | 'fill' | null`,
            default: 'null',
            description:
              "Bound the grid’s own scroll box with a sticky header — what `viewportHeight` does for `virtual`, for every other grid, grouped or not. A number is px; `'fill'` measures the space left in the nearest scrolling ancestor and re-measures when that ancestor or the window changes size. It is a **ceiling**: a grid with four rows stays four rows tall. `fillMin` (default 280) is the floor under which the page scrolls instead, and `provideStrctDatagridDefaults({ maxHeight: 'fill' })` states it once for an app.",
          },
          {
            name: 'height',
            type: `'fill' | '100%' | null`,
            default: 'null',
            description:
              'This grid **is** its frame: it takes the whole height of whatever holds it, the rows scroll inside, and the horizontal scrollbar and the footer sit at the frame’s bottom edge. The opposite question from `maxHeight`, which is a ceiling and leaves a short grid short — right for a grid in a page, wrong for the one grid that is a docked pane’s whole content, where it put the scrollbar and the footer mid-frame with empty frame under them. Pure CSS: a column flex box of the frame’s height, so there is no measurement to be wrong and no frame of lag, and it works in a frame that clips rather than scrolls. The frame needs a height of its own; given one that is only as tall as its content the grid draws as it would have anyway. Not a provider default — "this grid is its frame" is never an app-wide policy.',
          },
          {
            name: 'paging',
            type: `'pages' | 'more'`,
            default: `'pages'`,
            description:
              '`more` takes the **pager’s** place with a Load more button — the shape a cursor API can answer, where `lazy` speaks page numbers. The count, the column chooser and the sync button are the footer’s and stay. Pair with `hasMore`, `loadingMore`, `moreTotal` and `(loadMore)`; the consumer appends the rows.',
          },
          {
            name: 'hasMore / loadingMore / moreTotal',
            type: 'boolean · boolean · number | null',
            default: 'false · false · null',
            description:
              'Whether another slice exists, whether one is on its way (the button waits with a spinner), and the grand total for "Showing the latest 50 of 812".',
          },
        ],
        do: [
          'Provide an inline detail template via `<ng-template strctRowDetail let-row>` when expandable.',
          'Use the action bar slot for batch operations.',
        ],
        dont: [
          'Do not enable both expandable rows and detailPane at once — they are distinct patterns.',
        ],
        a11y: ['Sortable headers are focusable, toggle on Enter/Space and expose aria-sort.'],
      },
      {
        id: 'detailpane',
        measured: [
          {
            gate: 'pane-toggle',
            claim: 'The button points where the click will send the pane',
            value: 'converges to 2.56px at that end, against 7.31px at the other',
            since: '7.20.0',
          },
          {
            gate: 'pane-toggle',
            claim: 'The pane opens beside the list, not over it',
            value: 'the pane at x=574 with the list ending at 574',
            since: '7.20.0',
          },
          {
            gate: 'pane-toggle',
            claim: 'Right to left, both arrows are mirrored with the pane',
            value: 'the list starts at 1026 and the pane ends at 1026',
            since: '7.20.0',
          },
        ],
        title: 'Detail pane',
        selector: 'strct-datagrid[pane]',
        importNames: ['StrctDatagrid', 'StrctRowDetailDef', 'StrctDatagridPane'],
        summary: 'Collapse the grid to a master / detail view.',
        lead: 'A datagrid mode (`[pane]`) that collapses the table to its first column and opens a side pane for the active row. Distinct from expandable rows: this is a master/detail layout, not an inline expansion.\n\n**The \u00bb button in each row is one control, both ways (7.20.0).** It opens that row\u2019s pane; once the pane is open the same button reads \u00ab, is labelled `closeDetail`, carries `aria-expanded="true"` and closes it \u2014 so the arrow always points where the click will send the pane, instead of pointing at a pane that is already there. Under `[dir="rtl"]` both arrows are mirrored, because the pane opens on the other side of the list.',
        inputs: [
          {
            name: 'pane',
            type: 'StrctDatagridPane',
            default: '{}',
            description:
              '`{ enabled, listWidth, takeoverWidth }`. `enabled` draws the pane, `listWidth` is the width the list keeps beside it (default `260px`), and under `takeoverWidth` (default `900`, measured on the grid, not the viewport) the pane replaces the list instead of squeezing both \u2014 where there is no \u00bb button to close it, so the pane carries its own way back.',
          },
          {
            name: 'activeRowId',
            type: 'unknown',
            default: 'null',
            description:
              'Two-way: which row\u2019s pane is open, or `null`. Setting it opens the pane from outside the grid; the \u00bb button, a row click in `interactionMode="grid"`, Enter on the row and Escape all go through it.',
          },
          {
            name: 'labels',
            type: 'Partial<StrctDatagridLabels>',
            description:
              '`openDetail` and `closeDetail` are the two halves of the \u00bb button\u2019s accessible name; `closeDetail` also names the \u00d7 in the pane head and `backToList` the way back when the pane has taken the list over.',
          },
          {
            name: 'columns / rows',
            type: 'StrctDatagridColumn[] / StrctRow[]',
            description: 'Same as the datagrid.',
          },
        ],
        do: [
          'Render the pane body via `<ng-template strctRowDetail let-row>`.',
          'Lower `takeoverWidth` for a grid in a narrow column that should still show list and pane side by side.',
        ],
        dont: [
          'Do not combine with inline expandable rows.',
          'Do not add a separate close control beside the \u00bb button \u2014 it is already the toggle.',
        ],
        a11y: [
          'The active row is marked with an accent caret tying it to the open pane.',
          'The \u00bb button carries `aria-expanded`, and its name changes with its state (`openDetail` / `closeDetail`), so the control is not announced as \u201cOpen detail\u201d while it closes.',
          'Enter or Space on the row opens the pane and Escape closes it, returning focus to that row\u2019s \u00bb button.',
        ],
      },
      {
        id: 'steps',
        measured: [
          {
            gate: 'steps-rail',
            claim: 'The active step’s emphasis stays inside the step it belongs to',
            value: '8 checks; the ring used to reach 4.66px past a 120px pill into a 4px gap',
            since: '7.16.0',
          },
        ],
        title: 'Steps',
        selector: 'strct-steps',
        importNames: ['StrctSteps', 'StrctStepState', 'StrctStepAction'],
        summary: 'A read-only status stepper for a watched process.',
        lead: 'A process the user *watches* rather than drives: an update run per host, or a numbered method on a landing page. A wizard\u2019s rail is the wrong control \u2014 the user did not start each step and cannot go back to one \u2014 and a timeline implies history. Neither can say "skipped" or "blocked".',
        inputs: [
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description:
              'The list’s accessible name — "Migration plan", "Upgrade progress". An `<ol>` of steps with no name is one of several lists on a page.',
          },
          {
            name: 'wrap',
            type: 'boolean',
            default: 'false',
            description: 'A long pill label wraps instead of ending in an ellipsis.',
          },
          {
            name: 'steps',
            type: 'StrctStepState[]',
            description:
              '`{ id; label; state: "planned" | "pending" | "active" | "done" | "failed" | "skipped" | "blocked"; description? }[]`. Tones: done success, active accent (pulsing), failed critical, blocked warning, skipped struck through in `--t3`, pending a `--t4` outline, and **planned** the body colour with a plain numbered marker — what a plan says before anything runs, which is not the same as waiting.',
          },
          {
            name: 'appearance',
            type: `'pills' | 'dots' | 'cards' | 'rail'`,
            default: `'pills'`,
            description:
              '`pills` joins the steps with a hairline and wraps when narrow; `dots` fits a long run in a dense row; `cards` is the numbered method \u2014 number, label, description and a per-step action; `rail` is one flat segment per step, equal widths, so a run of hosts can be read down a column. The active segment is the accent, striped, so done and active are told apart without the hue.',
          },
          {
            name: 'names',
            type: `'under' | 'none' | 'only'`,
            default: `'under'`,
            description:
              'Where a `rail`\u2019s names go: under each segment, left out (`none`) for a rail that sits beneath a shared row of names, or that row on its own (`only`) \u2014 the same grid with the segments omitted, so every name stands exactly over its column. A names-only row is a heading: it says no state, because the rails under it do.',
          },
          {
            name: 'orientation / numbered / dense',
            type: `'horizontal' | 'vertical' · boolean`,
            default: `'horizontal' · false`,
            description:
              'Vertical turns the connector into a rail; `numbered` numbers the pills (cards always are); `dense` tightens them for one row per host.',
          },
          {
            name: 'labels',
            type: 'Partial<Record<StrctStepPhase, string>>',
            default: '{}',
            description: 'The state words read after each label, for localisation.',
          },
          {
            name: '[strctStepAction]',
            type: 'ng-template',
            description:
              'A per-step action for `cards`; the template\u2019s context is the step (`let-step`).',
          },
        ],
        do: [
          'Use it for a run the user follows — one row per host during a cluster update.',
          'Say why a step was skipped or blocked in its `description`.',
        ],
        dont: [
          'Do not use it where the user drives the steps — that is `strct-wizard`.',
          'Do not use it for history in time order — that is `strct-timeline`.',
        ],
        a11y: [
          'An ordered list; the active step carries aria-current="step" and every step says its state in visually hidden words ("Install, in progress").',
          'The active step\u2019s pulse holds still under prefers-reduced-motion.',
        ],
      },
      {
        id: 'change',
        title: 'Change',
        selector: 'strct-change',
        importNames: ['StrctChange'],
        summary: 'A value change, as one phrase.',
        lead: 'An upgrade or an edit states what changes as "from \u2192 to": the old value muted, the arrow the library\u2019s, the new one emphasised \u2014 and read as a sentence rather than an arrow glyph.',
        inputs: [
          {
            name: 'from / to',
            type: 'string',
            default: `''`,
            description:
              'The values before and after. One side may be empty: an install has a "to" and no "from" (" → 1.4.2"), a removal the other way round ("1.4.1 → —").',
          },
          {
            name: 'mono',
            type: 'boolean',
            default: 'false',
            description: 'Monospace, for versions and identifiers.',
          },
          {
            name: 'label',
            type: '(from: string, to: string) => string',
            default: '`from <from> to <to>`',
            description: 'What assistive tech hears in place of the arrow (localisable).',
          },
          {
            name: 'addedLabel / removedLabel',
            type: '(value: string) => string',
            default: '`set to <to>` / `<from> removed`',
            description: 'The sentence for a change with only one side (localisable).',
          },
          {
            name: 'removedMark',
            type: 'string',
            default: `'—'`,
            description: 'What stands where the new value would be when there is none.',
          },
        ],
        do: ['Use it wherever an upgrade or an edit is stated.'],
        dont: ['Do not write the arrow as text — it is not read as "to".'],
        a11y: ['The glyphs are aria-hidden; the sentence is what is announced.'],
      },
      {
        id: 'timeline',
        title: 'Timeline',
        selector: 'strct-timeline, strct-timeline-item',
        importNames: ['StrctTimeline', 'StrctTimelineItem'],
        summary: 'Vertical sequence of events.',
        lead: 'A vertical sequence of events. Each `strct-timeline-item` has a `title` and a semantic `state` marker.',
        inputs: [
          {
            name: 'title',
            type: 'string',
            description: 'On `strct-timeline-item`: the event title. Required.',
          },
          {
            name: 'state',
            type: `'default' | 'current' | 'success' | 'warning' | 'critical'`,
            default: `'default'`,
            description: 'On `strct-timeline-item`: marker color/emphasis.',
          },
        ],
        do: ['Use current to mark the in-progress step.'],
        dont: ['Do not use a timeline for non-sequential data.'],
      },
      {
        id: 'stack',
        title: 'Stack view',
        selector: 'strct-stack, div[strctStackItem]',
        importNames: ['StrctStack', 'StrctStackItem'],
        summary: 'Key / value detail list.',
        lead: 'A label / value list for read-only object details. Each row is a `<div strctStackItem>` with a `label`; the value is projected content.',
        inputs: [
          {
            name: 'label',
            type: 'string',
            description: 'On `div[strctStackItem]`: the field label. Required.',
          },
        ],
        do: [
          'Use for compact read-only property lists (an object’s summary).',
          'Write each row as `<div strctStackItem>`. The `<strct-stack-item>` element still renders, but a custom element between a `<dl>` and its `dt` / `dd` breaks the list’s content model.',
        ],
        dont: ['Do not use a stack view for editable forms.'],
        a11y: [
          'A real `<dl>`: each row is a `<div>` wrapping one `<dt>` (the label) and one `<dd>` (the value), so a screen reader announces it as a list of terms and definitions.',
        ],
      },
    ],
  },
  {
    id: 'ops',
    label: 'Ops',
    icon: 'metrics',
    loadExamples: () => import('../pages/ops.page').then((m) => m.OpsPage),
    components: [
      {
        id: 'time-range',
        title: 'Time range',
        selector: 'strct-time-range',
        importNames: ['StrctTimeRangePicker', 'StrctTimeRange', 'STRCT_TIME_RANGE_PRESETS'],
        summary: 'Grafana-style quick + absolute time window picker.',
        lead: 'The "Last 1 hour ▾" control monitoring charts hang off: quick relative ranges and an absolute from/to editor in one dialog popover (built on `strct-dropdown`\u2019s popover mode). Picking a preset resolves it against now and stamps `presetId`, so your refresh tick can re-resolve the same window; `refresh()` does exactly that imperatively.',
        inputs: [
          {
            name: 'range',
            type: 'StrctTimeRange | null',
            default: 'null',
            description: 'The selected window `{ from, to, presetId? }`, two-way (`[(range)]`).',
          },
          {
            name: 'presets',
            type: 'StrctTimeRangePreset[]',
            default: 'STRCT_TIME_RANGE_PRESETS',
            description:
              'Quick ranges (15m \u00b7 1h \u00b7 6h \u00b7 24h \u00b7 7d \u00b7 30d by default).',
          },
          {
            name: 'align',
            type: `'start' | 'end'`,
            default: `'start'`,
            description: 'Popover alignment.',
          },
          {
            name: 'size',
            type: `'sm' | 'md'`,
            default: `'md'`,
            description: 'Trigger button size — match size="sm" toolbars.',
          },
          {
            name: 'dialogLabel / quickLabel / absoluteLabel / fromLabel / toLabel / applyLabel / invalidLabel / placeholderLabel',
            type: 'string',
            description: 'Localizable strings.',
          },
        ],
        outputs: [
          {
            name: 'applied',
            type: 'StrctTimeRange',
            description: 'Every commit \u2014 preset pick or absolute apply.',
          },
        ],
        methods: [
          {
            name: 'refresh()',
            type: 'void',
            description: 'Re-resolve the current preset against now (no-op for absolute ranges).',
          },
        ],
        do: [
          'Feed (applied) into your chart / query reload.',
          'Call refresh() from your auto-refresh tick to keep "Last 1 hour" true.',
        ],
        dont: [
          'Do not use it as a general date picker \u2014 that is strct-datepicker\u2019s job.',
        ],
        a11y: [
          'The panel is a labeled dialog (dropdown popover mode); presets expose aria-pressed; the invalid-range message is an alert.',
        ],
      },
      {
        id: 'log-viewer',
        title: 'Log viewer',
        selector: 'strct-log-viewer',
        importNames: ['StrctLogViewer', 'StrctLogLine'],
        summary: 'Virtualized log tail with follow mode and ANSI colors.',
        lead: 'The `kubectl logs -f` surface as a component: a virtualized window (100k lines scroll flat), a follow mode that sticks to the tail and pauses when you scroll up (Grafana/Loki convention), ANSI SGR colors parsed into safe spans mapped onto theme tokens, and severity tinting from explicit levels or auto-detected ERROR/WARN tokens.',
        inputs: [
          {
            name: 'lines',
            type: '(string | StrctLogLine)[]',
            default: '[]',
            description: 'Log lines \u2014 plain strings or `{ text, level }`.',
          },
          {
            name: 'follow',
            type: 'boolean',
            default: 'true',
            description: 'Stick to the tail (two-way; pauses on scroll-up, resumes at bottom).',
          },
          {
            name: 'wrapMode',
            type: 'boolean',
            default: 'false',
            description: 'Soft-wrap long lines (two-way; also a toolbar toggle).',
          },
          { name: 'height', type: 'number', default: '320', description: 'Viewport height (px).' },
          {
            name: 'autoLevel',
            type: 'boolean',
            default: 'true',
            description: 'Detect ERROR/WARN/INFO/DEBUG tokens on plain strings.',
          },
          {
            name: 'title / followLabel / wrapLabel / linesLabel / emptyLabel',
            type: 'string',
            description: 'Localizable strings.',
          },
        ],
        do: [
          'Append immutably (update the array reference) so OnPush sees new lines.',
          'Use { text, level } objects when your backend already knows severity.',
        ],
        dont: ['Do not pipe megabyte blobs through as one line \u2014 split on newlines first.'],
        a11y: [
          'role="log" region, keyboard-focusable scroll area, aria-pressed toolbar toggles; ANSI colors ride on theme tokens so contrast follows the palette.',
        ],
      },
      {
        id: 'diff',
        title: 'Diff',
        selector: 'strct-diff',
        importNames: ['StrctDiff', 'StrctDiffRow', 'strctComputeDiff'],
        summary: 'Config / YAML line diff \u2014 unified or split.',
        lead: 'Change-approval screens without a hand-rolled diff: an LCS line diff rendered unified or side-by-side, +/\u2212 symbol marking (never color alone), add/del counts, collapsible unchanged runs and a copy-new-version button. `strctComputeDiff()` is exported for programmatic use \u2014 change counts, "anything changed?" gating.',
        inputs: [
          { name: 'before / after', type: 'string', description: 'The two texts. Required.' },
          {
            name: 'mode',
            type: `'unified' | 'split'`,
            default: `'unified'`,
            description: 'Render style.',
          },
          {
            name: 'context',
            type: 'number',
            default: '3',
            description: 'Context lines kept around changes; 0 disables collapsing.',
          },
          {
            name: 'title / language / beforeLabel / afterLabel / unchangedLabel / copyAfterLabel',
            type: 'string',
            description: 'Header bits + localizable strings.',
          },
          {
            name: 'copyable',
            type: 'boolean',
            default: 'true',
            description: 'Copy button for the new version.',
          },
          {
            name: 'maxHeight',
            type: 'number | null',
            default: 'null',
            description: 'Scroll the body past this height (px).',
          },
        ],
        do: [
          'Show it in the confirm step of config edits \u2014 the diff is the review.',
          'Use strctComputeDiff() to disable "Save" when nothing changed.',
        ],
        dont: ['Do not diff binary or minified one-line blobs \u2014 line diffs need lines.'],
        a11y: [
          'Adds/removals carry +/\u2212 signs, not just tint; the body is a labeled, focusable region; fold rows are real buttons.',
        ],
      },
      {
        id: 'units',
        title: 'Units',
        selector: 'strctBytes \u00b7 strctRate \u00b7 strctDuration \u00b7 strctSi',
        importNames: ['StrctBytesPipe', 'StrctRatePipe', 'StrctDurationPipe', 'StrctSiPipe'],
        utility: true,
        summary: 'Byte / rate / duration / SI formatting \u2014 pipes + functions.',
        lead: 'The units infrastructure consoles speak, as pure functions (`strctFormatBytes`, `strctFormatRate`, `strctFormatDuration`, `strctFormatSi`) plus template pipes. Bytes default to binary (KiB \u2014 what memory and storage actually mean) with decimal on request; rates step in bit/s; durations render the two most significant units ("2h 14m"); SI handles counts ("12.4k IOPS").',
        inputs: [
          {
            name: 'strctBytes : binary? : digits?',
            type: 'number \u2192 string',
            description:
              '`68719476736 | strctBytes` \u2192 "64 GiB"; `| strctBytes: false` \u2192 decimal kB/MB.',
          },
          {
            name: 'strctRate : digits?',
            type: 'number \u2192 string',
            description: 'Bits per second: `2400000000 | strctRate` \u2192 "2.4 Gbit/s".',
          },
          {
            name: 'strctDuration : maxUnits?',
            type: 'number \u2192 string',
            description: 'Milliseconds: `8040000 | strctDuration` \u2192 "2h 14m".',
          },
          {
            name: 'strctSi : unit? : digits?',
            type: 'number \u2192 string',
            description: `\`12400 | strctSi : 'IOPS'\` \u2192 "12.4k IOPS".`,
          },
        ],
        do: ['Use one formatter everywhere \u2014 mixed GiB/GB in one console erodes trust.'],
        dont: ['Do not format bytes as decimal unless the vendor spec sheet does.'],
        a11y: ['Non-finite values render as an em dash, never "NaN".'],
      },
    ],
  },
  {
    id: 'charts',
    label: 'Charts',
    icon: 'gauge',
    loadExamples: () => import('../pages/charts.page').then((m) => m.ChartsPage),
    components: [
      {
        id: 'sparkline',
        title: 'Sparkline',
        selector: 'strct-sparkline',
        importNames: ['StrctSparkline'],
        summary: 'Tiny inline trend line.',
        lead: 'A tiny inline trend line for at-a-glance metrics. `null` / `NaN` marks a data gap — the line breaks instead of drawing through it, so a metric that stopped reporting never reads as a flat line, and the same series reads the same here as in `strct-chart`. Dependency-free SVG.',
        inputs: [
          {
            name: 'data',
            type: '(number | null)[]',
            description:
              'Series values. Required. `null` / `NaN` marks a gap: the line breaks there. A reading with a gap on both sides is drawn as a dot.',
          },
          { name: 'status', type: CHART_STATUS, default: `'accent'`, description: 'Line color.' },
          {
            name: 'area',
            type: 'boolean',
            default: 'false',
            description: 'Fill the area under the line.',
          },
          { name: 'width', type: 'number', default: '100', description: 'SVG width in pixels.' },
          { name: 'height', type: 'number', default: '30', description: 'SVG height in pixels.' },
        ],
        do: ['Use inline beside a metric to show its recent trend.'],
        dont: ['Do not add axes or legends — sparklines are context, not analysis.'],
      },
      {
        id: 'line',
        measured: [
          {
            gate: 'data-face',
            claim: 'An exported label carries the face the screen draws it in',
            value: 'y ticks and x labels, as shipped and with --font-data switched',
            since: '8.6.0',
          },
          {
            gate: 'chart-axis-units',
            claim: 'A y-axis label that carries a unit is one line, on its gridline',
            value: '27 checks at 2 widths; the gutter is read off the widest label',
            since: '8.3.0',
          },
          {
            gate: 'chart-bands',
            claim: 'A category label is centred on its own band, within 1px',
            value: '9 checks at 2 widths',
            since: '7.6.1',
          },
        ],
        title: 'Line & area',
        selector: 'strct-chart',
        importNames: ['StrctChart', 'StrctChartSeries', 'StrctChartThreshold'],
        summary: 'Smooth line / area chart — multi-series, live, thresholds.',
        lead: 'A time chart driven by a plain number array (`data`) or several `series`. Lines are smooth by default (monotone cubic — curves that never overshoot); set `curve` to `linear` or `step`. Toggle the gradient fill with `area`, turn on `live` for streaming metrics, add a `legend`, persistent `yAxis` scale labels, `thresholds` (reference lines), a `min` floor and `xTicks` thinning. Empty data shows a built-in `emptyText`. Dependency-free SVG, token-coloured, reduced-motion safe.',
        inputs: [
          {
            name: 'data',
            type: '(number | null)[]',
            description:
              'Single-series values (or use `series`). `null` / `NaN` marks a data gap: the line breaks — an outage never reads as a flat line.',
          },
          {
            name: 'series',
            type: 'StrctChartSeries[] | null',
            default: 'null',
            description:
              'Multiple lines: `{ data; label?; color?; status?; area?; curve?; dash?; lower?; upper? }[]`. `color` accepts a semantic status or a categorical slot `"chart-1".."chart-8"` — theme tokens with a fixed, colorblind-validated order per palette (slot 1 tracks the accent hue); use slots for N distinct entities and keep statuses for health. `lower`+`upper` fill a min–max band behind the line (downsampled spikes stay visible; tooltip shows `avg (min–max)`). Takes precedence over `data`; pairs with `legend`.',
          },
          {
            name: 'curve',
            type: `'smooth' | 'linear' | 'step'`,
            default: `'smooth'`,
            description: 'Line interpolation. Smooth uses non-overshooting monotone cubic.',
          },
          {
            name: 'area',
            type: 'boolean',
            default: 'false',
            description: 'Fill under the line with a soft vertical gradient.',
          },
          {
            name: 'glow',
            type: 'boolean',
            default: 'false',
            description: 'Soft ambient glow on the line and the leading-edge dot.',
          },
          {
            name: 'live',
            type: 'boolean',
            default: 'false',
            description:
              'Streaming mode: the window scrolls left as new points arrive, with a pulsing leading-edge dot.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true',
            description: 'Hover crosshair + value tooltip.',
          },
          {
            name: 'strokeWidth',
            type: 'number',
            default: '2',
            description: 'Line thickness in pixels.',
          },
          {
            name: 'interval',
            type: 'number',
            default: '1000',
            description: 'Expected ms between updates in live mode (drives the scroll duration).',
          },
          {
            name: 'type',
            type: `'line' | 'area' | 'bar'`,
            default: `'line'`,
            description:
              'Chart style (`area` is shorthand for line + area; `bar` switches to bars).',
          },
          {
            name: 'grid / dots',
            type: 'boolean',
            default: 'true / false',
            description: 'Show the gridlines / a dot per data point.',
          },
          { name: 'labels', type: 'string[]', default: '[]', description: 'X-axis labels.' },
          { name: 'status', type: CHART_STATUS, default: `'accent'`, description: 'Series color.' },
          {
            name: 'height',
            type: 'number',
            default: '160',
            description: 'Chart height in pixels.',
          },
          {
            name: 'min / max',
            type: 'number | null',
            default: 'null',
            description: 'Fixed Y floor / ceiling; null auto-scales (floor defaults to 0).',
          },
          {
            name: 'legend',
            type: 'boolean',
            default: 'false',
            description: 'Show a swatch + label per labeled series.',
          },
          {
            name: 'yAxis / yTicks / axisFormat',
            type: 'boolean / number / ((v)=>string)|null',
            default: 'false / 3 / null',
            description:
              'Persistent y-axis scale labels aligned to the gridlines; `axisFormat` falls back to `valueFormat`. The left gutter is measured from the widest label the axis actually prints, so a label that carries a unit (`"80.0 GB"`) stays on one line and the plot starts clear of it; the gutter never goes below the 42px it was, and never past a third of the chart.',
          },
          {
            name: 'thresholds',
            type: 'StrctChartThreshold[]',
            default: '[]',
            description: '`{ value; label?; status?; dashed? }[]` — horizontal reference lines.',
          },
          {
            name: 'xTicks / xFormat',
            type: 'number|null / ((label,i)=>string)|null',
            default: 'null / null',
            description: 'Subsample x labels to ~xTicks and/or reformat them.',
          },
          {
            name: 'valueFormat',
            type: '((v: number) => string) | null',
            default: 'null',
            description: 'Formats tooltip / y-axis-flag values (units, precision).',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No data'`,
            description: 'Centered message shown when data / series is empty.',
          },
          {
            name: 'annotations',
            type: 'StrctChartAnnotation[]',
            default: '[]',
            description:
              '`{ index; label?; status?; dashed? }[]` — vertical event markers ("alarm raised", "deploy") anchored to a data index; the label joins the tooltip at that index.',
          },
          {
            name: 'activeIndex',
            type: 'number | null',
            default: 'null',
            description:
              'Drive the crosshair externally — mirror a sibling chart’s `(hoverIndex)` into it for a vCenter-style synced multi-chart dashboard. A local pointer wins while over this chart.',
          },
          {
            name: 'brush / zoom',
            type: 'boolean',
            default: 'false',
            description:
              'Drag-select a range. `brush` emits it through `(brushChange)`; `zoom` also zooms the chart into the selection (double-click, Escape or the ⟲ chip zooms back out).',
          },
          {
            name: 'stacked',
            type: 'boolean',
            default: 'false',
            description:
              'Stack multi-series values cumulatively with solid layer bands; tooltips keep the original per-series values. Nulls break the stack at that slot.',
          },
          {
            name: 'times',
            type: '(number | Date)[] | null',
            default: 'null',
            description:
              'Per-point timestamps: x positions map to real time, so uneven sampling renders honestly instead of equally spaced. Hover snaps to the nearest point by pixel distance.',
          },
          {
            name: 'scale',
            type: `'linear' | 'log'`,
            default: `'linear'`,
            description:
              'Y-axis scale. `log` spaces decades equally (decade ticks on the y-axis); values must be positive — non-positives clamp to the floor.',
          },
          {
            name: 'gapText / resetLabel',
            type: 'string',
            default: `'no data' / 'Reset zoom'`,
            description: 'Localizable strings for the gap tooltip and the reset-zoom chip.',
          },
        ],
        outputs: [
          {
            name: 'hoverIndex',
            type: 'number | null',
            description:
              'The hovered point index (null on leave) — wire it into a sibling chart’s `activeIndex` for synced crosshairs.',
          },
          {
            name: 'brushChange',
            type: '[number, number] | null',
            description:
              'The brushed [startIndex, endIndex] (inclusive), or null when the selection / zoom is cleared — re-query that range at finer resolution.',
          },
        ],
        methods: [
          {
            name: 'toSVG()',
            type: '() => string',
            description:
              'The rendered chart as a standalone SVG string — theme colors resolved, background and axis text baked in, each label in the face the screen draws it in.',
          },
          {
            name: 'toPNG(scale?)',
            type: '(scale = 2) => Promise<string>',
            description:
              'The chart as a PNG data URL at the given scale — drop a perf chart straight into a ticket.',
          },
        ],
        do: [
          'Use for continuous time-series data; keep `curve="smooth"` for trends.',
          'Pass `series` + `legend` to compare two signals (in/out, read/write).',
          'Add `yAxis` + `thresholds` so operators can read levels at a glance.',
          'For live metrics, push a fixed-length sliding window and set `live` + `interval`.',
          'Represent missing samples as `null` — never fill an outage with fake values.',
        ],
        dont: ['Do not use a line chart for unordered categories — use bars.'],
        a11y: [
          'Honours prefers-reduced-motion: the scroll, pulse and draw-on animations are disabled.',
          'Keyboard: arrows walk the crosshair; Escape unwinds brush → zoom → crosshair.',
        ],
      },
      {
        id: 'bar',
        title: 'Bar',
        selector: 'strct-chart[type="bar"]',
        importNames: ['StrctChart'],
        summary: 'Bar chart for categorical data.',
        lead: 'The same `strct-chart` with `type="bar"`, for categorical comparisons.',
        inputs: [
          { name: 'data', type: 'number[]', description: 'Bar values. Required.' },
          {
            name: 'type',
            type: `'line' | 'area' | 'bar'`,
            default: `'line'`,
            description: 'Set to "bar".',
          },
          { name: 'labels', type: 'string[]', default: '[]', description: 'Category labels.' },
          { name: 'status', type: CHART_STATUS, default: `'accent'`, description: 'Bar color.' },
          {
            name: 'height',
            type: 'number',
            default: '160',
            description: 'Chart height in pixels.',
          },
          {
            name: 'max',
            type: 'number | null',
            default: 'null',
            description: 'Fixed Y maximum; null auto-scales.',
          },
        ],
        do: ['Use for comparing discrete categories.'],
        dont: ['Do not use bars for continuous time data — use a line.'],
      },
      {
        id: 'legend',
        title: 'Legend',
        selector: 'strct-legend',
        importNames: ['StrctLegend', 'StrctLegendItem'],
        summary: 'A chart key: swatch · label · value rows.',
        lead: 'A chart\u2019s key is a component. The same swatch · label · value rows serve a line chart\u2019s series picker, a diagram\u2019s edge styles and a donut\u2019s categories — instead of 9px squares with inline backgrounds written per screen. A category with nothing in it stays in the key, muted, because "0 failed" is information.',
        inputs: [
          {
            name: 'items[].description',
            type: 'string',
            description:
              'What a row *is*, for any row — "vm.cpu.wait — CPU ready (written by the agent)". `reason` stays the why-not of a row that cannot be picked.',
          },
          {
            name: 'appearance',
            type: `'legend' | 'picker'`,
            default: `'legend'`,
            description:
              '`legend` is the key of what is drawn: an off row is struck through, because it is a hidden series. `picker` is a catalogue — the counters a host *could* show — where an off row is simply not picked, so it stays plain and the picked ones carry a check.',
          },
          {
            name: 'items[].disabled / items[].reason',
            type: 'boolean / string',
            description:
              'A row that cannot be switched at all — a counter this host does not collect. `reason` says why, as the row’s `title` and its `aria-description`; an item that cannot be picked must say why.',
          },
          {
            name: 'items',
            type: 'StrctLegendItem[]',
            description:
              '`{ label; value?; status?; color?; shape?: "square" | "dot" | "line" | "dash"; muted?; off? }[]`. `color` (a palette entry such as `var(--chart-2)`) wins over `status`; `muted` is the quiet row of an empty category; `off` marks a switched-off series when `interactive`.',
          },
          {
            name: 'orientation',
            type: `'horizontal' | 'vertical'`,
            default: `'horizontal'`,
            description: 'Vertical stacks the rows and aligns their values to the end.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description:
              'Each row becomes a toggle button carrying `aria-pressed`, for picking which series a chart draws.',
          },
        ],
        outputs: [
          {
            name: 'itemToggle',
            type: 'string',
            description: 'The label of the row that was toggled.',
          },
        ],
        do: [
          'Use one legend component for series pickers, edge styles and donut categories.',
          'Keep a zero category in the key, muted.',
        ],
        dont: ['Do not draw swatches with inline background colours per screen.'],
        a11y: [
          'The rows are a list; with `interactive` each is a toggle button with aria-pressed, so "off" is announced rather than only dimmed.',
        ],
      },
      {
        id: 'donut',
        title: 'Donut',
        selector: 'strct-donut',
        importNames: ['StrctDonut', 'StrctDonutSegment'],
        summary: 'Interactive proportional ring chart.',
        lead: 'A donut chart for parts of a whole, with rounded, gapped slices and a sweep-in animation. Hover a slice (or its legend row) to highlight it — the others dim and the center reads out that slice’s value + share. Segments are `{ value; label; color? }`. A slice with no `color` is drawn from the default palette, which runs no-verdict first and then success, warning, critical — so a ring nobody has coloured never claims its largest slice is good news.',
        inputs: [
          {
            name: 'segments',
            type: 'StrctDonutSegment[]',
            description: '`{ value; label?; color? }[]`. Required.',
          },
          { name: 'size', type: 'number', default: '120', description: 'Diameter in pixels.' },
          { name: 'thickness', type: 'number', default: '14', description: 'Ring stroke width.' },
          {
            name: 'centerValue',
            type: 'string | number',
            default: `''`,
            description: 'Big value in the middle (when no slice is hovered).',
          },
          {
            name: 'centerLabel',
            type: 'string',
            default: `''`,
            description: 'Caption under the center value.',
          },
          {
            name: 'legend',
            type: 'boolean',
            default: 'false',
            description:
              'Show a legend (color · label · value · %) beside the ring; rows hover-link to slices.',
          },
          {
            name: 'gap',
            type: 'number',
            default: '3',
            description: 'Gap between slices, in degrees (only with 2+ slices).',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true',
            description: 'Hover highlight + center readout.',
          },
          {
            name: 'legendPosition',
            type: `'side' | 'below'`,
            default: `'side'`,
            description:
              'Where the legend sits — under the ring for a card narrower than ring + key.',
          },
          {
            name: 'keepEmpty',
            type: 'boolean',
            default: 'true',
            description:
              'A zero-value category keeps its legend row, muted — "0 failed" is information. Set false to drop those rows.',
          },
        ],
        do: [
          'Use for a small number of segments (2–5).',
          'Turn on legend when slice labels and exact values matter.',
        ],
        dont: ['Do not use a donut for many slivers — a bar chart reads better.'],
        a11y: ['The sweep-in animation honours prefers-reduced-motion.'],
      },
      {
        id: 'gauge',
        title: 'Gauge',
        selector: 'strct-gauge',
        importNames: ['StrctGauge'],
        summary: 'Single-value radial gauge.',
        lead: 'A radial gauge for a single bounded value (0–100), with a semantic arc color.',
        inputs: [
          { name: 'value', type: 'number', default: '0', description: 'Value 0–100.' },
          {
            name: 'status',
            type: CHART_STATUS,
            default: 'null',
            description:
              'Arc colour. Left unset the gauge states no verdict: neutral on its own, ' +
              'and success when thresholds are given and the value is under them.',
          },
          {
            name: 'thresholds',
            type: '{ warning?: number; critical?: number } | null',
            default: 'null',
            description:
              'When set, the gauge derives its status from the value: ≥ critical → critical, ≥ warning → warning, else the healthy base (success).',
          },
          { name: 'label', type: 'string', default: `''`, description: 'Caption under the value.' },
          { name: 'size', type: 'number', default: '120', description: 'Diameter in pixels.' },
          { name: 'thickness', type: 'number', default: '12', description: 'Arc stroke width.' },
        ],
        do: [
          'Pass thresholds to flag warning / critical levels without computing status yourself.',
        ],
        dont: ['Do not use a gauge for multi-series data.'],
      },
      {
        id: 'metric-tile',
        title: 'Metric tile',
        selector: 'strct-metric-tile',
        importNames: ['StrctMetricTile'],
        summary: 'Dense KPI tile with sparkline.',
        lead: 'A compact dashboard tile — a label, a large value (+ unit), an optional change indicator and an inline sparkline. Built for at-a-glance metrics.',
        inputs: [
          {
            name: 'pressed',
            type: 'boolean | null',
            default: 'null',
            description:
              'The tile is a filter: `true` draws it on and says `aria-pressed`, `false` draws it off and still says so. `null` is a tile that is not a toggle, which must not claim a pressed state.',
          },
          {
            name: 'size',
            type: `'md' | 'sm'`,
            default: `'md'`,
            description:
              '`sm` is the verdict-band counter: six beside a one-line verdict at 1440px, where the dashboard size fits three.',
          },
          {
            name: 'navigate',
            type: `'browser' | 'app'`,
            default: `'browser'`,
            description:
              'What a plain click on an `href` tile does. `app` belongs to a single-page app: the click is prevented and `(activated)` fires, so the router navigates and the page is not reloaded — while a middle click or a modified one still opens the link the way the browser would, because the tile is a real link.',
          },
          { name: 'label', type: 'string', description: 'Caption above the value. Required.' },
          {
            name: 'value',
            type: 'string | number',
            description: 'The headline value. Required.',
          },
          {
            name: 'unit',
            type: 'string',
            default: `''`,
            description: 'Unit after the value (%, GB…).',
          },
          { name: 'icon', type: 'string', default: `''`, description: 'Optional leading icon.' },
          {
            name: 'status',
            type: `'neutral' | 'accent' | 'success' | 'warning' | 'critical'`,
            default: `'neutral'`,
            description: 'Tints the value.',
          },
          {
            name: 'delta',
            type: 'number | null',
            default: 'null',
            description: 'Change indicator; the sign drives the arrow + colour.',
          },
          {
            name: 'deltaSuffix',
            type: 'string',
            default: `'%'`,
            description: 'Suffix for the delta number.',
          },
          {
            name: 'invertDelta',
            type: 'boolean',
            default: 'false',
            description: 'Treat a positive delta as bad (error rate, latency).',
          },
          {
            name: 'caption',
            type: 'string',
            default: `''`,
            description: 'Sub-text under the value.',
          },
          {
            name: 'data',
            type: 'number[]',
            default: '[]',
            description: 'Sparkline series; empty hides the chart.',
          },
          {
            name: 'captionStatus',
            type: STATUS_VALUES,
            default: 'null',
            description:
              'Tints the caption instead of the value — "2 down" is the warning, and the 14 nodes above it are not.',
          },
          {
            name: 'href',
            type: 'string | null',
            default: 'null',
            description:
              'Renders the tile as a link: the hit area covers the whole tile (border included), the focus ring is the tile\u2019s own, and its name is "<label>: <value>". No anchor wrapped around the tile by hand.',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description:
              'The same, as a button: the whole tile is the target and emits `(activated)`.',
          },
          {
            name: '[strctMetricMeter]',
            type: 'slot',
            description:
              'Projected under the value and above the caption — a `strct-progress`, for a number shown over its bar.',
          },
        ],
        do: [
          'Pair a value with its trend so direction is obvious at a glance.',
          'Use `invertDelta` for metrics where up is bad.',
        ],
        dont: ['Do not crowd a tile with more than one metric.'],
      },
      {
        id: 'flow',
        measured: [
          {
            gate: 'flow-topology',
            claim: 'Columns, edges, and a node that can be walked to',
            value: '30 checks',
            since: '7.11.0',
          },
        ],
        title: 'Flow',
        selector: 'strct-flow',
        importNames: ['StrctFlow', 'StrctFlowNode', 'StrctFlowEdge', 'StrctFlowColumn'],
        summary: 'Animated relationship between endpoints — and a topology.',
        lead: 'Shows a connection between two (or N) endpoints with an optional animated "flow" — moving packets travelling along the connector — for live data movement such as replication, sync or a pipeline. When `live` is off (or the user prefers reduced motion) the connector is a static gradient with a direction arrow. Dependency-free.',
        inputs: [
          {
            name: 'columns',
            type: '(string | { heading, emptyText })[] | null',
            default: 'null',
            description:
              'Column headings, in order. A column given as `{ heading, emptyText }` is drawn even when no node lands in it — "Lands on: no other member" is the answer, and an absent column cannot say it.',
          },
          {
            name: 'nodes[].emphasis',
            type: `'border' | 'surface'`,
            default: `'border'`,
            description:
              'How far a node’s `status` reaches: the outline, or the whole box — for a node that *is* the finding, like a blast radius’s "Nowhere".',
          },
          {
            name: 'nodes',
            type: 'StrctFlowNode[]',
            default: '[]',
            description: 'Ordered endpoints: { id; label; sublabel?; role?; status? }.',
          },
          {
            name: 'live',
            type: 'boolean',
            default: 'false',
            description: 'Animate packets travelling along the connector.',
          },
          {
            name: 'direction',
            type: `'forward' | 'reverse' | 'both'`,
            default: `'forward'`,
            description: 'Direction of travel; drives the arrow(s) and packets.',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'accent'`,
            description: 'Connector + packet color.',
          },
          {
            name: 'orientation',
            type: `'horizontal' | 'vertical'`,
            default: `'horizontal'`,
            description: 'Layout axis.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description: 'Caption under the connector (e.g. "live replication", "0 lag").',
          },
          {
            name: 'layout',
            type: `'chain' | 'fan-out' | 'tree'`,
            default: `'chain'`,
            description:
              'Infrastructure diagrams fan out. `fan-out` places the nodes in columns (their own `column`, or their order) and draws the `edges` between them as orthogonal connectors, measured from the boxes\u2019 real positions; `tree` derives those columns from each node\u2019s depth in the edge list. `chain` is the straight A → B connector, unchanged.',
          },
          {
            name: 'navigable',
            type: 'boolean',
            default: 'false',
            description:
              'Makes the diagram one tab stop with the arrow keys inside it: ← / → follow the edges (and fall back to the next column where a node has none), ↑ / ↓ move within a column, Home / End jump to its ends, and Enter / Space — or a click — emits `(nodeActivate)`. Off by default, so a decorative pipeline keeps no tab stop at all. Each node keeps its structural description, so a screen reader is given the graph rather than the picture.',
          },
          {
            name: 'edges',
            type: 'StrctFlowEdge[] | null',
            default: 'null',
            description:
              '`{ from; to; status?; style?: "solid" | "dashed"; animated?; label? }[]`. An animated edge\u2019s dash holds still under `prefers-reduced-motion`. `label` is a word on the line itself — "LACP · 2 × 10 GbE", "down 2 d" — drawn in the clear strip the edge turns in, never over a box, bounded by that strip with an ellipsis, and repeated in the source node\u2019s description so it is heard as well as seen. Only the strip that carries a word is widened, by a margin on the column after it, and only until a column would fall under 112px.',
          },
          {
            name: 'selected',
            type: 'string | null (model)',
            default: 'null',
            description:
              'The picked node\u2019s id, two-way bound. With `navigable`, activating a node sets it and activating the same node again clears it, so the diagram can always be read whole from inside the picture.',
          },
          {
            name: 'isolate',
            type: 'boolean',
            default: 'true',
            description:
              'While a node is picked, the edges it is not on recede to 0.22 and the picked path is drawn a pixel heavier. It acts on the drawing only: no label and no box is ever dimmed, because text taken out of contrast is not de-emphasised, it is unreadable.',
          },
          {
            name: 'columns',
            type: 'string[] | null',
            default: 'null',
            description: 'Column headings, in order — each column is a labelled group.',
          },
          {
            name: 'nodes[].column / data',
            type: 'number · unknown',
            description:
              'Which column a node sits in, and whatever its template needs — chips, a bar, a count.',
          },
          {
            name: '[strctFlowNode]',
            type: 'ng-template',
            description:
              'A node\u2019s own content (`let-node`), for the lines a one-line terminal cannot carry.',
          },
        ],
        outputs: [
          {
            name: 'nodeActivate',
            type: 'StrctFlowNode',
            description:
              'With `navigable`, the node a click or Enter / Space acted on — the topology equivalent of a row activation.',
          },
        ],
        do: [
          'Use it for replication / sync / pipeline relationships between two or more nodes.',
          'Set `live` only while data is actually moving.',
        ],
        dont: ['Do not animate a static relationship — leave `live` off so the connector rests.'],
        a11y: [
          'In fan-out / tree the diagram is described structurally: each column is a group with its heading, each node lists where it leads ("→ hv-02, hv-03"), and the SVG edges are aria-hidden. Below 480px the columns stack and the connectors become a leading rail.',
          'Renders role="img" with an aria-label summarizing the flow; honours prefers-reduced-motion (packets drop to a static gradient).',
        ],
      },
      {
        id: 'wiring',
        measured: [
          {
            gate: 'wiring-panel',
            claim: 'Eight hosts over two switches fit 1200px with every name and number whole',
            value: 'no scroll, no two devices or labels overlapping, 11px and up',
            since: '8.9.0',
          },
          {
            gate: 'wiring-panel',
            claim: 'Four lines and five marks are told apart without colour',
            value: 'read off the luminance of the pixels, each pair compared',
            since: '8.9.0',
          },
          {
            gate: 'wiring-panel',
            claim: 'Picking a device redraws nothing',
            value: '0 changes to the map, 16 cables strong and 15 at 0.1',
            since: '8.9.0',
          },
          {
            gate: 'wiring-compact',
            claim: '32 closed hosts fit a 900px map without a head overlapping another',
            value: '857px, one head every 26px, 64 lines for 128 cables',
            since: '8.7.0',
          },
          {
            gate: 'wiring-compact',
            claim: 'Enter opens a device and focus stays on it',
            value: 'real key events, read off document.activeElement',
            since: '8.7.0',
          },
          {
            gate: 'wiring-detail',
            claim: 'The card lands off the cable it describes',
            value: '0 of 41 sampled cable points under it',
            since: '7.17.0',
          },
          {
            gate: 'wiring-detail',
            claim: 'Every row of the card is text the port is described by',
            value: '213 characters Chrome reads without a pointer',
            since: '7.17.0',
          },
          {
            gate: 'wiring-map',
            claim: 'The map’s geometry',
            value: '53 checks',
            since: '7.12.0',
          },
        ],
        title: 'Wiring map',
        selector: 'strct-wiring',
        importNames: [
          'StrctWiring',
          'StrctWiringNode',
          'StrctWiringPort',
          'StrctWiringLink',
          'StrctWiringPortEvent',
          'StrctWiringDetail',
          'StrctWiringDetailRow',
          'StrctWiringSlot',
          'StrctWiringLine',
          'StrctWiringMark',
        ],
        summary: 'Port-level link map — the cable, not the box.',
        lead: 'A port-level wiring map: columns of devices, each device\u2019s ports in order, and one curve per cable drawn **between the two ports** rather than between the two boxes. It answers the question a fabric review starts from \u2014 node port \u2192 switch port as LLDP heard them, initiator \u2192 target, patch panel A \u2192 B, vNIC \u2192 pNIC \u2014 and the second question too, which is whether the two ends agree: a link carries a tone and a label that sits on the line itself. The cable leaves the device\u2019s edge at the port\u2019s own centre line and arrives at the other port\u2019s, horizontally at both ends. Dependency-free; the geometry is measured from the rendered rows, never guessed.',
        inputs: [
          {
            name: 'nodes',
            type: 'StrctWiringNode[]',
            default: '[]',
            description:
              'The devices: `{ id; label; sublabel?; column?; icon?; ports: StrctWiringPort[] }`. A port is `{ id; label; meta?; status?; unlinked?; detail? }` \u2014 the reading beside it ("25G \u00b7 RDMA", "not heard"), the tone of its dot, and what it says when no drawn link lands on it (overriding `unlinkedText`).',
          },
          {
            name: 'nodes[].detail / nodes[].ports[].detail',
            type: 'StrctWiringDetail',
            description:
              'The card behind a port or a device head: `{ title?; rows: { label; value; mono? }[]; note? }`. A port says its name and one reading; what an operator asks next \u2014 the adapter\u2019s model, its MAC, its driver, the switch port heard on it \u2014 is a card, and squeezing it into `meta` makes every port two lines of noise. It opens after the pointer rests on the port for 300ms, and at once on keyboard focus; the pointer can travel into it, Escape dismisses it, and it stays while hovered or focused (WCAG 1.4.13). It is placed on the side the port\u2019s cables do not leave by when there is room there, and inside the viewport either way. Every row is also always-present text that the port\u2019s `aria-describedby` points at, so a screen reader hears it on focus \u2014 and the stacked layout, where there is no hover, writes it under the port. Clicks are untouched: `portActivate` still means what it meant.',
          },
          {
            name: 'links',
            type: 'StrctWiringLink[]',
            default: '[]',
            description:
              '`{ id; from; to; status?; style?: "solid" | "dashed"; label? }[]`, where `from` / `to` are **port** ids. `label` is drawn as a pill on the line itself. A link naming a port that does not exist is left undrawn rather than drawn to nowhere.',
          },
          {
            name: 'nodes[].collapsed / nodes[].status',
            type: 'boolean / StrctStatus',
            description:
              'Draws the device as its head only: icon, name and a dot, one line tall, with none of its ports. The dot is `status`, or the worst tone among the ports. Its cables land on the head, and all the cables between the same two ends are one line in the worst tone of the group, counting a closed port in `warning` or `critical` whose own dot is not there to say it. A folded line keeps a label only when every cable in it has the same one. Setting `collapsed` on any device, to `true` or `false`, makes every head of a `navigable` map a stop for the arrow keys and something to activate.',
          },
          {
            name: 'links[].muted',
            type: 'boolean',
            default: 'false',
            description:
              'Draws the cable faint: thinner, at low opacity, still in its tone, without its label and under the ones being read. For every cable that does not touch the device being asked about. What its ports say to a screen reader does not change.',
          },
          {
            name: 'orientation',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description:
              'Which way the cables run. `vertical` draws a patch panel: the devices of column 0 stand side by side in the top row and those of column 1 in the row under it, with their ports along the edge that faces the run, and a cable leaves and arrives straight up and down. \u2190 and \u2192 then walk a row, and \u2191 and \u2193 follow the cable. The run is 330px, or `--strct-wiring-gap`. More ports than the width holds scroll sideways, and below 560px the map is the same list a horizontal one becomes.',
          },
          {
            name: 'tone',
            type: "'status' | 'none'",
            default: "'status'",
            description:
              '`none` draws every cable, port and label in the text colour whatever its `status` is, for a map whose lines and marks say the state. The status is still read out.',
          },
          {
            name: 'picked',
            type: 'string | null',
            description:
              'The picked device\u2019s id, two-way: the cables that touch it are drawn strong, the others recede, and its frame is drawn strong. Binding it, to `null` or to an id, makes every device head in a `navigable` map something to activate; activating one picks it and activating it again clears it. With `isolate` off the device is marked and nothing recedes. Nothing is measured or drawn again.',
          },
          {
            name: 'nodes[].ports[].group',
            type: 'string',
            description:
              'The part of the device a port is on, "NIC1". The ports that share a group are drawn in one labelled box, in their own order, where the first of them stands.',
          },
          {
            name: 'nodes[].ports[].mark / markLabel',
            type: "'alert' | 'unknown' | 'clock' | 'ring' | 'hollow' / string",
            description:
              'A state said by a shape: !, ?, a clock or a ring beside the port, or the port drawn as an outline (`unknown` draws that too). `markLabel` is what it means: its hover text, and read out with the port.',
          },
          {
            name: 'nodes[].faceplate',
            type: '{ slots: StrctWiringSlot[] }',
            description:
              'Every socket the device has, in order: `{ id?; label?; gapBefore? }`. One whose `id` is a port of the device is filled and takes its cables; the others are drawn empty and are no stops for the keyboard. `gapBefore` starts a new block. Labels are drawn where they fit, every n-th or a block\u2019s two ends, and the rest show on hover and on focus. A port that no slot names is drawn after them. Leave it out for a model you do not know: only the ports are drawn.',
          },
          {
            name: 'links[].line',
            type: "'solid' | 'dashed' | 'dotted' | 'thin-dashed'",
            default: "'solid'",
            description:
              'How the cable is drawn when its line says its state. Wins over `style`, which keeps working. It is not read out, so put the same state in the port\u2019s `markLabel` or the link\u2019s `label`.',
          },
          {
            name: 'nodes[].column',
            type: 'number',
            description:
              'Which column a device sits in. When no device declares one, the columns are derived from the links \u2014 a device is placed one past the furthest device that links into it \u2014 so hosts \u2192 leaf \u2192 spine falls out of the cabling. A device in a middle column anchors its downlinks on one edge and its uplinks on the other.',
          },
          {
            name: 'columns',
            type: 'string[] | null',
            default: 'null',
            description: 'Column headings, in order \u2014 each column is a labelled group.',
          },
          {
            name: 'navigable',
            type: 'boolean',
            default: 'false',
            description:
              'Makes the map one tab stop with the arrow keys inside it, the ports buttons, and the cables clickable. \u2191 / \u2193 walk a column\u2019s ports, \u2192 and \u2190 **follow the cable** to the port at its far end (falling through to the next column where a port has none), Home / End jump to the column\u2019s ends, and Enter / Space selects the link the port is on. Off by default, so a read-only diagram keeps no tab stop at all.',
          },
          {
            name: 'selected',
            type: 'string | null',
            default: 'null',
            description:
              'The selected link\u2019s id \u2014 two-way. A click on the cable, or Enter / Space on either of its ports, sets it.',
          },
          {
            name: 'isolate',
            type: 'boolean',
            default: 'true',
            description:
              'While a link is selected, everything that is not on it recedes \u2014 a wiring map is read one cable at a time, and eight cables at full strength is the reason the selected one is hard to find. Pass `false` for a selection that only marks a link.',
          },
          {
            name: 'label',
            type: 'string',
            default: `''`,
            description: 'Caption under the map.',
          },
          {
            name: 'unlinkedText',
            type: 'string',
            default: "'not wired'",
            description:
              'What a port with no drawn link says, unless it sets its own `unlinked`. A port with no cable means different things in different maps — "nothing heard from a switch" on one read from LLDP, "not patched" on one read from a CMDB — so the library never asserts the stronger one (FR-72-02).',
          },
          {
            name: 'emptyText',
            type: 'string',
            default: `'No wiring to show.'`,
            description: 'What is said when there is nothing to draw.',
          },
        ],
        outputs: [
          {
            name: 'linkActivate',
            type: 'StrctWiringLink',
            description: 'The cable a click \u2014 on the line or on a port of it \u2014 acted on.',
          },
          {
            name: 'portActivate',
            type: 'StrctWiringPortEvent',
            description:
              'The port a click or Enter / Space acted on, with its device and the links it carries: `{ node, port, links }`.',
          },
          {
            name: 'nodeActivate',
            type: 'StrctWiringNode',
            description:
              'The device whose head a click or Enter / Space acted on, open or closed. The map opens nothing itself: set `collapsed` on the nodes you pass, and focus stays on the head. Needs `navigable`, and either a device that sets `collapsed` or a bound `picked`.',
          },
        ],
        do: [
          'Use it where the endpoint is a port: LLDP neighbours, patch panels, SAN zoning, LAG members, vNIC \u2192 pNIC.',
          'Put the disagreement on the line \u2014 "PFC 3 \u2260 4" belongs on the cable it is true of, not in a key.',
          'Let a selection isolate: the map is read one cable at a time.',
          'With more devices than fit, close all but the one being asked about and the ones it reaches, and mute every other cable.',
          'Use `orientation="vertical"` for hosts over switches, up to about eight a page, and `picked` for \u201cwhat hangs on this switch\u201d.',
        ],
        dont: [
          'Do not use it for a topology whose endpoints are whole devices \u2014 that is `strct-flow`\u2019s fan-out.',
          'Do not colour every cable. A tone that is on all of them carries nothing; neutral is the resting state.',
        ],
        a11y: [
          'The cables are geometry, so the SVG is aria-hidden and each port carries the sentence it was drawing instead \u2014 "\u2192 tor-b Eth1/14, critical \u2014 PFC 3 \u2260 4", or "not wired".',
          'Clicking the line is a second way to reach a selection the port buttons already carry, so the paths take a pointer but never a tab stop; everything the pointer can do, the keyboard can.',
          'A closed device says what its ports would have: its tone, how many ports it has, and one entry per device its cables reach. Its head carries aria-expanded.',
          'In a vertical map a port\u2019s label is a bare number, so its name says the rest: device, group, label, mark, and where its cable lands.',
          'The sockets of a 48-port faceplate are narrower than the 24px WCAG 2.5.8 asks of a target; the port at the other end of each cable selects the same cable and is not.',
          'Below 560px the columns stack, the cables go away \u2014 a curve between stacked columns says nothing \u2014 and each port\u2019s "\u2192 where it lands" becomes visible text.',
        ],
      },
      {
        id: 'status-matrix',
        measured: [
          {
            gate: 'status-matrix',
            claim: 'Every state carries a shape as well as a tone',
            value: '28 checks',
            since: '7.14.0',
          },
        ],
        title: 'Status matrix',
        selector: 'strct-status-matrix',
        importNames: [
          'StrctStatusMatrix',
          'StrctMatrixAxis',
          'StrctMatrixCell',
          'StrctMatrixCellEvent',
          'StrctMatrixCellRef',
          'StrctMatrixState',
          'StrctMatrixRollup',
        ],
        summary: 'Categorical judgements, N checks \u00d7 M subjects.',
        lead: 'A grid of **judgements**, not of numbers: N checks against M subjects, each cell one of the five canonical tones or one of **two absences**. The absences are the reason this is not a heatmap \u2014 `unjudged` is a gap in the reading (the check applies here and nothing came back) and `off-subject` is the shape of the catalogue (the check has no meaning for this subject), and a monitoring screen that draws them as one shade of nothing has lost the difference. `strct-heatmap`\u2019s cell is a number on a single-hue intensity ramp, which invents an order between "note" and "warning" and has nowhere to put either absence. Every state here carries a **shape** as well as a tone, because warning against critical is 1.44:1 in luminance and hue is the one channel a deuteranope does not have. Every cell says the sentence it is drawing, which is its accessible name and also the line that becomes visible when the columns stop fitting.',
        inputs: [
          {
            name: 'rows / cols',
            type: 'StrctMatrixAxis[]',
            default: '[]',
            description:
              'The checks and the subjects: `{ id; label; code?; hint?; kind? }`. The `id` is the **key** a cell names \u2014 stable, the consumer\u2019s own, never renumbered. `code` is what is printed before a row\u2019s label ("H19", "VLAN 711", "PVLAN 100"), with a gap whatever its length; without one the row falls back to printing its `id`, and `code: \'\'` prints nothing for that row alone. A hint starts where its label starts, not where the code ends. `kind: \'summary\'` marks an entry that rolls up the ones beside it, a Cluster column against four nodes; it is ruled off from them and says so in every cell it owns.',
          },
          {
            name: 'cells',
            type: 'StrctMatrixCell[]',
            default: '[]',
            description:
              '`{ row; col; state; detail? }`. `state` is `neutral | accent | success | warning | critical | unjudged | off-subject`. `detail` is the reading behind the judgement and is spoken after it.',
          },
          {
            name: 'defaultState',
            type: 'StrctMatrixState',
            default: `'off-subject'`,
            description:
              'What a row \u00d7 column pair with no declared cell means. The default is the weaker claim, and the one an omission usually is; say `unjudged` where a missing cell means the reading never arrived.',
          },
          {
            name: 'rollup',
            type: `'none' | 'row' | 'col' | 'both'`,
            default: `'none'`,
            description:
              '`row` adds a line along the bottom (the worst state in each column), `col` one at the end (the worst in each row). Worst is severity, with one deliberate placement: `unjudged` outranks `accent` and `success`, because a line with an unread check in it cannot be reported as clean.',
          },
          {
            name: 'rollupLabel',
            type: 'string',
            default: `'Worst'`,
            description: 'What a roll-up line is called.',
          },
          {
            name: 'legend',
            type: 'boolean',
            default: 'false',
            description:
              'Draw a key under the grid naming every state the data actually uses. Built from the same table the cells are, so the two can never disagree.',
          },
          {
            name: 'rowIds',
            type: 'boolean',
            default: 'true',
            description:
              'Print each row\u2019s code before its label. Off where the rows are subjects whose only id is an internal key \u2014 clusters, hosts, baselines \u2014 which would otherwise read "c:PROD-CL02PROD-CL02": nothing is printed, the label starts at the head\u2019s own edge, and no cell reads the key out loud either (FR-75-01).',
          },
          {
            name: 'stateText',
            type: 'Partial<Record<StrctMatrixState, string>> | null',
            default: 'null',
            description:
              'Rename a state \u2014 for another language, or another vocabulary. It changes the key, the spoken sentence and the stacked line together.',
          },
          {
            name: 'navigable',
            type: 'boolean',
            default: 'false',
            description:
              'One tab stop for the whole grid with the arrow keys inside it: \u2190 / \u2192 and \u2191 / \u2193 move a cell, Home / End jump to the ends of the line, Ctrl+Home / Ctrl+End to the corners, and Enter / Space \u2014 or a click \u2014 emits `(cellActivate)`. Off by default, so a grid nobody acts on keeps no tab stop at all.',
          },
          {
            name: 'selected',
            type: 'StrctMatrixCellRef | null (model)',
            default: 'null',
            description:
              'The picked cell `{ row; col }`, two-way bound. Picking the picked one clears it, so the grid can always be read whole again from inside the picture.',
          },
          {
            name: 'rowHeading / label / emptyText',
            type: 'string',
            default: `'' / '' / 'No checks to show.'`,
            description:
              'Heading over the row labels, caption under the grid, and what is said when there is nothing to draw.',
          },
        ],
        outputs: [
          {
            name: 'cellActivate',
            type: 'StrctMatrixCellEvent',
            description:
              'The cell a click or Enter / Space acted on: `{ row, col, state, cell }`, where `cell` is the declared judgement or `null` where the matrix fell back to its default.',
          },
        ],
        do: [
          'Use it where the cell is a verdict, not a quantity: compliance checks, per-node validation, a conformance grid.',
          'Say which absence you mean. `unjudged` and `off-subject` are different facts and the reader cannot recover one from the other.',
          'Keep the catalogue\u2019s own codes on the rows \u2014 they are what an operator carries between screens \u2014 and pass them as `code`, leaving `id` to be the key.',
          'Turn `rowIds` off where the rows are subjects rather than catalogue entries. An internal key printed beside the name it belongs to is noise twice over.',
        ],
        dont: [
          'Do not use it for density or magnitude \u2014 that is `strct-heatmap`, whose ramp carries a number.',
          'Do not map a numeric scale onto the tones; it invents an order between note and warning that the data does not have.',
          'Do not grow it to hundreds of rows. It is built for tens; past that the grid needs virtualisation and is a different component.',
        ],
        a11y: [
          'A real table with role="grid": the column and row heads are `<th scope>`, and each cell is a gridcell whose accessible name is the whole sentence \u2014 "H9 Priority flow control, HV-PRD-03: critical \u2014 PFC 3 \u2260 4".',
          'Every state carries a glyph as well as a tone, so no two are separable by hue alone; `scripts/status-matrix.mjs` measures the pairs under a deuteranopia and protanopia simulation.',
          'With `navigable` the grid is one tab stop with a roving tabindex; without it no cell takes focus at all.',
          'Below 560px of container width the grid stacks by row and each cell\u2019s sentence becomes visible text, so the meaning never scrolls off the side.',
        ],
      },
      {
        id: 'heatmap',
        title: 'Heatmap',
        selector: 'strct-heatmap',
        importNames: ['StrctHeatmap', 'StrctHeatmapCell', 'StrctThresholds'],
        summary: 'SVG density grid.',
        lead: 'An SVG grid heatmap for density data (host × hour, queue × weekday …). Each cell’s fill is a single-hue intensity ramp — `color-mix` between the status token and the surface — so luminance, not hue, carries the value and the scale stays readable under color-vision deficiency. Rows and columns follow the explicit `rows` / `cols` arrays when given, else first-seen order in `data`; intersections without data render as empty cells. Dependency-free, measured 1:1 so cells stay crisp at any width; hover a cell for its value.',
        inputs: [
          {
            name: 'data',
            type: 'StrctHeatmapCell[]',
            default: '[]',
            description:
              'Density values `{ row; col; value }`; a missing row × col intersection renders as an empty cell.',
          },
          {
            name: 'rows / cols',
            type: 'string[] | null',
            default: 'null',
            description:
              'Explicit axis order (top→bottom / left→right); absent: first-seen order in `data`.',
          },
          {
            name: 'max',
            type: 'number | null',
            default: 'null',
            description:
              'Scale ceiling — the value that maps to full intensity. Auto (data max) when null.',
          },
          {
            name: 'status',
            type: CHART_STATUS,
            default: 'accent',
            description:
              'Base color of the intensity ramp (the band below `warning` when `thresholds` is set).',
          },
          {
            name: 'colLabelEvery',
            type: 'number',
            default: '1',
            description:
              'Label every n-th column. 24 hourly columns in a narrow card leave ~26px per label, so "14:00" overlaps its neighbours; every third keeps it readable. Every cell is still drawn — only the labels thin out.',
          },
          {
            name: 'colLabel',
            type: '((col: string, index: number) => string) | null',
            default: 'null',
            description:
              'Column label text, so columns can be KEYED by something unique (an ISO time) and LABELLED readably ("14:00"). Return an empty string to drop one. Labels are tracked by index, so repeats are fine — the DST fall-back really does have two 02s.',
          },
          {
            name: 'valueFormat',
            type: '((value: number, row: string, col: string) => string) | null',
            default: 'null',
            description:
              'Cell tooltip text. The default `row × col: value` carries no unit; `hv-05 · 14:00 — 47% CPU` does.',
          },
          {
            name: 'thresholds',
            type: 'StrctThresholds | null',
            default: 'null',
            description:
              'Colour by band instead of one hue: `status` below `warning`, the warning hue from there, critical from `critical`. Intensity scales with the value INSIDE its band (floored at 45%, so a band reads as itself and a pale cell is never mistaken for no-data). For utilisation the question is "past 80? past 95?", which one hue cannot answer.',
          },
          {
            name: 'cellHeight / gap / rowLabelWidth',
            type: 'number',
            default: '18 / 3 / 96',
            description:
              'Cell height, inter-cell gap and row-label gutter in pixels; cell widths flex to the container.',
          },
          {
            name: 'ariaLabel / summaryFormat',
            type: `string / ((info) => string) | null`,
            default: `'Heatmap' / null`,
            description:
              'Accessible name and custom factory for the role="img" summary (localizable).',
          },
        ],
        do: [
          'Pass explicit `rows` / `cols` when the axis order is meaningful (weekdays, hours).',
          'Set `max` when comparing several grids on the same scale.',
        ],
        dont: [
          'Do not use it for exact lookups — a heatmap shows density patterns; use a table for values.',
        ],
        a11y: [
          'Renders role="img" with an aria-label summarizing the grid ("N rows by M columns. Min …, max …").',
          'Intensity is a luminance ramp on a single hue, so the scale survives color-vision deficiency; each cell carries a native <title> tooltip.',
        ],
      },
    ],
  },
  {
    id: 'feedback',
    label: 'Feedback',
    icon: 'bell',
    loadExamples: () => import('../pages/feedback.page').then((m) => m.FeedbackPage),
    components: [
      {
        id: 'hero',
        title: 'Hero',
        selector: 'strct-hero',
        importNames: ['StrctHero'],
        summary: 'Page-level status summary banner.',
        lead: 'A prominent, page-level status summary: a tone-colored surface with a leading icon chip, a heading, a description, and optional right-aligned metadata and actions. Distinct from `StrctAlert` (a dismissible inline notification) and `StrctSignpost` (a popover) — reach for it for the "Protected", "All systems healthy", "Clock synchronized" summaries.',
        inputs: [
          {
            name: 'live',
            type: `boolean | 'assertive' | 'polite'`,
            default: 'false',
            description:
              'A critical hero is `role="alert"`, because it usually answers something the user did. A page that renders a verdict on *navigation* would interrupt on every load, so `live="polite"` makes it a `status`; `live="assertive"` asks for `alert` whatever the status; `true` is the old opt-in `status`.',
          },
          {
            name: 'status',
            type: STATUS_VALUES,
            default: `'neutral'`,
            description: 'Tone — drives the left rail and the filled icon chip color.',
          },
          {
            name: 'icon',
            type: 'string',
            description:
              'Leading icon name. Falls back to a per-status default (success → check, warning/critical → alert, accent/neutral → info).',
          },
          {
            name: 'heading',
            type: 'string',
            description: 'The headline. Required; exposed as the banner’s accessible name.',
          },
          {
            name: 'dense',
            type: 'boolean',
            default: 'false',
            description: 'Tighter padding for secondary placements.',
          },
        ],
        do: [
          'Use one hero per page for the single most important status.',
          'Project metadata into [strctHeroMeta] and buttons into [strctHeroActions].',
        ],
        dont: ['Do not use a hero for transient or dismissible messages — use an alert or toast.'],
        a11y: [
          'Renders role="status" (or role="alert" when status is critical); the heading names the region.',
        ],
      },
      {
        id: 'alert',
        title: 'Alert',
        selector: 'strct-alert',
        importNames: ['StrctAlert', 'StrctAlertActions'],
        summary: 'Inline semantic banner.',
        lead: 'An inline banner for contextual messages, in four semantic tones. Severity rides on surface and weight as well as hue: info and success stay on the neutral surface behind a 3px rail, a warning takes its tone fill and a 4px rail, and a critical takes its fill, a 5px rail and a heavier body. Add `closable` for a dismiss button.',
        inputs: [
          {
            name: '[strctAlertActions]',
            type: 'slot',
            description:
              'Controls at the end of the alert’s row, on the body’s first line and before the dismiss button — the fix the alert is about ("3 VMs differ from the policy · Remediate").',
          },
          {
            name: 'type',
            type: `'info' | 'success' | 'warning' | 'critical'`,
            default: `'info'`,
            description: 'Semantic tone.',
          },
          {
            name: 'closable',
            type: 'boolean',
            default: 'false',
            description: 'Show a dismiss button.',
          },
          {
            name: 'icon',
            type: 'string | null',
            default: 'null',
            description:
              'Overrides the icon derived from `type` — a lock for a locked setting, a shield for a security note, when the tone alone does not say what kind of note it is. The layout lives in an inner row, so setting the host\u2019s `display` (for spacing) cannot put the icon on its own line.',
          },
        ],
        outputs: [{ name: 'closed', type: 'void', description: 'Fired when dismissed.' }],
        do: ['Use inline, near the content the message is about.'],
        dont: ['Do not use an alert for transient confirmations — use a toast.'],
        a11y: [
          'Renders `role="status"`, or `role="alert"` when `type` is `critical`. Set `live="false"` when a container announces on the alert’s behalf — `strct-alert-bar` does — and the element becomes a named `role="group"` instead.',
        ],
      },
      {
        id: 'alert-bar',
        title: 'Alert bar',
        selector: 'strct-alert-bar',
        importNames: ['StrctAlertBar'],
        summary: 'Several alerts, one bar.',
        measured: [
          {
            gate: 'alert-stack',
            claim: 'What a bar costs against the stack it replaces',
            value: '44px against 242px for five — 18.2%, 198px back',
            since: '7.26.0',
          },
          {
            gate: 'alert-stack',
            claim: 'The rail keeps the worst alert’s tone while a milder one is read',
            value: 'held over 6 palettes, after real clicks',
            since: '7.26.0',
          },
          {
            gate: 'alert-stack',
            claim: 'Every ledger glyph reads on the chip it sits on',
            value: '24 readings, tints composited first, floor 3:1',
            since: '7.26.0',
          },
        ],
        lead: 'One alert is 37.5px tall; the five on the alert page stand 242px, so a page carrying them starts below the fold behind five competing rails. The bar carrying the same five stands 44px — 18.2% of that, 198px back, every figure read out of Chrome by the `alert-stack` gate. The bar pages the same five through one alert’s worth of space. What keeps that from being a carousel that buries bad news: the rail, the tone and the leading icon always belong to the **worst** alert present, whichever one is being read, and a ledger of per-severity counts stays on screen beside it. So a bar holding a critical still reads as critical at arm’s length while the reader is on an info note. Nothing is hidden; only the wording is paged. Each ledger chip jumps to the first alert of its severity, and the arrow keys page within the bar. With exactly one alert it renders a plain `strct-alert` and no chrome at all.',
        inputs: [
          {
            name: 'alerts',
            type: 'StrctAlertBarItem[]',
            default: '[]',
            description:
              'The alerts, in your own order — usually the order things happened. Each is `{ id?, text, type? }` and `type` defaults to `info`. Give them a stable `id` and the reader keeps their place when the list changes.',
          },
          {
            name: 'closable',
            type: 'boolean',
            default: 'true',
            description: 'Show the dismiss button.',
          },
          {
            name: 'labels',
            type: 'Partial<StrctAlertBarLabels>',
            default: '{}',
            description:
              'Localizable strings, merged over `STRCT_ALERT_BAR_LABELS`. `position` and `severity` are functions, so a translation can put the count and the name in its own order.',
          },
        ],
        outputs: [
          {
            name: 'dismissed',
            type: 'StrctAlertBarItem',
            description:
              'The alert the reader dismissed. The bar does not own the list, so remove it yourself.',
          },
          {
            name: 'shown',
            type: 'StrctAlertBarItem',
            description: 'The alert now on screen, after a page or a jump.',
          },
        ],
        do: [
          'Give every alert a stable `id`, so dismissing one cannot swap the message under the reader.',
          'Let the bar open itself on the worst alert — it does, and that is the point of it.',
        ],
        dont: [
          'Do not sort the list by severity first: the bar opens on the worst by itself and then pages in your order, which is the one that tells the story.',
          'Do not reach for the bar for a single alert — it draws a plain `strct-alert` anyway, because paging controls for one item are noise.',
        ],
        a11y: [
          'The bar is `role="group"`, not a live region: text replaced on every click would interrupt a screen reader on every click, and `role="alert"` is assertive, so it would interrupt whatever was already being read. The bar sets `live="false"` on the alert inside it and announces instead.',
          'Paging announces politely through `StrctAnnouncer` — the reader asked for it. A critical arriving while they are on another alert is announced assertively and does **not** move the view; one announcement even when several land together.',
          'Every control is a real `button` with an `aria-label`, the lit ledger chip carries `aria-pressed`, and severity rides on the chip’s edge as well as its hue.',
        ],
      },
      {
        id: 'state-ribbon',
        title: 'State ribbon',
        selector: 'strct-state-ribbon',
        importNames: ['StrctStateRibbon', 'StrctStateRibbonActions'],
        summary: 'A condition the whole frame is in, on the frame.',
        measured: [
          {
            gate: 'state-ribbon',
            claim:
              'The dividers land on the body’s own column edges — then the sidebar is resized and they still do',
            value: 'panel edge 508px → 448px, dividers followed both times',
            since: '7.27.0',
          },
          {
            gate: 'state-ribbon',
            claim: 'The frame shows one rule, and it is the one it already drew',
            value: 'ribbon border-top 0px; the header’s rail carries the tone',
            since: '7.27.0',
          },
          {
            gate: 'state-ribbon',
            claim: 'Full bleed, and the words under the page title',
            value: 'ribbon 314–832px against the frame’s 314–832px; text 524px = title 524px',
            since: '7.27.0',
          },
          {
            gate: 'state-ribbon',
            claim: 'Both lines read on the surface they actually sit on',
            value: '12 readings over 6 palettes, tints composited first, weakest 5.42:1',
            since: '7.27.0',
          },
          {
            gate: 'state-ribbon',
            claim: 'Squeezed, it wraps rather than cutting its own message',
            value: '61px in a 518px frame, 105px in a 328px one, nothing clipped',
            since: '7.27.0',
          },
        ],
        lead: 'An alert is event vocabulary — assertive, a 12 per cent tone, an exclamation in a circle: *something just happened, act on it*. A frame-level condition is the opposite. It persists, it is usually already being retried, and there is nothing for the reader to do. Dressed as an alert it reads as an emergency with no exit, and within a minute it stops being read at all — while costing a band the layout never declared, inset 16px inside a frame that is not inset and drawn straight across the icon rail, the panel and the content column. The ribbon says the same thing at chrome volume and, more to the point, **on** the frame rather than across it. Three things do that, and the `state-ribbon` gate measures each in a real browser: it is full bleed; it draws no rule of its own, because the header already paints one and the ribbon hands its tone up so that line turns instead of a second appearing below it; and its dividers sit on the body’s own column edges, because the shell measures them and the ribbon draws on what it is given. Narrow a sidebar and the dividers go with it — measured at a 508px panel edge and again at 448px after a real click, nobody having typed that width twice.',
        inputs: [
          {
            name: 'tone',
            type: "'neutral' | 'accent' | 'success' | 'warning' | 'critical'",
            default: "'neutral'",
            description:
              'The condition’s tone. Tints the strip, colours the dot, and becomes the colour of the rail the header already draws.',
          },
          {
            name: 'state',
            type: 'string',
            default: "''",
            description:
              'The short headline — “Not current”, “Read-only”, “Maintenance”. Keep it to a couple of words: it is the part read at arm’s length, and it is what a screen reader is given when the state changes.',
          },
          {
            name: 'pulse',
            type: 'boolean',
            default: 'false',
            description: 'Marks the dot as live, for a condition still being retried.',
          },
          {
            name: 'align',
            type: "'content' | 'full'",
            default: "'content'",
            description:
              '`content` starts the words on the body’s content column. `full` starts them at the window edge, for a frame with no sidebar or a condition about the whole window.',
          },
          {
            name: 'label',
            type: 'string',
            default: "'System state'",
            description: 'The group’s accessible name (localisable).',
          },
          {
            name: 'announce',
            type: 'boolean',
            default: 'true',
            description: 'Announce a change of state or tone politely.',
          },
        ],
        do: [
          'Set `--strct-ribbon-gutter` to your content column’s own inline padding, and the ribbon’s words land directly under the page title instead of near it.',
          'Put the detail in the default slot and the controls in `[strctRibbonActions]` — a `strct-live-indicator` there says “reconnecting” in the library’s own vocabulary rather than in a sentence.',
          'Reach for it when the condition is about the frame. A condition about one card belongs on the card.',
        ],
        dont: [
          'Do not use an alert for this. An alert is for something that happened and can be acted on; a condition that persists and retries itself is a state, and an assertive red band for it stops being read within a minute.',
          'Do not repeat it in the sidebar. One place, once — the duplicate is what made the old banner read as noise.',
          'Do not give it its own top border when there is a header above: that is the second rule the ribbon exists to avoid.',
        ],
        a11y: [
          'A named `role="group"`, deliberately **not** a live region. `role="status"` here would fire on every tick of a relative timestamp, and a `strct-live-indicator` projected into it is already its own `role="status"` — nesting the two announces everything twice.',
          'A real change of tone or state is announced once, politely, through `StrctAnnouncer`. A re-render that changes neither says nothing.',
          'The column spacers are `aria-hidden`: they are the layout showing through, not content.',
          'Tone is never the only signal — the state word carries the meaning, and the dot is a `strct-status-dot`.',
        ],
      },
      {
        id: 'tooltip',
        title: 'Tooltip',
        selector: '[strctTooltip]',
        importNames: ['StrctTooltip'],
        summary: 'Hover / focus hint directive.',
        lead: 'A directive that shows a small hint on hover or focus. It renders into the document body, so it escapes overflow and transform clipping.',
        inputs: [
          { name: 'strctTooltip', type: 'string', description: 'Tooltip text. Required.' },
          {
            name: 'tooltipPosition',
            type: `'top' | 'bottom' | 'left' | 'right'`,
            default: `'top'`,
            description: 'Preferred side.',
          },
        ],
        do: ['Use for short, supplementary hints.'],
        dont: [
          'Do not put essential information only in a tooltip — it is not reachable on touch.',
        ],
        a11y: ['Shows on focus as well as hover.'],
      },
      {
        id: 'signpost',
        title: 'Signpost',
        selector: 'strct-signpost',
        importNames: ['StrctSignpost'],
        summary: 'Click-triggered explanatory popover.',
        lead: 'A click-triggered popover for richer inline help than a tooltip. Project the trigger and the content.',
        inputs: [
          {
            name: 'position',
            type: `'top' | 'bottom' | 'left' | 'right'`,
            default: `'bottom'`,
            description: 'Popover side relative to the trigger.',
          },
        ],
        do: ['Use for a paragraph of help or a small set of details.'],
        dont: ['Do not use a signpost where a one-line tooltip suffices.'],
      },
      {
        id: 'popover',
        title: 'Popover',
        selector: 'strct-popover, [strctPopoverTrigger]',
        importNames: ['StrctPopover', 'StrctPopoverTrigger'],
        summary: 'Anchored overlay panel for arbitrary content.',
        lead: 'The generic anchored overlay primitive behind menus, signposts and rich pickers: project any content and mark a native `<button>` with `strctPopoverTrigger`. `open` is two-way, so the panel can also be driven from the outside. Positioning, edge-flip and scroll/resize tracking come from `strctOverlay`; the panel is `position: fixed`, so it escapes ancestor overflow clipping.',
        inputs: [
          {
            name: 'maxWidth',
            type: 'number | null',
            default: 'null',
            description:
              'How wide the panel may get (px). The 320px default suits a sentence; an alarm list or a drift table wants 340–360. `--strct-popover-max-w` is the same knob in CSS.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Open state, two-way (`[(open)]`).',
          },
          {
            name: 'placement',
            type: 'StrctOverlayPlacement',
            default: `'bottom-start'`,
            description: 'Panel placement relative to the trigger; edge-flip is automatic.',
          },
          {
            name: 'ariaLabel',
            type: 'string',
            default: `'Details'`,
            description: 'Accessible name of the popover dialog (localizable).',
          },
          {
            name: 'trap',
            type: 'boolean',
            default: 'false',
            description:
              'Modal-ish usage: move focus into the panel on open, trap Tab inside, hand focus back on close. Off by default — a plain popover never steals focus.',
          },
        ],
        methods: [
          { name: 'toggle()', type: '() => void', description: 'Flip the open state.' },
          {
            name: 'close(restore?)',
            type: '(restore?: boolean) => void',
            description: 'Close; with `restore` (or under `trap`) focus returns to the trigger.',
          },
        ],
        do: [
          'Put the trigger directive on a native <button> — Enter/Space then fire a single click.',
          'Turn on `trap` when the panel holds a form the user must complete.',
        ],
        dont: ['Do not use it for action menus — the dropdown already wires the menu semantics.'],
        a11y: [
          'The real trigger button carries aria-haspopup="dialog" / aria-expanded; the panel is a labelled role="dialog".',
          'Escape closes (without bubbling to a host modal); outside click closes; under `trap` Tab wraps inside the panel.',
        ],
      },
      {
        id: 'tour',
        title: 'Tour',
        selector: 'strct-tour',
        importNames: ['StrctTour', 'StrctTourStep'],
        summary: 'Coach marks \u2014 spotlight onboarding over live UI.',
        lead: '"What\u2019s new" onboarding: each step spotlights a CSS-selector `target` with an accent ring cut out of a dimmed backdrop and anchors a labeled dialog card next to it (auto-flipping near the viewport edge; `target: null` centers the card). Targets are looked up when the step shows, so it works over any page.',
        inputs: [
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Two-way visibility; reopening restarts at step 1.',
          },
          {
            name: 'steps',
            type: 'StrctTourStep[]',
            description: '`{ target: string | null; title; body }[]`. Required.',
          },
          {
            name: 'nextLabel / backLabel / skipLabel / doneLabel',
            type: 'string',
            description: 'Localizable strings.',
          },
        ],
        outputs: [
          { name: 'finished', type: 'void', description: 'Done was clicked on the last step.' },
          { name: 'dismissed', type: 'void', description: 'Skipped / Escape / outside click.' },
        ],
        do: ['Keep it to 3\u20135 steps and persist "seen" so it never nags.'],
        dont: ['Do not gate critical workflows behind a tour.'],
        a11y: [
          'The card is a labeled role="dialog"; Escape dismisses; targets scroll into view before measuring.',
        ],
      },
      {
        id: 'announcer',
        title: 'Announcer',
        selector: 'StrctAnnouncer (service)',
        importNames: ['StrctAnnouncer'],
        utility: true,
        summary: 'Screen-reader live announcements (service).',
        lead: 'Material\u2019s LiveAnnouncer, strct-sized: a root-provided service maintaining hidden `aria-live` regions (polite + assertive). `announce(message, politeness?)` clears-then-sets so identical consecutive messages still speak, and stale text is wiped after 10s.',
        inputs: [
          {
            name: "announce(message, politeness = 'polite')",
            type: 'method',
            description:
              'Queue an announcement; `assertive` interrupts \u2014 reserve it for failures.',
          },
        ],
        do: ['Announce async outcomes with no visible text change ("12 rows loaded").'],
        dont: ['Do not announce what a focused control already reads out.'],
        a11y: ['This IS the a11y \u2014 pair every silent state change with an announcement.'],
      },
      {
        id: 'hotkeys',
        title: 'Hotkeys',
        selector: 'strct-hotkeys-help',
        importNames: ['StrctHotkeysService', 'StrctHotkeysHelp', 'StrctHotkey'],
        summary: 'Central hotkey registry + ? cheatsheet overlay.',
        lead: 'Blueprint\u2019s pattern: components register `{ combo, description, group, handler }` with `StrctHotkeysService` (combos like `mod+k` \u2014 mod = Ctrl/\u2318; plain keys are suppressed while typing) and get a dispose function back. `<strct-hotkeys-help/>`, mounted once, registers `?` itself and renders the grouped cheatsheet \u2014 shortcuts stay discoverable.',
        inputs: [
          {
            name: 'register(hotkey)',
            type: '() => void',
            description: 'Service: add a hotkey; call the returned function to unregister.',
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'false',
            description: 'Overlay: two-way visibility (`?` toggles it too).',
          },
          {
            name: 'title / emptyText',
            type: 'string',
            description: 'Overlay: localizable strings.',
          },
        ],
        do: ['Register in a component\u2019s constructor and dispose via DestroyRef.'],
        dont: [
          'Do not bind single letters that fight with typing \u2014 they are muted in inputs anyway.',
        ],
        a11y: [
          'The overlay is a labeled dialog; Escape closes locally (never swallowed app-wide); combos render as kbd chips.',
        ],
      },
      {
        id: 'toast',
        title: 'Toast',
        selector: 'strct-toast-outlet',
        importNames: ['StrctToastOutlet', 'StrctToastService'],
        summary: 'Transient notifications via a service.',
        lead: 'Transient notifications raised from `StrctToastService` and rendered by a single `strct-toast-outlet` placed near the app root. Call from anywhere via dependency injection.',
        methods: [
          {
            name: 'show(message, options?)',
            type: '(string, { type?; duration? }) => number',
            description: 'Queue a toast; returns its id.',
          },
          {
            name: 'info / success / warning / critical',
            type: '(message, duration?) => number',
            description: 'Convenience helpers per type.',
          },
          {
            name: 'dismiss(id)',
            type: '(id: number) => void',
            description: 'Remove a specific toast.',
          },
          { name: 'clear()', type: '() => void', description: 'Remove all toasts.' },
        ],
        do: [
          'Render the outlet once near the app root.',
          'Use a duration of 0 for messages that must be acknowledged.',
        ],
        dont: [
          'Do not use toasts for critical errors that need a decision — use a modal or alert.',
        ],
      },
      {
        id: 'confirm',
        title: 'Confirm',
        selector: 'strct-confirm-outlet',
        importNames: ['StrctConfirmService', 'StrctConfirmOutlet'],
        summary: 'Promise-based confirm dialog.',
        lead: 'Ask "are you sure?" from anywhere and `await` the answer: `StrctConfirmService.confirm()` returns a promise that resolves `true` on confirm and `false` on cancel, the X, Escape or a backdrop click. Render `<strct-confirm-outlet />` once near the app root — without it nothing shows. One dialog at a time: a new call cancels (resolves `false`) the pending one.',
        inputs: [
          {
            name: 'confirmLabel / cancelLabel / closeLabel',
            type: 'string',
            default: `'Confirm' / 'Cancel' / 'Close'`,
            description:
              'On the outlet: default labels, so an app localizes every confirm() call in one place.',
          },
        ],
        methods: [
          {
            name: 'confirm(options)',
            type: '(StrctConfirmOptions) => Promise<boolean>',
            description:
              'Ask the user; `{ title; message; confirmLabel?; cancelLabel?; tone? }` — tone "critical" renders the confirm button as destructive.',
          },
          {
            name: 'settle(result)',
            type: '(result: boolean) => void',
            description: 'Resolve the pending confirmation and close the dialog.',
          },
        ],
        do: [
          'Render the outlet once, just inside the app shell.',
          'Use tone "critical" and a message that spells out the consequences for destructive actions.',
        ],
        dont: ['Do not chain confirms — one dialog at a time; a second call cancels the first.'],
        a11y: [
          'Built on strct-modal: focus trap, Escape / backdrop dismissal and focus restore included.',
          'Initial focus lands on Cancel — the safe default, never the destructive action.',
        ],
      },
      {
        id: 'notification-center',
        title: 'Notification center',
        selector: 'strct-notification-center',
        importNames: ['StrctNotificationCenter'],
        summary: 'Bell + history panel over the toast history.',
        lead: 'A bell button with an unread badge that opens an anchored panel listing the recent notifications recorded by `StrctToastService` — every shown toast is kept in a capped shared history, so the center is the persistent view of what the toasts announced transiently. Clicking an entry marks it read and emits it through `(activated)`; "mark all read" / "clear all" act on the shared history.',
        inputs: [
          {
            name: 'title',
            type: 'string',
            default: `'Notifications'`,
            description: 'Panel heading and dialog accessible name (localizable).',
          },
          {
            name: 'maxItems',
            type: 'number',
            default: '20',
            description: 'Maximum entries rendered in the panel (the newest ones).',
          },
          {
            name: 'markAllReadLabel / clearLabel / emptyText',
            type: 'string',
            default: `'Mark all read' / 'Clear all' / 'No notifications'`,
            description: 'Localizable strings.',
          },
          {
            name: 'bellLabelFormat / timeFormat',
            type: '((…) => string) | null',
            default: 'null',
            description:
              'Factories for the bell aria-label and entry timestamps (localizable); null uses English defaults / the locale’s short time.',
          },
        ],
        outputs: [
          {
            name: 'activated',
            type: 'StrctNotification',
            description: 'An entry was clicked (also marked read); the panel closes.',
          },
        ],
        do: [
          'Place one instance in the app header; raise notifications through StrctToastService as usual.',
          'Wire `(activated)` to navigation so clicking an entry goes to the relevant view.',
        ],
        dont: [
          'Do not maintain a parallel notification store — the center reads the toast service’s shared history.',
        ],
        a11y: [
          'The bell carries aria-haspopup="dialog" / aria-expanded and an aria-label with the unread count; the badge itself is aria-hidden.',
          'Focus moves into the panel on open, Escape closes (without bubbling to a host modal) and focus returns to the bell; unread entries use weight plus a marker dot, not color alone.',
        ],
      },
      {
        id: 'skeleton',
        title: 'Skeleton',
        selector: 'strct-skeleton',
        importNames: ['StrctSkeleton'],
        summary: 'Loading placeholder shapes.',
        lead: 'Animated placeholder shapes shown while content loads, sized to approximate the eventual content.',
        inputs: [
          { name: 'width', type: 'string', default: `'100%'`, description: 'CSS width.' },
          { name: 'height', type: 'string', default: `'14px'`, description: 'CSS height.' },
          {
            name: 'circle',
            type: 'boolean',
            default: 'false',
            description: 'Render as a circle (e.g. an avatar placeholder).',
          },
        ],
        do: ['Match skeleton shapes to the real content’s layout.'],
        dont: ['Do not show skeletons for very fast loads — a flash is worse than nothing.'],
        a11y: ['Decorative; pair with an aria-busy region for screen readers.'],
      },
      {
        id: 'empty-state',
        title: 'Empty state',
        selector: 'strct-empty-state',
        importNames: ['StrctEmptyState'],
        summary: 'Zero / permission / error states.',
        lead: 'A centered empty, permission or error state — an icon, a title, an optional description and a slot for call-to-action buttons. Project actions as children.',
        inputs: [
          {
            name: 'titleLevel',
            type: '2 | 3 | 4 | 5 | 6 | null',
            default: '3',
            description:
              'Which heading element the title is. `null` renders a `<p>` — what a loading state inside a card wants, since it should not add a heading to the page outline.',
          },
          {
            name: 'size',
            type: "'md' | 'sm'",
            default: 'md',
            description:
              '`sm` is the inline row a small frame wants: a 16px icon with the title and description on one line, at --space-3 padding, instead of a 56px chip and 40px of padding.',
          },
          {
            name: 'variant',
            type: `'empty' | 'denied' | 'error' | 'notfound' | 'loading'`,
            default: `'empty'`,
            description: 'Preset that supplies a default icon + tone.',
          },
          { name: 'icon', type: 'string', default: `''`, description: 'Override the preset icon.' },
          {
            name: 'tone',
            type: `'neutral' | 'warning' | 'critical' | 'accent'`,
            default: `''`,
            description: 'Override the preset tone.',
          },
          { name: 'title', type: 'string', description: 'Headline. Required.' },
          { name: 'description', type: 'string', default: `''`, description: 'Supporting text.' },
        ],
        do: [
          'Always offer a next action (CTA) where one makes sense.',
          'Use `denied` for permission walls and `error` for failures.',
        ],
        dont: ['Do not use an empty state where a brief inline message would do.'],
        a11y: ['The title is a heading; the CTA is a real button.'],
      },
    ],
  },
  {
    id: 'patterns',
    label: 'Patterns',
    icon: 'grid',
    loadExamples: () => import('../pages/patterns.page').then((m) => m.PatternsPage),
    components: [
      {
        id: 'qr',
        title: 'QR code',
        selector: 'strct-qr',
        importNames: ['StrctQr', 'StrctQrEcc'],
        summary: 'A scannable QR code the library draws.',
        lead: 'Enrolling an authenticator app shows a QR code **the library draws**, with the quiet zone and contrast a scanner needs — not an image the consumer frames on white. The encoder ships with the library (byte mode, versions 1\u201310, all four correction levels) and has no dependencies. **7.27.1 made that summary true.** Until then the format information was written transposed and versions 7\u201310 carried no version information at all, so of 16 encodable test values exactly **one** decoded \u2014 the component\u2019s only job is to be scanned, and it could not be. Every release since is checked by handing the matrix to **jsQR**, an independent decoder that knows nothing about this encoder: 16 of 16 decode, and the matrix is module-for-module identical to the `qrcode` package in all 16.',
        inputs: [
          {
            name: 'value',
            type: 'string',
            description: 'What the code carries — an `otpauth://` URI, a URL, any text. Required.',
          },
          { name: 'size', type: 'number', default: '176', description: 'Rendered size in px.' },
          {
            name: 'label',
            type: 'string',
            default: `'QR code'`,
            description: 'The code\u2019s accessible name.',
          },
          {
            name: 'errorCorrection',
            type: `'L' | 'M' | 'Q' | 'H'`,
            default: `'M'`,
            description:
              'How much of the code a scanner may lose and still read it (≈7 / 15 / 25 / 30%).',
          },
          {
            name: 'quietZone',
            type: 'number',
            default: '4',
            description: 'The margin in modules. Four is what the spec asks for.',
          },
        ],
        do: [
          'Show the secret as text beside the code, so enrolment works without a camera.',
          'Raise `errorCorrection` when the code will be printed or shown small.',
        ],
        dont: [
          'Do not theme the modules — dark on light is what a scanner needs, and this component keeps it in every scheme.',
          'Do not frame an image on a hard-coded white box; that is what this replaces.',
        ],
        a11y: [
          'role="img" with `label`; the code itself carries no text, so the secret belongs beside it.',
        ],
      },
      {
        id: 'login',
        title: 'Login',
        selector: 'strct-login',
        importNames: ['StrctLogin'],
        summary: 'Centered, split or full-bleed login scaffold.',
        lead: 'A login page scaffold in **centered**, **split** or **full** layouts. In split and full, project a decorative aside via `strctLoginAside` and the form via `strctLoginMain`. `full` takes the two panels to the edges of what the component is given — the aside takes what is left of the width and the form is a column of its own on the end — because a sign-in page is the one screen with nothing else on it, and a centred 960px card leaves a 1600px window two thirds empty. Controls inside it are 44px: many people open this page from a tablet.',
        inputs: [
          {
            name: '[strctLoginBrandMeta]',
            type: 'slot',
            description:
              'What this install is — an "APPLIANCE" or "EVALUATION" pill — on the brand\u2019s own line, beside `brandName`, rather than in the tagline under it.',
          },
          {
            name: 'maxWidth',
            type: 'number',
            default: '880',
            description: 'Max width of the card in pixels.',
          },
          {
            name: 'layout',
            type: `'center' | 'split' | 'full'`,
            default: `'center'`,
            description:
              '`center` is the single column, `split` the two-panel card, `full` the same two panels taken to the edges, each column the full height. Below 720px `full` stacks with the **form first** and the aside cut to brand and a line, so the first field is above the fold on a phone.',
          },
          {
            name: 'split',
            type: 'boolean',
            default: 'false',
            description:
              'Two-panel layout with a decorative aside. Superseded by `layout="split"`.',
          },
          {
            name: 'mainWidth',
            type: 'number',
            default: '572',
            description: 'The width of the form column in `full`. Ignored by the other two.',
          },
          {
            name: '[strctLoginBand]',
            type: 'slot',
            description:
              'Drawn across the whole width above both columns — an environment label, PRODUCTION or TEST. It is a `role="note"` named by `bandLabel`, and draws nothing at all while empty.',
          },
          {
            name: 'bandTone',
            type: `'critical' | 'warning' | 'success' | 'accent' | 'neutral'`,
            default: `'neutral'`,
            description:
              'The band\u2019s tone, mixed at 23% over `--bg-0` rather than taken from a `-bg` token: the `-bg` tints are built to sit under text quietly, and a band saying PRODUCTION has to be read from across a room. Measured at 11.8:1 for its own words in both palettes.',
          },
          {
            name: 'bandLabel',
            type: 'string',
            default: `'Environment'`,
            description:
              'What the band is, for a screen reader; its projected content is the value.',
          },
          {
            name: '[strctLoginArt]',
            type: 'slot',
            description:
              'Takes the middle of the aside, between the brand row and the words, so an illustration never sits under them. The built-in `art` is this band\u2019s own background for the same reason — laid over the whole panel, the node diagram\u2019s lines ran through the tagline.',
          },
          {
            name: 'art',
            type: `'none' | 'network' | 'grid'`,
            default: `'none'`,
            description:
              'The aside\u2019s built-in art: `network` is the node diagram over the glow and dot grid, `grid` is the glow and grid alone. Palette tokens only, so it follows all six schemes; decorative and hidden from assistive tech, and still under `prefers-reduced-motion`.',
          },
          {
            name: 'brandIcon / brandName / tagline',
            type: 'string',
            default: `''`,
            description:
              'The icon tile and product name at the aside\u2019s top, and the kicker line above your own copy.',
          },
          {
            name: '[strctLoginStatus]',
            type: 'slot',
            description:
              'Projected at the aside\u2019s foot — the "is the appliance reachable" strip.',
          },
        ],
        do: [
          'Use `strctLoginMain` for the form content in split and full.',
          'Use `full` where the sign-in page is the whole window. `split` is for a sign-in inside something else.',
          'Say which environment this is. A band reading PRODUCTION over the form is the cheapest guard against signing into the wrong appliance.',
        ],
        dont: [
          'Do not place two default ng-content slots in separate branches when extending — Angular routes default content to one slot only.',
        ],
      },
      {
        id: 'chat',
        title: 'Chat',
        selector: 'strct-chat-thread, strct-chat-message, strct-chat-composer',
        importNames: [
          'StrctChatThread',
          'StrctChatMessage',
          'StrctChatComposer',
          'StrctChatAttachment',
        ],
        summary: 'Thread, messages, typing indicator and composer.',
        lead: 'An assistant panel is built from the library, like every other panel: a thread of messages from two or more authors, a reply that streams in with a caret, a typing indicator while the assistant thinks, and a composer that grows, sends on Enter and breaks a line on Shift+Enter.',
        inputs: [
          {
            name: 'busy / stopLabel / (stop)',
            type: 'boolean · string · void',
            default: 'false · "Stop"',
            description:
              'On `strct-chat-composer`: while a reply streams, the one button becomes Stop — where every chat the operators know puts it — enabled whatever the draft holds, with Enter still never sending and the draft still editable. A separate Stop button beside a disabled Send is two buttons for one action.',
          },
          {
            name: '[strctChatMessageActions]',
            type: 'slot',
            description:
              'A quiet row under the bubble: Copy, a status ("Stopped", "Model call failed"), a "Used 3 tools" fold. It was going into the attachment slot, which is documented as a card the message carries.',
          },
          {
            name: 'sendDisabled',
            type: 'boolean',
            default: 'false',
            description:
              'On `strct-chat-composer`: only the send button is disabled, so the reader can draft their next question while a reply is still streaming. `disabled` stops the typing as well.',
          },
          {
            name: 'busy / label / autoScroll',
            type: 'boolean · string · boolean',
            default: `false · 'Conversation' · true`,
            description:
              'On `strct-chat-thread`: `busy` shows the typing dots after the last message; `autoScroll` keeps the newest message in view unless the reader has scrolled up.',
          },
          {
            name: 'author / name / avatarIcon',
            type: `'user' | 'assistant' | 'system' · string`,
            default: `'assistant'`,
            description:
              'On `strct-chat-message`: who wrote it (a `system` line is centred and quiet), the name above the bubble, and an icon avatar instead of initials.',
          },
          {
            name: 'streaming / time',
            type: 'boolean · Date | null',
            default: 'false · null',
            description:
              'A caret follows a streaming reply and the message is `aria-busy`, so assistive tech announces it once it finishes rather than token by token.',
          },
          {
            name: '[strctChatAttachment]',
            type: 'slot',
            description:
              'A card under the bubble — the action the user must approve, the result to read.',
          },
          {
            name: 'value / placeholder / disabled / maxRows',
            type: 'string · string · boolean · number',
            default: `'' · '' · false · 8`,
            description:
              'On `strct-chat-composer`: the draft is two-way; the box grows with the text to `maxRows` and then scrolls.',
          },
        ],
        outputs: [
          {
            name: 'send',
            type: 'string',
            description: 'The user sent the draft (Enter, or the send button).',
          },
        ],
        do: [
          'Stream a reply into one message and clear `streaming` when it ends.',
          'Put an action to approve in `[strctChatAttachment]`, as a `strct-card [status]`.',
        ],
        dont: [
          'Do not announce every token — the thread is polite and a streaming message is aria-busy until it finishes.',
          'Do not send on Enter during IME composition; the composer already does not.',
        ],
        a11y: [
          'The thread is a role="log" with aria-live="polite"; each message is an article named by its author.',
          'The composer is a labelled textarea: Enter sends, Shift+Enter breaks a line, and composition is respected.',
          'The caret and the typing dots hold still under prefers-reduced-motion.',
        ],
      },
      {
        id: 'contextmenu',
        title: 'Context menu',
        selector: '[strctContextMenu]',
        importNames: ['StrctContextMenuTrigger', 'StrctMenuItem', 'StrctMenuService'],
        summary: 'Data-driven right-click menu with submenus.',
        lead: 'The `[strctContextMenu]="items"` directive — attach a `StrctMenuItem[]` to any element; the menu portals into the body (no clipping), positions by its real size, supports full keyboard navigation and nested submenus (item `children`), and runs each item\'s `action`. `StrctMenuService.open()` opens the same menu from code. (The content-projection `strct-context-menu` element was removed in 6.0 — see `docs/migration-6.md`.)',
        measured: [
          {
            gate: 'menu-flyout',
            claim: 'A pointer crossing a parent entry opens nothing — only a click does',
            value:
              'aria-expanded stays false across a real mouse move over the row (7.28.0: true, then false again as the pointer moved on)',
            since: '7.29.0',
          },
          {
            gate: 'menu-flyout',
            claim: 'An open fly-out stays open while the pointer moves to another entry',
            value: 'still on screen with the pointer two rows away (7.28.0: gone)',
            since: '7.29.0',
          },
          {
            gate: 'menu-flyout',
            claim: 'A fly-out opens beside the menu, so it covers no entry of its own menu',
            value: 'menu x 734–914, panel x 911–1091 — 3px of overlap on a 180px panel',
            since: '7.29.0',
          },
        ],
        inputs: [
          {
            name: 'strctContextMenu',
            type: 'StrctMenuItem[]',
            description:
              "Menu data: `{ label; icon?; critical?; disabled?; hint?; divider?; children?; action? }[]`. Required (directive). `hint` is a short explanation — typically why a disabled entry is unavailable — shown as the tooltip and read as the entry's description; never inline, so the menu keeps its width. The same field works in strct-menubar and strct-split-button.",
          },
          {
            name: 'strctContextMenuData',
            type: 'unknown',
            default: 'undefined',
            description: "Payload passed to each item's `action`.",
          },
          {
            name: 'StrctMenuService.open({ anchor, placement, offset })',
            type: `Element | DOMRect · 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'right-start' | 'left-start' · number`,
            default: `'bottom-start' · 4`,
            description:
              'A menu opened from a control never covers it. Pass `anchor` instead of `x` / `y` and the menu is measured after it renders, then placed against the control — flipping to the other side when the preferred one has no room, clamped on the cross axis, and hidden for the frame it is measured in. Focus returns to the anchor on close. `x` / `y` calls are unchanged.',
          },
        ],
        outputs: [
          {
            name: 'menuSelect',
            type: 'StrctMenuItem',
            description: 'Fired with the chosen item (directive).',
          },
        ],
        do: [
          'Prefer the directive for per-object, data-driven menus (e.g. one menu per tree node).',
          'Add submenus via item `children`.',
          'Say why an entry is disabled with `hint` — keep the label the action\'s name ("Clone", not "Clone — VM must be powered off").',
        ],
        dont: [
          'Do not hide the only way to perform an action behind a right-click menu.',
          "Do not put a disabled entry's reason in its label; it widens the menu and makes it hard to scan.",
        ],
        a11y: [
          'Portaled to the body; positioned by real size; full keyboard support (↑/↓/→/←/Enter/Esc, roving tabindex); closes on outside click / Escape / scroll / resize.',
          'An anchored menu returns focus to the control it was opened from.',
          'Disabled entries use aria-disabled, not the native attribute. One WITH a hint stays keyboard-reachable so its reason is announced (aria-describedby); one without is skipped. Neither can be activated.',
        ],
      },
    ],
  },
];

/** Flat, ordered list of every component (drives prev / next + search). */
export const ALL_COMPONENTS: (DocComponent & { category: DocCategory })[] = DOCS.flatMap((cat) =>
  cat.components.map((c) => ({ ...c, category: cat })),
);

export const COMPONENT_COUNT = ALL_COMPONENTS.filter((c) => !c.utility).length;

export function findComponent(id: string) {
  return ALL_COMPONENTS.find((c) => c.id === id) ?? null;
}

/** Guide pages shown above the component categories in the sidebar. */
export interface GuideLink {
  label: string;
  path: string;
}
export const GUIDES: { id: string; label: string; icon: string; items: GuideLink[] } = {
  id: 'foundations',
  label: 'Foundations',
  icon: 'book',
  items: [
    { label: 'Get started', path: '/get-started' },
    { label: 'Theming', path: '/foundations/theming' },
    { label: 'Icons', path: '/foundations/icons' },
    { label: 'Control heights', path: '/foundations/controls' },
    { label: 'Labels', path: '/foundations/labels' },
    { label: 'Playground', path: '/playground' },
    { label: 'Theme playground', path: '/theme-playground' },
    { label: 'Guidelines', path: '/guidelines' },
  ],
};

/** End-to-end example pages composed from the library (datacenter console). */
export const SCENARIOS: { id: string; label: string; icon: string; items: GuideLink[] } = {
  id: 'scenarios',
  label: 'Scenarios',
  icon: 'datacenter',
  items: [
    { label: 'Dashboard', path: '/scenarios/dashboard' },
    { label: 'Inventory', path: '/scenarios/inventory' },
    { label: 'Host detail', path: '/scenarios/host' },
    { label: 'Fabric', path: '/scenarios/fabric' },
    { label: 'VM settings', path: '/scenarios/vm-settings' },
    { label: 'New cluster', path: '/scenarios/new-cluster' },
    { label: 'Alerts', path: '/scenarios/alerts' },
    { label: 'Empty & errors', path: '/scenarios/states' },
  ],
};
