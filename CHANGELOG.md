# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [8.11.0] - 2026-12-30

Eighteen items filed by HyperStruct against 8.10.0 (FR-97 to FR-103): a grid
inside a form, locked rows, and the places 8.10's contrast rules had not yet
reached. Two defaults change; both are listed first.

### Changed

- **`<button strct-button>` without a `type` is now `type="button"`**
  (FR-100-03). The platform's default for a button in a form is `submit`, and
  Enter in any field of that form presses the first one. A button that is meant
  to submit must say `type="submit"`; one that already does is untouched, and so
  is `<a strct-button>`. **If a form of yours relied on an untyped
  `strct-button` to submit it, give that button `type="submit"`.**
- **Focus on a field is a second pixel of edge**, and so is `aria-invalid`
  (FR-97-02, FR-97-04). Since 8.10 a field has an edge at rest, so both states
  had become a change of that edge's colour only: 1.16-1.28:1 for invalid in the
  dark themes, and 1.13-1.49:1 for focus under an app's own accent in the light
  ones. Nothing moves: the pixel is drawn inside the box. A checkbox, a radio
  and a switch show keyboard focus as a 2px ring in `--acc`, where they had an
  18% halo and nothing else.
- **A native `select[strctInput]` draws its chevron in `--t2`** (FR-97-06). It
  was a picture with a fixed `#888` stroke, 2.83-2.86:1 on a light field.
  `--strct-select-ink` overrides it.
- **Nine status values moved a little, so a status colour is text on every
  surface** (FR-97-03): 4.5:1 on `--bg-0` to `--bg-3` and on its own tint, where
  8.10 held `--bg-1` only. None moved more than ΔE 5.2. See "Changed tokens".
- **`prefers-contrast: more` raises all three text tiers in the palette's own
  ink** (FR-97-01). It raised `--t2` and `--t3` in plain black or white and left
  `--t1` tinted, so in ember light and sage light secondary text was stronger
  than primary (13.5 against 11.1:1).
- **The `[data-accent]` example is `#3f51a8` / `#8f9be8`** (FR-97-05). The teal
  it was sat ΔE 3.7-10.7 from the new `--success`, and its light value was
  3.1:1 on the page ground. The status hues are now stated as reserved: an
  app's accent stays ΔE 20 (CIE76) from the three, with and without a red-green
  deficiency.

### Added

- **`(unpicked)` on `strct-combobox`** (FR-99-03): fires when the list closes
  over text that was typed and neither picked nor committed, with that text
  trimmed. The box still goes back to its value; what to do with the text is the
  consumer's. Not fired for the value's own label.
- **`styles/tokens.json` in the package** (FR-97-07): the resolved value of
  every colour token for each of the six schemes, by default and under
  `prefers-contrast: more`, the derived accent tints included.
- **`npx strct-check-accent '<colour>' --light|--dark`** (FR-97-07): holds an
  app's accent to the arithmetic the palettes are held to and exits 1 when it
  fails — contrast on `--bg-0/1/2`, and ΔE from each status colour with full
  colour vision and under deuteranopia and protanopia. It prints, without
  judging them, the contrast on `--hdr` and how far a focused edge stands from
  the resting one. `--palette`, `--more-contrast` and `--json` narrow or shape
  the output.
- **`[strctDatagridActionBar]` lays its children out** in a row with a gap that
  follows `toolbarSize` (FR-101-01). The rule has no specificity, so a class of
  your own still decides. A `display: flex; gap: 8px` written for it can go.

### Fixed

- **Enter in a number cell submitted the form around the grid** (FR-100-01),
  which pressed that form's first submit button. The Enter that commits a cell
  is now spent on it, for every editor.
- **After Enter in a text cell the focus fell to the page** (FR-100-02): the
  same Enter reached the cell and opened the editor again, and two timeouts
  crossed. The cell keeps the focus and the arrow keys go on from it.
- **A Shift range selected rows that `rowSelectable` locked** (FR-99-01). The
  range now passes over them in both directions, as select-all always did.
- **With a locked row on the page the header checkbox could select but never
  clear** (FR-99-02), and "Select all N" was never offered. "All" is judged over
  the rows that can be picked, and the hint counts those.
- **The boxes of the column chooser had no accessible name** (FR-102-01), and
  **a long chooser opened past the top of the window** (FR-102-02). Each box is
  named after its column; the menu measures its room when it opens, opens
  downward when there is more room below, and scrolls inside.
- **The text of a blank cell stood 22px out of its column** (FR-103-01): an
  earlier "no rows" rule still held the class name.
- **A bounded, virtual or sticky grid with no toolbar or no footer painted
  square corners over its rounded frame** (FR-98-01). The scroll container takes
  the corner. A band above the rows, an open pane and a `flush` grid are left
  as they were.

### Changed tokens

Every resolved colour value that differs from 8.10.0, from
`node scripts/tokens.mjs --diff v8.10.0`. A release that moves one lists it here.

| Token           | Scheme                      | v8.10.0                     | Now                         |
| --------------- | --------------------------- | --------------------------- | --------------------------- |
| `--critical-bg` | arctic-dark                 | `rgba(201, 116, 101, 0.12)` | `rgba(211, 126, 107, 0.12)` |
| `--critical-bg` | ember-dark                  | `rgba(205, 120, 96, 0.12)`  | `rgba(210, 125, 97, 0.12)`  |
| `--critical-bg` | sage-dark                   | `rgba(193, 118, 104, 0.12)` | `rgba(206, 128, 108, 0.12)` |
| `--critical`    | arctic-dark                 | `#c97465`                   | `#d37e6b`                   |
| `--critical`    | ember-dark                  | `#cd7860`                   | `#d27d61`                   |
| `--critical`    | sage-dark                   | `#c17668`                   | `#ce806c`                   |
| `--success-bg`  | arctic-dark                 | `rgba(107, 190, 164, 0.12)` | `rgba(109, 194, 170, 0.12)` |
| `--success-bg`  | arctic-light                | `rgba(22, 118, 99, 0.12)`   | `rgba(11, 115, 100, 0.12)`  |
| `--success-bg`  | ember-dark                  | `rgba(120, 193, 157, 0.12)` | `rgba(122, 195, 159, 0.12)` |
| `--success-bg`  | ember-light                 | `rgba(12, 119, 91, 0.12)`   | `rgba(0, 115, 94, 0.12)`    |
| `--success-bg`  | sage-dark                   | `rgba(114, 192, 167, 0.12)` | `rgba(114, 194, 171, 0.12)` |
| `--success-bg`  | sage-light                  | `rgba(0, 118, 94, 0.12)`    | `rgba(0, 115, 95, 0.12)`    |
| `--success`     | arctic-dark                 | `#6bbea4`                   | `#6dc2aa`                   |
| `--success`     | arctic-light                | `#167663`                   | `#0b7364`                   |
| `--success`     | ember-dark                  | `#78c19d`                   | `#7ac39f`                   |
| `--success`     | ember-light                 | `#0c775b`                   | `#00735e`                   |
| `--success`     | sage-dark                   | `#72c0a7`                   | `#72c2ab`                   |
| `--success`     | sage-light                  | `#00765e`                   | `#00735f`                   |
| `--t1`          | arctic-dark, more contrast  | `rgba(255, 255, 255, 0.9)`  | `rgba(255, 255, 255, 1)`    |
| `--t1`          | arctic-light, more contrast | `rgba(0, 0, 0, 0.9)`        | `rgba(0, 0, 0, 1)`          |
| `--t1`          | ember-dark, more contrast   | `rgba(255, 240, 220, 0.88)` | `rgba(255, 240, 220, 1)`    |
| `--t1`          | ember-light, more contrast  | `rgba(50, 35, 20, 0.9)`     | `rgba(50, 35, 20, 1)`       |
| `--t1`          | sage-dark, more contrast    | `rgba(220, 242, 230, 0.88)` | `rgba(220, 242, 230, 1)`    |
| `--t1`          | sage-light, more contrast   | `rgba(18, 45, 30, 0.9)`     | `rgba(18, 45, 30, 1)`       |
| `--t2`          | arctic-dark, more contrast  | `rgba(255, 255, 255, 0.78)` | `rgba(255, 255, 255, 0.86)` |
| `--t2`          | arctic-light, more contrast | `rgba(0, 0, 0, 0.82)`       | `rgba(0, 0, 0, 0.86)`       |
| `--t2`          | ember-dark, more contrast   | `rgba(255, 255, 255, 0.78)` | `rgba(255, 235, 210, 0.87)` |
| `--t2`          | ember-light, more contrast  | `rgba(0, 0, 0, 0.82)`       | `rgba(60, 40, 20, 0.93)`    |
| `--t2`          | sage-dark, more contrast    | `rgba(255, 255, 255, 0.78)` | `rgba(210, 235, 220, 0.89)` |
| `--t2`          | sage-light, more contrast   | `rgba(0, 0, 0, 0.82)`       | `rgba(25, 55, 38, 0.95)`    |
| `--t3`          | arctic-dark, more contrast  | `rgba(255, 255, 255, 0.62)` | `rgba(255, 255, 255, 0.73)` |
| `--t3`          | arctic-light, more contrast | `rgba(0, 0, 0, 0.7)`        | `rgba(0, 0, 0, 0.78)`       |
| `--t3`          | ember-dark, more contrast   | `rgba(255, 255, 255, 0.62)` | `rgba(255, 230, 200, 0.75)` |
| `--t3`          | ember-light, more contrast  | `rgba(0, 0, 0, 0.7)`        | `rgba(70, 50, 30, 0.88)`    |
| `--t3`          | sage-dark, more contrast    | `rgba(255, 255, 255, 0.62)` | `rgba(200, 228, 215, 0.78)` |
| `--t3`          | sage-light, more contrast   | `rgba(0, 0, 0, 0.7)`        | `rgba(30, 60, 42, 0.88)`    |
| `--warning-bg`  | arctic-light                | `rgba(125, 103, 18, 0.12)`  | `rgba(122, 100, 12, 0.12)`  |
| `--warning-bg`  | ember-light                 | `rgba(127, 100, 7, 0.12)`   | `rgba(125, 98, 4, 0.12)`    |
| `--warning`     | arctic-light                | `#7d6712`                   | `#7a640c`                   |
| `--warning`     | ember-light                 | `#7f6407`                   | `#7d6204`                   |

### Measured

- `scripts/grid-in-a-form.mjs` (new) types into the docs site's grid in Chrome
  with real keys: 39 checks. Against the 8.10.0 library 19 of them fail. The focus
  after Enter in a text cell (FR-100-02) did not fail there in this gate; the
  spec that reads where the Enter goes does.
- `scripts/control-boundary.mjs` reads focus under a `[data-accent]`, an
  invalid field and the select's chevron, and no longer counts a translucent
  halo as a sign of focus: 1,590 controls. Against 8.10.0 it reports 60 problems.
- `scripts/colour-roles.mjs` holds a status colour on five grounds, the tiers
  under `prefers-contrast: more`, and the documented accent. Against the 8.10.0
  tokens it reports 36 problems.
- `scripts/tokens.mjs` (new) fails when `tokens.json` is not what the SCSS
  resolves to. 15 new specs, 1,727 in all.

## [8.10.0] - 2026-12-23

A design pass over what the eye uses to find things: where a control is, which
of three verdicts a colour is, which text matters more, and what can be dragged.
No API changes; every screen looks a little different.

### Changed

- **Every control you type into or tick has an edge at rest.** WCAG 1.4.11 asks
  3:1 of the line that says where a control is, and no control at rest had one:
  a text field drew no border and its fill stood 1.05-1.24:1 from what was
  behind it, and an unticked checkbox, a radio and a switch's track were drawn
  in the strongest divider colour, 1.2-1.7:1. They are now edged in a new token,
  `--b-control`: the field skin (`.strct-control`, so input, textarea, select,
  number, password, date, mask, the select and tree-select triggers), combobox,
  searchbox, one-time-code boxes, chips, the datetime picker's time selects, a
  field with a prefix or suffix, the chat composer, the file drop zone, the time
  range's own inputs, the datagrid's filter input, and the checkbox, radio and
  toggle. Hover takes the edge one step up (`--b-control-h`); focus and invalid
  keep the accent and the critical colour.
- **This changes a rule 7.0 made.** FR-67-05 told a field from a button by
  taking the field's border away: "a field is a recess, a button is a solid".
  A recess with no edge is what failed 1.4.11. The field keeps its sunk fill and
  gains an edge about twice as strong as a neutral button's, and
  `scripts/weight-ladder.mjs` now holds that difference instead of the missing
  border.
- **Focus on those boxes is the full accent.** Eight of them marked focus with
  `--acc50`, which over a field is the same grey as the new resting edge. They
  take `--acc`, as the field skin always did.
- **Success, warning and critical can be told apart without red against
  green.** The three differed almost only on that axis: under a deuteranopia
  simulation success and critical sat ΔE 4-7 apart in all six schemes. The
  green now leans to teal, the amber is a step lighter, and in the light themes
  the red is the darkest of the three. Every pair is at least ΔE 20 (CIE76)
  under deuteranopia and protanopia, in every scheme, and no colour lost
  contrast on a surface it is read on.
- **Three text tiers that are three.** `--t2` and `--t3` read as one: 5.4 and
  4.9:1 on a dark card. `--t2` is stronger (7.6-9.2:1 on the card across the
  six schemes) and `--t3` is where it was, so a label and a hint are different
  things again. `--b2` and `--b3` are a step darker (1.26-1.45 and 1.53-1.98:1
  from the card), and the page ground is a step further from the card on it
  (1.22:1 dark, 1.26:1 light).
- **Three font weights, not five.** The library wrote 650 in 5 places and 700
  in 13, and one file drew both: the embedded faces are 400, 500, 600 and 700,
  so the browser drew 650 with the 700 file (the same text is 488.17px wide at
  either). Those are now 600, which is the weight a title has everywhere else.
- **A card's title is one step above the text it heads**: `--text-lg`, 15px,
  whether it is passed as `heading` or projected into the header. At 13px it
  was the size of the body and only its weight said it was a title. A badge or
  a `[strctCardHeaderMeta]` beside the title keeps its size, and so does an
  overline header.
- **A table header is a label**: 500 with the capitals let out to 0.05em, in
  `strct-datagrid` and `strct-table`. It was 600 at 0.4px.
- **A tone rail is a straight bar.** On an alert, a toast, a hero, a card and a
  metric tile it was the leading border, 3-5px wide, and a border follows the
  corner it meets: round a 10px radius it bent into a hook at each end. It is
  now a bar inside the leading edge that stops short of both corners; in a box
  too low for that, a one-line alert, it takes the middle half. The 3 / 4 / 5px
  severity step is unchanged. The text of a toned box starts 2-4px further left
  than it did, and at the same x whatever the tone.
- **Every button has the field's corner**: `sm` and `mini` were 4px beside a
  field of the same height at 6px.
- **A column's resize handle can be seen and hit.** It was 4px wide and drew
  nothing until the pointer was on it. It is 9px to aim at and draws a 1px rule
  on the edge of every column that can be resized, and of no other; under the
  pointer, focused or held, the rule runs the header's height in the accent.
- **A header that can be dragged says so**: six dots in its leading padding on
  hover and on focus, and always on a screen that cannot hover. The label does
  not move when they arrive.
- **A splitter's grip is a 4 x 32px pill** in `--t3`. It was a 1.5px hairline in
  `--b2`, 1.2-1.4:1 from the panes.

### Added

- **`--b-control` and `--b-control-h`**, in all six schemes and under
  `prefers-contrast: more`: the edge of a control a person operates, as distinct
  from `--b1..--b3`, which are dividers. The smallest alpha of each scheme's
  border ink that reaches 3.1:1 against what is inside the box and what is
  around it, for every surface a control is filled with on every surface it
  sits on.

### Fixed

- The type scale table on the docs site's overview page gave `--text-lg` as
  14px, `--text-xl` as 16px and `--text-3xl` as 26px, and left `--text-xs` out.
  They are 15, 18, 28 and 11px.
- Eleven line-heights written as `1.5` and `1.2` are `--leading-normal` and
  `--leading-tight`, which is what those tokens are. Nothing moves.

### Measured

- `scripts/control-boundary.mjs` is new, and CI runs it: every form control on
  all 129 pages of the docs site, in six schemes, has to map to a box the gate
  knows and that box's edge has to be 3:1 against what is inside and around it.
  1,554 controls, the weakest 3.12:1; on 8.9.1 it reports 1,452 problems and a
  weakest of 1.05:1. A kind of control it has no row for fails, and it first
  weakens one field and adds one stranger and has to catch both. It also
  focuses one of each of the 14 kinds of box in every scheme and fails if the
  only sign of focus is an edge under 1.5:1 from the resting one.
- `scripts/grip-visible.mjs` is new, and CI runs it: 164 checks with a real
  pointer, 140 of which fail on 8.9.1. A headless browser has no mouse, so to
  it `(hover: none)` is true and a mark meant for touch screens reads as the
  resting state; the gate gives the browser a mouse, and takes it away again
  for the touch case. The visual baselines are shot with the mouse.
- `scripts/colour-roles.mjs` holds two more things in all six schemes: every
  pair of verdicts at ΔE 20 under both simulations (the closest is 20.2), and
  each text tier at 1.3 times the contrast of the next (the smallest step is
  1.36). On 8.9.1 it reports 28 problems: the closest pair is ΔE 4.1 and the
  smallest tier step 1.09.
- `scripts/weight-ladder.mjs` (259 to 335 checks, 92 of which fail on 8.9.1) holds
  the new field rule — an edge of 3:1, 1.5 times a neutral button's, over
  another fill — that a rail is a straight bar clear of its corners, and that
  a card's title is larger than its body both ways it can be given. The first
  version of that last change sized the heading element only; every projected
  title stayed 13px, and it was a reading in Chrome that said so.
- `scripts/alert-stack.mjs` (89 to 95 checks) now reads that the bar's rail is
  drawn, 5px and critical before it asks whether it stays that way. A rail
  that is not there has a colour and a width too, and they do not change
  either: the old check passed on a build with no rail at all.
- Not held by a gate, read once in Chrome: the time range's inputs and the
  datagrid's filter input live inside popovers that are closed at rest; opened,
  their edges are 3.45-3.89:1 in the six schemes.
- Not changed, and why: a range slider, a knob, a segmented control, a rating,
  the datagrid's native selection radio and the command palette's input are
  not boxes with an edge, and `control-boundary` lists each with its reason.
  Letter-spacing has no scale to bind to, so its fifteen values stay as written.
- No new specs, 1,712 as before: every change here is in what the browser
  draws, and jsdom has no layout and no computed colour. The claims are held by
  the gates above.
- 126 of the 132 visual baselines are reshot. 77 had moved past the gate's
  threshold, 8 of them in size: a page of cards is taller by its titles.

## [8.9.1] - 2026-12-23

Three things the library did that nobody had asked it to do. No API changes.

### Fixed

- **`strct-shell` no longer writes an error into the app's console.** Every
  app whose navigation is drawn a frame after its content got "ResizeObserver
  loop completed with undelivered notifications" once per page load: 127 of
  this site's 129 pages. It broke nothing, and it is the kind of line that
  teaches people to stop reading their console. The shell began watching a
  region that arrived late from inside its own ResizeObserver callback, which
  the browser cannot deliver in the same pass. It now learns of a new region
  from the change to its list of children. A region that is removed is no
  longer watched, and its column leaves `leadColumns` at once instead of at
  the next resize.
- **Escape on a wiring detail card dismisses it, and nothing takes its place.**
  The card lies over other ports. When Escape took it away the pointer was on
  one of them, and 300ms later that port's card opened where the dismissed one
  had been, although the pointer had not moved (WCAG 1.4.13). Hover now sleeps
  from the Escape until the pointer really moves; the port it is on by then
  gets its card after the usual rest. Focus opens a card at once, as before.
- **A wiring detail card no longer closes as the pointer reaches it.** Leaving
  a port starts a 160ms grace in which the pointer can travel to the card. A
  second leave inside that grace, which is what crossing a port with no card
  of its own gives, started a new grace over the first, and the first could no
  longer be cancelled: it ran out with the pointer already on the card, or
  closed a card that focus had opened since. Every leave now cancels the grace
  before it.

### Changed

- **The datagrid's and the wiring map's styles are in files by concern**, three
  and four of them. As single sheets they were 19.6 and 19.0 kB of the 20 kB at
  which this repository's build fails, and the wiring map's was a thousand
  lines inside its component. No rule changed and the package is no smaller:
  the rules the browser ends up with are the ones 8.9.0 gave it, 939 on the
  datagrid page and 858 on the wiring page, in the same order.

### Measured

- `scripts/console-quiet.mjs` is new, and CI runs it: every page of the docs in
  the production build, in six windows, has to load and come to rest without an
  uncaught error, a `console.error`, a `console.warn` or a browser error. It
  fails 8.9.0 on 127 pages and passes on 129 here. It first throws, logs and
  warns on purpose and has to hear all three, because a gate that passes on
  silence passes when it is deaf.
- `scripts/wiring-detail.mjs` (16 to 17 checks) reads the map once it has come
  to rest after Escape instead of 200ms after it, which is how the second card
  went unseen: 1 card drawn on 8.9.0, none here, and the card of the port under
  the pointer one pixel of movement later.
- `scripts/wiring-panel.mjs` no longer waits 200ms before it focuses a port a
  second time, which is the wait the leaked grace hid behind: 2 of 3 cards on
  8.9.0 in three runs of three, 3 of 3 here.
- Nine new specs, 1,712 in all. Each of the three fixes has one that fails on
  8.9.0.

## [8.9.0] - 2026-12-23

A wiring map drawn as a patch panel: hosts in a row above, switches as
faceplates below, one curved cable from each host port down to its switch port
(FR-96).

### Added

- **`orientation="vertical"` on `strct-wiring`.** The devices of a column stand
  side by side in a row, with their ports along the edge that faces the run, and
  a cable leaves and arrives straight up and down. ← and → walk a row, ↑ and ↓
  follow the cable (FR-96-01).
- **`group` on a `StrctWiringPort`** draws the ports that share it in one
  labelled box, in either orientation (FR-96-02).
- **`faceplate` on a `StrctWiringNode`** draws every socket the device has,
  filled where it has a port and empty elsewhere, in blocks. Their labels are
  drawn where they fit and the rest show on hover and on focus. A port that no
  slot names is drawn after them, so a wrong list hides no cable (FR-96-03).
- **`line` on a `StrctWiringLink`**, `solid`, `dashed`, `dotted` or
  `thin-dashed`, and **`tone="none"`** on the component, which draws everything
  in the text colour (FR-96-04). `style` keeps working.
- **`mark` and `markLabel` on a `StrctWiringPort`**: a !, a ?, a clock or a ring
  beside the port, or the port drawn hollow. The label is hover text and is read
  out with the port (FR-96-05).
- **`[(picked)]`**, a device id. Its cables are drawn strong and the others
  recede. Binding it, to `null` or to an id, makes the device heads of a
  `navigable` map something to press (FR-96-06).

A map that uses none of these draws exactly as it did.

### Fixed

- **A map whose devices arrive after it is first drawn follows its container.**
  It watched the size of the rows that were there at first, so an app that loads
  its devices later kept cables where the ports had been before a resize.
- **A port the page has to scroll to shows its detail card.** Focus scrolled the
  port into view and the scroll closed the card before it was drawn, so the
  keyboard reached the port and its card never appeared. A scroll now closes the
  card only when it moves the port.

### Measured

- `scripts/wiring-panel.mjs` (47 checks) reads both demos in Chrome: where each
  cable starts and ends, eight hosts in 1200px, 54 sockets in two blocks, the
  lines and marks off the luminance of a screenshot, real keys on every stop,
  and the names in the accessibility tree.
- The four horizontal maps of the docs, at three widths in two themes, are the
  same 24 images as in 8.8.0, byte for byte.

## [8.8.0] - 2026-12-23

A section menu that scrolls inside its own box. The host is an inline element
with no rule of its own, so an app that gave it a `max-height` and an
`overflow` got neither, with nothing to say why: 257px of menu in a 90px box
spilled 167px. It took a `display` beside them.

### Added

- **`scrollable` on `strct-section-menu`.** The menu scrolls in its own box
  when it is taller than the room it has. In a flex column, or in a parent with
  a set height, nothing else is needed; in any other parent, give the element a
  `max-height`. The active item is brought into view when it changes, without
  moving the page, and a menu whose sections refresh is not pulled back from
  where it was scrolled to.

It is off by default. An `overflow` on every menu would also let a flex column
squeeze one that keeps its height today.

### Measured

- `scripts/settings-density.mjs` (29 to 39 checks) scrolls it in Chrome in
  three kinds of parent. Two of the new checks fail without the `display`, and
  one fails when the item is revealed with `scrollIntoView`, which moves the
  page 87px.

## [8.7.0] - 2026-12-23

A wiring map with more devices than fit open at once. With 32 hosts of four
adapters `strct-wiring` drew 128 cables at full strength and no single one
could be followed (FR-95).

### Added

- **`collapsed` on a `StrctWiringNode`** draws the device as its head only:
  icon, name and a tone dot, one line tall. The dot is the device's own new
  `status`, or the worst tone among its ports (FR-95-01).
- **Cables of a collapsed device land on its head**, and all the cables between
  the same two ends are one line in the worst tone of the group (FR-95-02). A
  port in `warning` or `critical` counts towards that tone, because its own dot
  is not drawn. The line keeps a label only when every cable in it has the same
  one, and a click on it selects the worst cable in it.
- **`muted` on a `StrctWiringLink`** draws the cable thinner and faint, in its
  own tone, without its label and under the ones being read (FR-95-03).
- **`(nodeActivate)`** emits the device whose head was clicked or took Enter or
  Space, open or closed (FR-95-04). Focus stays on the head when the app opens
  the device. It needs `navigable`, and at least one device that sets
  `collapsed` to `true` or `false`; the heads are then stops for the arrow keys
  as well.

A map that sets neither draws exactly as it did, and its arrow keys walk the
ports only.

### Measured

- `scripts/wiring-compact.mjs` (gate 42, 29 checks): 32 closed hosts and 4
  closed switches are 857px tall, one head every 26px, 64 lines for 128 cables.
- The three maps the docs site already had were compared with 8.5.0 element by
  element in both themes, position, path and paint: 283 elements, no difference.

## [8.6.0] - 2026-12-23

A face for the data. `--mono` had two meanings, code and readings, so an app
that keeps the monospace face for code blocks only had to turn it off
everywhere and put it back on each code surface by tag name (FR-94-01).

### Added

- **`--font-data`**, the face readings wear: axis ticks, one-time-code boxes,
  counts, file sizes, range values, key hints, inline code and every opt-in
  `mono` variant. It starts as `var(--mono)`, so nothing moves until an app
  sets it. `--font-data: var(--font)` on `:root` leaves the monospace face to
  `strct-code`, `strct-diff`, `strct-log-viewer`, markdown's fenced blocks and
  any plain `<pre><code>`.
- `font-variant-numeric: tabular-nums` on the readings whose digits line up.
  **The bundled DM Sans has no tabular figures**, so in that face the rule
  changes nothing and digits keep their own widths; it takes effect in a face
  that has them.

### Fixed

- **An exported chart draws its labels in the faces the screen uses**
  (FR-94-02). `toSVG()` and `toPNG()` wrote the generic `monospace` on every
  label. Y ticks now carry `--font-data`; x labels carry the body face, which
  is what the screen always drew them in, so an exported x axis looks
  different from 8.5.0 without any setting.

### Measured

- `scripts/data-face.mjs` (gate 41, 281 checks) reads the computed face of
  every element on all 129 pages of the docs site, before and after the
  switch. 141 of the checks fail on 8.5.0. As shipped, every computed
  `font-family` is the one 8.5.0 had.

## [8.5.0] - 2026-12-20

A glass you can read through. The glass variant blurs by 10px over a 38% black
wash, which is right for a glass meant to **hide** what is behind it while a
question is answered. It is wrong for a modal that stands for a state of the
whole app: HyperStruct puts its whole interface behind glass while the
appliance does not answer, and the values behind the glass are the last ones it
read — exactly what the operator still needs while they wait (FR-93-01).

### Added

- **`[glassStrength]="'light'"` on `strct-modal`** — 1.5px of blur over an 18%
  wash of the theme's own ground, instead of 10px over black. `'frosted'` is
  still the default and is byte-for-byte what the glass has always been.
- **A sheen and an edge, on both strengths.** The overlay was flat, so it read
  as a dim layer rather than as a sheet of glass: it now carries one diagonal
  band of light across it and an inset rim, light at the top and dark at the
  bottom so the sheet reads in a light theme and in a dark one from the same
  two rules. Nothing in either moves, which is this component's whole answer to
  `prefers-reduced-motion` — there is no animation on it to turn off.
- **`[shape]="'capsule'"`** — the panel as an object floating on the glass
  rather than a dialog cut into it: no border, the new `--radius-2xl`, an inset
  rim.
- **`[closable]="false"`** — the **person** may not close it. It removes the
  head's X, which is the only close affordance the chrome draws, so a modal
  that must not be closed no longer has to go `chromeless` to lose it and does
  not then inherit the wizard's width.
- **`--radius-2xl: 26px`** on the scale — the only radius above `--radius-xl`,
  and a real step on the ramp at 1.86x it. The radius gate takes literals, so a
  one-off 26px in a stylesheet is exactly what it exists to refuse.

### Measured

- `scripts/glass-readable.mjs` (gate 40, 86 checks) composites the glass in a
  real browser in **all six schemes** and reads the pixels, because a
  `backdrop-filter` happens in the compositor and no computed style reports
  what it did. 13px text behind the light glass keeps **7.0%** of its stroke
  detail in the dark schemes and **20.8%** in the light ones, against **1.2%**
  and **3.8%** through the frosted glass — 5.1x to 5.8x more. **26 of the 86
  fail without the light recipe**, 24 without the sheen and the rim.
- It measures stroke detail, not a contrast ratio. A blur is a low-pass filter
  and that band is what it takes; a contrast ratio is defined for a solid
  colour on a solid colour, and holding composited pixels to the 4.5:1 bar
  would fail a glass with half a pixel of blur in it. The first cut of this
  gate did exactly that, and reported the shipped glass at 1.62:1.
- The floor is the filed report's own A/B rather than a number chosen here: the
  gate also composites the blur that report's operator looked at and
  **rejected** (`blur(4px) brightness(.8)`, "13px text not readable"), on the
  same page in the same scheme. The light glass keeps **2.8x to 4.1x** what
  that recipe keeps, in every scheme.

### Noted

- The report asks for a glass over "four palettes × two themes". The library
  has **three** palettes, each in two themes; all six are read.
- The report's first suggestion — that a **non-dismissible** modal should draw
  no close button — is not what this ships, because `dismissible` here is off
  by default and governs only the backdrop and Escape: a modal closes through
  its X. Reading it that way would have taken the only close path away from
  **8 of the 11** modals on this site alone — the 10 that are not dismissible,
  less the 2 that ask not to be closable. Its own parenthetical names the
  answer, and `closable` is it.
- Measured and worth knowing: a dark theme keeps about a third of the stroke
  detail a light one does through the same glass, for every recipe. It is the
  same asymmetry the report hit when 1.5px over `brightness(.8)` left its 11px
  grey text weak in dark and `.92` fixed it.

## [8.4.0] - 2026-12-11

A grid can be its frame. `[maxHeight]="'fill'"` is a ceiling: it bounds a long
grid to the space left in its pane, and leaves a short one as short as its
rows. That is right for a grid in a page, where empty space under a four-row
list is wasted, and wrong for the one grid that **is** a pane's whole content.
With one task in a 400px docked pane, the grid stopped after its single row
and put its horizontal scrollbar and its footer in the middle of the pane,
with empty pane underneath.

### Added

- **`[height]="'fill'"` on `strct-datagrid`: this grid is its frame**
  (FR-92-01). It takes the whole height of whatever holds it, the rows scroll
  inside, and the horizontal scrollbar and the footer sit at the frame's
  bottom edge. `'100%'` is a synonym and a bare `height` means the same.
  Measured at three frame heights, with 0, 1 and 200 rows: **398px in a 398px
  frame, 248 in 248, 598 in 598**, both edges within 1px of the frame's own.

  It is CSS, not a measurement — the host becomes a column flex box of the
  frame's height and the browser does the arithmetic. So it is continuous
  rather than one frame behind, it survives SSR, and it works in a frame that
  **clips** rather than scrolls: a fixed-height card or a split pane has no
  scrolling ancestor, and a height read off one could not have been right
  there at all.

  Deliberately not a `provideStrctDatagridDefaults` key. `maxHeight: 'fill'`
  is a policy an app can hold for all 399 of its grids; "this grid is its
  frame" is true of one grid and wrong for every grid in a page.

### Fixed

- **An app-wide `maxHeight: 'fill'` no longer fights a grid that fills its
  frame.** The measured cap is written inline, and an inline `max-height`
  beats the stylesheet — so under the very policy this was filed against, the
  grid would have been pulled back into the middle of its frame. A grid that
  fills its frame now writes no inline cap at all, whatever else was asked
  for, and skips the measurement with it: one `ResizeObserver` over three
  elements and the window, no longer armed for a number nothing reads.

### Measured

- `scripts/fill-height.mjs` grew from 15 checks to **90**, over four frames of
  a set height on `/scenarios/fill-height` — 0 rows, 1 row, 200 rows and a
  failed read, each in a frame that clips and is narrower than its columns, so
  there really is a horizontal scrollbar to place. **29 of the 90 fail on
  8.3.1**: in a 598px frame the grid measured 108px with one row, 132px with
  none, 142px with a failed read and 329px with 200 — the same four numbers at
  every frame height, which is the bug. The frames are dragged by writing
  their height and never reloaded, which is what proves "the same holds at
  both heights without a reload".
- Both new specs are load-bearing, each against a different half of the fix:
  dropping the `fillsFrame` branch from the inline cap fails with
  `expected '320px' to be ''`, and dropping `[height]` from the bounded
  condition fails with
  `expected "strct-dg-host strct-dg-host--fills" to contain "strct-dg-host--bounded"`.

### Noted

- The filed report's reading of `fillMin` was right and the floor is worse
  than it looks: at a 250px frame the 280px floor made the grid **taller than
  its frame**, so a frame that clips simply lost the footer. A grid that fills
  its frame has no floor — there is no page under it to scroll instead, which
  is the only thing a floor was ever for.

## [8.3.1] - 2026-12-09

### Fixed

- **A downloaded chart put its y-axis labels 2px closer to the plot than the
  chart it was a picture of.** The screen's label box ends at the gutter less
  `Y_AXIS_LABEL_GAP` (8px) while `toSVG()` anchored its tick text at the
  gutter less a hard-coded 6. Measured, not inferred: against 8.3.0 the export
  anchors at **x=36** where the screen's box ends at **34**. Both read the one
  constant now, and a spec that fails on 8.3.0 (`expected [ 36 ] to deeply
equal [ 34 ]`) holds them together.

  The font still differs between the two on purpose — a standalone SVG cannot
  resolve `--mono` or `--text-sm`, so the export bakes in `monospace` at 10px
  — which is why the spec checks the anchor rather than the drawn width.

## [8.3.0] - 2026-12-09

An axis label says which unit it is in. `.strct-chart__ytick` had a fixed 34px
box inside a fixed 42px gutter and wrapped freely, so any `axisFormat` that
adds a unit printed a label too wide for it and the label broke at the space:
**"80.0 GB" became "80.0" over "GB"**, and the half-line each piece sat from
the gridline it named was measured at exactly 9px — half of the 18px line box.

### Fixed

- **A y-axis tick label is one line, and the gutter is measured from the
  widest label the axis actually prints** (BUG-91-01). `Y_AXIS_GUTTER` is now
  only a floor: a chart whose labels already fitted keeps the exact 42px
  gutter and 34px label box it had, and nothing that was right moves. Measured
  on the two filed formatters, at two window widths: `"80.0 GB"` takes the
  gutter to **58px** and `"24.0k IOPS"` to **80px** — same data, only the
  formatter differs — with every label **0.00px** off its gridline.
- The gutter follows the label, not the chart: both widths read the same 58 /
  80px. It is capped at a third of the chart's width, because a formatter can
  return anything and a label that leaves no plot is worse than a clipped one.

### Measured

- **27 browser checks** in the new `scripts/chart-axis-units.mjs`, wired into
  CI. **10 of them fail on 8.2.0.** The naive fix fails too, which is the
  point of the gate: `white-space: nowrap` with the gutter left fixed stops
  the wrapping and puts the label's box across the plot instead — **6 checks**
  catch that, and the filed request predicted it in those words.
- **126 visual baselines**, of which only the two `line` page crops move, and
  they move because the page carries a new demo. The 12 other baselines
  `--update` rewrote were measured against unmodified `main` first and drift
  there too (0.034–0.040%), so they were reverted rather than baked in.
- **132 of 132 components still render on a server**: the measurement runs in
  `afterEveryRender`, which never runs there, so SSR renders the floor.
- **1655 specs**, two new. One fails on 8.2.0 (`expected '' to be '34px'`):
  the label box is bound to the gutter now instead of being set in the
  stylesheet. The other guards the y-axis-off case, and passes on 8.2.0 too.

### Noted

Two things the request's own account had slightly off, both in the library's
favour and neither changing the fix:

- It expected the _middle_ of a two-line label to sit half a line below its
  gridline. The box's middle stayed **on** the line — `translateY(-50%)` saw
  to that — and it was the two halves that straddled it, 9px either way.
- It read `"0 B"` as the one label that stayed on one line. True for `"0 B"`,
  but any unit of three characters or more wrapped at **every** value: the
  IOPS fixture broke `"0 IOPS"` onto two lines as well.

## [8.2.0] - 2026-12-09

The library runs where there is no browser. Nothing had ever rendered it on a
server, and it did not survive one: rendered for real in Node — no `window`,
no global `document`, Angular's own server DOM — **39 of 132 components
threw**. This was not a regression; it had never worked.

### Fixed

- **`strct-icon` drew its glyph with `[innerHTML]` on an `<svg>`**, and that
  one line took down every component that shows an icon — 34 of the 39.
  Angular builds `<svg>` with `createElementNS`, and its server DOM
  implements `innerHTML` in the HTML namespace but not in the SVG one. (The
  neighbouring `.strct-icon__raw` span always worked, because a `<span>` is
  in the HTML namespace.)

  The glyph is now drawn as real `<path>` / `<circle>` / `<rect>` /
  `<ellipse>` / `<line>` elements. That is possible because the built-in
  vocabulary is closed — measured across all 200 glyphs: `path` (295),
  `circle` (123), `rect` (84), `ellipse` (2), `line` (1), with no `<g>`, no
  text node and no nesting. **The DOM is unchanged** (`svg > path`, as
  before): 126 visual baselines match at 0.000% drift, and all 200 glyphs
  draw as many shapes on a server as they declare.

  A glyph the component does not model — one an app registered with
  `registerStrctIcon()`, which may hold a `<g>`, a gradient or text — still
  goes through `[innerHTML]` and renders in a browser exactly as it did. The
  parser returns `null` for anything outside the modelled tags and attributes
  rather than dropping part of a glyph silently; that is how `vm`'s dashed
  frame would otherwise have been lost, and a spec caught it.

- **Four reached for a global a server does not have**, all in teardown,
  which is why they needed a destroy to show up: `document.addEventListener`
  in the column-resize and splitter drags and in the hotkeys service,
  `window.removeEventListener` in `strct-knob`, and `requestAnimationFrame`
  in `strct-log-viewer`'s tail-follow effect. They read `inject(DOCUMENT)`
  now — the pattern ten other components already used — and the
  `requestAnimationFrame` one returns early, since there is no frame to wait
  for and nothing to scroll.

### Added

- **A gate: `scripts/ssr.mjs`.** It boots one server application and creates,
  renders and destroys every exported component in it — 132, including the
  four that only exist inside a parent (`strct-header` and
  `strct-vertical-nav` under `strct-shell`, `strct-cascade-column` under
  `strct-cascade-select`, `strct-radio` under `strct-radio-group`), which are
  created under that parent's injector rather than excused. It runs on the
  published bundle, so it checks what consumers install. Measured **39
  failures on 8.1.0, none on this tree**.

  It also refuses to pass quietly: the first version exited 0 with an empty
  report when the harness itself fell over inside the bootstrap, which is the
  worst thing a gate can do. It now says so and fails.

- **[docs/ssr.md](docs/ssr.md)** records what is held, what was fixed, and
  the three limits — an app's own unmodelled glyph, the four nested
  components, and the fact that the gate renders rather than interacts.

`@angular/platform-server` is a devDependency, for the gate. **The library
needs no provider and no configuration to render on a server**, and does not
depend on it.

## [8.1.0] - 2026-12-09

Text an app states once. Every string the library renders was already an
`@Input()`, so one screen could always restate it — but **240 strings across
72 components** carried an English default and not one of them could be set
app-wide. A Turkish application had to repeat `prevLabel`, `nextLabel`,
`regionLabel` and `pageLabel` on every `<strct-pagination>` it rendered. The
three existing `provideStrct*Defaults` functions cover density, height and
orientation — no text at all.

### Added

- **`provideStrctLabels()`** — app-wide text for every label the library
  renders, provided once at the root. `StrctLabels` groups the keys by
  component and documents each one with the English it replaces, which makes
  the interface the whole list of what there is to translate:

  ```ts
  providers: [
    provideStrctLabels({
      pagination: { prevLabel: 'Önceki sayfa', nextLabel: 'Sonraki sayfa' },
      file: { dropLabel: 'Dosyaları buraya sürükleyin', orLabel: 'veya' },
    }),
  ];
  ```

  Three rules, in this order: a binding on the instance wins; with no binding
  the provided value is the default; with no provider the component's own
  English stands. Every key is optional at every level, so an app translates
  what it ships and leaves the rest in English. Measured in Chrome on
  `/foundations/labels`, where the same two components render three times —
  no provider: "Drag files here or browse" / "Pagination" / "Previous page" /
  "Page 1"; under the provider: "Dosyaları buraya sürükleyin veya gözatın" /
  "Sayfalama" / "Önceki sayfa" / "Sayfa 1"; with the same provider plus two
  attributes: "…veya **dosya seçin**" and "**Liste** 1".

- **Three strings that could not be translated at all** now have inputs, so
  they are covered by the same provider: the datepicker's
  `aria-label="Open calendar"` (`openCalendarLabel`), the word between the
  file-drop labels (`orLabel` — a conjunction is not punctuation: "veya" in
  Turkish, "ou" in French), and the command palette's `Esc`
  (`escLabel` — "Échap" in French). They were the only three left: a scan of
  every template in the library finds nothing else it prints itself.

- **Five components take their text as one `labels` object** rather than key
  by key — `strct-datagrid`, `strct-alert-bar`, `strct-steps`,
  `strct-window`, `strct-live-indicator`. For those the provided group sits
  between the built-in defaults and the instance's own
  (`{ ...DG_LABELS, ...provided, ...this.labels() }`), so the three rules hold
  there too.

- **A gate.** `scripts/labels.mjs` asserts that no text input carries a bare
  English default, that every key a component reads exists in `StrctLabels`
  under its own group, that no declared key is unread, and that the five
  objects spread the provided group in the right place. Measured **327
  problems on 8.0.0** — 159 bare defaults across 66 files, 162 keys nothing
  read, the 5 `labels`-object components and datepicker's `aria-label`. None
  on this tree. Nine specs cover the precedence and the three closed holes;
  five of them fail on 8.0.0.

- **`/foundations/labels`** documents it, with the three regimes side by side
  rather than described. The route joined the axe gate, which caught the
  page's own first version: a scrollable `<pre>` with no keyboard access.

**No input, output or exported name is renamed or removed.** Every component
keeps its own English, beside the input it belongs to.

## [8.0.0] - 2026-12-09

Colour means something. For three releases each palette picked its own accent
and two of them picked a colour the status roles already owned — on a sage
screen the primary button, the "98% OK" badge and an unconfigured memory gauge
were one green. Green, amber and red belong to the verdicts now, and the
accent is monochrome. **No input, output or exported name is renamed or
removed**; see [docs/migration-8.md](docs/migration-8.md).

### Changed

- **The accent is no longer a colour.** Measured in OKLab on 7.31.0, `--acc`
  sat ΔE **0.019** from `--success` in `sage-dark` (hue 15°) and 0.034 in
  `sage-light`, and ΔE 0.057–0.065 from `--warning` in both ember schemes. At
  0.019 they are the same colour — about one just-noticeable difference apart.
  Only `arctic` was ever clear of it, at 0.121.

  There was no third way. A rotation that clears the bar lands `ember` in
  lilac (`#b295c9`, 119° away) because warning, critical and success own the
  whole warm half of the wheel; a distinct accent per palette inside the free
  band collapses, with `sage` at 236° reading as `#76a5c2` — arctic's blue.
  And moving the **status** colours instead turns `sage`'s success grey
  (`#4b4b4b`) and ember's warning near-black (`#484d06`).

  So `--acc` is each palette's own hue at a chroma too low to read as a
  colour, at the far end of the lightness range: `#ccd2d9` / `#31363b` for
  arctic, `#d6d0c9` / `#3a342f` for ember, `#cbd3ce` / `#313733` for sage. The
  separation is now ΔE **0.139–0.223**, and the accent's contrast against its
  own surfaces went from 4.66–6.47:1 to **10.25–10.85:1**. The warmth of a
  palette stays where it always was — the surfaces, the borders, the text
  tint — and in the accent's own tint.

- **A link is underlined.** On 7.31.0 the accent stood at **1.72–2.24:1**
  against the body text beside it in five of the six schemes, with
  `text-decoration: none` — under the 3:1 that WCAG 1.4.1 asks of a link told
  apart by colour alone. With a monochrome accent it would be 1.01–1.24:1, so
  the underline is what makes a link a link. Hover thickens it.

- **`strct-gauge` states no verdict unless it is asked to.** `status`
  defaulted to `'accent'`, so an unconfigured meter borrowed the palette's
  colour — and in sage that colour meant "this is fine". It defaults to `null`
  now: `neutral` on its own, `success` when `thresholds` are given and the
  value is under them, because thresholds are what turn a reading into a
  verdict. An **explicit** status is no longer overridden by the healthy
  branch either: a meter asked to be neutral stays neutral.

- **A donut's first default slice carries no verdict.** The slice palette ran
  `--acc` first and then the three statuses, so a ring drew its largest slice
  in the interaction colour. It is `--chart-neutral` now — and deliberately
  not `--chart-1`, which is the amber `#c98500` in ember and would read as a
  warning.

- **`strct-progress`'s `neutral` draws `--chart-neutral`,** not `--t3`, a text
  colour that happened to be grey. The default fill is still the accent: a
  progress bar is how far along a task is, not a reading of a resource.

- **`data-visual="6"` is removed,** as 7.0 said it would be.

### Added

- **`--acc-h`, the accent at the lightness the header needs.** `--hdr` is dark
  in both themes and the light accent sat on it at **2.67–2.85:1**, under the
  3:1 WCAG 1.4.11 asks of a graphical object; the line under `strct-header`
  was drawing at that. `--acc-h` clears **10.05–12.20:1** in all six schemes.

- **A 36th gate, `scripts/colour-roles.mjs`.** It holds ΔE ≥ 0.12 between
  `--acc` and every status role in all six schemes, the 4.5:1 the token file
  already promised on `--bg-0/1/2`, 3:1 for `--acc-h` on `--hdr`, and the link
  underline. It fails on 7.31.0 with ten problems across four schemes.

- **Pixel coverage for the other four schemes.** Every one of the 98 baselines
  was `arctic`, so `ember` and `sage` had none — and the drift this gate
  measures with `MAX_MEAN_DRIFT` is exactly a palette drift. Seven cases where
  the palette is the subject now shoot in all six schemes, 126 baselines in
  all; shooting all 49 in six would have been 294 and mostly re-proved layout
  that cannot differ by palette.

## [7.31.0] - 2026-12-08

Two requests, nine items, and three defects the work itself turned up. A bar
chart learned to tell a capacity story — what arrives, what is left, which
member is being looked at — a grid learned what its rows are, and a number
field learned to read the number that was typed rather than the one
JavaScript sees (FR-89-01, BUG-89-02, FR-90-01…05, BUG-90-06).

### Added

- **A bar chart can stack.** `type="bar"` with `series` drew lines; it now
  draws one column per category, built bottom-up in series order, so a column
  can say what arrives on top of what is left free. A multi-series bar chart
  that is _not_ stacked keeps falling through to lines — grouped bars are out
  of scope.

- **Bars answer the pointer, and a column owns its whole slot.** Pointer hover
  was switched off for single-series bars while the keyboard handler had no
  such exception, so the two behaved differently on the same chart. Both now
  lift the whole slot, top to bottom: a column is 60% of its slot wide and can
  be 2px tall, so the slot is what can be pointed at. The tooltip of a stacked
  column lists each series and a total.

- **A column can be picked.** `selectable` plus `[(selectedIndex)]`: a click,
  `Enter` or `Space` picks the column under the pointer or the focus, picking
  it again or `Escape` clears it, and setting the input emits nothing. The
  choice is drawn as a 2px accent ring around the column, so the segment
  colours go on saying what they mean.

- **`--chart-neutral`, a quiet colour role,** for the half of a stacked column
  that is "what is left" rather than a status, in all six palette × mode
  schemes. And `[emphasis]` lets a category step back without leaving the
  picture: a muted column keeps 45% of its colour and an undimmed 1px edge.
  No mix clears 3:1 against the plot — measured, 1.80 at 55% and 2.98 even at
  95% — so the **edge** carries the shape, which is what WCAG 1.4.11 asks of a
  graphical object.

- **`strct-datagrid` and `strct-table` carry the row's type.** Bind `[rows]`
  to `Vm[]` and the type reaches `(rowActivate)`, `(selectionChange)`,
  `(rowAction)`, `(cellEdit)`, `rowId`, `rowActions`,
  `selection.rowSelectable` and a typed column's `sortValue`, `comparator`,
  `exportValue` and `editorOptions` — no cast anywhere, and a handler typed
  with another row stops the build. A projected template cannot see its grid's
  type, so `[strctCellOf]` and `[strctRowDetailOf]` carry it in the way
  `ngForOf` does:

  ```html
  <ng-template strctCell="name" [strctCellOf]="vms()" let-row>
    {{ row.name }}
    <!-- row.nmae fails `ng build` -->
  </ng-template>
  ```

  Without the carrier the row keeps the unchecked type it has always had, so
  every template written before this release compiles untouched. `key` stays a
  string. **Nothing changes at run time.**

- **Two gates** (the 34th and 35th). `scripts/bar-interaction.mjs` walks the
  64-column chart with the keyboard, then points at each slot at three heights
  and demands the same column back — 192 pointer reads — and reads the ring's
  contrast in both modes. `scripts/typed-rows.mjs` compiles fixtures and reads
  the Angular compiler's own diagnostics: one that must compile clean, six
  mistakes that must each be a compile error.

### Fixed

- **A number field reads the number that was typed.** `onInput` and `onBlur`
  parsed with `Number(text)`: in most of Europe `4.096` is four thousand and
  ninety-six, and the form held 4. `1,5` held 1 — the comma and everything
  after it dropped — and `Enter` submitted that 1 before any blur. `0x10` held
  16, `1e3` held 1000. One grammar now: an optional `-`, digits, and at most
  one separator — `.` or `,` — followed by no more digits than `step` has. So
  a field that steps by 1 takes no separator, a field that steps by 0.001
  reads `1.000` as 1, and `1 000`, `0x10`, `1e3` and `Infinity` are refused.

  Text the field will not take holds **`NaN`** — not the last good value, and
  not `null`, because an empty field is a valid answer in many forms and
  unreadable text must never be saved as one. The form also hears
  `{ parse: { text } }` through `NG_VALIDATORS`, and blur **keeps** the
  rejected text on screen so the operator can see what was not taken
  (BUG-89-02).

- **A threshold above every value stays in the picture.** `yOf` clamped it to
  the plot's top edge, which is worse than drawing it outside: a clamped line
  looks like a real reading at the wrong value. The y scale now includes the
  thresholds, and two labels closer together than a label is tall are nudged
  apart in value order while the lines stay where their values are.

- **A bar chart draws the marks that belong to it.** Thresholds, the
  crosshair and the annotation lines all sat inside the line branch of the
  template, so a bar chart drew none of them.

- **The crosshair lands on the column.** It was placed with `xOf` while
  columns sit at `bandOf` — 24.3px off at 12 columns in 880px, measured.

- **Every one of 64 columns is its own target.** `bandSlot()` divided the plot
  by `data().length`, and a stacked chart is fed through `series`, where
  `data` is empty — so the plot was divided by nothing, one slot was as wide
  as the whole plot, and 63 of 64 columns were drawn off the canvas. Found by
  the new gate, which the previous commit fails.

- **Two threshold labels 10px apart no longer overlap.** The layout nudged by
  16px while the label drew at the inherited 18px line box, leaving 2px of
  overlap — and on a capacity card the label is the stranded VM's name.

### Changed

- **`strct-number`: a decimal typed into a field with the default `step` of 1
  is refused.** A field that accepts decimals has to say so with `step`.
  Blurring unreadable text no longer restores the last value, and
  `aria-valuenow` is absent rather than `"NaN"` when there is no number.

- **A grid that states its row type states its column type too**
  (`StrctDatagridColumn<Vm>[]`): untyped columns carry callbacks asked about a
  `StrctRow`, which a typed row cannot answer. Code that types neither is
  unaffected — all 1624 library specs pass untouched, which is the request's
  own compatibility test.

## [7.30.0] - 2026-12-08

Two numbers that were not the numbers the app held. A sparkline read a missing
reading as 0 — a dip to a measurement nobody made — and a number field showed
`min`/`max` instead of the value the form was holding, so a field reading a
valid `500` could sit above the error "Enter a value from 1 to 500" with
nothing on screen the operator could act on. Both arrived from HyperStruct as
one rule: a value that was not read is never drawn as 0, and the screen never
shows a value the form does not hold (FR-88-01, BUG-88-02).

### Added

- **`strct-sparkline` takes `(number | null)[]`, and a gap is a gap.** `null`
  and `NaN` break the line instead of being read as 0, the remaining readings
  keep their place on the x axis (so ten silent minutes occupy ten minutes of
  width), and each run is drawn as its own polyline and its own area. A reading
  with a gap on both sides is drawn as a **dot** — one sample is still a
  measurement, and a one-point polyline paints nothing at all.

  The definition of a gap now lives in one place,
  `projects/strct/src/lib/charts/gaps.ts`, and `strct-chart` uses it too, so
  the same series cannot read one way in a card and another in the chart that
  card links to. Replacing `isVal` with `return true` — 7.29.1's "null is 0"
  reading — fails **11 specs: 7 of sparkline's 10 and 4 of chart's 45**.

- **`strct-metric-tile` accepts gaps in `data`** for the same reason: its
  sparkline is the same series the chart draws.

- **A gate that reads the pixels** (`scripts/sparkline-gaps.mjs`, the 33rd).
  Two of this feature's pixels come from CSS no spec can see:
  `stroke-linecap: round` is the entire reason a repeated point paints, and
  `vector-effect: non-scaling-stroke` is what gives it a width. Changing
  `round` to `butt` leaves **all 1587 specs passing** while the lone reading
  disappears — measured: the IOPS sparkline goes from 36 inked pixels to 0, and
  the gate fails. Under 7.29.1's null-is-0 reading it fails 4 of its 6 windows,
  naming the gap it found ink in.

### Fixed

- **`strct-number` shows what the form holds.** `writeValue` no longer clamps:
  a stored value outside `[min, max]` is displayed as written, and the control
  then says it is wrong — `aria-invalid="true"`, which
  `.strct-control[aria-invalid='true']` already draws a critical border from,
  plus a `min`/`max` error through `NG_VALIDATORS` in Angular's own shape
  (`{ max: { max, actual } }`), so a form that already handles
  `Validators.max` needs no new branch and cannot submit the value without
  noticing. The bounds are inputs, so a catalogue that narrows a range after
  load re-asks the verdict without the value moving.

  Clamping stays where the operator acts — the buttons, the keys, and text
  they typed — because there it is a correction rather than a silent edit of
  data they never touched. `onBlur` now clamps only text that was actually
  typed, so tabbing through a field no longer rewrites what the form wrote.
  **5 of the 7 new specs fail on 7.29.1.**

  One note on the ask's own test list: it expects `+` to bring an
  out-of-range 100 down to 64. It does not, and should not — `atMax` is already
  true above the ceiling, so `+` is disabled there, and `−` is the way back
  (one press, because the step clamps). That is measured both ways rather than
  assumed.

- **`aria-invalid` on a field's control has one writer again.** `strct-field`
  manages `id`, `aria-describedby` and `aria-invalid` on the control it wraps,
  and a control that also wrote `aria-invalid` lost whichever race ran last:
  giving a field an error and then clearing it **stripped the number's own
  mark while the out-of-range value stayed on screen** — measured before the
  fix, and the one spec of three that fails if the two writers come back. The
  control now states its verdict through `STRCT_CONTROL_INVALID`, which the
  field provides and ORs with its own error; outside a field the control still
  writes the attribute itself.

## [7.29.1] - 2026-12-08

A review of the whole repository, and what it found. Nothing here changes how
a component behaves. Almost everything here is a number this project published
about itself that nothing was checking, or a spec that could not fail.

The repository is unusually disciplined — no `TODO`, no `any` in the library,
no dependency advisories, a spec file beside every one of the 96 component
folders, and 31 browser gates. Six of the seven findings were of one shape:
the discipline was real and nothing enforced it. So the fixes are mostly new
teeth rather than new behaviour.

### Fixed

- **Four counts this project published about itself were wrong.** 7.28.0 was
  released under the heading "the numbers nothing recounted" and corrected the
  landing page's spec and gate figures, each of which now has a gate that
  recounts it. The same pass missed every place the _same_ numbers were stated
  in prose:

  | Stated in             | Said                                            | Was                             |
  | --------------------- | ----------------------------------------------- | ------------------------------- |
  | `docs/performance.md` | axe-core over **21** routes                     | **20**                          |
  | `CONTRIBUTING.md`     | axe-core gate over **12** key routes            | **20** (never corrected at all) |
  | `CONTRIBUTING.md`     | `npm test` — **1 271** library + **2** showcase | **1558 + 11**                   |
  | `package.json` (root) | version **7.13.0**                              | the package shipped **7.29.0**  |

  Each is now read by a gate. `scripts/check-docs.mjs` counts the a11y gate's
  own route list and compares it against both documents, and refuses a root
  version that is not the library's; `scripts/spec-count.mjs` holds the figure
  in CONTRIBUTING.md against the one the suite reports. A claim whose wording
  changes fails too, rather than being silently skipped.

- **Two broken relative links** between archived feature-request documents
  (`checks-by-node-matrix.md` ↔ `wiring-map.md`), each pointing at the other
  with the path it had before both were archived.

- **A completed feature request sat in the open folder.**
  `hyperstruct-hand-built-audit.md` — the index over FR-48-01 … FR-48-42, all
  45 asks shipped by 4.25.0 — was the only thing in
  `docs/feature-requests/` besides the README, so the folder answered "is
  anything open?" with a document whose own first line says **COMPLETE**. It
  is in `archive/` with its eleven parts, and the 24 links into and out of it
  now resolve.

### Added

- **`scripts/api-conventions.mjs`** — the 32nd gate, and the one
  `docs/api-review.md` has been owed since 1.0. That document froze the API
  on 2026-07-17 over **327** members across 65 components and ended with
  "Conventions (codified, enforced going forward)"; nothing enforced them,
  and by 7.29.0 the surface was **963** members across 109 components. It
  checks that a boolean input reaches `booleanAttribute` (189 do, by three
  different routes, and the gate follows all three), that no output is
  `on`-prefixed, that no `model()` is verb-prefixed, and that every member
  says what it is. **Four members had no documentation** —
  `StrctCheckbox.checked`, `StrctTabs.selectedIndex`, `StrctWizard.current`
  and `StrctHeaderAction.config`, all of them a component's primary API and
  all of them a blank tooltip in every consumer's editor. They have doc
  comments now. Nothing else was out of line.

- **`strct-input-mask` has specs for the masks it publishes.** It had three,
  one of which (`expect(fixture.nativeElement).toBeTruthy()`) passed whatever
  the mask did, and between them they drove a single mask — so three of the
  four mask tokens were never exercised. That included `H`, out of which the
  library's two ready-made hardware masks are built: `mac` (6 hex octets) and
  `wwpn` (8). Both worked. Nothing held them. Now 21 specs do, over the whole
  token dictionary, both published hex masks, pasted input that already
  carries its colons, text that is not an address at all, and the form
  contract. **Taking `H` out of the token list fails 9 of them; dropping only
  its hex restriction fails 2.**

- **The two routes 7.29.0 added to the showcase are in the a11y gate**
  (`/components/modal`, `/components/contextmenu`). Every route in that list
  was added after a defect shipped on an uncovered page — six of them say so
  in a comment — and a page built to hold a dialog, a listbox, chips and a
  menu at once is the shape those defects keep arriving in. Measured before
  adding them: both are clean, 0 findings. This closes the gap, it did not
  find a bug.

### Changed

- **Fifty-one assertions that could not fail are now measurements.** Twelve
  were `expect(fixture.nativeElement).toBeTruthy()`, true for every component
  ever written, each one the first spec of its file and all of them copied
  from the same template. Thirty-nine asked `typeof cmp.writeValue ===
'function'` about a class that declares `implements ControlValueAccessor`,
  which TypeScript settles at compile time.

  They were replaced by what each component actually promises rather than
  deleted: chips puts its tab stop on the real input with nothing interactive
  around it (the fix its own template comment describes), rating is a
  radiogroup whose stars are the stops, status-dot hides its coloured dot from
  a reader and says the state in words, input-otp sets up every box for a
  one-time code, knob is a focusable slider that reports its range, and six
  form controls now have the half of the CVA contract that can break — the
  value travelling back out. `strct-range` reports **42**, not `'42'`: a range
  input's `value` is always a string, and `'42' !== 42` for every validator
  that reads it.

  The suite went from 1551 specs to **1569**, and no component gained or lost
  a behaviour.

## [7.29.0] - 2026-12-07

Popups, and who gets to open and close them. A fly-out inside a menu opened on
a pointer merely passing over it, while a popup inside a modal could not be
closed by a pointer at all — the dialog stopped every click before it reached
the listener thirteen components use. Both are the same question asked from
opposite ends: the gesture that opens or closes a thing should be the one the
reader made on purpose.

### Changed

- **A menu fly-out opens on a click, not on hover** — in the data-driven
  `[strctContextMenu]` / `StrctMenuService` menus (`strct-menu-panel`, and so
  also `strct-menubar` and `strct-split-button`) and in `strct-submenu` inside
  a `strct-dropdown`. The pointer's only job is now to mark the row it is on;
  the gesture that opens a fly-out is the one that opens everything else in
  the menu. A second click on the parent shuts it, as do Escape, ←, a click
  outside and any arrow key that moves the mark. **The keyboard is unchanged**
  (Enter / Space / → open, ← / Escape close), and no input, output or selector
  changed.

  What hover cost, measured in Chrome by the new gate below: crossing `Power`
  on the way to the entry under it threw a 180px panel over the page beside
  the menu and took it away again, flipping `aria-expanded` from `false` to
  `true` and back for a reader who never asked for the panel; keeping the
  panel on screen meant holding the pointer still on the one row that had
  summoned it; and a click while the pointer rested on the parent **closed**
  what hover had opened, so the gesture that opens everything else in the menu
  looked like it did nothing.

  Consumers who relied on hover to open a submenu have no migration to do —
  the fly-out is reached by click, tap or keyboard — but a test that drove a
  submenu open with a synthetic `mouseenter` now needs a `click`.

### Fixed

- **A popup inside `strct-modal` closes on a click elsewhere in the dialog**
  (BUG-87-01, reported by HyperStruct from the field). The dialog carried
  `(click)="$event.stopPropagation()"`, so **no click inside a modal ever
  reached `document`** — and thirteen components in this library close their
  popup from a `@HostListener('document:click')`: `StrctCombobox`,
  `StrctSelect`, `StrctDropdown`, `StrctDatepicker`, `StrctCascadeSelect`,
  `StrctTreeSelect`, `StrctPopover`, `StrctSignpost`, `StrctColorPicker`,
  `StrctSpeedDial`, `StrctMenubar`, `StrctNotificationCenter` and
  `StrctDatagrid`'s own overlays (column chooser, filter menus). Inside a
  modal each of them closed only on Escape, on a pick, or on a backdrop click
  — and a `multiple` combobox, which keeps its list open while picking by
  design, had **no pointer way out at all**.

  The stop was buying nothing: `onBackdrop` already ignores anything that did
  not start on the overlay itself. It is gone, and the same pattern in
  `strct-command-palette` is now the same one comparison. `StrctDrawer` needed
  no change — its backdrop is a sibling of the panel, so a click in the panel
  never reached it.

- **A `multiple` combobox field grows to hold its chips** (BUG-87-02). The
  global `.strct-control:not(textarea)` rule — one line tall, no block padding
  — has specificity (0,1,1) against the multiple field's own (0,1,0), so it
  won twice: the field stood at 32px, a second row of chips wrapped _outside_
  it over whatever followed (in a `strct-field`, over the hint), and the chips
  touched the border. Measured in Chrome with the seven scope objects from the
  report: **7 chips over 2 rows in a 57px field** against 32px holding 47px of
  content, and at 420px **3 rows in 83px** against five chips hanging outside
  the field.

- **A click on the combobox caret closes an open list** (BUG-87-03). The caret
  was `pointer-events: none`, so the click landed on the field, whose handler
  calls `focusInput()` — nothing at all when the input already has focus,
  which it always does while the list is open. The caret is the one mark on
  the control that says "this opens and closes", and it is where the operator
  reached first. A native select closes on a second click on its trigger, and
  so does this one now. Opening is unchanged: it still goes through the
  input's own `click` and `focus`.

### Added

- **`scripts/combobox-multi.mjs`** — the 31st gate, on the dialog HyperStruct
  met all three defects in: a `multiple` combobox and a dropdown inside a
  modal, with seven scope objects chosen the way the operator chose them. 29
  checks over real mouse and key events — the field's height and its chips'
  boxes at 1500px and at 420px, the caret's computed `pointer-events` and a
  click at its own coordinates, a click on the dialog's heading against both
  popups, and the exits that must not change (Escape, the backdrop of a
  dialog that is not dismissible, Cancel). **10 of the 29 fail against
  7.28.0.**
- **A `/components/modal` demo for popups inside a dialog** — the shape of the
  report, which no page here had: the library's own tests and showcase picked
  two short options in a field on a page, which is why none of this was
  caught. 15 specs across `modal.spec.ts`, `combobox.spec.ts` and
  `command-palette.spec.ts`; **7 fail** without the three fixes.
- **`scripts/menu-flyout.mjs`** — the 30th gate CI runs, and the first to
  drive a menu with a real pointer. jsdom has no layout and its `mouseenter`
  is a dispatched object, so the question goes to Chrome over CDP: real mouse
  moves and key events on the docs site's own right-click demo, 24 checks over
  what opens, what `aria-expanded` says, where the panel lands, whether an
  open panel survives the pointer leaving, the keyboard path, and whether a
  pick inside the fly-out still reports. **Nine of the 24 fail against the
  hover version that shipped up to 7.28.0.**
- Three measured facts on the context menu's page, citing that gate, and eight
  specs across `menu.spec.ts` and `submenu.spec.ts` — four of which fail if
  either file goes back to opening on hover.

## [7.28.0] - 2026-12-01

Four numbers this project published about itself were wrong, two gates backing
eight published claims were run by nothing, and the benchmark behind the
performance page asserted nothing at all. Chasing that last one found a defect
in the datagrid: the virtual window was computed from a row height no row has.

### Fixed

- **A virtual grid's scroll track was the wrong length, because the row height
  was assumed (BUG-86-01).** `[virtual].rowHeight` defaulted to a flat `38`,
  and 38 is a pitch no grid on the docs site renders — 35px compact, 39–43px
  ordinary, **58px** in the 20,000-row demo the performance page is built on,
  whose cells carry a bar and two badges. The window, both spacers and the
  whole track come from that one figure. Measured in Chrome: the track was
  **760,478px** of a real **1,160,038px**, and a viewport of scrolling moved
  **9.5** rows through a viewport showing **6.5** — about three rows a page
  that a reader scrolling by pages never saw. Nothing looked broken, which is
  why it lasted: every row was still reachable by dragging slowly.

  The height is now **measured** — the distance between two consecutive rows'
  top edges, re-read when the density, the one-line rule, the columns or the
  rows change. `38` survives only as the figure to use before there is any
  layout to read, which is what a server render and a unit test see. Same
  demo after the fix: **1,160,038px** of track and **7** rows per viewport of
  scrolling, against 6.55 on screen.

- **Four published counts had drifted.** The landing page offered "1452 specs
  and 19 measurement gates" over a suite of **1521** and a repository of
  **29** gates; the README offered "104 components · 185 icons" over **106**
  and **196**; `docs/performance.md` published a table from a run in July and
  told readers axe-core covered "twelve key routes" where it covers **21**.
  Nothing was broken and nobody lied — each number was typed once, correct
  once, and then left behind by the work.

### Added

- **A dev-mode diagnostic when a row height given is contradicted by the rows.**
  `[virtual].rowHeight` is still used exactly as given — the grid does not
  overrule a consumer — but a development build now names both figures and
  what the difference costs: "`[virtual].rowHeight` is 38px and the rows render
  at 58px. … the track is 66% of the rows' real height". Production builds drop
  it with the rest of the `ngDevMode` blocks.

- **`scripts/gate-coverage.mjs` — a gate for the gates.** A check that runs
  nowhere is not a check, and a measured claim citing one is not measured.
  7.26.0 shipped `alert-stack` (89 checks) and 7.27.0 shipped `state-ribbon`
  (48 checks); both were written, both passed, and both were then wired into
  nothing, between them backing **eight** claims on the public component
  pages. `check-docs.mjs` already refused a citation to a gate that did not
  **exist** — the files were there, so nothing complained. The new gate asserts
  that every cited gate runs, that every script in `scripts/` either runs or
  is named as a non-gate with its reason, that the README's component and icon
  counts are the registry's and the icon set's, and that `GATE_COUNT` — the
  figure the landing page publishes — is the number of gates a workflow
  actually invokes. The published number is therefore a count of gates _run_,
  so a gate nobody wired in cannot be added to the total either.

- **`scripts/spec-count.mjs` — the published spec count against the suite's own
  total.** It reads the summary of the run CI already does rather than counting
  `it(` in the source, because half the specs here are generated by a loop over
  a table of cases, and it fails if either project failed to report.

- **`scripts/perf-grid.mjs` can now fail.** It printed a table and asserted
  nothing, so the performance page's numbers came from a July run that no
  machine repeated. Six checks hold the shape: a 20,000-row set, a window of
  rows that does not grow with it, the same count of rows after five far jumps
  and _different_ rows (a constant count proves nothing if the window never
  moved), a ceiling on the nodes inside the grid, and the track's length
  against the row count times the measured pitch — the check that would have
  caught BUG-86-01. **No timing is asserted**: CI runs on whatever hardware it
  is given, and a number from borrowed hardware is not a claim about this
  library.

### Changed

- **CI runs every gate.** `alert-stack`, `state-ribbon` and `perf-grid` join
  the 24 that already ran; `migrate-6` is the one script that does not, because
  it is a codemod shipped for consumers to run on their own templates.

- **The two counts that cannot be derived in a browser have one home.**
  `projects/showcase/src/app/docs/self-counts.ts` holds `SPEC_COUNT` and
  `GATE_COUNT`, and neither can be edited to make a gate pass: raising the
  spec count without writing specs fails the next run, and raising the gate
  count without wiring a gate into CI fails the same way. The copy's own
  spec refuses a four-digit number typed into any string, which is the net
  "1452" slipped through — it only caught three digits.

## [7.27.1] - 2026-11-30

### Fixed

- **`strct-qr` drew codes no reader could scan.** Reported from the field by
  HyperStruct (BUG-85-01 / BUG-85-02) on an authenticator enrolment screen:
  Microsoft Authenticator and Apple Passwords both refused the code, so every
  enrolment fell back to typing a 32-character key by hand. Reproduced here
  before anything was changed — of 16 encodable test values, **one** decoded,
  against 16 of 16 for the `qrcode` package on the same values.

  - **The format information was transposed.** `writeFormat` was a port of a
    reference written in `(x, y)` into a matrix indexed `m[row][col]`, with
    the arguments left in their original order, so the first copy ran along
    row 8 where ISO/IEC 18004 §7.9.1 puts it down column 8. A reader takes the
    correction level and the mask from those bits, so the code was unreadable
    at **every** version. (It is also why the second copy used to split 0–6 /
    7–14 instead of the spec's 0–7 / 8–14: transposed, the eighth bit would
    have landed on the dark module.)
  - **Versions 7–10 carried no version information.** The encoder accepts
    versions 1–10, but 7 and up must hold an 18-bit BCH(18,6) word in two
    6 × 3 blocks. Neither block was written, and neither was reserved, so data
    modules landed in both. An otpauth URI with an issuer is 130–180 bytes —
    version 7 or more at M, which is the case this component exists for.

  With both fixed, all 16 decode and the matrix is **module-for-module
  identical** to `qrcode` 1.5.4 — same version, same mask — in **16 of 16**.

### Changed

- **Two tests agreed with the bug, and both are corrected.** `encoder.spec.ts`
  asked only that the two copies of the format information _agree with each
  other_; they did, in the wrong place. It now checks **where** the bits are,
  against a format table built from ISO's own rule rather than from the
  library's, and asserts that reading the old transposed way does **not**
  produce a valid word (0 of 16 cases). `roundtrip.spec.ts` says in its own
  header that it is written from the spec and not from the encoder, but it
  read the format out of row 8 because that is where the encoder put it — a
  hand-written reader that shares the encoder's misreading will always agree
  with it. It now reads ISO's cells, requires the two copies to match,
  reserves the version blocks, checks their published words, and covers
  versions 7, 9 and 10, which none of its cases reached before.

### Added

- **`scan.spec.ts`: the matrix handed to a decoder that knows nothing about
  this library.** jsQR joins the dev dependencies for it. Ten values across
  versions 1–10 and all four correction levels, rendered black on white with
  the 4-module quiet zone, decoded and compared with the input. It is the only
  check here that could not have been written wrong in the same direction as
  the encoder.

### Measured

|                                               |                                        |
| --------------------------------------------- | -------------------------------------- |
| decoded by jsQR, 7.27.0                       | **1** of 16 encodable values           |
| decoded by jsQR, 7.27.1                       | **16** of 16                           |
| `qrcode` 1.5.4 on the same values             | 16 of 16, before and after             |
| module-for-module identical to `qrcode` 1.5.4 | 0 of 16 → **16 of 16** (versions 1–10) |
| the QR suite run against the 7.27.0 encoder   | **21 of 34 tests fail**                |
| the QR suite run against this one             | 34 of 34 pass                          |

Published words confirmed against the tables rather than against the library's
own: format `0x5e7c` for M/mask 2 and `0x77c4` for L/mask 0; version
information `0x07c94`, `0x085bc`, `0x09a99`, `0x0a4d3` for versions 7–10.

## [7.27.0] - 2026-11-29

### Added

- **`strct-state-ribbon`: a condition the whole frame is in, on the frame.**
  An alert is event vocabulary — assertive, a 12 per cent tone, an
  exclamation in a circle: _something just happened, act on it_. A
  frame-level condition is the opposite. It persists, it is usually already
  being retried, and there is nothing to act on. Dressed as an alert it
  reads as an emergency with no exit and stops being read within a minute,
  while costing a band the layout never declared — inset 16px inside a frame
  that is not inset, drawn straight across the icon rail, the panel and the
  content column.

  The ribbon says the same thing at chrome volume and, more to the point,
  **on** the frame rather than across it. Three things do that:

  - it is full bleed;
  - it draws **no rule of its own**. The header already paints a line under
    itself; the ribbon hands its tone up and that line turns, instead of a
    second one in a second colour appearing 1px below it;
  - its dividers sit on the body's **own** column edges, because the shell
    measures them and the ribbon draws on what it is given. Nobody types a
    sidebar width twice, so nothing drifts when one resizes, collapses into
    a drawer, or is swapped out.

  Set `--strct-ribbon-gutter` to the content column's inline padding and the
  ribbon's words land directly under the page title. Used outside a
  `strct-shell` it is one plain full-width strip and draws its own rule.

- **`StrctShellService` publishes the frame's geometry.** `leadColumns` is
  the width of each fixed region before the column that grows, kept current
  by the shell with a `ResizeObserver`; `railTone` is the colour the
  header's rail shows instead of the product accent.

### Changed

- **The shell has a row for it.** `strct-shell` gained a
  `<ng-content select="strct-state-ribbon" />` slot between the header and
  the body, and its grid went from three rows to four with **every child
  pinned to an explicit row**. Left to auto-placement, row 2 would go to the
  body whenever no ribbon was projected and the body would stop being the
  row that grows. A shell without a ribbon renders an empty 0px row and is
  otherwise unchanged.

### Fixed

- **The shell's own JSDoc described a wrapper that does not exist.** It
  showed `<div strctShellMain>… sidebar + content …</div>`; there is no such
  directive and nothing has ever rendered one — the regions are direct
  children of `strct-shell`. Found by following the comment while building
  the ribbon and watching the measurement come back empty.

### Accessibility

- The ribbon is a named `role="group"` and deliberately **not** a live
  region: `role="status"` would fire on every tick of a relative timestamp,
  and a `strct-live-indicator` projected into it is already its own
  `role="status"` — nesting the two announces everything twice. A real
  change of tone or state is announced once, politely, through
  `StrctAnnouncer`; a re-render that changes neither says nothing.
- The column spacers are `aria-hidden`: they are the layout showing through,
  not content.

### Measured

New gate: `scripts/state-ribbon.mjs`, **48** checks over 6 palettes.

|                               |                                                                      |
| ----------------------------- | -------------------------------------------------------------------- |
| full bleed                    | ribbon **314–832px** against the frame's **314–832px**               |
| one rule                      | ribbon `border-top` **0px**; the header's rail carries the tone      |
| dividers on the frame's edges | **358px / 508px**, equal to the rail's and the panel's own edges     |
| after a real resize           | panel edge **508px → 448px**, and the divider went with it           |
| words under the title         | ribbon text **524px**, page title **524px**                          |
| squeezed                      | **61px** in a 518px frame, **105px** in a 328px one, nothing clipped |
| contrast                      | 12 readings, weakest **5.42:1**, floor 4.5                           |

**Two corrections to the gate before any of those figures were believed.**
The first reading had the state and the detail at an identical 18.71:1,
which is not possible for `--t1` and `--t2`: this library's inks are alpha,
and reading `rgba(0, 0, 0, 0.52)` as opaque black reports a contrast that is
not on screen. The second was quieter — Chrome serialises `color-mix()` as
`color(srgb …)`, which the gate's `rgb()` parser walked straight past, so
the 7 per cent tint was being dropped and every reading taken against the
bare surface. Composited properly, arctic dark's surface is `#1f1d23`, not
`#14161d`. A third check was passing without testing anything: narrowing the
viewport never reached the demo, because the docs column holds its width, so
the "squeezed" reading was the roomy one twice. It squeezes the frame now,
and asserts that the squeeze happened.

`scripts/check-docs.mjs`, 108 → **109** pages.

## [7.26.0] - 2026-11-29

### Added

- **`strct-alert-bar`: several alerts in one bar instead of a stack of
  banners.** One alert is **37.5px** tall. The five on this library's own
  alert page stand **242px**, so a page carrying them starts below the fold
  behind five competing rails. The bar pages the same five through **44px**
  — **18.2%** of the stack, **198px** back.

  The saving is the easy part. What keeps a single bar from being a
  carousel that buries bad news is one rule: **the rail, the tone and the
  leading icon always belong to the worst alert present, whichever one is
  being read**, and a ledger of per-severity counts stays on screen beside
  it. So a bar holding a critical still reads as critical at arm's length
  while the reader is on an info note. Nothing is hidden; only the wording
  is paged. Each ledger chip also jumps to the first alert of its severity,
  and the arrow keys page within the bar.

  With exactly one alert the bar draws a plain `strct-alert` and no chrome
  at all, so the common case is what it was before the bar existed.

  `success` ranks below `info` in the severity order: it is a resolution,
  not a problem, so a resolved note never sets the bar's tone.

- **`strct-alert` gains `live`.** A bar replaces its own text on every
  click, so left as its own live region the alert would interrupt a screen
  reader each time — and `role="alert"` is assertive, so it would interrupt
  whatever was already being read. With `live="false"` the element becomes
  a named `role="group"` and the container announces on its behalf.

### Accessibility

- Paging announces **politely** through `StrctAnnouncer`: the reader asked
  for it.
- A critical arriving while the reader is on another alert is announced
  **assertively** and does **not** move the view — one announcement even
  when several land together, because an assertive region interrupts.
- The reader follows the alert they were reading across list changes, so
  dismissing some other alert cannot swap the message under them.
- Every control is a real `button` with an `aria-label`; the lit ledger
  chip carries `aria-pressed`, and severity rides on the chip's edge as
  well as its hue.

### Measured

New gate: `scripts/alert-stack.mjs`, **89** checks over 6 palettes.

**The height, off the real demos rather than computed:** bar **44px**
against **242px** for five stacked (each 37.5–44px, 12px gap) — **18.2%**
of the stack, **198.00px** back. Five single-line alerts at the stack's own
8px gap measure **219.5px**, which is the cleaner apples-to-apples figure
and the one the component's own doc comment gives.

**The rail holds.** Over all six palettes the bar opens on the worst alert,
and after two real mouse clicks onto milder alerts the rail's colour, its
weight and the leading icon's tone are unchanged — e.g. arctic/light
`rgb(160, 99, 92)` at `1 / 5` and still `rgb(160, 99, 92)` at `3 / 5`.

**The ledger reads.** 24 contrast readings of the severity glyphs against
the chip they actually sit on, every tint composited down to the page
first, weakest still above the 3:1 floor for a meaningful graphic
(WCAG 1.4.11). Lit is never hue alone: the lit chip's surface differs from
an unlit one's as well as its edge.

**A fresh critical does not yank the view.** Added while an info note is
being read, the message on screen is unchanged, the ledger's critical count
goes up by one, and the rail is still critical.

`scripts/check-docs.mjs`, 107 → **108** pages.

## [7.25.0] - 2026-11-24

### Changed

- **The two alarm marks have filleted corners.** Every other mark in the
  set is drawn with round caps and joins; the warning triangle and the
  critical diamond were the only knife-edged shapes on a glyph, and it
  showed wherever an icon is drawn large.

  `clip-path` cannot round a corner, so the fillet is approximated in the
  polygon itself — which keeps it in percentage space and scaling with the
  badge, exactly as the sharp shape did. Radius 14 on the triangle, 16 on
  the diamond. The play triangle inside the running disc is left sharp:
  it is 4–5px across, where a fillet is invisible.

### Measured

`scripts/tree-state.mjs`, 25 → **26** checks.

**The fillet costs shape separation, and the number is down:** the
triangle's ink sits at **61.3%** of its box against the diamond's
**54.2%** — **7.1** points apart, where the sharp pair measured 8.7,
against a floor of 6. Still clear, with less room than before.

The marks stay **11.0px** at the tree's 18px glyph (floor 11), and the
alarm's ink-weight against the maintenance tile went from 93% to
**97%** of it.

**A new check, after the first version of it measured the wrong thing.**
The risk in softening a corner is an alarm bulging into the disc that
success and info use, and the centroid check cannot see that. The first
attempt asked how much of its box a mark fills — which a fillet makes
go _down_, not up, because clipping a corner takes area away inside a
fixed box. It would have passed anything. The check now compares the
mark's outline against a disc drawn in its own box: the triangle differs
by **48.3%** and the diamond by **29.6%**, floor 20%, and a real disc is
0%.

That measurement also corrected the premise: **filleting does not drift
toward a disc at all.** Sharp measures 28.4% from a disc, the shipped
r16 30.6%, r26 34.0%, r40 41.2% — rounder is _further_. What looked
disc-like while this was being drawn was a variant that grew the shape
to fill its box, not one that rounded it.

- **Every corner inside a badge is round too.** Three marks were left
  mitred when the alarms were filleted: the play triangle in the running
  disc (7.4px across at a 16px badge, big enough for three sharp points
  to read as sharp), the two pause bars, and the barrier stripes in the
  maintenance tile, which were drawn with butt caps.

  The stop square inside the `off` disc was **left alone, after
  measuring**: its radius is a fixed 2px on a square that is 4.4–6.4px,
  so it stays 31–45% rounded at every size the badge can reach — the
  badge itself caps at 16px.

### Fixed

- **A count outgrew its own chip.** `.strct-icon__count` had a flat
  **14px** height while its font scaled with the icon
  (`0.58 × --icon-size`), so from a 24px icon up the digit was clipped:
  13.9px of text in a 14px pill at 24px, and 37px of text at 64px. Both
  are clamped now — the pill grows to a 22px cap and the font to 14px —
  with the floor left at the old 14px, so every size the library already
  drew is unchanged. Measured in the browser at 16, 18, 24, 28, 32, 48
  and 64px: the text box fits inside the chip at all seven, where four
  of them overflowed before.

  Found while measuring the corners, not reported.

### Also

- 18 page baselines refreshed, most by 0.044–0.045% — the marks are a
  few pixels of a page shot.

## [7.24.0] - 2026-11-24

A host / VM icon family arrived as a folder rather than a request
([`docs/feature-requests/archive/strct-icons-review.md`](docs/feature-requests/archive/strct-icons-review.md)).
Its central rule was adopted; its package could not be.

### Changed

- **A VM is a host's chassis inside a dashed frame.** `vm` was a monitor,
  which says "a screen", not "a machine that is not physical". Identity now
  lives in the frame: solid is physical, dashed is virtual. `host` is
  untouched, so `cluster` goes on being three of it (7.21.0).

### Added

- **`vmTemplate`, `vmSnapshot`, `vmClone`, `vmMigration`** — the objects an
  inventory holds beside a VM. Each marks the glyph's **bottom-start**
  corner, and the dashed frame opens to make room rather than being masked
  (a mask's soft edge leaves the dash ends half translucent and browsers
  draw ghosts — the proposal's own finding).

  That corner is chosen, not merely free: health owns the glyph's top end and
  power/mode its bottom one, so a VM template can still be alarmed and still
  be off. The proposal made these a _state_ instead, which would have cost
  exactly that.

### Measured

`scripts/glyph-distinct.mjs`, eight new pairs at 14px against a **4.56%**
floor: `vm`/`host` **44.08%** stroke and **42.86%** outline,
`vm`/`vmTemplate` 19.75%, and the four derived objects between **6.64%**
and 9.45% of each other — they are read in one column of a tree, so each
has to separate from the other three and not only from `vm`.

**The measurement overruled the drawing twice.** The derived marks looked
like mush at 14px, so they were simplified — and measuring then showed
five of the six pairs had already cleared the floor. The sixth,
`vmTemplate`/`vmSnapshot`, measured 3.57–4.27% at _every_ size: a square
and a disc of similar mass in the same corner is a shape problem, not a
resolution one. Interior strokes only moved it onto the line (7.37% ✓,
6.76% ✗, 6.52% ✓, 5.88% ✗ across sizes), which this gate's own notes
reject. Changing **aspect ratio** settled it — a sheet standing up against
a round clock.

### Not taken, and why

The proposal's component, type names, `--strct-icon-color` redefinition,
`state` input, 36-unit grid and size-dependent stroke. It collides on the
`strct-icon` selector and on `StrctIconName`; it redefines
`--strct-icon-color` on `:root`, which would kill the tree's alarm tone;
its `state` merges power with health, the single-slot problem 7.18.0 was
filed to fix; its `off` mark is the hollow ring 7.22.0 gave to
`health: 'unknown'`; and its state disc measures **4.8px** at 16px and
**8.8px** at 24px against this library's **11px** floor, with no size that
fits the tree's 18px glyph.

### Also

- A `#vm-family` demo on the icons page with a visual baseline
  (`glyph-vm-family`): the six glyphs at 14px and 24px, and again carrying
  state, so the kind mark and both badge corners are seen together.
- Eight page baselines refreshed in the same release — `glyph-inventory`,
  `tree-state`, `home` and `command-palette-sections` all draw `vm`.

## [7.23.0] - 2026-11-18

[FR-84](docs/feature-requests/archive/datagrid-error-and-unread-progress.md),
from HyperStruct's avionics-grade review (O519).

### Added

- **`strct-datagrid [error]` — a read that failed is not a read that found
  nothing.** On an error a consumer hands the grid an empty array, the grid
  draws its `emptyText`, and the operator is told "This VM has no recovery
  point" when the question was never answered. Of 429 datagrids in
  HyperStruct, 26 switched `emptyText` by hand; the rest could not tell the
  two apart.

  With **no rows** the error replaces `emptyText`, under a different icon and
  the critical tone. With **rows** it keeps them, under a one-line band — a
  consumer holding its last good read should go on showing it and say only
  that this attempt failed. Either way the footer's refresh stays reachable,
  and the sentence is announced once as a `role="status"`, never once per
  row. `labels.readFailed` names the band.

- **`strct-progress [value]="null"` — a reading that was not taken is not a
  reading of zero.** `value` was a number, so a fullness that failed to read
  arrived as `value ?? 0` and was drawn as an empty bar: "0% used" on a
  volume nobody has measured, in the status colour of a healthy one.

  `null` draws no fill and takes **no status colour**, the track is
  **hatched** so the difference is a texture rather than a hue, `valueText`
  falls back to `unreadText` ("Not read"), and `aria-valuenow`, `valuemin`
  and `valuemax` are left off so assistive tech reads the words instead of
  "0 percent". A real zero still draws its fill and still says `0%`.

### Measured

`scripts/read-integrity.mjs` — **12** checks in Chrome, both themes, new in
CI; **11** new specs.

The errored empty state reads **4.74:1** against the surface under a
different glyph from the neutral one. The band over kept rows is **1** line
(30px) with its text at **14.21:1** on its own fill, and **2** rows stay
drawn under it. "Refresh data" is present and enabled in all three cases.
Exactly **1** speaking `role="status"` in each error case, **0** in a grid
that simply found nothing.

The unread track draws **0** fills and is textured on **4.9%** of its own
width against **0.2%** for a measured zero — **24×**, against a rule of
10× with a 2% floor. The rule is the ratio because that is the claim; the
floor only so a hatch too faint to see could not pass on the ratio alone.

**Two things had to be measured differently than first tried, and both are
stated:** counting ink against the page gave **99.7% for both** tracks — a
track differs from the page everywhere, whatever is in it — so the texture
is counted as pixel-to-pixel transitions instead. And every tint is
composited before its contrast is read: the band's fill is a
`color-mix(…, transparent)`, and reading it as opaque gave 4.43:1 for a
band that actually measures 14.21:1.

### Also

- Two demos with visual baselines: `#datagrid-error` (nothing found, the read
  failed, and the last good read kept) and `#progress-unread` (an unread bar,
  a measured zero and a measured 91% in one shot — the hatch is 6px tall,
  which no page crop can see).

## [7.22.0] - 2026-11-18

[FR-83](docs/feature-requests/archive/tree-unknown-and-stale.md), from
HyperStruct's avionics-grade review (O519).

### Added

- **The tree can say "not known".** `StrctTreeHealth` gains `'unknown'`: the
  alarms were never read, or the read failed. A tree that can only say "no
  mark" reports that as healthy, which is the one answer it does not have.

  It draws a **ring** in the health corner — the only health mark with a hole
  in it, so it can be mistaken neither for no mark nor for an alarm — and it
  never takes an alarm's hue, because not read is not a fault.
  `StrctTreeRollup` gains `unknown`, counted in the node's description only:
  a number beside the name would read as that many more alarms.

- **The tree can say "not current".** `StrctTreeReach` gains `'stale'`: the
  object answered, but the reading is older than the consumer's threshold.
  The row recedes and the glyph is **not** cut — nobody is saying it is down.
  `unreachable` and `orphaned` still win over it.

  One decision the request left open, made and stated: **a stale alarm keeps
  its tone.** `unreachable` neutralises the glyph because nobody can confirm
  what its alarms said; `stale` does not, since an alarm twenty minutes old
  is still an alarm, and the receded row is what says how old.

- **`strct-tree [stale]`** — a string or null. Every row recedes the way one
  `reach: 'stale'` row does, the axes keep their last value (the tree is old,
  not empty), and the sentence is drawn **once** at the top, out of the
  accessibility tree, and carried **once** on the tree itself as
  `aria-description`. A reader walking two thousand rows must not hear it two
  thousand times.

- `stateWords` gains `stale` and `unknown`, so both translate with the rest.

### Measured

`scripts/tree-state.mjs` grew from 16 to **25** checks; **11** new specs.
The nine new checks cannot run on 7.21.0 at all — the values they set do
not exist there.

The ring's enclosed background is **16.3%** of its own box, against
**0.0%** for the warning triangle and **0.0%** for the critical diamond.
That is measured as shape, not read off the CSS: the mark is captured at
6×, ink is everything that differs from the surface, and the hole is
background the flood from the box's edge cannot reach — so it survives
greyscale, which is the whole reason a ring was chosen over a second hue.
Against the row it reads **5.13:1** (floor 3:1 for a graphic).

A stale row sits at **6.20:1**, between a live row (**17.49:1**) and one
nobody can reach (**5.13:1**), floor 4.5. A stale critical keeps its
diamond at **4.74:1** while its label recedes. 120 readings over three
palettes × two themes, weakest **4.59:1**.

### Also

- A new demo, `#tree-integrity` on the tree page, with a visual baseline
  (`tree-integrity`): a row nobody has read beside a healthy one, a reading
  that has gone old beside a live alarm, and the same tree with every row out
  of date.
- `strct-icon` gains `badge="unknown"` — the ring, in the health corner.

## [7.21.0] - 2026-11-18

Asked for directly against 7.20.0
([`docs/feature-requests/archive/inventory-glyphs.md`](docs/feature-requests/archive/inventory-glyphs.md)).

### Changed

- **`datacenter` is a building, and `cluster` is several machines.** The two
  sit on rungs of one tree, which means each is read beside the one above and
  below it.

  `datacenter` was a rounded box with three rules and a dot — the same
  construction `node` uses, one rung away in the same product. It is now a
  facade on a ground line, with four windows and a door: nothing to lose at
  14px, and nothing else in the set is a building.

  `cluster` was three tall bars whose gaps (0.5 user units) were narrower
  than the stroke that drew them (1.4), so every pair of bodies **overlapped
  by 0.9 user units**. They were never three bodies, at any size. It is now
  three of the chassis `host` is drawn from, stepped, each with its own lamp
  — built from the rung below it, which is what a cluster is.

### Measured

`scripts/glyph-distinct.mjs` gained two measurements, because the one it
had could not see either complaint.

**Clear lanes** — along the axis a glyph lays its units out, the runs of
rows or columns carrying no ink at all, strictly inside the glyph's extent.
A mark whose content is "three machines" only shows three if background
runs between them. `cluster`: **0 lanes of the 2 it needs on 7.20.0**,
widest 0.00px → **2 lanes, widest 1.25px**.

**Outline** — ink flood-filled from the frame, and whatever the fill cannot
reach compared on its own, so a new glyph cannot borrow another's
silhouette. `datacenter`/`node`: 14.56% → **20.59%**.

Stroke distances, against a **4.56%** floor (twice `lock`/`unlock`, the
weakest pair the set already accepts): `datacenter`/`node` 31.54% →
**45.81%**, `cluster`/`host` 29.79% → **39.00%**, `cluster`/`layers`
26.10% → **34.68%**. Two fell and are stated rather than hidden:
`datacenter`/`rack` 40.11% → 20.46% and `cluster`/`rack` 35.44% → 33.97%
— a building and a cabinet are both tall now, and a stack of chassis and a
cabinet of shelves are both stacks. Both clear the floor many times over.

**The `datacenter` complaint itself is not measurable, and is not claimed
to be.** Neither metric flagged it on 7.20.0 and both would have passed it
forever; a rounded box with lines sits far from another rounded box with
lines. What was wrong is what the mark depicted. The hard fact on that side
is structural, from the source and not a gate: `datacenter` and `node` were
the same construction, a rect plus horizontal rules plus one dot.

### Also

- A new demo on the icons page, `#inventory-ladder`, gathers the six rungs
  (`datacenter`, `cluster`, `host`, `rack`, `vm`, `node`) at 14px and 24px,
  with a visual baseline (`glyph-inventory`) — a 14px glyph inside a page
  shot is far under that gate's threshold, so the pages carrying these glyphs
  moved only 0.10–0.15%, inside the band run-to-run antialiasing noise
  already occupies. Those baselines were left alone rather than refreshed
  with noise.

## [7.20.0] - 2026-11-16

Asked for directly against 7.19.0
([`docs/feature-requests/archive/datagrid-pane-toggle.md`](docs/feature-requests/archive/datagrid-pane-toggle.md)).

### Changed

- **The detail pane's » button is one control, both ways.** It drew
  `chevronDoubleRight` whether the pane was shut or open, and told assistive
  technology "Open detail" either way while `aria-expanded` quietly flipped to
  `true`. The one control that both opens and closes the pane looked like it
  only opened it, and its arrow pointed at a pane that was already there.

  Open, it now draws `chevronDoubleLeft`, is labelled `closeDetail` and
  carries `aria-expanded="true"` — so the arrow always points where the click
  will send the pane. `closeDetail` has been in the label set since the pane
  shipped; until now only the × in the pane head reached it, so a translated
  grid said "Open detail" on the control that closes.

  Under `[dir='rtl']` both arrows are mirrored, because the pane opens on the
  other side of the list there.

### Fixed

- **In a console the button could open the pane but never close it.** With
  `interactionMode="grid"` a click on the row opens that row's pane, and the
  button sits inside the row, so the button's click closed the pane and the
  row re-opened it in the same event. `openDetail(row, event?)` now stops the
  click at the button; `event` is optional, so the public method keeps its old
  signature.

### Measured

`scripts/pane-toggle.mjs` — 13 checks in Chrome with real mouse and key
events, new in CI. **5 of the 13, and 4 of the 6 new specs, fail on 7.19.0**
with the same fixtures.

Which way the arrow points is measured, not read off the name: the drawn
glyph is sampled along its own path, every point mapped through
`getScreenCTM` so a CSS mirror counts, and the tip is the end that
converges. Shut it converges to **2.56px** at its right end against
**7.31px** at its left; open, the same two readings swap sides. In RTL the
list starts at **1026** and the pane ends at **1026**, and the shut arrow
measures as pointing left. The open button's own contrast was read over 3
palettes × 2 themes: weakest **4.45:1** against a 3:1 floor.

### Also

- The showcase's detail-pane demo never showed the layout it describes: the
  column is **840px** and `takeoverWidth` defaults to **900**, so the pane was
  replacing the list instead of opening beside it — and in that mode the »
  button is not on screen at all. Both fixtures now set `takeoverWidth: 560`,
  and a second demo shows the same pane in a console. Two visual baselines
  (`detailpane-shut`, `detailpane-open`) now cover the demo, which had none.
- The `detailpane` docs page was still documenting the pre-6.0 flat
  `detailPane` input; it now documents `[pane]`, `[(activeRowId)]` and the two
  labels.

## [7.19.0] - 2026-11-16

[FR-82-01](docs/feature-requests/archive/tree-rollup-beside-own-state.md),
filed by HyperStruct while adopting 7.18.0's state axes.

### Fixed

- **A closed node keeps its own marks and still says what is under it.** In a
  Hosts & Clusters tree a host is a container too, and a closed host is the
  normal case — the one whose own state matters most. `strct-icon` draws a
  `count` _instead of_ the badge, the lifecycle mark and the mode tile, so as
  soon as a host carried a `rollup` it lost its maintenance tile and its own
  alarm: on a patch night the eye lost "this host is out of service", which is
  the one mark it scans for.

  The rollup now sits **against the name**, in the alarm's own silhouette and
  tone, and the glyph goes on saying what the object itself is.

  Measured in Chrome by `scripts/tree-state.mjs` (16 checks): a closed host in
  maintenance keeps its tile and carries **2 critical**; one with its own
  warning keeps that badge and carries **1**; the count sits **14.0px** after
  the name and **117px** short of the row's end, so nobody crosses the row to
  find it.

  **A third corner of the glyph was measured rather than assumed, and it does
  not fit:** a **13.0px** alarm overhanging an **18px** glyph by 3.0px leaves
  its opposite top corner **11.0px**, so the same mark there would **overlap
  by 2.0px**.

  One deviation from the request, stated plainly: it asked that a node with no
  state of its own keep 7.18's drawing, which would leave a cluster's rollup
  on the glyph and a host's beside the name. One fact drawn in two places,
  depending on what else the row happens to carry, is worse than the churn —
  so every rollup moved, containers included.

## [7.18.0] - 2026-11-16

An inventory-state review of `strct-tree`
([`docs/feature-requests/archive/tree-state-axes.md`](docs/feature-requests/archive/tree-state-axes.md)),
read from four seats — the creative direction, a vSphere engineer, a system
administrator and an operations administrator — measured before anything was
drawn, and drawn against two references an operator already knows: VMware
Clarity's icon structure and the vCenter inventory tree.

### Added

- **Four state axes on a tree node: `reach`, `power`, `health`, `rollup`.**
  The tree had one badge slot, so the signals took turns. HyperStruct's own
  mapping says it out loud — _"the signals take turns (health outranks
  lifecycle)"_ — which meant an alarmed VM lost its power state, and a host
  nobody could reach was drawn with the **power-off** mark: "switched off" and
  "not answering" were the same picture. Everything that did not fit went into
  the label text (`esx01 (Maintenance Mode)`), the one string the type-ahead
  matches.

  Each axis now has its own place, and all of them are **on the glyph**, the
  way an inventory tree draws them:

  | axis     | question                | where it is drawn                                                                                     |
  | -------- | ----------------------- | ----------------------------------------------------------------------------------------------------- |
  | `reach`  | can it be reached?      | the **row**: label to `--t3`, the glyph dimmed to **0.5** and cut — the marks on it keep their weight |
  | `health` | what do its alarms say? | the glyph's **top** corner (vCenter's alarm corner, Clarity's badge corner), and the glyph's own tone |
  | `power`  | is it on?               | the glyph's **bottom** corner — `on` draws nothing                                                    |
  | `mode`   | what was it put in?     | the same bottom corner: a host has a mode, a machine has a power state                                |
  | `rollup` | what is wrong under it? | a toned count on its own glyph, while it is closed                                                    |

  ```ts
  { label: 'vm-07', icon: 'vm', reach: 'unreachable', power: 'off', health: 'critical' }
  ```

  Measured in Chrome by `scripts/tree-state.mjs` (13 checks, six palettes): a
  VM that is off, alarmed and on a host nobody can reach draws **all three**;
  a reachable, running, quiet object draws **nothing at all**; the receded
  rows measure **5.13:1** against **17.49:1** for a row that is answering; no
  mark is smaller than **11px** on an **18px** glyph (they were 8–11px on a
  16px one), and none of them stands off the glyph; warning and critical are
  told apart with the hue taken away — the triangle's ink sits at **61.0%** of
  its box and the diamond's at **52.3%**; the row is still **27.5px**, so an
  inventory shows the same number of objects; and `aria-description` reads
  "Not reachable, Off, Critical" while the label stays the label.

- **`strct-icon`: `status`, `lifecycle`, `badge="inherit"` and named sizes**
  — the structure VMware Clarity's `cds-icon` has and this library did not.
  `status` (`neutral | info | success | warning | critical`) colours the glyph
  itself rather than decorating a corner of it, through `--strct-icon-color`
  (Clarity's `--color`); `badge="inherit"` takes the glyph's own colour
  (Clarity's `inherit`); `lifecycle` is a second corner mark, so an alarmed
  machine no longer has to choose between saying it is alarmed and saying it
  is off; and `size` takes the t-shirt names beside a number (`xs` 12 · `sm`
  14 · `md` 16 · `lg` 18 · `xl` 24).

### Changed

- **The state marks are bigger, and the silhouette carries them.** A tick, a
  "!" or a "×" inside an 8px disc is three strokes in six pixels — unreadable
  at arm's length on a 1920×1080 screen. The health badges are now **58–76%**
  of the glyph (never below **11px**), ringed in **2px** of the surface, and
  nothing is written inside them: a circle, a triangle and a diamond, which is
  the alarm language a vSphere operator already reads.

- **The maintenance tile is drawn in the muted ink, not near-black**, and has
  moved to the glyph's bottom corner beside the power mark. It measured
  **12.43:1** against the page beside a critical alarm at **4.42:1** — a mode
  an operator _chose_ outweighed a fault the system _reported_ by nearly three
  to one. The alarm now carries **93%** of the tile's ink-weight.

- **The tree's glyph is 18px compact / 22px comfortable** (was 16/18), inside
  the same 27.5px row.

## [7.17.0] - 2026-11-16

[FR-81-01](docs/feature-requests/archive/wiring-port-detail-card.md), from
HyperStruct's host network map, whose operator asked whether the map could
show a port's adapter card when the pointer is over it.

### Added

- **`StrctWiringPort.detail` and `StrctWiringNode.detail` — the card behind a
  port.** A port says its name and one reading ("SLOT 3 Port 1 · 25 GbE ·
  up"); what an operator asks next is the adapter's model, its MAC, its
  driver, the switch port heard on it. That was a click and a page away, and
  the click is already taken — `portActivate` opens the port's own page — so
  the card is hover and focus.

  ```ts
  { id: 'slot3p1', label: 'SLOT 3 Port 1', meta: '25 GbE · up',
    detail: {
      title: 'SLOT 3 Port 1 · ConnectX-4 Lx',
      rows: [
        { label: 'MAC', value: '0c:42:a1:3b:77:04', mono: true },
        { label: 'Heard', value: 'tor-a Eth1/11, 2 min ago' },
      ],
      note: 'Click to open it in Physical adapters.',
    } }
  ```

  It answers WCAG 2.1 1.4.13 on all three counts, measured in Chrome with
  real pointer and key events: **hoverable** — the card is still open 600ms
  after the pointer leaves the port for it; **dismissible** — Escape closes it
  from a keyboard that never touched it; **persistent** — it survives a
  further 2s of hovering, and the pointer leaving a port the keyboard is still
  on does not take it away. It waits **300ms** for the pointer to rest
  (nothing at 150ms, drawn at 450ms) and opens at once on focus, where the
  map's own arrow keys bring it along.

  It is placed on the side the port's cables do not leave by when there is one
  — **0 of 41** sampled points of a host adapter's or a switch port's cable
  fall under it — and inside the viewport either way.

  Every row is also always-present text: the port's `aria-describedby` points
  at it, so Chrome describes the port as "Model: …, MAC: 0c:42:a1:3b:77:04,
  Driver: mlx5_core 23.10.1020, …" without anything being hovered, and the
  stacked layout under 560px — where there is no hover at all — writes the
  same rows under the port.

  A map that sets no `detail` renders exactly as it did: no card, no
  description, no change to `portActivate`, `linkActivate`, `selected` or
  `isolate`.

- **`scripts/wiring-detail.mjs`** in CI — 16 checks, including the card's own
  text at **12.01:1** at its weakest over six palettes.

## [7.16.0] - 2026-11-14

The rest of the FR-80 arrival from HyperStruct: the update run card
([BUG-80-01](docs/feature-requests/archive/steps-active-ring-overruns-gap.md),
[FR-80-02](docs/feature-requests/archive/steps-rail-appearance.md)), the
cluster validation monitor
([FR-80-04](docs/feature-requests/archive/progress-marker-spoken-value.md)),
the Add Node wizard
([FR-80-05](docs/feature-requests/archive/wizard-skipped-steps-and-focus.md))
and the product switcher
([FR-80-07](docs/feature-requests/archive/product-switcher-urltree.md)).

### Fixed

- **`strct-steps`: the active step's ring stays inside the step.** The ring
  was the step's box grown by 1px and scaled to 1.06 about its centre, which
  reaches `1 + 0.03 × (w + 2)` px past the border on each side — **2.92px**
  for a 62px pill, **4.66px** for a 120px one, into a **4px** gap that also
  held a **5px** connector. Past about 98px it drew over the neighbour's
  border, moving, beside a still neighbour, which is why a photograph of the
  run card read as objects sitting on top of each other. Nothing scales now:
  the ring breathes by opacity inside the box that owns it, the gap is 6px,
  and the connector is a 2px line with **2.0px** of daylight on each side.

  Measured by diffing the same shot with and without the ring, over **18**
  captures — 1×, 1.25× and 2×, dense and default, at three points of the
  pulse: the ring paints 352–1514 pixels, reaches **0.00px** past its own
  border and puts **0** of them inside a neighbour. The connector paints 6
  pixels, **0** on a pill. `prefers-reduced-motion` keeps the still ring it
  had, inside the step as well.

### Added

- **`strct-steps appearance="rail"` and `[names]`.** A run of several hosts
  could not be read down a column: five pills of five widths in five colours
  line up with nothing, and `dots` lines up but drops the names. The rail is
  one flat segment per step, equal widths, the state in the fill, and `names`
  puts the names under it (`under`), leaves them out for a rail beneath a
  shared row (`none`), or draws that row alone (`only`) on the same grid.

  ```html
  <strct-steps [steps]="stages" appearance="rail" names="only" label="Update stages" />
  @for (host of hosts; track host.id) {
  <strct-steps [steps]="host.steps" appearance="rail" names="none" [label]="host.id" />
  }
  ```

  Measured in a 600px cell: **15** segments of **117.59–117.61px** with
  **3.00px** gaps and none inside its neighbour; every name in the shared row
  over its own column to **0.00px** across 30 edges and three rails. The
  running step is the accent **striped**, so greyscale tells it from done —
  done reads 109.4 ± 3.9 and active 144.6 ± **44.4**, which is 40.5 of spread
  a flat fill has not. Chrome's own accessibility tree reads the running step
  as "Install" then "in progress" — the same two runs the pills hand a reader.

- **`StrctProgressMarker.valueText`.** A marker was always said as
  `label value%`, so a bar whose axis is time — a running validation against
  the minutes such a run usually takes — was heard to have percentages it does
  not have. With `valueText` the bar reads **"6 min 12 s, usually at least 5
  minutes, usually at most 14 minutes"**, with no `%` anywhere in it, while
  the markers stay in the track's coordinates: **0.01px** and **0.00px** from
  28% and 80% of a 420px track. A marker without one reads exactly as before.

- **`StrctStep.skipped` and `StrctWizard.focusCurrentTitle()`.** A wizard with
  branches reached its last step with every step below it marked done — a
  check on Validate and on Decide for a join that validated nothing. A skipped
  step is now drawn neither done nor current (a dashed ring, a struck label),
  is refused by `goTo` and by its own rail button, and Chrome computes its
  name as **"Validate, skipped"** (the word is `skippedLabel`). And when the
  app changes `current` from inside a step's content — a "Back to the scope"
  button that goes with the content it sits in — focus lands on the new step's
  title instead of falling to `<body>`; a move the wizard makes itself leaves
  focus on the control that was pressed.

- **`routerLink` takes a `UrlTree`** on `StrctProductItem`, `StrctMenuLink`,
  `StrctRailItem` and `strct-desc`. A switcher that reopens each product where
  it was left holds `/migrate/runs?run=9&view=log#last`; a string's `?` is
  encoded into the path and commands have no query slot, so the row had to
  take a cast. The rendered `href` is the whole address, a plain click
  navigates there, a modified click is still the browser's, and the menu's own
  active check (which built a tree out of the value) now accepts one — the
  spec for it fails on 7.15.0.

- **`scripts/steps-rail.mjs`** (8 checks) and **`scripts/wizard-skipped.mjs`**
  (7 checks) in CI, and six more in `scripts/progress-markers.mjs` for the
  time axis.

## [7.15.0] - 2026-11-14

[BUG-80-03](docs/feature-requests/archive/otp-fill-flattens-boxes.md) and
[FR-80-06](docs/feature-requests/archive/otp-row-alignment.md), from
HyperStruct's sign-in page, whose two-factor step had dropped `fill` and was
centring its code row with a global rule of its own.

### Fixed

- **`strct-input-otp fill` spreads the row, not the cells.** `fill` grew the
  boxes' width and left their 46px height alone, so the designed 40×46
  portrait cell became **49×46** in a 360px card, **59×46** in a 420px one and
  **79×46** in a 560px one — a landscape tile whose 10px radius read as
  pressed flat, and the wider the card the worse it got, which is the case
  `fill` exists for. Now a cell grows with the row **to a cap of 48px and no
  further**, keeping its ratio the whole way, and the width past the cap goes
  into the gaps — so the first and the last cell still sit on the row's edges,
  which is what `fill` is for.

  Measured in Chrome, at the three widths it was filed at: **0.87** width ÷
  height at 300px, 420px and 560px (the window is 0.8–1.0; it was 0.85, 1.28
  and 1.72), both edges flush to **0.00px**, the gaps even at **8.0 / 20.0 /
  43.3px**, and the same ratio at 1.25× and 2×. A row that is not filled did
  not move: **40×46** at 18px, starting **0.00px** into its field.

### Added

- **`strct-input-otp [align]` — `start` | `center` | `end`.** The host is an
  inline element, so its row sat at the field's left edge however wide the
  field was: **114px** of air to its right in a 420px sign-in card whose
  title, button and recovery link are all centred or full-width. `align`
  places it — **56.97px / 56.98px** centred in that same field, measured.
  `start` is the default and leaves the host inline, so nothing that exists
  moves, and with `fill` the row already spans its field, so `align` has
  nothing left to place.

  ```html
  <strct-field label="Verification code">
    <strct-input-otp align="center" [length]="6" [groupSize]="3" [(ngModel)]="code" />
  </strct-field>
  ```

- **`strct-input-otp [size]` — `md` | `lg`.** A sign-in page that wants a
  larger code row can have one without a stretched one: `lg` is a **48×56**
  cell with the 22px glyph, against `md`'s 40×46 at 18px. `fill` grows either
  one to a cap of its own (48px, 58px), keeping the ratio.

- **`scripts/otp-row.mjs`** in CI — 13 checks: the cell's ratio at the three
  filed widths and at 1.25× and 2×, both edges of a filled row against its
  field, the cap and the even gaps past it, each alignment's two gaps, the
  bigger cell, how much of a cell the glyph still covers (**23%**, floor 20%),
  and that the row is still six `one-time-code` boxes with a separator nobody
  hears.

## [7.14.0] - 2026-11-12

[FR-79-01..03](docs/feature-requests/archive/compact-settings-window.md), from
HyperStruct's VM ▸ Edit Settings window, which shipped without values on its
menu because there was no way to put them there.

### Added

- **`StrctMenuLink.value` — a menu line that says what it is set to.** A
  settings tree says "Processor — 8 vCPU", not "Processor"; before this,
  `badge` was the only trailing text a line could carry and it is a coloured
  chip, so sixteen values read as sixteen alerts. `value` is muted trailing
  text that coexists with `trailingIcon` and `dot` — a line can say "8 vCPU",
  carry the lock of "greyed until the VM is off" and the dot of "unsaved" at
  once, which `badge` could not: `badge` and `dot` take each other's place.

  ```html
  <strct-section-menu
    density="compact"
    [sections]="[
      { label: 'Hardware', items: [
        { id: 'cpu', label: 'Processor', value: '8 vCPU', dot: true, trailingIcon: 'lock' },
        { id: 'mem', label: 'Memory', value: '64 GB static' },
      ] },
    ]"
    [(activeId)]="active"
  />
  ```

  Measured, in a 236px menu: the value, the dot and the trailing icon all
  drawn on one 26px line; Chrome's own accessibility tree computes the name
  **"Processor, 8 vCPU"**; the value is what ellipsises when the menu is
  narrow and the shortest label still shows **11.4 characters** (the floor is
  8); and the value measures **4.82:1** at its weakest over six palettes —
  180 readings, the active line's own translucent `--acc-m` composited rather
  than guessed.

- **`strct-section-menu [density]`.** `compact` is a **26px** item and a
  **22px** category head in place of 31px and 31px. Sixteen sections and two
  heads go from **565px to 461px** — 104px of a 760px settings window handed
  back to the settings. `comfortable` is the default and did not move.

- **`strct-field [density]` and `provideStrctFieldDefaults`.** An inline row
  cost 63–87px, and three things set that floor: 24px of margin plus padding
  between two rows, the 9px that puts the label on a 34px control's line, and
  a hint that wrapped to a second and third line under the label whenever it
  was wider than the label column. `compact` answers all three and takes the
  pitch between two rows with a 32px control and a one-line hint from
  **72.8px to 42px** — measured, in both palettes.

  ```ts
  providers: [provideStrctFieldDefaults({ density: 'compact' })];
  ```

  The separator becomes one `--space-2`; the control spans both grid rows so
  the label+hint stack beside it is what it looks like — two lines in the
  label column next to one control — rather than a row of its own under it;
  and a hint too wide for the label column goes **under the control**, which
  the component measures from the hint's own intrinsic width, because CSS has
  no way to ask whether a line wrapped. The hint stays the control's
  `aria-describedby` wherever it lands, and neither half adds a tab stop.

  A row with a hint top-aligns its label rather than sitting it on the
  control's line: a 9px pad would make the stack 43px and the row 51px, which
  is over the 44px the ask is about. A row with no hint keeps the pad.

## [7.13.0] - 2026-11-10

[FR-78-01](docs/feature-requests/archive/progress-markers.md), from
HyperStruct's load-balancing view, which was laying a 2px tick over the bar
itself.

### Added

- **`strct-progress` markers — a line on the track that means something.**
  `thresholds` recolours the fill; a bar at 74% tinted `warning` says "too
  much", not "four points past the line". The line is the point of a capacity
  bar drawn against a threshold: the balancer's trigger, an N+1 line, a
  reservation, a quota.

  ```html
  <strct-progress
    [value]="74"
    label="CPU"
    visibleLabel
    showValue
    [markers]="[{ value: 70, label: 'Balancer threshold', status: 'critical' }]"
  />
  ```

  Drawn in the **track's** own coordinates, which is what the workaround
  could not do — a tick placed by the component's width misses the track once
  `visibleLabel`, `caption` or `valuePosition="end"` takes room from it, and
  HyperStruct avoided all three rather than measure it. Measured at
  **0.01px** from the value the bar says it is at, over six bars and two
  thresholds, in a 79px track inside a 120px table cell as well as a 420px
  one. Each label is spoken in the bar's own value text ("CPU 74%, Balancer
  threshold 70%"), and the line adds no tab stop.

### Fixed

- **The track's fills are clipped, the markers are not.** The track carried
  `overflow: hidden` for the fills' rounded corners, which would have cut a
  marker off at the track's edge; the fills moved into a clipped layer of
  their own so a marker can reach **3.0px** past the track on both sides and
  be found against a fill rather than only on bare track.

- **`scripts/progress-markers.mjs`** — 12 checks in both palettes, every
  number read back from what Chrome laid out, including the one that matters
  most: a `critical` marker over a `warning` fill is **1.06:1** on its tint
  alone. What separates it is the hairline the component draws either side of
  it — **5.01:1** light, **7.37:1** dark. A status tints a marker; it does
  not make it visible.

## [7.12.0] - 2026-11-09

[FR-76-01](docs/feature-requests/archive/login-full-bleed.md): the operator
picked a full-bleed sign-in and `strct-login` could not draw it, so
HyperStruct laid the page out itself.

### Added

- **`layout="full"`** beside `center` and `split`. The two panels go to the
  edges of what the component is given: the aside takes what is left of the
  width, the form is a column of its own on the end (`mainWidth`, 572px), and
  both run the full height. A centred 960px card leaves a 1600px window two
  thirds empty, and a sign-in page is the one screen with nothing else on it.
  Below 720px it stacks with the **form first** and the aside cut to brand and
  a line.

  ```html
  <strct-login layout="full" art="network" bandTone="critical">
    <div strctLoginBand>Production · DC2</div>
    <div strctLoginAside>…</div>
    <img strctLoginArt src="…" />
    <form strctLoginMain>…</form>
  </strct-login>
  ```

- **`[strctLoginBand]`** — an environment label across both columns, a
  `role="note"` named by `bandLabel`, drawing nothing while empty. `bandTone`
  mixes at **23% over `--bg-0`** rather than taking a `-bg` token: those
  tints are built to sit under text quietly, and a band saying PRODUCTION has
  to be read from across a room.

- **`[strctLoginArt]`** — a slot taking the middle of the aside, between the
  brand row and the words.

- **44px controls inside `strct-login`**, including the password field's
  reveal toggle, which was a 26px target inside a 44px field.

### Fixed

- **The built-in art no longer runs through the aside's words.** It was laid
  over the whole panel, so the node diagram's lines crossed the tagline under
  it. It is now the art band's own background. Measured: **0px²** of art over
  the brand row or the copy, at both widths.

- **`scripts/login-layout.mjs`** — 22 checks reading the operator's own
  measurements back from Chrome at 1600×1000, 1280×800 and 390×844: no
  horizontal scroll, the form column at 572.0px, the aside filling the rest to
  the edge, both columns full height, 0px² of art over words, 44px controls,
  the band across both columns and above them, and on the phone the form
  before the picture with its first field 234px down an 844px screen. The
  band's own words measure **11.80:1** light and **11.94:1** dark.

## [7.11.0] - 2026-11-09

[FR-76-02](docs/feature-requests/archive/password-caps-lock.md), from
HyperStruct's sign-in page, which was reading the state itself and putting the
words into the surrounding field's `hint`.

### Added

- **`strct-password` says when Caps Lock is on.** A browser cannot be asked
  for that state — only a key event carries it — so the field says nothing
  until something has been typed into it, and then says it once per change
  rather than once per key.

  ```html
  <strct-password [(ngModel)]="pw" capsLockText="Büyük harf kilidi açık" />
  ```

  `capsLockText` renames it and an empty string draws nothing; `(capsLock)`
  reports the change either way, for a consumer putting its own words
  somewhere else. The hint is announced politely when it appears.

### Fixed

- **`strct-field` keeps a control's own description.** It writes
  `aria-describedby` whole, so a control that describes itself had that
  description replaced by the field's and never read — which is exactly the
  case the Caps Lock hint is, since only the control can know. A control now
  declares its own with `data-strct-described-by`, and the field adds it to
  the list instead of overwriting it. This was not in the report; it is what
  the report's own workaround was working around.

## [7.10.1] - 2026-11-09

Two from HyperStruct against 7.9.1, both on `strct-button`, both the same
shape of mistake: a rule that took something away and left the variant's
colour behind.
[BUG-76-03](docs/feature-requests/archive/button-solid-overrides-primary.md)
and
[BUG-77-01](docs/feature-requests/archive/wizard-next-disabled-invisible.md).

### Fixed

- **`solid` no longer turns a `primary` or a `critical` grey.**
  `.strct-btn--solid` was written unscoped, so it sat after both at the same
  specificity and won: a `variant="primary" solid` came out at `--bg-3` —
  **pixel for pixel the same grey as a plain solid neutral**, measured at
  `rgb(229, 231, 234)` light and `rgb(35, 40, 47)` dark. HyperStruct had 287
  of them, and the sign-in page's only action read as disabled. The rule's
  own comment already said `solid` was a no-op on those two variants; only
  the selector did not. Now `--acc` in both, matching a plain primary exactly.
  The report named `primary`; the gate found `critical` was grey too.

- **A disabled button keeps its label.** The disabled rule took the fill away
  and left the variant's ink, so a disabled `primary` was `--inv` on nothing
  — white on white, **1.06:1** in the light palette and **1.03:1** in the
  dark, and every `strct-wizard`'s Next was an unreadable empty box until its
  step could advance. A disabled `link` had the same shape of it at 1.17:1.

  The ink is now reset with the fill, and the quietness is carried by tokens
  rather than by `opacity`: a blanket `--disabled-opacity` halves the label
  along with everything else, and near-black ink at 0.5 tops out at
  **2.63:1** on a light surface — there is no ink dark enough to reach the
  3:1 asked for through it. This is the rule the wiring map arrived at one
  component over: text taken out of contrast is not de-emphasised, it is
  unreadable. No fill, a hairline border, normal weight and `--t3` say "not
  now" without taking the words away. Measured **4.97:1 – 5.65:1** across all
  six palettes.

  The other four components that use `--disabled-opacity` (`segmented`,
  `number`, `datetime-picker`, `chat`) are untouched; nothing was filed
  against them and none of them paints a label over its own fill.

- `scripts/weight-ladder.mjs` is **259 checks**: `solid` changes nothing on a
  variant that is filled already, a solid primary is never the colour of a
  solid neutral, and a disabled label reads at 3:1 whatever the variant.
  24 and 18 of them fail on 7.10.0 respectively.

## [7.10.0] - 2026-11-05

Two from HyperStruct, both against 7.9.1, both about the same wrong idea in a
component one day old: that a row's `id` is something to print.
[BUG-74-01](docs/feature-requests/archive/matrix-row-id-touches-label.md) and
[FR-75-01](docs/feature-requests/archive/matrix-rows-without-printed-id.md).

### Added

- **`StrctMatrixAxis.code`** — what is printed before a row's label, leaving
  `id` to be the key a cell names. A catalogue of checks passes neither and
  keeps today's behaviour; a matrix of VLANs passes `code: 'VLAN 711'`; a
  single row opts out with `code: ''`.

- **`rowIds`** (default `true`) — off where the rows are subjects whose only
  id is an internal key. Nothing is printed, the label starts at the head's
  own edge, and no cell reads the key out loud either: HyperStruct's hosts
  matrix read **"c:PROD-CL02PROD-CL02"** before this.

### Fixed

- **A row code longer than 2.4em no longer runs into its label.**
  `.strct-status-matrix__rowid` had a `min-width` and no gap, so a code
  within the minimum looked spaced and anything past it collided:
  **"VLAN 711DC2.mVS.Prd.Int.Gen.1"**, measured at **0.0px** between them.
  Now **8.0px** whatever the code's length, with the 2.4em minimum kept so a
  catalogue's short ids still line up.

- **A hint starts where its label starts.** It was indented by a fixed
  `2.4em`, which is right only while every code is narrower than that; beside
  "PVLAN 100" it sat under the code instead. The label and its hint now share
  one block, so the two line up at **0.00px** whatever the code beside them.

- Four new checks in `scripts/status-matrix.mjs` (28 now). The gap check
  reproduces all three of HyperStruct's strings at 0.0px on 7.9.1.

## [7.9.1] - 2026-11-05

[BUG-73-01](docs/feature-requests/archive/flow-edge-skips-column.md), filed by
HyperStruct against 7.8.1 while adopting edge labels.

### Fixed

- **A `fan-out` edge that skips a column is no longer drawn through the
  column it crosses.** 7.8.0 gave every trunk a lane of its own but never
  asked the horizontal runs either side of it to stay out of the columns they
  pass. Measured on the showcase's own blast-radius drawing: **232 of 401**
  sampled points of the `hv-01 → sql-vm-02` edge fell inside `hv-02`, **140px
  of line hidden behind a box it does not end on** — on a failover drawing,
  the statement "the stranded VMs went via that member", which is the one
  thing it must never make.

  Such an edge now turns twice: out into the first clear strip, across in a
  gutter of the column it crosses, and in again at the last strip. The gutter
  is chosen nearest the line the edge would have taken, preferring the space
  between two boxes; where none is wide enough the diagram reserves a 24px
  channel under itself, the same move the edge labels make for their strip.

- **A column's heading and the note an empty column carries are obstacles
  too.** Both are content: a line through "Lands on" says what a line through
  the box under it says. They now bound the strips as well, which is what the
  cluster's-last-member drawing needed — a column holding only its note left
  one wide strip, and the level edge crossing it drew **141px** through that
  note. A level edge is no longer exempt from routing around what is in its
  way.

- Four new checks in `scripts/flow-topology.mjs` (30 now) sample every edge of
  two diagrams 401 times against every box, heading and note; both failures
  above are reproduced by them on 7.9.0.

## [7.9.0] - 2026-11-05

[FR-72-01](docs/feature-requests/archive/checks-by-node-matrix.md): the
library had no way to draw a grid of **judgements**. `strct-heatmap`'s cell is
a number on a single-hue intensity ramp, which invents an order between "note"
and "warning" and has nowhere to put either of the two absences a monitoring
grid lives on.

### Added

- **`strct-status-matrix` — N checks × M subjects, each cell a verdict.** Five
  canonical tones plus **two absences**, which are the point: `unjudged` is a
  gap in the reading, `off-subject` is the shape of the catalogue, and the
  screen this was filed from drew both as one shade of nothing (1.52:1 and
  1.15:1 against its card, under the 3:1 WCAG 1.4.11 asks of a graphic that
  carries meaning).

  ```html
  <strct-status-matrix
    [rows]="checks"
    [cols]="nodes"
    [cells]="cells"
    rollup="both"
    navigable
    legend
  />
  ```

  Measured in Chrome at 1600px light and 1240px dark, on the filed case
  (17 checks × 5 subjects, 108 cells with the roll-ups):

  - **every state visible against the ground it is read on** — worst **3.66:1**
    (floor 3);
  - **no two states told apart by hue alone**: each mark rendered, reduced to
    luminance and compared pixel for pixel, closest pair **9.15%** against a
    **4.56%** floor — twice the icon set's own worst accepted pair. The first
    drawing failed this at **0.63%**, because `info` and `critical` are both a
    ring at 12px; `accent` became a flag and `unjudged` an eye-off;
  - **every mark on its row's centre line** — worst **0.25px**, including the
    row whose head runs to two lines (3.25px before a stray line box was
    removed);
  - **every cell says its own sentence** — "H9 Priority flow control,
    HV-PRD-03: critical — PFC 3 ≠ 4" — which is its accessible name and the
    line that becomes visible below 560px;
  - **every roll-up the worst of its own line**, recomputed independently by
    the gate, with `unjudged` outranking a note and a pass because a line with
    an unread check in it cannot be reported as clean.

  One tab stop with `role="grid"`: the arrows move a cell on both axes,
  Home / End reach the ends of a line, Ctrl+Home / Ctrl+End the corners of the
  grid, and Enter picks. A column declared `kind: 'summary'` — a Cluster
  against four nodes — is ruled off from the subjects it summarises.

- **`scripts/status-matrix.mjs`** — 20 checks at two widths × both palettes,
  every number read back from what Chrome drew. Wired into CI.

## [7.8.1] - 2026-11-05

[BUG-72-03](docs/feature-requests/archive/wiring-node-head-squeeze.md), filed
by HyperStruct against 7.7.0 after an operator met it on a real cluster.

### Fixed

- **A long sublabel no longer squeezes a device's name to one letter a line.**
  `.strct-wiring__nodelabel` had `min-width: 0` with `overflow-wrap: anywhere`,
  so its min-content was a single glyph, while `.strct-wiring__nodesub` was
  `nowrap` at the default `min-width: auto` and could not shrink at all. Flex
  therefore took the whole head from the name. Measured in Chrome on the
  filed case (a 14-character host name beside a 50-character sublabel, at the
  column's own 340px cap): the name came out **12.09 × 273px** — one glyph a
  line — and the map **712px** tall against 481px without the sublabel. At
  1240px three more devices lost their names entirely, at **0.0px** wide.

  The head now wraps, so a reading too long to share the line takes its own;
  the name never breaks inside a word and ellipsises only as a last resort,
  with the full text of both in a `title`. After: the name is **116.33 ×
  19.5px** on one line, the head 59px, and the map 481px.

  Four new checks in `scripts/wiring-map.mjs` (53 now), with the filed case
  itself on the showcase's second map; all four fail on 7.8.0.

## [7.8.0] - 2026-11-05

[FR-72-03](docs/feature-requests/archive/flow-topology.md): a fan-out's lines
carry its structure, and on 7.7.0 they could not be told apart — every edge
left its node's vertical centre, every trunk between two columns turned on one
x, and the topology drew **11.7px** of line twice, one stretch of it a healthy
uplink over a dead one. [FR-72-02](docs/feature-requests/archive/wiring-unlinked-port.md),
from HyperStruct, in the same release.

### Added

- **An anchor and a lane per edge in `strct-flow`'s `fan-out` / `tree`.** A
  node carrying more than one edge on a side spreads them across it, ordered
  by the far end so two never cross on the way out, with a tick marking each
  attachment clear of the card; every trunk in a clear strip gets an x of its
  own, and the turns are quarter-arcs. Measured in Chrome on the showcase's
  own topology: **7** distinct lanes for 7 trunks, **0.0px** of line drawn
  twice (against 2 collinear pairs and 11.7px on 7.7.0), every endpoint
  **0.00px** from its box's edge and inside that box's own height.

- **`StrctFlowEdge.label` — a word on the line.** "LACP · 25G", "down 2 d",
  "trunk 200–209". It lives in the clear strip its edge turns in, bounded by
  that strip on both axes, placed from its own rendered size worst-first so no
  two labels touch, and repeated in its source node's description so it is
  heard as well as seen. Only the strip that carries a word is widened — by a
  margin on the column after it — and only until a column would fall under
  112px; under that floor the labels ellipsise in place rather than squeeze
  the boxes. Measured: **0px²** of label over any box, **0** overlapping
  pairs, and no label clipped at either of the gate's two widths.

  ```html
  <strct-flow
    layout="fan-out"
    navigable
    [nodes]="nodes"
    [edges]="[{ from: 'hv-01', to: 'u1', label: 'LACP · 25G' }]"
    [(selected)]="node"
  />
  ```

- **`[(selected)]` and `isolate` on `strct-flow`.** Picking a node lets the
  edges it is not on recede to 0.22 and draws its own path a pixel heavier;
  picking it again lets the whole diagram back. Isolation acts on the drawing
  and never on the words — measured: every label and every box keeps opacity
  1, and the worst label contrast while another node is picked is **4.74:1**
  (AA 4.5).

- **`StrctWiring.unlinkedText` and `StrctWiringPort.unlinked`**
  ([FR-72-02](docs/feature-requests/archive/wiring-unlinked-port.md), filed by
  HyperStruct). A port with no drawn link said "not wired", which claims a
  fact a map read from LLDP does not have — nothing was heard, which is
  unknown, not absent. The sentence is now the consumer's: per map through
  `unlinkedText`, per port through `unlinked`, with the port's own winning.
  The default is unchanged.

- **`scripts/flow-topology.mjs`** — 29 checks at two widths × both palettes,
  every number read back from what Chrome drew. Wired into CI.

### Fixed

- **A node's box no longer spills its own words** when a narrow column leaves
  it less room than its label needs (`overflow-wrap: anywhere`).

## [7.7.0] - 2026-11-04

[FR-71-01](docs/feature-requests/archive/wiring-map.md): the library had no way
to draw a network diagram whose endpoints are **ports**, which is every
diagram a fabric review actually starts from.

### Added

- **`strct-wiring` — a port-level wiring map.** Columns of devices, each
  device's ports in order, and one cubic per cable drawn between the two
  **port rows** rather than between the two boxes. It leaves the device card's
  inline edge at the port's own centre line and arrives at the other port's,
  with both control points on those centre lines, so a cable leaves and
  arrives level instead of stabbing the card.

  ```html
  <strct-wiring
    [nodes]="nodes"
    [links]="links"
    [columns]="['Nodes · SET team', 'Switches']"
    navigable
    [(selected)]="link"
  />
  ```

  Measured in Chrome on the filed case (6 devices, 16 ports, 8 cables), at
  1600px light and 1240px dark: every cable end is **0.00px** from its port's
  centre line and **0.00px** from the device's edge, and a cable's rise over
  its first and last 6px is **0.06px**. Anchoring on the card instead — which
  is what a box-level diagram does — puts the cable **63.25px** from the port
  it is meant to land on.

  `strct-flow`'s fan-out is unchanged and is still the right component when
  the endpoints are whole devices.

- **A label sits on the cable it describes, and nowhere else.** Each label is
  measured at its rendered size and slid along its own cable until it clears
  every label already placed — worst severity first, so a critical label keeps
  the middle of its run. The devices occupy bands of x and a label lives in the
  widest clear strip its own cable crosses, which is what keeps a cable that
  _skips_ a column from putting its label on the device in between: at the
  midpoint that label covers the leaf by **1124px²**, in its strip by 0. Like a
  bar chart's band label since 7.6.1, it is bounded by that strip and ends in
  an ellipsis rather than spilling; below 44px of room it is not drawn, and
  both of its ports still carry the words.

- **Selecting a cable isolates it.** The unselected cables drop to **0.3** and
  their dots to 0.4 while the selection keeps full strength and a thicker
  stroke, and both of its ports wear its tone with a rail on the edge the cable
  itself uses. Isolation acts on the drawing and never on the words: dimming
  the labels put a warning tone at **3.31:1** against a light surface, so
  nothing with text in it is dimmed at all. Every label and every port reading
  measures ≥ 4.5:1 in both palettes while another cable is selected (worst
  4.62:1). `[isolate]="false"` keeps a selection that only marks a link.

- **The keyboard follows the cable.** `navigable` makes the map one tab stop:
  ↑ / ↓ walk a column's ports, **→ and ← follow the cable to the port at its
  far end**, Home / End jump to the column's ends, and Enter or Space selects
  the link the port is on. Clicking the line does the same thing — a redundant
  pointer affordance, so the paths take a pointer but never a tab stop and the
  `<svg>` stays `aria-hidden`; each port carries the sentence the picture was
  drawing ("→ tor-b Eth1/14, critical — PFC 3 ≠ 4", or "not wired"). A link
  naming a port that is not on the map is neither drawn nor announced.

- **N columns, derived from the cabling.** A device that declares no `column`
  is placed one past the furthest device that links into it, so hosts → leaf →
  spine falls out of the links; a device in a middle column anchors its
  downlinks on one edge and its uplinks on the other. Below 560px the columns
  stack, the cables go away — a curve between stacked columns says nothing —
  and each port's "→ where it lands" becomes visible text.

### Gates

- **`scripts/wiring-map.mjs`**, wired into CI. **49 checks** at two widths in
  both palettes, every number read back from what Chrome drew: endpoints from
  `getPointAtLength` on the rendered `<path>`, boxes from
  `getBoundingClientRect`, dimming from `getComputedStyle`, the keyboard from
  real key events. Anchoring a cable on the card fails it with **63.25px**;
  placing a label at the cable's midpoint fails it with **1124px²** over a
  device.
- 15 specs, two visual baselines (52 → 54), and `/components/wiring` added to
  the axe smoke run — a diagram whose ports are buttons, whose cables are
  clickable paths with no tab stop, and whose `<svg>` is `aria-hidden` inside a
  group that is not, is three ways to get ARIA wrong at once.

### Two corrections the gate made to its own readings

- "4.0px off its own cable" was the **sampling grid**, not the label: 41
  samples of a 600px curve sit 15px apart, so a label exactly on the curve
  reads as up to 7.5px off it. It now measures distance to the segments
  between samples, and reads **< 1px**.
- An element's `opacity` composites the whole layer, glyphs included, over
  what is behind it. Reading the text as composited over its own already-dimmed
  background folds the backdrop into the ink twice and understated every
  ratio.

## [7.6.1] - 2026-11-04

[BUG-70-01](docs/feature-requests/archive/chart-bar-category-labels.md), filed
by HyperStruct against 7.6.0: a bar chart's category labels were not under its
bars, and the last one was cut at the card's edge.

### Fixed

- **A bar chart's category label is centred on its own band.** A bar chart puts
  _n_ categories in _n_ slots; a line chart's _n_ points make _n−1_ intervals.
  The bars read one and the labels read the other — `chartW / n` against
  `chartW / (n−1)` — so they stepped **183.5px and 244.7px apart** in the 784px
  chart this was filed against and nothing lined up. Measured after: every
  label is **0.00px** off its band.

  The real defect is that the geometry was computed in two places. There is now
  one `bandSlot()` / `bandOf()` that both the bars and the labels read, so the
  two cannot drift apart again.

- **A category with no value still gets its slot and its label.** The fourth
  volume in the filed case was never read, so it has no bar; its label used to
  land on nothing.
- **A label cannot be drawn outside the chart.** Each bar label is bounded by
  its own band and ends in an ellipsis inside the chart, rather than running
  past the edge for whatever holds the chart to cut — the fourth label ended
  **34px** past the chart's right edge and the card showed `CSV-PROD-` for
  `CSV-PROD-04`.

**Line charts are untouched.** Their labels still sit at each point's own x,
which is right for points, and a spec now says so.

### One correction to the report

It says _"The label is under its bar only for the first category."_ Measured,
the first is the **worst**: 92px off, as is the fourth. The middle two are 30px
off. Nothing lined up — which the report's own table shows.

### Gates

- **`scripts/chart-bands.mjs`**, wired into CI. For every category it asserts
  |label centre − band centre| < 1px and that no label leaves the chart's box,
  **at two widths** — a single width cannot tell a measurement from a constant
  that happens to fit (784px and 738px here). It derives the band from the bars
  that are actually drawn rather than recomputing the component's arithmetic,
  because a check that recomputes what it checks agrees with a bug. **6 of its
  9 checks fail on 7.6.0.**
- **A new demo, `#bar-categories`** — the filed usage at the filed width, with
  the null fourth category — so the gate has the case to read. Its box lets the
  overflow show, because a label leaving the chart is how this reached a
  release.
- **A clipped baseline, `bar-categories`** — the visual suite goes to 52. The
  numeric gate cannot see a label that is centred but wrong.
- **Three specs**, two of which fail on 7.6.0; the third guards the line
  chart's own spacing.

## [7.6.0] - 2026-11-04

[FR-69-02](docs/feature-requests/archive/datagrid-fill-and-utility-ellipsis.md), the
last item in that document and the one with the widest reach: **365 of
HyperStruct's 399 grids had no height bound at all**, because the only tools
were `[maxHeight]` and `[virtual].viewportHeight` and both are a pixel count
the caller has to pick. A fixed number is right for one window height and wrong
for every other.

### Added

- **`[maxHeight]="'fill'"`** — the grid bounds its scroll frame to the space
  left in its nearest scrolling ancestor, less where its rows start, its own
  footer, and whatever the page has after it. Recomputed on a `ResizeObserver`
  over the grid, its parent and that ancestor, and on window resize.
- **`[fillMin]`**, default **280px** — the floor under which the page scrolls
  instead. A 120px list of rows is not a list.
- **`provideStrctDatagridDefaults({ maxHeight: 'fill' })`** — HyperStruct's
  sweep put its directive on 266 grids; a policy that broad belongs at the
  injector. `[maxHeight]="null"` opts a single grid out.
- **An open detail pane is bound to the same number.** `.strct-dg__layout` is
  `align-items: flex-start` and the pane stretches, so a pane taller than a
  bounded list used to make the grid taller than its own cap.

`maxHeight` keeps taking a number, and a number still beats the provider.

### What replaces what

HyperStruct measured this with an app-side directive that read two of the
library's class names (`.strct-dg__scroll`, `.strct-dg__layout`) to find where
the rows start and where the footer begins. That is the part an app should not
have to know, and it can be deleted.

The component does the arithmetic in **viewport coordinates**, which
`getBoundingClientRect` already resolves scrolling into — the directive worked
in the pane's content coordinates and had to subtract `scrollTop` by hand. Its
hardest term was "what the page has after the grid": `scrollHeight` is never
less than the pane, so a short page counted the empty space under itself (201px
of nothing, measured). Summing the following siblings instead cannot see space
that holds nothing.

### Measured

`scripts/fill-height.mjs`, 15 checks over `/scenarios/fill-height` at the two
window heights the ask named:

|                              | 1000px              | 760px               |
| ---------------------------- | ------------------- | ------------------- |
| pane's inner height          | 636px               | 396px               |
| the grid's cap               | **551px**           | **311px**           |
| the pane scrolls             | no                  | no                  |
| the rows scroll              | yes                 | yes                 |
| a short grid's rows scroll   | no                  | no                  |
| two stacked grids' caps      | 200 / 200px (floor) | 200 / 200px (floor) |
| an open pane against the cap | 600 / 600px         | 360 / 360px         |

And the one that matters most: **the cap moves on a live resize** — 551px →
311px with no reload.

### Two things the gate and the specs found

- **1px of border, 3px of scrollbar.** The first measurement took the pane's
  content box as `rect.bottom − paddingBottom`, which leaves the border in. The
  pane then scrolled by 3px — the kind of "nearly right" a reader sees as a
  scrollbar that should not be there. Reverting that one line still fails two
  of the 15 checks.
- **`[maxHeight]="null"` could not opt out of a provider policy.** Resolving
  with `??` folded "nothing was said here" and "no cap on this one" into the
  same value, so the opt-out was unreachable. The input's default is now
  `undefined` and `null` means no cap. A spec says so.
- **A cap computed from no geometry.** With no layout — hidden, `display: none`,
  mid-hydration, or jsdom — every rect reads 0 and the viewport fallback handed
  back the window height as if it had measured something (768px in a test). The
  measurement now returns without setting a cap until the grid has a box. The
  host carries `--bounded` from the first frame either way, so the scroller is
  already a scroller and nothing jumps.

## [7.5.0] - 2026-11-04

[FR-69-04](docs/feature-requests/archive/backup-glyphs.md): the glyphs a backup product
was borrowing from somewhere else. Filed by HyperStruct while redesigning
Backup ▸ Jobs and Repositories.

### Added

**Eleven glyphs**, 194 → 205, each grouped beside its nearest neighbour on the
icon page rather than in a drawer of their own:

| Name            | Drawn as                                       | Replaces the borrowed |
| --------------- | ---------------------------------------------- | --------------------- |
| `backup`        | the `archive` box, arrow down the body         | `queue`               |
| `restore`       | the same box, arrow up the body                | `undo`                |
| `lockTimed`     | a padlock with a taller body and a clock in it | `lock`                |
| `calendarClock` | a calendar with a clock in its lower-right     | `calendar`            |
| `skip`          | a triangle and a bar                           | —                     |
| `dedup`         | two blocks becoming one                        | —                     |
| `compress`      | a box with arrows pointing inward              | —                     |
| `fingerprint`   | five nested whorls                             | —                     |
| `dualControl`   | two people, the second's shoulders a check     | —                     |
| `replicate`     | two stores and an arrow                        | —                     |
| `scrub`         | a store behind a magnifier                     | —                     |

`backup` and `restore` share the `archive` box on purpose: it is the same
store, and only the arrow says which way the data is going. The retention lock
was the point of the ask — on a bank's backup screen "30 days, cannot be
shortened" is the most important fact on the page and it was drawn as a login.

**Not added: `database`.** The ask offered it "if `storage` is not already one".
It is: `storage` is an ellipse over a cylinder body. One glyph per meaning.

### Measured

- **The pen holds.** `control-height.mjs` reads **639** rendered glyphs across
  three themes, up from 606, and every one is drawn at **1.40px**.
- **Every pair separates.** A new gate renders each glyph alone at **14px** —
  the size the `sm` toolbar uses, which the ask named — at a 4× device scale,
  and compares it pixel for pixel with the glyph it has to differ from.

  The threshold is not invented, and it is not the weakest thing already in the
  set either. The closest accepted pair is `lock`/`unlock` at **2.28%**, and it
  is the closest for a reason: those two differ by a rotated shackle and
  nothing else. Holding new work to exactly that is holding it to the set's
  worst case, so a **new** pair is held to twice it — **4.56%**.

  | Pair                          | Apart at 14px       |
  | ----------------------------- | ------------------- |
  | `backup` / `restore`          | 5.26% (floor 4.56%) |
  | `calendarClock` / `calendar`  | 7.71%               |
  | `lockTimed` / `lock`          | 16.17%              |
  | `skip` / `chevronDoubleRight` | 20.58%              |
  | `restore` / `upload`          | 27.61%              |
  | `replicate` / `dedup`         | 28.75%              |
  | `backup` / `download`         | 30.33%              |
  | `scrub` / `search`            | 31.21%              |
  | `fingerprint` / `wifi`        | 31.72%              |
  | `dedup` / `copy`              | 39.60%              |

- **Reading the number changed a drawing, and then the number changed the
  gate.** The first `backup` / `restore` put the arrow inside the box's upper
  half, where flipping it moved the head 3.5 units: **2.32%**. The gate as
  first written had its floor at the weakest accepted pair, so it _passed_ that
  drawing — by four hundredths of a percent, which is not a difference a reader
  would find. Both things were wrong and both were fixed: the arrow now spans
  the whole body, 5.2 units, for **5.26%** — the band of `eye`/`eyeOff`
  (6.38%) — and the floor is twice the weakest pair, so the first drawing is
  now rejected rather than waved through. Verified by putting it back: the gate
  exits 1 and names the number.

  The two guard pairs exist because the fix traded one risk for another — an
  arrow-over-a-box could have collapsed into `download`/`upload`. It did not.

### Gates

- **`scripts/glyph-distinct.mjs`**, wired into CI. It also asserts the harness
  is stable (a glyph against itself must be 0%) and that no glyph draws under
  4% ink at 14px, so a drawing cannot pass by being faint.
- **A clipped baseline, `glyph-data-protection`**, on a new 14px row on the icon
  page — the visual suite goes to 50. The numeric gate cannot see a redrawing
  that still clears the floor; the picture can. The selector is scoped to the
  row (`#data-protection .ig-sizes`) because a bare `.ig-sizes` matches the
  `#sizes` row that `icon-pen` already crops.
- **A register spec**, so a name a consumer has shipped against cannot quietly
  go.

## [7.4.1] - 2026-11-04

Two defects from [BUG-69-01 / BUG-69-03](docs/feature-requests/archive/datagrid-fill-and-utility-ellipsis.md),
filed by HyperStruct against 7.4.0. Both are the single-line cell rule reaching
cells it was never meant to reach, and one of them has been shipping since
**6.4.1**.

### Fixed

- **A single-line row no longer draws an ellipsis beside its checkbox.** The
  rule that gives every body cell `text-overflow: ellipsis` has a companion
  exception for the cells that hold an affordance rather than a value — the
  selection cell, the expand chevron, the row-actions button. 6.4.1 shipped
  that exception one class short: the rule carries
  `tr:not(.strct-dg__detailrow)` and the exception did not, which makes it
  **(0,3,2) against (0,3,3)**, so it lost the cascade and never applied.
  Measured in Chrome: the selection cell's content box is **18px**, the control
  in it **25px**, and **9 of 9** utility cells on the datagrid page computed
  `text-overflow: ellipsis` with inline content running **17px** past the box.
  The exception now carries the same shape, which makes it (0,4,3).

  HyperStruct had removed its own workaround on adopting 7.1.0, trusting the
  6.4.1 changelog line, and the dots came back. The rule can go again.

- **An empty row wraps its message instead of being cut.** `td.strct-dg__emptyrow`
  fell under the same nowrap-and-elide rule as a data cell, so at 125% and 150%
  a narrow grid's empty-state message ended in "…" — measured by HyperStruct at
  2 cells on one page, 1 on two others. The empty row now joins the detail row
  in the rule's exclusion: a message is not a value to be truncated.

### Why neither was caught

Three things had to line up, and all three did.

- **The gate for the related bug measures something else.** BUG-66-01's browser
  check reads how much of the radio its column _shows_, which is a width
  question. Nothing anywhere asserted a computed `text-overflow`.
- **No spec covered the exception**, so the rule could be written, shipped and
  silently overridden without a failure.
- **The showcase never rendered the cells.** In single-line mode the datagrid
  page had a selection cell and nothing else: no expand cell, no action cell,
  no empty row. Even a correct check would have had nothing to read. This is
  the same shape as 7.2.0 (the one component template the source gate did not
  walk) and 7.4.0 (no alert, card or hero in the visual suite).

### Gates

- **`scripts/grid-layout.mjs`: 13 → 17 checks.** It reads the **computed**
  `text-overflow` of every utility cell and the empty row's computed
  `white-space`, asserts that no utility or empty cell marks an overflow with
  an ellipsis, and — first of the four — asserts that the page renders all four
  cell kinds at all, so a green result cannot mean "read nothing". **3 of the
  17 fail on 7.4.0.**
- **A new showcase demo, `#datagrid-utility-cells`** — a single-line grid with
  multi-selection, an expand column and row actions, plus a second one with no
  rows — exists so those checks have every case on one page.
- **Two jsdom specs.** One computes the specificity of both selectors from the
  stylesheet the component ships and asserts the exception cannot lose; the
  other asserts the empty row is excluded. Both fail on 7.4.0. Arithmetic, not
  a string match, because a shortened selector is exactly how this happened.

## [7.4.0] - 2026-11-04

The second half of FR-67-06, and the defect the first half shipped with.
`hero` and `card` were the last two components still saying severity in the
hue of a rail. They now say it the way the alert does — except that the way
the alert did it was wrong in the dark palettes, and had been since 7.0.0.

### Changed

- **A `warning` or `critical` card tints its header, not the whole card**, and
  its rail steps 3 / 4 / 5px with the tone. A card is a 400px object rather
  than a banner: a flooded one shouts, where the point of this item is that the
  worst thing on a screen is the first thing _read_. `accent` and `success`
  keep the plain 3px rail; they are not severities.
- **A `critical` card's body is set in 500**, as a critical alert's is. The
  card's header is already 600, so a weight step cannot live there — the first
  draft of this change set `font-weight: 600` on the critical header and
  measured 600 before and after. It said nothing and is gone.
- **A `warning` or `critical` hero takes the tone fill whole**, as the alert
  does, with the same 4 / 5px rails.

### Fixed

- **A tone no longer replaces a component's own surface; it layers over it.**
  `background: var(--critical-bg)` looks right until you notice that
  `--critical-bg` is a 12% tone: replacing `--bg-1` with it composites the
  tone over _the page_, not over the component. In the three dark palettes a
  critical alert then painted **1.045:1 against the page behind it** — the
  loudest thing on the screen read as a hole in it. Every tone is now
  `background-image: linear-gradient(var(--x-bg), var(--x-bg))` over the
  `--bg-1` that is already there, which paints **1.17:1** from a quiet
  component. This is a fix to the alert as it shipped in **7.0.0**, carried for
  four minor versions.

  Nothing about a tinted alert's own contrast changes for the better or worse
  by much; what changes is whether it separates from the page at all. If your
  app sets its own background behind an alert, a card or a hero, the tone now
  lands on the component's surface rather than on yours.

### Why it was not caught

The check FR-67-06 was accepted on asked that the four tones not share one
surface: `surfaces.size > 1`. That passes on a 1.00:1 difference exactly as
happily as on a 1.17:1 one — it tests that two strings differ, not that an eye
can tell two surfaces apart. And no baseline in the visual suite held an alert,
a card or a hero, so there was no picture to contradict it either.

### Gates

- **`scripts/weight-ladder.mjs`: 115 → 217 checks.** The severity section now
  reads what a tone _paints_ — its own background colour plus any solid layer
  in `background-image`, composited over the surface behind it — rather than
  `backgroundColor`, which cannot see a layered tone and reported a tinted hero
  as identical to a quiet one. Each loud tone is held to 1.07:1 against the
  quiet one beside it, its text to 4.5:1 on the surface it ends up with, its
  rail to a step, and a critical body to a weight step. **45 of the 217 fail on
  7.3.0** — 21 on the card, 21 on the hero, 3 on the alert.
- **Three clipped baselines — `alert-severity`, `card-severity`,
  `hero-severity`** — bring the visual suite to 48. Each crop is the page's
  whole example section, so a regression in the quiet tones shows as well as in
  the loud ones.
- **`scripts/a11y-smoke.mjs` now visits `/components/alert` and
  `/components/hero`.** This item's acceptance asked that axe stay clean on the
  tinted surfaces, and the alert's tint shipped in 7.0.0 with no axe run over
  it at all — the route list held the card but neither of the other two. All
  three report 0 findings.
- **The gates no longer leak a Chrome profile per run.** Chrome writes its
  profile to a `scoped_dir` under the user config directory and clears it only
  when it exits by itself; these seven scripts kill it. Measured: one run of
  the old `dev-warnings.mjs` leaves **54MB** behind, and a day of gate runs had
  left 35GB. Each script now hands Chrome a `mkdtemp` directory it owns and
  removes it after waiting for the process to be gone — a SIGTERMed Chrome
  keeps flushing for a moment and re-creates whatever is deleted underneath it,
  which the first version of this fix did not account for. A full
  `weight-ladder` run now leaves nothing.

## [7.3.0] - 2026-11-03

The close of the data-component review the icon pen came out of. Most of what
that review looked for was **not** there, and this entry says so as plainly as
it says what was.

### Added

- **`--data-stroke: 1.75` and `--data-stroke-sm: 1.5`** — the pen a data line
  is drawn with. A chart's line was 1.75, a sparkline's 1.6 and a flow edge's
  1.5: three numbers within 0.25px of each other, none of them named. By the
  library's own rule — FR-67-01, a step under 8% is not a step — 1.5 to 1.6
  is not a step, so the three become two. The only pixel that moves is the
  sparkline's, from 1.6 to 1.5.
- A chart states its own pen by setting `--strct-chart-pen` on the host rather
  than a `stroke-width` attribute, because a presentation attribute loses to
  the rule that reads the token. `[strokeWidth]` behaves as before and its
  spec now covers both halves: stated wins, unstated takes the token.

### Measured and left alone

- **The label sizes are already a system.** `timeline` uses `--text-md`,
  `legend` `--text-sm`, `heatmap` `--text-xs` — three sizes for three roles,
  which is correct. The census's reading of 15px on the timeline page was the
  demo's own heading, not the component.
- **The grid behind a chart is 1px everywhere**, in every chart type. That is
  a rule, not a reading, and it holds.
- **The heatmap's 49 inks** are `color-mix()` steps of a continuous scale, not
  49 decisions.
- **The knockout ring around a data dot stays a literal 1.5**, with a comment
  saying what it is. It is a ring in the surface colour so a dot on its own
  line still reads as a dot — not a reading, so it does not belong in
  `--data-stroke-sm`. Forcing an unrelated thing into a token is how a token
  stops meaning anything; `--b-strong` was dropped in 7.0.0 for the same
  reason.

### A note on the visual suite

The sparkline's 0.1px is under its resolution, as the icon pen's 0.3px was:
all 42 baselines match without re-baselining. The instrument for this class of
change is the rendered gates, which count every glyph and every stroke, not a
picture of a page.

## [7.2.1] - 2026-11-03

**7.2.0 did not finish what it claimed.** It said every icon in the library is
drawn at 1.40px. Five were not.

### Fixed

- **`datagrid.html` kept five `[strokeWidth]` overrides** — 1.6 and 1.7 on the
  grid's chevrons — so 19 rendered icons on the datagrid page were still off
  the pen. The grid is the one component whose template lives in its own
  `.html` file, and both 7.2.0's cleanup and the source gate it shipped walked
  only `.ts`, `.css` and `.scss`. Neither could see it.
- **The rendered check could not see it either**, because it reads
  `/foundations/controls` and the grid is not on that page. It reads
  `/components/datagrid` as well now: **606 icons checked, up from 138.**
- **`scripts/token-scale.mjs` walks `.html`.** Restoring one override fails
  both gates — the source one naming `datagrid/datagrid.html`, the rendered
  one reporting `1.40px×195, 1.70px×7`.

### A note on how this was missed

7.2.0's own gates passed, and the claim in its changelog was still wrong. Two
instruments agreed with each other because they shared an assumption — that a
component's markup lives in its `.ts` file — and nothing in the release
questioned it. What found it was going back to the measurement that started
the work: re-running the census and asking why the datagrid still showed two
stroke widths.

The visual suite did not see this one either: seven 12–13px chevrons moving
0.3px is far under the 0.5% page threshold. That is the same blind spot the
`icon-pen` baseline was added for, and the answer here is the rendered gate
rather than a third clipped baseline — a check that counts every glyph on two
routes is a better instrument for a thin-and-everywhere change than a picture
of one row.

## [7.2.0] - 2026-11-03

[FR-68-01](docs/feature-requests/archive/icon-pen.md): one pen for the glyph. This is
FR-63 / FR-64 one property over — those made a control's height, and then its
icon's size, follow a token instead of a number each call site picked, and the
pen was left behind.

### Fixed

- **An icon's stroke is a painted pixel, not a user unit.** `stroke-width` in
  SVG is in user units and the glyph's viewBox is `0 0 16 16`, so a stroke of
  1.4 painted `1.4 × size / 16` device pixels: the pen grew with the icon. On
  top of that, **50 call sites across 34 components set their own number**.
  Measured on 380 icons over twelve routes, a 16px icon — the default size and
  the most common — was drawn at **1.30, 1.40 and 1.50px on the same screens**,
  and the painted width ran from 1.10px at 11px to 2.28px at 26px. The glyph's
  shapes now carry `vector-effect: non-scaling-stroke`, so the number is the
  painted thickness, and every icon is drawn at **1.40px** — except five in `datagrid.html`, which 7.2.0 missed and 7.2.1 finished.
- **The 50 call-site overrides are gone**, along with 23 more in the showcase.
  The component's docstring already said "keep strokes at 1.3–1.5 for
  crispness" and 24 of the 50 were outside that range; the rule now holds by
  construction instead of by hope.

### Added

- `scripts/control-height.mjs` asserts the pen as well as the height: every
  16-unit glyph on the page paints the same width, in all three palettes. It
  fails on 7.1.1 naming the six widths it found in one view — 1.05, 1.22,
  1.40, 1.49, 1.58 and 1.92px.
- `scripts/token-scale.mjs` refuses `[strokeWidth]` on a `strct-icon` anywhere
  in the library. The rendered check reads one route; this covers the rest.
- An `icon-pen` baseline, clipped to the sizes row, at **42 baselines from
  40**. Nothing else in the suite could see this change: thin and everywhere,
  it moves 0.026% of a page's pixels against a 0.5% threshold. Clipped to the
  row it moves 0.66%, and with the pen removed it is the only page that fails.

### Not changed

The **mode badge** inside the icon — the out-of-service stripes drawn at 7–9px
on a tree tile. It has its own 12-unit viewBox and its weight was tuned by eye
for FR-61-01, so the pen rule is not applied to it and the gate skips it on
purpose.

`strokeWidth` remains an input, for a glyph that genuinely needs a different
pen. It is no longer something a call site has to set.

## [7.1.1] - 2026-11-03

No library code changed. Two gates that were quietly narrower than they looked
now cover what they claim to.

### Changed

- **`scripts/weight-ladder.mjs` runs in all six palettes, from two**, and got
  faster doing it: 28 checks to **115**, 90s to **12s**. It used to load five
  pages per palette; it now loads each page once and applies the six schemes to
  the loaded page. Everything FR-67 asserts about Arctic — a filled primary, a
  field that reads as a recess, severity on surface, a card that groups by
  tone, a list that aligns — is now asserted about Ember and Sage too, in both
  themes. Reverting `alert.ts` to 6.5.0 fails 12 of the 115, two per palette.
- **The gate checks its own instrument first.** Six schemes applied to one
  loaded page is fast, and a fast green is worth distrusting: if the attribute
  swap ever stopped working, all 114 checks would pass six times over on one
  palette and say nothing. The first check now asserts that the six schemes
  produce six different `--acc` / `--bg-1` pairs.
- **`scripts/token-scale.mjs` asserts text contrast**, for `--t1`, `--t2` and
  `--t3` on `--bg-0` … `--bg-3`, in all six palettes — 72 pairings against the
  4.5:1 AA floor. All 72 pass today, the worst at 4.710:1 (Arctic dark, `--t3`
  on `--bg-3`), so this found no defect. It closes a hole in the process
  instead: 7.0.0 deepened `--bg-3`, which would have pushed muted text to
  4.44–4.51:1, and the thing that noticed was a hand calculation. Lightening
  Arctic's `--t3` from 0.57 to 0.47 now fails the build with four named
  pairings.

### Not changed

The visual baselines, every component, and every public name. `npm test`,
`lint`, `check-docs`, `a11y-smoke`, `grid-layout`, `control-height` and
`visual-regression` pass untouched.

## [7.1.0] - 2026-11-03

The last stage of [FR-67](docs/feature-requests/archive/visual-language-2026-11.md),
and the only one that moves layout rather than appearance. No public API
changed.

### Changed

- **A list aligns down its columns** (FR-67-07). Each row used to lay itself
  out, so the width of its leading marker decided where its title started.
  Measured on the List page: three titles began at x **395, 401 and 375** — a
  26px spread — and their times at **698, 697 and 714**. A list of alarms is a
  table that hides its header, so `strct-list` is now one grid and the rows and
  their main areas are **subgrids** of it: one set of axes for the whole list,
  with the tracks sized from the content of every row rather than stated.
  After: **0px spread on both**, titles at 401 and metas at 685.

  This is the default, not an opt-in, because the defect was silent — a list
  whose leading markers happen to be the same width looked fine, which is why
  it survived this long.

  Three smaller things came with it:

  - **The gap moved from the row into its parts.** A grid charges the gap
    whether the cell has content or not, so a row with no leading marker would
    have paid 8px of dead space at its start. The spacing now lives on
    `.strct-li__leading`, `.strct-li__meta` and `.strct-li__trailing`, which
    already collapse when empty.
  - **A meta is right-aligned and set in tabular figures**, so a column of
    times reads as a column.
  - **Below a 360px container** the meta still drops to its own line; it does
    it by taking the second grid row instead of wrapping a flex line.

  `strct-list` requires `grid-template-columns: subgrid`, which has been in
  Chrome since 117, Safari since 16 and Firefox since 71 — the same baseline as
  the `container-type` the component already used.

### Added

- **`list-alignment` joins the visual suite**, at 40 baselines from 38. The
  suite could not see this release: with `list.ts` reverted, every one of the
  38 existing baselines still matched, because each held either no list or one
  whose rows carried leading markers of a single width. The new page fails by
  0.90% of its pixels when the grid is taken away.
- `scripts/weight-ladder.mjs` grew from 28 checks to 38: for every list on the
  page whose leading words differ in **length**, the titles' spread and the
  metas' spread must both be 0px. The filter is deliberately on the text's
  length and not on the rendered widths — once the fix is in, those widths are
  equal by construction, so filtering on them would have quietly stopped
  testing anything. On 7.0.0 the six new checks fail with exactly the 26px and
  17px from the report.

### Verified

`a11y-smoke` (the list keeps its explicit `role="list"` / `role="listitem"`, so
the grid does not touch its semantics), `grid-layout`, `control-height`,
`token-scale`, `check-docs`, lint and 1 299 specs.

## [7.0.0] - 2026-11-03

Stage 2 of [FR-67](docs/feature-requests/archive/visual-language-2026-11.md): the token
layer. **No public API changed** — no input, no output, no exported name — so
every template that compiled against 6.5.0 compiles against this unchanged.
What changed is the look of every screen, which is what makes it a major. See
[docs/migration-7.md](docs/migration-7.md), and `data-visual="6"` if you need
the old look while you work through your screens.

6.5.0 made the scale load-bearing without moving a pixel. This is the release
that moves them.

### Changed

- **A type scale whose steps are steps.** `--text-xs` and `--text-sm` were both
  `12px` — two names for one value, so a caption could never recede below the
  text it captioned — and across fifteen component pages the largest size the
  library actually used was 14px.

  | token        | was  | now      |
  | ------------ | ---- | -------- |
  | `--text-xs`  | 12px | **11px** |
  | `--text-lg`  | 14px | **15px** |
  | `--text-xl`  | 16px | **18px** |
  | `--text-3xl` | 26px | **28px** |

  `--text-sm` (12px), `--text-md` (13px) and `--text-2xl` (22px) do not move;
  `--text-md` is the body and data size and the library is built on it. Every
  adjacent pair is now at least 8% apart, which `scripts/token-scale.mjs`
  asserts.

- **A radius scale wide enough to tell its steps apart.** Four steps spanning
  4px is 6% to 19% of a 32px control, which at arm's length is a right angle:
  `--radius-xs` 1→**2px**, `--radius-sm` 2→**4px**, `--radius-md` 3→**6px**,
  `--radius-lg` 4→**10px**, `--radius-xl` 6→**14px**. A button goes from 3px to
  6px (a small or mini one from 2px to 4px), a card from 4px to 10px. Each step is at least 1.4× the one below it,
  asserted.

- **A surface ramp that separates without a line on it.** The light ramp spanned
  1.142:1 end to end and two of its six tokens were the same colour to the eye
  — the app canvas `--bg-0` against the subtle fill `--bg-2` measured 1.016:1 in
  Arctic, **1.001:1 in Ember** and 1.002:1 in Sage. The light palettes were
  re-laddered against `--bg-1`; the dark ones only needed `--bg-2` deepened and
  `--bg-0` taken down with it, because their ramp already worked. Afterwards, in
  all six palettes: `--bg-1`→`--bg-2` ≥ 1.10:1, `--bg-2`→`--bg-3` ≥ 1.07:1,
  `--bg-0` against `--bg-2` ≥ 1.04:1. The full table is in the migration guide.

- **Muted text got darker in light**, because the deeper `--bg-3` would have put
  it at 4.44–4.51:1, under AA. `--t3` moves to `rgba(0, 0, 0, 0.57)` in Arctic,
  `rgba(70, 50, 30, 0.765)` in Ember and `rgba(30, 60, 42, 0.76)` in Sage, and
  now clears **4.6:1 on all six light surfaces** — better than before on every
  one of them.

- **The last 52 literal sizes were rounded onto the new scale**, emptying the
  exception list 6.5.0 shipped with: `font-size` 10, 10.5 and 11px →
  `--text-xs`; 11.5 → `--text-sm`; 12.5 and 13.5 → `--text-md`; 15 →
  `--text-lg`; 17 and 18 → `--text-xl`; `border-radius` 5px → `--radius-md` and
  7px → `--radius-lg`. Every size in the library now comes from the scale, and
  the gate's `allowed` map is empty and must stay empty.

### Changed — the component weights (stage 3)

- **Weight carries rank in a row of actions** (FR-67-04). Before this, every
  variant was the same 32px box with the same radius and a 1px border and only
  the text colour changed, so a toolbar had nothing for the eye to land on, the
  destructive action weighed the same as the safe one, and the **disabled
  button was the only one carrying a fill**. Now: `primary` and `critical` are
  filled and set in 600; the default `neutral` is a `--bg-1` solid on a `--b3`
  edge; `outline` is transparent on the lighter `--b2`; `flat` is a word in the
  accent with tighter inline padding; and a disabled action is transparent on
  `--b1` at weight 400 — the lightest thing in the row rather than the heaviest.
  `solid` is kept and still fills a neutral; on a primary or a critical it is
  now what the variant already is.

- **A field is a recess, a control is a solid** (FR-67-05). `.strct-control`
  and `.strct-btn` both resolved to 13px type, a 3px radius, a 1px border and a
  32px height, and the only thing that distinguished them — the fill — measured
  **1.000:1 against the surface it sat on** in the showcase. A field now takes
  the `--bg-3` fill with a transparent border and a 1px inset shadow, and
  focus gives it a full `--acc` edge back. Disabled flattens the recess to
  `--bg-2`.

- **Severity rides on surface and weight, not hue alone** (FR-67-06). All four
  alert tones were the same `--bg-1` rectangle behind the same 3px rail. The
  palettes already carried `--warning-bg` and `--critical-bg` at 12% tone and
  the alert never used them. A warning now takes its tone fill and a 4px rail;
  a critical takes its fill, a 5px rail, a 500-weight body and a `--b1` bottom
  edge; info and success stay quiet.

- **A card groups by tone, not by a second fence** (FR-67-08). The header's
  bottom rule and the footer's top rule are gone; the footer's `--bg-2` fill
  does the separating now that the new ramp makes a fill visible on its own.
  The showcase's composed card drew **6 border edges and draws 4**.

### Not shipped, and why

- **`--b-strong`, the second line weight**, was deferred from stage 2 to be
  decided alongside the components. Having opened them, it has no honest user:
  stage 2 made a surface carry the grouping and stage 3 made severity carry the
  weight, so the one boundary that needed a heavier line turned out to be the
  alert's rail — which is a rail, and belongs to the alert as 3 / 4 / 5px, not
  to the token layer. Shipping a global token with one contrived call site is
  the `--text-xs` == `--text-sm` mistake the census found in the first place.

### Fixed

- **A solid button got lighter when hovered in Arctic light.** `--bg-h` was
  `#f0f1f4` against a `--bg-3` rest state of `#eef0f3`, so the hover receded
  instead of advancing. The new ladder puts `--bg-h` one step beyond `--bg-3`
  in every palette. Ember and Sage were already the right way round.

### Added

- **`data-visual="6"`** — set it on the element carrying `data-palette` and
  `data-theme` to get 6.5.0's type, radius and surfaces back for one major. It
  restores tokens only: the component weight changes of stage 3 are not reverted
  by it, and it does not restore `--t3`, because a compatibility flag should not
  undo an accessibility fix. Removed in 8.0.
- **`scripts/weight-ladder.mjs`**, in CI beside `control-height`. 28 checks in
  two themes reading the rendered page: that a primary and a critical are
  filled and heavier, that outline and flat are not, that a disabled action's
  edge is quieter than a neutral's, that a field has no border at rest and a
  fill at least 1.07:1 from what is behind it and an accent edge on focus, that
  the four alert tones do not share one surface and their rails step, and that
  a composed card draws no more than four border edges. **19 of the 28 fail on
  6.5.0**, which is why they are worth having.
- `scripts/token-scale.mjs` grew from counting literals to asserting the scale's
  shape: the type steps, the radius steps, and the three ramp thresholds in all
  six palettes. It found the one shortfall in this work itself — Ember dark's
  canvas sat 1.035:1 from its fill, under the 1.04 floor.

### Verified

- All 38 visual baselines re-taken deliberately; 33 of them had moved. A clean
  re-run matches.
- `scripts/a11y-smoke.mjs` passes on the new surfaces and the new weights, as
  do `scripts/grid-layout.mjs` (13 checks), `scripts/control-height.mjs` (162
  boxes), `scripts/weight-ladder.mjs` (28 checks) and 1 299 specs.

## [6.5.0] - 2026-11-03

The first of the four stages in
[FR-67](docs/feature-requests/archive/visual-language-2026-11.md), and the one that
moves no pixels. The census behind that report found the library had a token
scale that almost nothing consulted: **190 literal `font-size` declarations
against 75 that went through a token, and 108 literal `border-radius` against
87**. The literals were not the token values either — `font-size` appeared as
10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 15, 16, 17 and 18px, four of them
half-pixels and eight of them sizes the scale does not have. So the finding was
not that the scale was too narrow. It was that there was no scale in force, and
retuning one nobody reads would have changed nothing.

### Added

- **`scripts/token-scale.mjs`**, wired into CI beside `check-docs`. It fails the
  build when a library stylesheet writes a literal `font-size` or
  `border-radius`, and it fails when its own exception list promises more
  literals than a file still has, so the list can only shrink. The 52 sizes
  still listed are the ones the scale cannot yet express; they are the worklist
  for the next stage, which retunes the scale and can then round them onto it.
- **`--radius-xs: 1px`** — the rounding on a 2–4px graphic: a bar cap, a legend
  swatch, a checkbox tick, a splitter grip. Written out 20 times before it had
  a name.
- **`--radius-pill: 999px`** — a shape rather than a length. It replaces the
  `99px` and `999px` spellings that were used interchangeably at nine sites;
  both clamp to half the box, and every one of those boxes is a chip, a badge
  or a 4px progress bar, so the two spellings rendered identically.

### Changed

- **249 literal sizes became the tokens that already held their values**, across
  82 files: 140 `font-size` (12 → `--text-sm`, 13 → `--text-md`,
  14 → `--text-lg`, 16 → `--text-xl`) and 109 `border-radius` including the
  four logical longhands in `datagrid.css`.
- **The scale moved to `:root`.** `--text-*`, `--radius-*`, `--space-*`,
  `--control-h-*`, `--icon-size-*`, `--leading-*` and `--disabled-opacity` were
  declared identically in all six `[data-palette][data-theme]` blocks — 174
  duplicated declarations, byte-for-byte equal. They are palette- and
  theme-independent, so they now live once on `:root`, where the next stage can
  retune them in one place. Two consequences worth stating: the tokens now
  resolve even when no `[data-palette][data-theme]` is set, which the literals
  they replaced used to do on their own; and an app that sets one of them on
  `:root` now wins, where before the palette's copy beat it on specificity.

### Verified

- `scripts/visual-regression.mjs` passes against all 38 committed baselines
  **without re-baselining a single one**. That was the whole point of shipping
  this separately: if a literal had not been equal to the token that replaced
  it, a baseline would have moved. None did.
- `scripts/a11y-smoke.mjs`, `scripts/grid-layout.mjs` (13 checks) and
  `scripts/control-height.mjs` (162 boxes) pass unchanged, as do 1 299 specs.
- `datagrid.css` grew 285 source bytes (29 732 → 30 017) because
  `var(--radius-lg)` is longer than `4px`; built, it is 18.41kB against the
  20kB `anyComponentStyle` error budget, so the budget is untouched.

### Nothing is deprecated

No public API changed and no component's appearance changed. The visual changes
FR-67 asks for are stages 2 to 4 and land in 7.0.0 and 7.1.0.

## [6.4.1] - 2026-11-03

### Fixed

- **A selection column measured before its rows arrived stayed that narrow**
  (BUG-66-01, filed by HyperStruct against 6.4.0 — a regression from the
  inline `utilWidth` of 6.1.0 and the first-sighting `naturalWidths` of
  6.4.0). In single-selection mode the `@sel` header holds only an
  `.strct-sr-only` span, so a grid drawn before its rows came back measured
  that column's own padding and kept it. Under `table-layout: fixed` that was
  the whole column. Measured in Chrome on a grid of the reported shape
  (`compact singleLine`, stated widths, rows set after the first draw):

  |                   | before                | after          |
  | ----------------- | --------------------- | -------------- |
  | the `@sel` column | **22px**              | **40px**       |
  | the radio in it   | **6 of 15px visible** | **15 of 15px** |

  Three changes, as the report asked:

  - **A floor.** `UTIL_W` gained `actions: 44` beside the `sel: 40` and
    `detail` / `expand: 36` it already held, and a utility column is never
    drawn narrower than it. `utilTotal` uses the same numbers, so the data
    columns' shares still add up to the row.
  - **A measurement taken with no rows is not kept.** The sweep records a
    column's natural width only while the grid has rows. This also fixes the
    report's last note: a data column stating no width no longer freezes the
    width of its header alone, so its share stops ignoring its content.
  - **The affordance cells no longer elide.** A radio with its browser margin
    fits its cell but not its content box, so `singleLine` drew a speck of
    ellipsis beside it; the selection, expand and action cells clip instead.

- `scripts/grid-layout.mjs` grew from 11 checks to 13: it reads the radio
  against its cell on a demo whose rows arrive after the first draw. Two specs
  cover the plumbing; both fail on 6.4.0 with the reported 22px.

### Changed

- The `anyComponentStyle` error budget moves from 18 kB to 20 kB.
  `datagrid.css` is 18.1 kB after this fix, having grown with the layout work
  of 6.1 through 6.4.

## [6.4.0] - 2026-11-01

A stated width is the column's share again.

### Fixed

- **A grid whose columns state more width than it has, fits it again**
  (BUG-65-03, filed by HyperStruct while adopting 6.3.0 — it blocked the
  adoption). 6.1.0 made every width exact so that a _dragged_ width would be,
  and swept the rest once; widths written as hints stopped being hints, and
  the sweep froze what it found. Measured in Chrome, four columns stating
  1000px between them in a 518px box:

  |             | before                                | after                                                      |
  | ----------- | ------------------------------------- | ---------------------------------------------------------- |
  | the table   | **1000px — 482px of sideways scroll** | **518px in 518px**                                         |
  | the columns | 300 / 300 / 200 / 200                 | **155 / 155 / 104 / 104** — the 30/30/20/20 they asked for |

  Before anything is dragged a stated width is the column's share of the row,
  emitted as a percentage: the grid fits its container at any size and
  re-lays itself out when that size changes, because a percentage is not a
  frozen width. **Once a column has been dragged** that column is exact and
  the others hold what they were drawing — which is what 6.1.0 was for — and
  only then may the table be wider than its container, and scroll.

  A grid that states no width and has not been dragged is content-laid-out,
  as before 6.1.0: there is nothing yet to be exact about.

  Measured on the way, and the reason the arithmetic is in TypeScript rather
  than in the CSS: a fixed table honours `30%` and `calc(100% * 0.3)` (180px
  of 600) and silently drops `min(300px, 30%)` and `calc((100% - 91px) * 0.3)`,
  splitting the row equally instead.

- **A resize handle has a value before anything is measured** (BUG-65-02). A
  focusable `role="separator"` owes ARIA an `aria-valuenow`; it came from the
  header sweep, so wherever nothing has a width — a consumer's jsdom
  accessibility gate, a grid in a closed drawer — every handle was an
  `aria-required-attr` violation, critical. It falls back to the width the
  column states, and to the resize floor of 40 where it states none.

### Added

- **`toolbarSize` on `strct-datagrid`** (BUG-65-01). The quick filter had no
  size, so it stood at **32px** beside an action bar of small buttons at
  **26px**, with nothing able to close the gap. `toolbarSize="sm"` sizes the
  row: measured 26 / 26 / 26 across the filter and both buttons. The
  projected `[strctDatagridActionBar]` shares that row in the DOM, so it
  follows without being told.

- `scripts/grid-layout.mjs` grew from 8 checks to 11: over-stated widths fit
  and keep their proportions, and a sized toolbar row is one height.

- A **Column widths that do not add up** demo on the datagrid page — four
  columns stating 1000px in a 520px box, which is what the gate measures.

## [6.3.0] - 2026-11-01

An icon the size of the control it sits in.

### Changed

- **`strct-icon`'s `size` is unset by default** (FR-64-01). The icon's width
  and height come from `--icon-size`, which a control sets beside its
  `--control-h`, so an icon with no size of its own is the size its
  surroundings ask for. Measured in Chrome across nine showcase routes:

  |                              | before                           | after               |
  | ---------------------------- | -------------------------------- | ------------------- |
  | icon in a `size="sm"` button | 14px in 13 places, **16px in 7** | **14px** everywhere |
  | icon in a `size="md"` button | 14px                             | **16px**            |
  | icon in a `size="lg"` button | 14px — the same as a small one's | **18px**            |

  Each of the 49 call sites used to pick a number, which is why the same
  small button carried two different icon sizes and a large button's icon was
  the size a small one's is.

  **An icon that states a `size` still wins**, because it writes the same
  property on itself and that is nearer than anything enclosing it. Nothing
  that sets a size changes.

- **New tokens**: `--icon-size-sm` (14px), `--icon-size-md` (16px),
  `--icon-size-lg` (18px) and `--icon-size`. `[strctControlSize]` and every
  control's `size` set them alongside the height.

- **58 hand-written icon sizes came out** — 51 in the showcase and 7 in the
  library's own buttons (the datagrid's sync and column-chooser, the log
  viewer's jump-to-bottom, the time-range trigger, the transfer lists'
  arrows), which now follow the button they sit in.

- The count bubble's font size moved from a computed into CSS
  (`max(9px, calc(var(--icon-size, 16px) * 0.58))`), since the size is no
  longer a number TypeScript holds.

- `scripts/control-height.mjs` measures the icons too: **162 boxes** across
  three palettes instead of 144, each against the token its control's size
  names. An icon that states a size is skipped, because the point is that it
  wins.

### Unchanged on purpose

A component's own affordances keep their sizes — a select's caret, a
combobox chip's 10px close, a checkbox's tick, a searchbox's magnifier, the
datagrid's sort and filter marks. They are parts of the control rather than
content inside it, each sized for its spot, and they keep their sizes through
the same rule that lets any explicit size win.

### If you are upgrading

`size` reads `number | undefined` now rather than `number`. An
`<strct-icon [size]="14" />` is untouched; an icon inside a control with no
size of its own moves to that control's icon size, which is the point. An
icon outside a control with no size is 16px, as it always was.

## [6.2.0] - 2026-11-01

One height, for every control of a size.

### Added

- **`--control-h-sm` (26px), `--control-h-md` (32px), `--control-h-lg` (38px)
  and `--control-h`** (FR-63-01, filed by HyperStruct). Every single-line
  control draws `height: var(--control-h)` with `box-sizing: border-box` and
  no vertical padding, so its height comes from the token and from nothing
  else. Override them in one place to change a whole application's density.

- **`StrctControlSize` (`sm | md | lg`) and a `size` input on twelve
  controls** — `strctInput`, `strct-select`, `strct-combobox`,
  `strct-cascade-select`, `strct-tree-select`, `strct-number`,
  `strct-password`, `strct-input-mask`, `strct-datepicker`,
  `strct-datetime-picker`, `strct-color-picker` and `strct-searchbox`
  (FR-63-02). Before this, `size` existed on two controls in the whole
  library, so a `size="sm"` button stood beside a field that could not be
  made to match it.

- **`[strctControlSize]`**, which sets the height for everything inside it:

  ```html
  <div strctControlSize="sm">
    <input strctInput /> <strct-select /> <button strct-button>Apply</button>
  </div>
  ```

  A control states nothing of its own until it is given a `size`, so the
  container wins unless the control says otherwise.

- **`scripts/control-height.mjs`**, run in CI: 144 control boxes — every
  control, in every size, with and without an icon, disabled, loading, set
  directly and set by a container, across three palettes — each measured
  against the token its size names. Removing the one height rule turns 63 of
  them red. jsdom has no layout, so this is the only place the claim can be
  checked (FR-63-04).

- A **Control heights** page under Foundations, where every control stands in
  a row per size: the fastest way to see a regression.

### Changed

- **Every control of a size is now exactly as tall as the others.** Measured
  in Chrome before and after:

  | control                                                       | before               | md     | sm     |
  | ------------------------------------------------------------- | -------------------- | ------ | ------ |
  | `strctInput`, `strct-select` and the rest of `.strct-control` | 34.9px               | **32** | **26** |
  | `strct-button`                                                | 31px (md), 22px (sm) | **32** | **26** |
  | `strct-button` icon-only                                      | 33px (md), 24px (sm) | **32** | **26** |
  | `strct-searchbox`                                             | 28px and 30px        | **32** | **26** |
  | `strct-segmented`                                             | 31px (md), 26px (sm) | **32** | **26** |

  A field beside a small button was 12.9px taller than it; now a row of
  controls of one size lines up. **This moves every control by a few pixels**,
  so a form or toolbar laid out around today's numbers shifts a little.

- `StrctSegmentedSize` is an alias of `StrctControlSize`, which gives the
  segmented control a `lg`. `StrctButtonSize` is the shared type plus the
  button's own `mini` (22px, below the scale on purpose).

- An icon, a spinner, a badge, `loading` or a longer label cannot change a
  control's height any more (FR-63-03). The icon inside a button does **not**
  resize with the control, which that FR also asked for: `strct-icon`'s
  `size` has a default rather than an unset state, so a button cannot tell an
  icon the author sized from one that took the default, and forcing a size
  would silently override an explicit `[size]`. The heights do not depend on
  it.

## [6.1.0] - 2026-11-01

A column's width was a hint. It is a width now.

### Fixed

- **A `resizable` column could only ever get wider, and the table overflowed
  its container** (BUG-62-01, filed by HyperStruct). The table was laid out by
  its content (`table-layout: auto`), so a width was a suggestion the content
  could outvote. Measured in Chrome on the showcase's own inventory grid,
  dragging a 195px column 120px to the left:

  |                       | before                                                             | after                                 |
  | --------------------- | ------------------------------------------------------------------ | ------------------------------------- |
  | the dragged column    | 85px                                                               | **75px**, the width it was dragged to |
  | the columns beside it | grew to pay for it — type 113→142, cluster 147→184, status 182→227 | unchanged                             |
  | 300px further left    | 85px: nothing moved, the column had reached its content            | **40px**, the resize floor            |

  A grid now lays out from its widths — `table-layout: fixed` with
  `box-sizing: border-box`, so the px a handle is dragged to is the px the
  column gets — as soon as it is `resizable` or a column states a `width`.
  Until the first measurement it draws exactly as it always did, so a grid
  that nobody drags looks untouched; the content widths are swept once and
  become the starting point.

  The leftover width goes to a presentational filler cell at the end of each
  row. That is what lets every column keep its own width: with all of them
  stated the browser scales them to fit (200px asked, 231px drawn), and with
  one cell left free they are exact.

- **A link button wrapped out of a single-line row.** `variant="link"` is
  `display: inline; white-space: normal` so it reads as a word in running
  text, which also meant it ignored the cell's `nowrap`. Measured: the button
  stood **39px** tall against a 20px line, taking its row to **58px** against
  39px for the rows beside it. Inside a single-line cell it now takes the
  cell's rules and ends in the same ellipsis — 20px, and the row is 39px.

### Added

- **`scripts/grid-layout.mjs`**, run in CI: eight measurements in headless
  Chrome — the layout mode, the table inside its container, a dragged column
  landing on the width it was dragged to, no neighbour paying for it, and a
  single-line row staying one line tall with a link button in it. jsdom has
  no layout, so the specs cover the plumbing and this covers the claim. It
  fails on 6.0.2 with four of the eight red.

### Changed

- A grid that is `resizable`, or that states a width on any column, lays its
  columns out from those widths. A column whose stated width was being
  outvoted by its content will now be the width it asked for, which is a
  visible change on such a grid. Nothing else moves: the widths a grid was
  drawing are measured and kept.

## [6.0.2] - 2026-10-24

An accessibility pass over what axe could not see from the outside, and the
gate that keeps the docs honest. No API removed. One layout fix, described
below: text written for screen readers no longer takes a slot in the layout.

### Fixed

- **A screen-reader-only element no longer moves what is beside it.**
  `.strct-sr-only` was a 1x1 `inline-block` — still a box, so in a flex or
  grid container it took a slot. Measured in Chrome by restoring the old rule
  at runtime: on the showcase's landing page the first feature card moved
  **248.5px** sideways, and a grid with 35 hidden announcements stacked up
  **21px per announcement**. It is `position: absolute` now, with the same
  1px size and `clip-path` keeping it unseen, so it costs the layout nothing.
  If you use the class in a flex or grid row, that row loses a slot it never
  wanted — the only visual change in this release.

- **`strct-chips` inside a `strct-field` is named by the field's label
  again.** The component decided by asking the DOM for a `strct-field`
  ancestor in its constructor, where projected content is not under the field
  yet — so the answer was always no, and the placeholder-derived `aria-label`
  overrode the field's visible label (WCAG 2.5.3). It asks the injector now,
  which follows the template the consumer wrote and answers correctly even in
  a view inserted later. Two specs cover it; both failed on the previous code.
- **A control inside a control.** `strct-chips` wrapped its input and its
  chips' remove buttons in a `role="button"` tab stop: axe's
  `nested-interactive`, and one Tab press that did nothing. The wrapper is a
  pointer convenience now; the real `<input>` is the tab stop and owns the
  keyboard path.
- **A navigable `strct-flow` is a group of buttons, not a list.** An `<li>`
  may not take `role="button"` and a `<ul>` may only hold list items
  (`aria-allowed-role`, `list`). A read-only diagram is still a list; a
  navigable one draws plain elements.
- **A separator may not say it is expanded.** `strct-splitter` and
  `[strctResizeHandle]` carried `aria-expanded` on a `role="separator"`
  (`aria-allowed-attr`). A collapsed pane now reads through `aria-valuenow`
  and `aria-valuetext`. If you styled `[aria-expanded="false"]` on a gutter or
  handle, style `[data-collapsed="true"]` instead — it carries the same state
  for CSS.
- **`aria-posinset` / `aria-setsize` only where a role takes them**
  (`strct-reorder`), and the drag instructions moved inside a landmark
  (`region`).
- **`strct-stack`'s label rows keep the list content model** — nothing may sit
  between a list and its `dt` / `dd`.
- **Labels that contain what is shown** (WCAG 2.5.3): `strct-searchbox` in
  trigger mode names the button with its label and its hint chip before the
  spoken form, and `strct-copy` keeps a visible label in its name. A voice
  user says what they see.
- **Landmarks are named, and named apart**: `strct-layout`'s header and footer
  take `banner` / `contentinfo`, a datagrid's regions are prefixed with the
  grid's `caption`, and the showcase's section panel is a named `nav`.

### Added

- **`scripts/check-docs.mjs`**, run in CI: every docs page's `importNames`
  must be exported from the public API, and every page id must be unique. The
  import line on a docs page is copied verbatim into consumers' code, so a
  stale name there is a compile error for them — 6.0.1 found
  `StrctContextMenu` still listed after 6.0 removed it.

### Changed

- **Dependencies**: `eslint` 10.13, `angular-eslint` 22.6,
  `typescript-eslint` 8.72, `axe-core` 4.14, `prettier` 3.9.10,
  `lint-staged` 17.6, and a `vite@8.3.5` override — which closes the two
  dev-server advisories 6.0.1 had to leave open. `npm audit` is clean.
- The library's lint run is clean: the 13 template warnings that had been
  carried for months are gone with the fixes above.

## [6.0.1] - 2026-10-22

A security and housekeeping patch. No API, markup or style changed — every
visual baseline matches.

### Security

- **Angular 22.1 → 22.2.3 in the workspace.** `@angular/router` 22.0.0–22.2.0
  carries three SSR-only denial-of-service advisories (fixed in 22.2.1). The
  showcase does not server-render, but the lockfile pinned the affected range.
  The CLI, builder and `ng-packagr` move with it; `vitest` moves to 4.1.12
  (two `@vitest/mocker` advisories). `npm audit --omit=dev` is clean.
  - **Consumers:** the library's peer range (`^22.0.0`) is unchanged, and it
    cannot patch your copy. If you server-render, run `npm audit` in your app
    and take `@angular/*` to at least 22.2.1.
- **The statically served build no longer leaks the disk.** The servers in
  `scripts/` (a11y, dev-warnings, perf, visual) joined the request path onto
  the build directory without checking the result, so `/../../…` read any
  file the user could. They now resolve the path, refuse anything outside
  the build with `403` (and an undecodable path with `400`), and listen on
  `127.0.0.1` only.
- **`serve-showcase.js` is gone**, with the `serve.log` it left behind. It had
  the same traversal, listened on every interface with
  `Access-Control-Allow-Origin: *`, nothing called it, and it had no SPA
  fallback. Use `ng serve` (or `ng serve --configuration production`).
- **`registerStrctIcon()` says what it trusts.** Registered markup is
  rendered through `bypassSecurityTrustHtml`; the doc comment and
  `SECURITY.md` now say so plainly — register SVG you ship, never user, API
  or CMS strings.

### Fixed

- **`tsc -p projects/showcase/tsconfig.app.json` type-checks again.** Under
  TypeScript 6 `rootDir` defaults to the config's own folder, and the
  showcase imports the library from source, so plain `tsc` (and editors that
  use it) reported a TS6059 per library file. Both showcase configs set
  `rootDir` to the workspace; `ng build` was never affected.

### Changed

- **Template a11y lint rules are errors.** `click-events-have-key-events` and
  `interactive-supports-focus` were warnings, and 13 of them had piled up in
  eight components. Each one was a deliberate pointer-only target or a
  composite-widget container whose keyboard path lives on its children
  (combobox field, submenu panel, dropdown trigger wrapper, hotkeys backdrop,
  rating group, speed-dial actions, tab list, tour backdrop); each now says
  where that keyboard path is, as modal, drawer and command palette already
  did. A new one has to make the same argument to land.
- **Docs caught up with 6.0.** The showcase's context-menu page no longer
  documents the removed `strct-context-menu` element or lists `StrctContextMenu`
  as an import; the library README lists `[strctContextMenu]`, states the
  real peer range (Angular 22+, router included) and the root README the real
  counts (102 components, 185 icons). `CONTRIBUTING.md` has the real test and
  route counts, the roadmap moves the items shipped in 1.1.0 / 1.2.0 out of
  "under consideration", the FR ledger records D1 as shipped, and the
  datagrid's own header comment no longer says the flat inputs still work.
- `a11y-artifacts/` (CI output) is no longer committed; it is ignored with
  `visual-artifacts/` and `*.log`.
- The showcase's patterns and category pages stop importing
  `StrctDropdownItem`, `StrctDropdownDivider` and `StrctSubmenu`, left over
  from the projected context-menu demo 6.0 removed — the build's four NG8113
  "not used within the template" warnings are gone.

## [6.0.0] - 2026-10-21

**A release that only removes.** Everything it takes away has had a
replacement since 5.29.0 or 5.30.0, the flat inputs kept working for the whole
5.x line, and `scripts/migrate-6.mjs` does the rewrite. Nothing is added and
no behaviour changes — the upgrade is a find-and-replace, and
`docs/migration-6.md` is the before/after for every name.

### Removed

- **`strct-datagrid`: the 27 flat inputs that moved into the feature
  objects** (5.30.0). The component's surface is **54 inputs → 33**:
  `[selection]`, `[paging]`, `[pane]`, `[virtual]`, `[grouping]`,
  `[filtering]` and `[state]` carry what `selectable`, `selectionMode`,
  `selectionColumn`, `rowSelectable`, `groupSelect`, `initialSelection`,
  `pageSize`, `hasMore`, `loadingMore`, `moreTotal`, `lazy`, `total`,
  `detailPane`, `paneListWidth`, `paneTakeoverWidth`, `viewportHeight`,
  `rowHeight`, `groupBy`, `groups`, `showEmptyGroups`, `childrenKey`,
  `quickFilterable`, `quickFilterFields`, `quickFilterAlign`, `stateKey` and
  `sync` used to.
  - The dev-mode deprecation notice goes with them.
  - **The two-way state did not move** and does not: `[(selectedIds)]`,
    `[(selectedId)]`, `[(activeRowId)]`, `[(filters)]`, `[(quickFilter)]`,
    `[(columnState)]`, `[(collapsedGroups)]`. Nor did the grid's core
    (`columns`, `rows`, `rowId`, `labels`), the look flags, or `maxHeight`.
- **`badge="maintenance"` on `strct-icon`.** Use `mode="maintenance"`
  (5.29.0): a mode the operator chose has its own corner, and the amber disc
  was the same silhouette and hue as `paused` at 16 px.
- **The `.strct-badge--warninging` class alias**, kept since the original
  typo. Use `.strct-badge--warning`.
- **`<strct-context-menu>`**, the projected component. Use the data-driven
  `[strctContextMenu]` directive, which takes its items as data, portals the
  menu out of any overflow and reports the choice through `(menuSelect)`.

### One thing to know

A feature object **replaces, it does not merge**: a second binding wins
outright, so a wrapper component that sets its own `[grouping]` and then
applies a caller's must merge them itself
(`{ ...mine, ...theirs }`). The flat inputs never had this, and it is the one
behaviour worth reading about before upgrading — `docs/migration-6.md` has
the detail.

### Upgrading

```
npm i @akcelik/strct@6
node scripts/migrate-6.mjs src --write     # from the package, or copy it in
```

Then run a development build: it is clean when nothing deprecated is left. The
library's own showcase went through exactly this (34 inputs on 14 grids), and
every visual baseline matched afterwards.

## [5.33.0] - 2026-10-21

A height cap is not virtual scrolling. Fixes a regression 5.30.0 introduced.

### Fixed

- **`maxHeight` is an input of its own again.** 5.30.0 folded it into
  `[virtual]`, and every `[virtual]` object turns virtual scrolling on —
  because `viewportHeight` and `rowHeight` mean nothing otherwise. So a grid
  given only a height cap was virtualised, and a virtualised grid **drops its
  grouping** (the window is computed over rows; a group header is not one).
  Measured on the showcase's row-grouping demo: 0 group rows and a 360 px
  viewport where 220 px was asked for; now 2 group rows and a 220 px box, and
  the checkbox that sets it works again.
  - `maxHeight` is not deprecated and does not move in 6.0. The codemod and
    `docs/migration-6.md` no longer mention it.
  - `[virtual]` keeps the rest: an object there still turns virtual scrolling
    on, which is right for settings that only exist in that mode.
- **The grid says when grouping is dropped.** Asking for `[grouping]` and
  virtual scrolling together has always rendered the rows ungrouped, silently.
  A development build now says so once per app run — the diagnostic that would
  have caught this the moment it shipped.

## [5.32.0] - 2026-10-21

The codemod that does the 6.0 rewrite, and the showcase moved with it.

### Added

- **`scripts/migrate-6.mjs`** — rewrites `<strct-datagrid>` templates from the
  flat inputs to the feature objects. It reads `.html` files and the inline
  `template:` of `.ts` files, folds each cluster into its object, and leaves
  everything else where it is.
  - Deliberately conservative: an attribute it does not know stays, the
    two-way state is never touched, an element inside a quoted attribute value
    (a code sample stored in a string) is skipped, and an element it cannot
    parse is reported rather than guessed at.
  - `node scripts/migrate-6.mjs` is a dry run; `--write` applies; a path
    narrows it.

### Changed

- **The showcase is written in the new shape.** The codemod rewrote **34
  inputs on 14 grids in 3 files**, and the documentation samples were updated
  by hand (the tool does not edit strings, on purpose). Every visual baseline
  matches: the objects resolve to exactly what the flat inputs did.
- **`scripts/dev-warnings.mjs` now reports `✓ Nothing deprecated left in the
showcase: ready for 6.0`.** The library's own consumer is migrated; what
  remains before the major is HyperStruct's screens, which the same tool
  rewrites.

## [5.31.0] - 2026-10-21

The second step toward 6.0: the datagrid becomes four files instead of one.
No API, no markup and no style changed.

### Changed

- **`strct-datagrid` is split by kind, behind the same selector.** 4 461 lines
  in one file meant every change — a style, a label, one branch of the
  template — re-read the whole thing, and the component stylesheet had pushed
  the `anyComponentStyle` budget from 14 kB to 18 kB over five releases with
  no way to review it on its own.

  | file                | what it holds                                           | lines |
  | ------------------- | ------------------------------------------------------- | ----- |
  | `datagrid.ts`       | the component: inputs, state, behaviour                 | 2 649 |
  | `datagrid.css`      | the stylesheet, reviewable on its own                   | 1 060 |
  | `datagrid.html`     | the template                                            | 789   |
  | `datagrid.types.ts` | columns, labels, the feature objects, the output shapes | 331   |
  - The template and the stylesheet moved **verbatim** — neither carried an
    interpolation, so the files are the same bytes the template literals held.
    Every visual baseline matches.
  - `datagrid.ts` re-exports `./datagrid.types`, so **every import path that
    worked before still works**: `import { StrctDatagridColumn } from
'strct'` is unchanged.
  - `SortDir` is exported at last. It is what `(lazyLoad)` carries in
    `sortDir`, and it had been module-local — a consumer could receive the
    value but not name its type.
  - The library build (ng-packagr) inlines the template and the stylesheet as
    before, so the published package is the same shape.

## [5.30.0] - 2026-10-21

The first step toward 6.0: the datagrid's features become objects, and
nothing breaks.

### Added

- **`strct-datagrid`: seven feature objects.** The component had grown to 54
  inputs, which is more than a template can read — the audit's **D1**. Each
  cluster of related inputs is now a single object, and the flat inputs keep
  working for the whole 5.x line:

  | object        | replaces                                                                                             |
  | ------------- | ---------------------------------------------------------------------------------------------------- |
  | `[selection]` | `selectable`, `selectionMode`, `selectionColumn`, `rowSelectable`, `groupSelect`, `initialSelection` |
  | `[paging]`    | `pageSize`, `hasMore`, `loadingMore`, `moreTotal`, `lazy`, `total`                                   |
  | `[pane]`      | `detailPane`, `paneListWidth`, `paneTakeoverWidth`                                                   |
  | `[virtual]`   | `viewportHeight`, `rowHeight`, `maxHeight`                                                           |
  | `[grouping]`  | `groupBy`, `groups`, `showEmptyGroups`, `childrenKey`                                                |
  | `[filtering]` | `quickFilterable`, `quickFilterFields`, `quickFilterAlign`                                           |
  | `[state]`     | `stateKey`, `sync`                                                                                   |
  - `[paging]` still takes the mode on its own (`paging="more"`), and `pane` /
    `virtual` still take the bare attribute. Where both an object and a flat
    input are given, the object wins.
  - **The two-way state stays flat on purpose** — `selectedIds`, `selectedId`,
    `activeRowId`, `filters`, `quickFilter`, `columnState`, `collapsedGroups`
    — because `[(…)]` cannot bind through a property of an object. So do the
    grid's core (`columns`, `rows`, `rowId`, `labels`) and the look flags.
  - **A development build names what has moved**: one console line per app
    run listing each flat input in use and the object it belongs to —
    measured on the showcase's datagrid page, 12 grids produce one notice
    with 17 names, not one per grid.
  - `docs/migration-6.md` is the before/after table for every one of them.

### Changed

- **`scripts/dev-warnings.mjs` reports 6.0 readiness.** Beyond failing on
  `[strct]` misuse diagnostics as before, it now lists the flat inputs the
  showcase still passes. The list must be empty before 6.0 is cut; today it
  is 17.

## [5.29.0] - 2026-10-21

HyperStruct's two new reports: a "disabled" button that acted, a routed value
that could not carry a query, and a maintenance mode an operator can see at
tree size (BUG-60-01, FR-60-01, FR-61-01, FR-61-02).

### Fixed

- **`strct-button [disabledReason]` let the consumer's own `(click)` through**
  (BUG-60-01). The refusal was a host listener, which is a _bubble_ listener,
  and Angular attaches a `(click)` written in the consumer's template to the
  element **first** — so the usual way to write a button,
  `(click)="act()"` beside the reason, performed the action of a "disabled"
  button on a click, and on Enter or Space with it. Measured by HyperStruct on
  5.28.0 (`inner` 1) and here on the previous code. The refusal now runs in
  the **capture** phase, registered on the element itself: at the target,
  capture listeners run before bubble ones, so nothing on the element and
  nothing above it sees the click.

### Added

- **`strct-desc`: query parameters beside the routed value** (FR-60-01).
  `queryParams`, `queryParamsHandling` and `fragment` are passed to the inner
  `RouterLink`, so `/vms/vm-1?action=updates#now` is a routed link rather than
  a path with an encoded `?` — which is what a `?` inside `routerLink` is.
- **`strct-icon [mode]`: a mode in its own corner** (FR-61-01). A mode the
  **operator** chose — drained, taking no new work — is not a health state,
  and `badge="maintenance"` could say only one of the two. It is drawn now as
  a neutral **striped tile in the top-end corner**, leaving health the bottom
  one: a host drained for patching with a disk warning shows both.
  - `maintenance` is filled, `maintenanceEntering` the same tile hollow —
    "asked for, still draining".
  - A rounded square is the one silhouette no badge uses since 0.28.0 retired
    the square `off`; the amber disc it replaces was the same shape **and**
    hue as `paused` at the tree's 16 px, where the wrench glyph inside it was
    a ~0.7 px smudge.
  - Neutral on purpose: amber is `warning` and `paused`, and the accent sits
    beside `--warning` in ember and `--success` in sage. Measured at a 16 px
    icon in all six schemes — the tile is **9 × 9** with a 22 % radius, and
    tile-vs-surface / stripes-vs-tile read **7.9 – 13.2 : 1** (WCAG 1.4.11
    asks 3).
  - `modeLabel` joins the mode's words to a named icon ("Host, in
    maintenance"); a `count` still wins the corner and says so once in dev
    mode.
  - **`badge="maintenance"` keeps working** and draws this tile, with nothing
    in the bottom corner. It is deprecated in favour of `mode`.
- **`strct-tree`: a node says its state in words** (FR-61-02). A treeitem's
  name is its label, so a running VM, an alarmed host and a drained one all
  read the same. The mode's and the badge's words now go in
  **`aria-description`** ("In maintenance, Warning"), which leaves the name —
  and the tree's type-ahead — untouched. `stateWords` translates them once per
  tree; a node's own `stateLabel` overrides it, and `''` says nothing, for a
  tree that already puts the words in its label. `StrctTreeNodeData.mode`
  reaches the node's icon, as `badge` does.

## [5.28.0] - 2026-10-20

The last item of HyperStruct's 5.24 report: a topology you can walk
(FR-59-08).

### Added

- **`strct-flow [navigable]`, `(nodeActivate)` and a node `icon`** (FR-59-08).
  The report asks for a `strct-topology` — left-to-right columns of nodes,
  edges between them, status tones, one tab stop with arrow-key movement,
  `(nodeActivate)` and a structural fallback for a screen reader. Four of
  those `strct-flow` has had since **4.19.0**: `layout="fan-out"` /
  `"tree"` places the nodes in columns, draws the measured edges between
  them, tones each node by status and describes the graph (a group per
  column with its heading, and "→ hv-02, hv-03" per node) while hiding the
  SVG. What was missing is now here rather than in a second diagram
  component:
  - **`navigable`** makes the diagram **one tab stop** with the arrow keys
    inside it: ← / → follow the **edges** (falling back to the next column
    where a node has none), ↑ / ↓ move within a column, Home / End jump to
    its ends.
  - **`(nodeActivate)`** emits the node on a click or Enter / Space.
  - **`StrctFlowNode.icon`** draws a leading icon where a node's kind is part
    of the answer.
  - Off by default, so a decorative pipeline keeps no tab stop at all.

## [5.27.0] - 2026-10-20

The second batch of HyperStruct's 5.24 report: the reader's cost, a disabled
action's reason, a refusal's reason, and four smaller asks (BUG-59-03,
FR-59-02 … FR-59-07).

### Fixed

- **The markdown reader no longer costs 14–17× a linear reader on
  emphasis-heavy input** (BUG-59-03). 5.22.0 bounded each scan to a 4 KiB
  window, but every opener still scanned its own: a 64 KiB line of `"*a "` is
  16k openers with no closer anywhere. Where a marker can close depends on the
  text alone, so those positions are now read **once per span** and looked up
  by binary search — CommonMark's `openers_bottom` by another route. Measured
  against a delimiter-free read of the same length: `"*a "` **145× → 4.7×**,
  `"**a "` **68× → 9.5×** (in wall clock on the same machine, 122 → 3.0 ms and
  57 → 7.1 ms). Reading is unchanged: 60 000 random delimiter soups and twelve
  hand-written shapes parse identically to the scanning reader.

### Added

- **`strct-button [disabledReason]`** (FR-59-03). A disabled action owes its
  reason, and a disabled button takes no focus — so the reason it carries
  could never be read. With a reason the button keeps its tab stop and refuses
  through `aria-disabled`: the sentence appears on hover and on focus, as
  `aria-describedby`, and the component refuses the click itself. Without one,
  `[disabled]` is the native attribute exactly as before.
- **`strct-tree`: a refusal with a reason** (FR-59-07). `canDrop` may return a
  string: the target shows the no-drop state, the sentence stands beside the
  pointer, it is announced politely **once per target**, `(dropRefused)`
  carries `{ source, target, reason }` and `(nodeDrop)` stays silent. A plain
  `false` refuses with nothing said, as before.
- **`strct-cell-status`: a phrase, not only a verdict** (FR-59-02). Two tones
  that state a fact — `accent` ("an update is available") and `info` — an
  `icon` of your own in place of the status's, and `announce="false"` for a
  line that is not a change to announce (`aria-live` is dropped, so a grid of
  such lines does not speak when it is drawn).
- **`strct-change` with one side** (FR-59-05). An install has a "to" and no
  "from"; a removal the other way round. The missing side is simply absent,
  the removed value's place takes `removedMark` (`—`), and the sentence
  becomes "set to 1.4.2" / "1.4.1 removed" (`addedLabel`, `removedLabel`).
- **`strct-desc`: the value as a link** (FR-59-06). `href`, `routerLink` and
  `target` make the whole value the link, with the library's link and focus
  style — instead of an `<a>` hand-made inside the value slot. `target="_blank"`
  brings `rel="noopener noreferrer"` with it.
- **`strct-product-switcher`: an accent and a hook per row** (FR-59-04).
  `StrctProductItem.accent` is written on the row as `data-accent`, so the
  checked row is tinted in **that product's** accent (the library's tints have
  followed `[data-accent]` since 5.15.0), and every row carries
  `data-item="<id>"` for a spec that looks for a product by name.

## [5.26.0] - 2026-10-20

`strct-badge` is a dot and a word. It had no box to lose.

### Changed

- **The badge is no longer a box** — measured on 5.24.0 in Chrome, a neutral
  badge and a neutral `mini` button shared the border token (`--b3`), the
  radius (2 px), the transparent fill and the text size (12 px); 2 px of
  height, 100 of font weight and a 2 px-thicker start rail were the whole
  difference. A badge read as something to press, and in a header beside real
  buttons it was indistinguishable. It is now a **6 px dot in the status tone
  followed by the word**, with no border, no radius and no fill: the word
  carries the meaning, the dot carries the state, and nothing about it says
  "press me".
  - The text takes `--t2` (4.95 – 6.06 : 1 in the six schemes) and the dot the
    status colour — a dot is a graphic, so its bar is 3 : 1 and the status
    tokens clear it twice over.
  - `tone` colours the dot (`--strct-badge-dot` sets it from a stylesheet);
    the word stays in the reading tone.
  - A badge that carries its own `strct-icon` **drops the dot**, so a kind
    icon and a state dot are never two marks for the same thing.
  - **`solid` keeps its chip** on purpose — a filled block for the few places
    that need that weight (a version on a header, a count on a tab) — and
    draws no dot.
  - `strct-tag` is unchanged: it is genuinely interactive (a dismiss button, an
    optional `href`), so its box tells the truth.
  - Five visual baselines re-shot (`badge` added, plus the command palette,
    the product accents, the accordion results and the datagrid's status
    column).

## [5.25.0] - 2026-10-20

The first batch of HyperStruct's 5.24 report: what an empty grid adds to a
page's outline, which entry a sidebar calls current, and a header row with two
kinds of column (BUG-59-01, BUG-59-02, BUG-59-04, FR-59-01).

### Fixed

- **An empty `strct-datagrid` no longer adds an `<h3>` to the page outline**
  (BUG-59-01). 5.20.0 drew the empty row with `strct-empty-state`, whose
  `titleLevel` defaults to `3`: every empty grid put a heading inside a table
  cell, so a page's heading list named its empty grids and `heading-order`
  failed under an `h1`. Both branches now pass `[titleLevel]="null"` (a `<p>`),
  and `strct-empty-state` with an empty `title` draws no title element at all
  instead of an empty `<h3>`.
- **A sidebar entry under an explicit `activeId` is the only current one**
  (BUG-59-02). `RouterLinkActive` matches by prefix and owns `aria-current`
  wherever it is attached, so on `/backup/vms/vm-1` both "Protection overview"
  (`/backup`) and "Protected VMs" carried it, whatever `activeId` said.
  `strct-rail` and `strct-section-menu` now ask the router themselves
  (`Router.isActive`, re-read on `NavigationEnd`) and keep one element with
  one binding: with an `activeId` it decides, without one the router does, and
  nothing clears the attribute afterwards (BUG-58-06 stays fixed). Each
  component's spec fails on the previous code with two current entries.
- **A sortable header keeps the header's case and tracking** (BUG-59-04).
  `.strct-dg__sortbtn` set `font: inherit`, which carries neither
  `text-transform` nor `letter-spacing`, and a browser resets both inside a
  button: a header row with one plain column read "HOST CLUSTER Zone
  Kernel". Both are inherited now, with `text-align` beside them, and the
  visual gate watches a header row that has both kinds of column.

### Changed

- **A group header's count is heard with the grid's noun** (FR-59-01).
  "Inconclusive, 3" does not say three of what: the button's accessible name
  now ends ", 3 rows" — `labels.row` / `labels.rows`, so a grid of tests says
  "3 tests" and one row says "1 test". The chip still shows the number alone.

## [5.24.0] - 2026-10-19

The faint text token clears AA on every surface text is set on (BUG-58-04).

### Fixed

- **`--t3` was under AA on the surfaces text actually sits on** (BUG-58-04).
  The gate only ever measured text on `--bg-1`, so nothing saw the rest:
  measured over the four grounds the library paints text on — the pane
  (`--bg-1`), the page (`--bg-2`), a table cell (`--bg-3`) and a hovered row
  (`--bg-h`) — `--t3` was **3.94** on a hovered row in sage dark, **4.20** in
  ember dark, and under 4.5 on a cell in four of the six schemes. 5.18.0 moved
  the datagrid's read text to `--t2`, which fixed that grid; the token itself
  stayed short everywhere else (a section header's description on the page, a
  caption on a hovered row). The alpha is raised in five schemes — arctic dark
  0.47 → 0.49, ember dark 0.51 → 0.545, ember light 0.70 → 0.715, sage dark
  0.54 → 0.61, sage light 0.70 → 0.71 (arctic light already cleared) — so the
  worst reading in all six schemes on all four surfaces is now **4.57**. It
  stays below `--t2` everywhere, so the three-step text scale is intact, and
  the visual baselines are unchanged (drift 0.13 at most).

### Changed

- **The contrast gate reads every text token on every surface.** It measured
  `--acc`, `--success`, `--warning` and `--critical` on `--bg-1` only; it now
  also measures `--t1`, `--t2` and `--t3` over `--bg-1`, `--bg-2`, `--bg-3`
  and `--bg-h` in all six schemes — 72 readings instead of 24 — and fails
  under 4.5. This is what would have caught BUG-58-04 before HyperStruct did.

## [5.23.0] - 2026-10-19

The last of HyperStruct's 5.16 report: an Escape that was already used, the
page a screen reader could not name, a switcher row's own parts, a toolbar
that took the arrow keys out of a text field, and a tree that can be read one
level at a time (BUG-58-05, BUG-58-06, BUG-58-10, BUG-58-15, FR-58-02,
FR-58-05, FR-58-06).

### Added

- **`strct-tree`: trailing marks on a data node** (FR-58-05). A data-mode node
  recursed internally and had nowhere to say what the row says after its
  label, which `[strctTreeTrailing]` gives a projected one. `meta?: string` is
  a quiet word (`4 vCPU`), `tag?: { label; status? }` a badge — both drawn in
  that same place.
- **`strct-tree`: a node whose children have not been read yet** (FR-58-06).
  `hasChildren: true` gives the row its chevron and `aria-expanded` before any
  `children` exist, so expanding it can ask for the listing — `(nodeToggled)`
  fires as it always has. `loading: true` puts one captioned row under it
  (`loadingLabel`, default "Loading…") and `aria-busy` on the row, and a node
  that turns out to be empty loses its chevron again.
- **`strct-product-switcher`: `headerTone` on an item** (FR-58-02). The chip
  sits on the product's own header, where the row's `tone` is the colour of
  the product, not of that surface: `headerTone` is what the chip takes, and
  the menu row keeps `tone`.

### Fixed

- **`strct-modal` no longer closes on an Escape that was already used**
  (BUG-58-05). A dropdown, a menu, a listbox or a tree inside the dialog
  closes on Escape and the dialog closed with it — a search field in a modal
  lost the whole dialog on the first Escape. The modal now ignores an Escape
  that was handled (`defaultPrevented`), one typed into an IME composition,
  and one whose target sits inside another surface within the dialog.
- **`strct-searchbox` marks the Escape it uses** (BUG-58-05). It cleared the
  field and let the event through; it now calls `preventDefault()` when there
  was something to clear, so what is above it can tell.
- **`routerLink` entries keep `aria-current`** (BUG-58-06). `strct-rail` and
  `strct-section-menu` wrote `aria-current="page"` and Angular's
  `RouterLinkActive` stripped it on every navigation: the current page was
  styled but unnamed to a screen reader. Both now set
  `ariaCurrentWhenActive="page"`, so the router writes it.
- **`strct-product-switcher`'s rows draw their own parts** (BUG-58-10). The
  three row branches projected one shared template, and a node matches the
  first slot it fits: the icon, the label and the health line were split
  across the wrong slots, so the description sat inline beside the label
  instead of under it. Each branch now draws them directly.
- **`strct-toolbar` leaves the arrow keys to a text field inside it**
  (BUG-58-15). Its roving focus took ← and → from an input, a textarea, a
  `contenteditable` or a combobox in the toolbar, so the caret could not be
  moved. Text entry keeps its own keys now.

## [5.22.0] - 2026-10-19

`strct-markdown`: what it links, what it reads, and what it costs
(BUG-58-08, BUG-58-09, FR-58-03).

### Added

- **`breaks`** — a single newline is a line break, the way a comment box
  reads: a model writing "Host: X\nCPU: 40 %" means two lines. Off by default,
  which is CommonMark.
- **Bare `https://` URLs are links.** A model writes "see https://example.com/x"
  far more often than it writes an autolink. Trailing punctuation stays with
  the sentence, and a closing bracket the address opened stays with the
  address.
- **An external link says so.** The `externalLink` icon is decorative, so a
  screen reader heard nothing: links now carry a visually hidden
  "(opens in a new tab)", localisable through `newTabLabel`.

### Fixed

- **A backslash in an in-app path is refused** (BUG-58-08). `strctClassifyHref`
  called anything starting with `/` internal, and a browser reads a backslash
  as a slash: `[x](/\evil.example)` was handed to `(navigate)` on a plain
  click and opened `https://evil.example/` on a middle-click. Backslashes and
  `%5c` are refused now.
- **`mailto:` is opt-in** (BUG-58-08). It opens a mail client with a subject
  and body the model wrote, so an app says yes to it:
  `strctClassifyHref(href, { mailto: true })` through `linkPolicy`.
- **Token templates reach nested blocks** (BUG-58-09). A list item or a quote
  is drawn by a nested view, which had no projected templates: the same
  claimed run became a chip in a paragraph and plain text in a list. The
  templates are handed down now.
- **An underscore inside a word is a character** (BUG-58-09). The flanking
  test only looked ahead, so `list_inventory for vm_cpu_usage` became
  `list<em>inventory for vm</em>cpu_usage` — tool names and counter codes lost
  their underscores. CommonMark's intraword rule for `_` applies.
- **The reader is bounded** (BUG-58-09). Every unmatched opener scanned to the
  end of the document, once each, and a streamed reply is read again on every
  token. Closer and bracket searches now work inside a 4 KiB window:

  | shape             | before  | after      |
  | ----------------- | ------- | ---------- |
  | `"*a "` × 64 KiB  | 1622 ms | **156 ms** |
  | `"**a "` × 64 KiB | 755 ms  | **78 ms**  |
  | `"["` × 200 KiB   | 2059 ms | **48 ms**  |

## [5.21.0] - 2026-10-19

The rest of the datagrid: the audit's A6, A7 and C2, and the four datagrid
items of HyperStruct's report.

### Added

- **A column can be resized from the keyboard** (audit A6). The handle was a
  bare `div` — twelve of them, with no role, no tab stop and no name, so
  resizing needed a mouse. It is a `separator` now: Tab reaches it, ←/→ step
  16 px (4 px with Shift), Home gives the column back its natural width, and
  it carries `aria-valuenow` — the header's real width, swept after render and
  on every resize, not only for columns someone had already dragged.
- **A virtual or lazy grid says how many rows it has** (audit A7). 20.000 rows
  drawn as 23 looked like 23: the table now carries `aria-rowcount` (20001,
  header included) and each row its `aria-rowindex`.

### Fixed

- **A group's tone was written and never drawn** (BUG-58-01). The header has
  always written `strct-dg__grouplabel--critical` and friends, and the
  stylesheet had a rule for none of them — four groups of different severity
  looked identical. The label takes the status colour and the count chip its
  wash (the badge's language, with the status rules after the base rule, or
  the accent wash wins). The note is 12 px / 400 / `--t2` — a second voice
  rather than more heading — and ellipsises on a narrow list. The button's
  12.5 px and the filter note's 11.5 px join the type scale. A visually
  hidden ", " and ". " make the header's name read as a sentence instead of
  "Needs your decision1Blocks the join…".
- **A percentage `paneListWidth` compounded** (BUG-58-03). The width was given
  to the scroller _and_ the table, so `40%` drew a list at 40 % of the layout
  and a table at 40 % of the list. The scroller keeps the width, the table
  takes 100 % of it, and the paned rules use child combinators — a
  `strct-datagrid` drawn **inside** the pane was being squeezed by the outer
  grid's rules (measured: an 809 px pane held a grid to 509 px; it is 837 px
  now, `max-width: none`).
- **`stateKey` restored nothing, then overwrote what was saved** (BUG-58-13).
  The persisted state was read in the constructor, where a template-bound
  `stateKey` is still `null`, so nothing was ever restored — and the
  persistence effect then wrote the component's defaults over the operator's
  saved state. It is read in the first run of an effect now, before the
  declared-hidden, lazy and persistence effects act, and nothing is written
  until it has been read.
- **A bound `columnState` reached `(lazyLoad)` second** (BUG-58-14). The grid
  announced an unsorted first page, then announced it again with the sort. The
  state is applied first and the lazy effect waits for it: one ask, already
  sorted.
- **Touch targets** (audit C2). The row tick was 25 × 17 and the expand
  chevron 18 × 18, under WCAG 2.2's 24 × 24. The target now fills its cell —
  measured: five of five probe points land on it, at every corner — while the
  row's height is untouched (37.5 px header, 39.5 px body, as before). A first
  attempt with `min-height` grew every row by 3.5 px; the visual gate and a
  layout measurement caught it.

### Changed

- The `anyComponentStyle` **error** budget is 18 kB. The datagrid's stylesheet
  is the library's largest by far and keeps growing; splitting it belongs with
  the API work the audit calls D1.

## [5.20.0] - 2026-10-19

The audit's third batch, together with the cheap, measured items of
HyperStruct's 5.16 adoption report.

### Added

- **The datagrid tells its two empties apart** (audit B3). "Nothing here" and
  "nothing matches what you typed" are different states, and the second one
  can be undone: a filtered-empty grid now draws `strct-empty-state` with the
  query it could not match and a **Clear filters** button, instead of the bare
  "No data" cell both states shared.
- **A way past a page-wide selection** (audit B2). The header tick selects the
  page and nothing said the other pages existed. With every row on the page
  selected the grid shows a banner — "All 5 rows on this page are selected.
  **Select all 12**" — and once everything is selected it offers **Clear
  selection**. It is not offered in `lazy` mode, where the grid cannot name
  rows the server has not sent.
  - Labels for both: `noMatches`, `noMatchesFor`, `clearFilters`,
    `pageSelected`, `selectAllCount`, `allSelected`, `clearSelection`.

### Fixed

- **`strct-tag` lost its leading slot, or its text** (BUG-58-02, BUG-58-07).
  Each branch of the `href` / `span` split declared its own `ng-content`, so
  Angular's four slots sent a leading node to the link's slot and the text to
  the span's: a plain tag never showed its icon, and `<strct-tag href="…">`
  drew an **empty link**. The content is projected once now and rendered into
  whichever branch is alive, with a spec per branch.
- **The tree's active row was under AA** (BUG-58-17). `--acc` on its own
  `--acc-m` fill measured **4.49 : 1** over `--bg-2` in arctic light — and a
  tree in a sidebar sits on `--bg-2` all the time. The label takes `--t1`; the
  fill, the weight and the accent icon still say which row is active, and an
  icon owes 3 : 1. Measured across six schemes × three surfaces: worst case
  **4.22 → 8.31**. The a11y gate now measures this pair as the page draws it.
- **Three more places on the faint token** (BUG-58-12 and the rule from
  5.18.0): the palette's group tag and description line (4.26 : 1 on the
  active row in dark) and `strct-copy`'s label (4.43 : 1 on a glass modal)
  take `--t2`.
- **A long tag still clipped a short name in the palette** (BUG-58-11). The
  tag's shrink factor of 20 still left the label giving up its share; against
  "Virtual machines · DC-IST / CL-PROD-03 / HV-NODE-0012" the name "web-01"
  showed as "web-…". The tag now absorbs essentially all of the shrink.
  Measured at 390 px: the label draws whole (132 px of 132) while the tag
  ellipsises (59 of 326).
- **`strct-empty-state`'s title was off the type scale** (BUG-58-16). 15 px
  was on no rung of 12/12/13/14/16/22 — the only one in the library. The
  title takes `--text-xl`, the small variant `--text-md`, and the description
  `--text-md` with `--t2`.

### Also

Two visual-gate routes for states a screenshot of a page at rest never shows:
a grid whose filter hides everything, and the bulk-selection banner.

## [5.19.0] - 2026-10-19

The second batch of the datagrid audit: the interaction model. Opt-in, because
it changes what Tab does inside the table.

### Added

- **`strct-datagrid [interactionMode="grid"]`** — the APG grid pattern at row
  level:
  - **One tab stop.** The cursor row carries it and every other row is `-1`;
    the row's own controls leave the tab order and are reached with →/←, with
    Escape coming back to the row. Measured on the showcase's own grid: the
    body went from **10 tab stops to 1** (25 to 4 for the whole grid).
  - **`role="grid"`**, which is what makes a selected row announce itself.
    Chrome's accessibility tree read a selected row as `role: "row", props: []`
    before — `aria-selected` on a row reaches no screen reader outside a grid.
    It now reads `props: ["focusable=true", "selected=true"]`.
  - ↑/↓ move the cursor, Home/End jump, **Space picks**, **Enter activates**.
    With the detail pane open the arrows carry the pane with the cursor, as
    they already did.
- **`[selectionColumn="none"]`** — selection without a tick or radio column,
  for a list where the row itself is the control (a file browser). Pair it
  with grid mode so the row stays reachable from the keyboard.
- **`(rowActivate)`** — the row was opened: a double-click, or Enter on the
  focused row in grid mode. Selection is "which rows do I mean"; activation is
  "go". With `detailPane` it opens the row's pane as well, so **a click on a
  row opens its pane** instead of hunting for the » button.
- **`strct-checkbox [tabIndex]`** — takes the box out of the tab order where
  something around it owns the keyboard.

`interactionMode` defaults to `'table'`, which is exactly what the grid has
always been: nothing changes for an app that does not ask for the new model.

This closes HyperStruct's FR-58-01 (a row click opens its pane) and FR-58-04
(a row that activates, and single selection without a radio column).

## [5.18.0] - 2026-10-19

The first batch of the datagrid audit: what the grid says to someone who
cannot see it.

### Added

- **The grid announces what it does to itself.** Sorting reorders every row,
  a page replaces them, a filter hides most of them — and until now the grid
  carried no live region at all, so none of it reached a screen reader. One
  polite `role="status"` region now says "Sorted by Cluster, ascending",
  "Page 2 of 3" and "3 of 12 rows match". It is silent on first render, and a
  repeated sentence is nudged so a reader does not drop it.
  - Five labels join `labels` for it: `sortedAscending`, `sortedDescending`,
    `sortCleared`, `pageOf`, `rowsMatch`.

### Fixed

- **A sortable header is a button now.** It was a `<th tabindex="0">`:
  Chrome's accessibility tree read it as `role: "columnheader", props:
["focusable=true"]` — nothing said it could be activated. It now reads
  `role: "button", name: "CLUSTER"`, with `aria-sort` staying on the `th`
  where the column's sorted state belongs. Measured: focus stays on the
  control through a sort, which it did not before.
- **`aria-busy` while the grid loads.** The skeleton rows said "updating" to
  the eye and nothing to anyone else; the host now carries `aria-busy="true"`
  for `loading` and `loadingMore` (measured through a lazy page change).
- **Cell text left the faint token.** `--t3` measures **4.27–4.45 : 1** over a
  grid cell in the three dark schemes — under AA. Text that has to be read
  (a muted column, a cell's description line, the action-bar caption, the
  filter note, the empty marker) now takes `--t2`, which is **5.11–6.20 : 1**
  on the same cell. Glyphs and rails keep `--t3`, where the bar is 3 : 1.
  axe's `color-contrast` is clean on the datagrid pages in both themes; it
  reported three serious violations before.

The grid's own layout is unchanged — header row 37.5 px, body row 39.5 px,
as before. (The live region's first draft was an in-flow `.strct-sr-only`,
whose 1 px inline-block still opens a line box and pushed the whole grid down
21 px; the visual gate caught it, and the region is out of flow now.)

### Changed

- The `anyComponentStyle` **error** budget is 17 kB (the warning stays at
  10 kB). The datagrid's stylesheet is 16.04 kB.

## [5.17.0] - 2026-10-19

### Changed

- **Every corner is half as round.** The four radius tokens — and every
  hard-coded radius in the components — are scaled by 50%:

  | Token         | Was  | Now     | Where it shows                             |
  | ------------- | ---- | ------- | ------------------------------------------ |
  | `--radius-sm` | 4px  | **2px** | badge, checkbox, small button, menu row    |
  | `--radius-md` | 6px  | **3px** | button, pagination, input, toolbar control |
  | `--radius-lg` | 8px  | **4px** | datagrid frame, card, dropdown, panel      |
  | `--radius-xl` | 12px | **6px** | window, modal, large surface               |

  The rule for the values written into components (a 9px grid frame, a 5px
  menu row, and the rest): halve, round ties **down** (9 → 4), never below
  1px, because a hairline corner halved is sub-pixel. **Pills and circles are
  untouched** — `99px`, `999px` and `50%` mean "fully round", and scaling them
  would deform the shape rather than tighten it. 166 declarations across the
  library and the showcase; the visual baselines were re-approved with the
  tighter corners.

  An app that wants the old softness back sets the four tokens in its own
  stylesheet (`:root { --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px;
--radius-xl: 12px }`). That restores everything the tokens drive; the values
  written into components do not follow a token yet, so a handful of surfaces
  (the datagrid's own frame among them) stay at the new figure.

## [5.16.0] - 2026-10-15

A run of results reads at a glance (FR-55-01, FR-55-02 of
`hyperstruct-collapsible-header.md`).

### Added

- **`[strctAccordionPanelMeta]`** (FR-55-01) — badges and tags after a panel's
  title, projected into the header but kept **outside** its button. The button
  stays called by its heading alone, and the meta is read after it through
  `aria-describedby`: a badge inside the name would make the button "Cluster
  time Failed", and a tag you can click cannot live inside another button at
  all.
- **`strct-accordion-panel [status]`** — a tone rail on the leading edge, the
  same language `strct-card [status]` uses, so a stack of results reads the
  same whichever surface carries it. An accordion is the shape of a check run:
  one panel per test, closed until opened, its result in the header.
- **`strct-card [headerToggles]`** (FR-55-02) — with `collapsible`, a click
  anywhere on `strct-card-header` folds the card, which is where an operator
  clicks: the title, not the chevron. A button, a link or a form control in the
  header keeps its own click, and **so does the chevron** — whose click would
  otherwise bubble to the header and toggle a second time, leaving the card
  closed while the consumer's state said open. Selecting the heading's text is
  not a click either. The chevron stays the keyboard control with its
  `aria-expanded`: a header is not a button.

## [5.15.0] - 2026-10-15

The product switcher and the accent a product brings with it (FR-52-01,
FR-52-03 of `hyperstruct-product-switcher.md`; FR-53-09 of
`hyperstruct-product-shell-search-phone.md`).

### Added

- **`strct-product-switcher`** (FR-52-01) — the chip every multi-product
  console grows beside its logo:

  ```html
  <strct-product-switcher
    [items]="products"
    [(current)]="productId"
    [footerItems]="[admin]"
    (opened)="loadHealth()"
    (select)="go($event)"
  />
  ```

  It says which product you are in and opens the ones you may use, each with
  an icon in its own tone, its full name and one line of health with a status
  dot; the shared platform follows after a divider. Rows are `menuitemradio`
  entries with the current one checked, and **real links** where the product
  has a `routerLink` or `href`, so middle-click, ⌘-click and "open in a new
  tab" work and a modified click is left to the browser. `(opened)` fires once
  per opening, so an app reads the health lines then and the menu never waits
  for them. A person offered one product sees a plain chip, not a menu of one.
  - Keyboard, measured: Enter / Space / ArrowDown open on the product you are
    in, the arrows rove, Home and End jump, Escape closes and returns focus to
    the chip. axe reports no violations on the open menu.
  - **`shortLabel`** (FR-53-09): below `shortLabelWidth` (600 px) the chip
    shows it — an icon alone does not say whether you are in Backup or in Site
    Recovery, while a short word fits (measured: a 108 px chip at 390 px) —
    and the full name stays in the accessible name
    ("HyperStruct Backup — switch product").

- **A menu row may be a link.** `a[strctDropdownItem]` is the anchor form of
  `strct-dropdown-item`: the menu's semantics and keyboard on a real link.
- **Secondary accents** (FR-52-03). Every translucent accent tint is now
  **derived from `--acc`** rather than written out per palette, so an element
  carrying `[data-accent]` that sets `--acc` remaps badges, links, check
  marks, focus rings, selection fills and meters in that subtree — no second
  set of tokens, and no component has to know the product's name:

  ```css
  [data-accent='backup'] {
    --acc: #2f8f7a;
  }
  [data-theme='dark'] [data-accent='backup'] {
    --acc: #58b9a3;
  }
  ```

  The mixes are the values these tokens have always had (12/6 % dark, 10/5 %
  light, 50/30/18 % both), and every one of the six schemes computes the same
  colours it did before — verified in Chrome and by the visual baselines.
  The contrast check that guards `--acc` now runs on every `[data-accent]` the
  showcase declares, in all six schemes (worst: 5.16:1).

### Fixed

- **The contrast gate could not read an `rgb()` colour.** Its parser's
  `/[\d.]+/` lives inside a template literal, which eats the backslash, so the
  class was `[d.]` and every non-hex colour threw "unreadable colour". It never
  showed, because the four tokens it read are hex — the first reading that
  passed it a computed `rgb()` found it. The class is `[0-9.]` now, and
  `color(srgb …)` (what `color-mix()` serialises to) is read as the 0–1
  components it has.

## [5.14.0] - 2026-10-15

The shell on a phone, and menu entries that are real links (FR-53-04,
FR-53-06, FR-53-07 of `hyperstruct-product-shell-search-phone.md`; FR-52-06 of
`hyperstruct-product-switcher.md`).

### Added

- **`*strctHeaderAction`** (FR-53-06) — a header action that knows whether it
  may move into an overflow menu on a phone:
  `*strctHeaderAction="{ label: 'Create', icon: 'plus', run: create }"`. Below
  `overflowBreakpoint` (600 px by default) the actions marked `'phone'` (the
  default) are drawn in the header's **"More"** menu instead of the header, and
  the ones marked `'never'` stay — what an action that opens its own popover
  needs. Content projected without the directive never moves. Measured on the
  showcase's own header at 390 px: it was 443 px wide and silently clipped by
  the shell, and is now exactly 390.
  - An action with `run` becomes a menu item. An action without one has its own
    template drawn in the panel, in a row that is **not** a menu item — a
    control is not a command. A menu may only hold menu items, so a panel
    carrying such a control is a labelled dialog rather than a menu (axe:
    `aria-required-children` on every other arrangement; none on this one).
- **`strct-shell [closeNavOnNavigate]`** (FR-53-04), on by default, and
  **`StrctShellService.closeNav()`**. On a phone the drawer holds the
  navigation, so a choice made in it opens a page _behind_ it; this is the
  subscription every app with a router ends up writing. Without a `Router` in
  the injector nothing happens.
- **`strct-vertical-nav`: the drawer is a drawer** (FR-53-07).
  - `drawerMaxWidth` (default `calc(100vw - 48px)`), applied only in drawer
    mode, so the width an app picks for its desktop sidebar cannot cover a
    phone whole.
  - Opening it moves focus inside and sets `role="dialog"` + `aria-modal`;
    `trapFocus` (on by default) keeps Tab inside; closing hands focus back to
    the drawer toggle that opened it. All three only in drawer mode: a sidebar
    that is part of the page must not trap anything.
  - `closeButton` draws a close control at the drawer's top, because Escape and
    the backdrop are both invisible and a touch screen has no Escape.
- **`StrctMenuLink.routerLink` / `href`** (FR-52-06) — a section-menu entry
  with a destination is drawn as a real `<a>`: middle-click, ⌘/Ctrl-click,
  "open in new tab" and "copy link address" work, and the router marks it
  `aria-current`. `(select)` still fires on a plain activation, and a modified
  or non-primary click belongs to the browser — the rail's contract, now the
  menu's.
- **A dev-mode diagnostic for a header that does not fit.** The shell clips
  what overflows the header, so triggers simply are not there and nothing says
  so. In dev the header now reports its own width against the room it has, and
  names `*strctHeaderAction` as the way out.

## [5.13.0] - 2026-10-15

A palette fed from more than one source, and menus that say what they hold
(FR-53-01 … 03, FR-53-05, FR-53-08 of
`hyperstruct-product-shell-search-phone.md`; FR-52-02, FR-52-04, FR-52-05 of
`hyperstruct-product-switcher.md`).

### Added

- **`strct-command-palette` sections** (FR-53-01). `StrctCommandItem.section`
  groups results under a heading, and `sectionOrder` draws the sections in the
  order you name — the product you are in first. Each section is a
  `role="group"` with `aria-labelledby` its heading, so a screen reader says
  the group's name when the active option enters it. A heading is never an
  option: the arrows, Home and End move through every option across every
  section exactly as before, and the flat index behind
  `aria-activedescendant` is the drawn order, so what the eye sees and what
  the keyboard does stay one list. A result is now also findable by the
  section it is in.
- **`StrctCommandItem.badge`** (FR-53-02) — `{ label, status?, tone? }`, drawn
  before the group tag. It stays in the option's accessible name rather than
  being hidden and repeated: the row reads as it looks.
- **`StrctCommandItem.description`** (FR-53-03) — a muted second line, where
  the detail no longer fits in the tag.
- **`strct-badge [tone]`** (FR-52-04) — a colour of your own for a distinction
  the five statuses do not carry (which product a row belongs to; green, amber
  and red already mean something else). The text takes the colour and the
  border a 30% wash of it, as `accent` does with `--acc30`; `solid` fills with
  it. `--strct-badge-fg`, `--strct-badge-border` and `--strct-badge-on` do the
  same from a stylesheet. The colour is yours, so its contrast is yours to
  check.
- **`strct-dropdown-group [label]`** (FR-53-08) — a named group of rows, where
  a divider alone left what the group is unsaid. `role="group"` +
  `aria-labelledby`; the heading is not an item and the arrows pass over it.
- **`[strctDropdownItemDescription]`, `[strctDropdownItemLabel]`,
  `[strctDropdownItemIcon]`** (FR-52-05) — a second, quieter line under a
  row's label ("● 2 VMs past RPO" under "HyperStruct Backup") and a leading
  icon in a colour of its own. The label and its description are one column,
  so the second line starts exactly where the label does whatever leads the
  row (measured: 0 px off, 2 px below). A row is read in DOM order and a slot
  can only be declared before the catch-all one, so the label goes in
  `[strctDropdownItemLabel]` when there is a description — **dev mode warns**
  when it is missing. A row without a description lays out exactly as it did:
  the wrapper generates no box at all until there is one.
- **`strct-header [accent]`** (FR-52-02) — a thin line in a product's colour
  under the header, drawn as an inset 3 px shadow so the header keeps its
  height and nothing under it moves (measured: 56 px before and after). Empty
  leaves today's border alone.
- **`--strct-header-gap` / `--strct-header-pad`** (FR-53-05), with a tighter
  default below 600 px (gap 4 px, padding 6 px), so an app fitting seven
  triggers on a phone does not have to override the library's own selector.
  Measured at 390 px: the header is still 56 px tall and the page does not
  scroll sideways.

### Fixed

- **The palette's tag took the label's room** (FR-53-03). A long tag on a
  narrow palette left the name — the thing searched for — as the part that was
  cut. The tag now yields first: measured at 390 px, the label is drawn whole
  (130 px, nothing clipped) and the tag ellipsises (61 px of 87). Shrinking is
  shared out in proportion to each item's base size, so the label's basis is
  its content and the tag carries a large shrink factor.
- **The visual-regression gate only ever shot one theme.** Its per-scheme init
  scripts share the page's global scope and all of them run on every new
  document, so the second scheme's script redeclared `const s`, threw, and
  never reached its own `localStorage` lines: every `--arctic-light` baseline
  was the dark theme again, byte-identical to its dark twin. The gate now
  removes the previous script and scopes the body, and the light baselines
  have been regenerated — they are real light-theme shots for the first time.
  Two new routes shoot the open palette with sections and the open menu with
  groups.

## [5.12.0] - 2026-10-15

What 5.7.0 drew and what the screen showed were two different things, in both
of its datagrid fixes (`hyperstruct-5.7-adoption.md`).

### Fixed

- **A selected row was invisible in every dark theme** (BUG-57-01). BUG-54-02
  set the fill as `background: var(--acc-m)`, and `--acc-m` is translucent: it
  _replaced_ the cell's own opaque surface, so what showed through was the
  table's `--bg-2` rather than the row. 5.7.0's release note — "a selected cell
  reads `--acc-m` in both themes" — was read off the computed style, which is
  exactly where this hides. Measured in arctic, against a resting cell of
  (35, 40, 47): a selected cell read (34, 40, 52), **Δ +0.2 luminance**. The
  checkbox carried the state alone, which is what BUG-54-02 set out to end.
  The hover tint had the same shape, so hovering a dark row _darkened_ it
  (Δ −7.7).

  All three row tints — hover, selected and the detail pane's active row — are
  now composited over the cell's own surface, as the sticky-column rules
  already were: `linear-gradient(var(--acc-m), var(--acc-m)) var(--bg-1)`, and
  `var(--bg-3)` in dark. Measured after: a selected cell reads **(46, 55, 66),
  Δ +14.5** in dark and **(237, 240, 244), Δ −15.3** in light — both within a
  pixel of the designed tint — and hovering a dark row now lightens it
  (Δ +6.8). Hovering a _selected_ row no longer reads as less selected than
  leaving it alone: the two tints stack (Δ +20.4).

- **`singleLine` squared the corners of a grid with no toolbar and no footer**
  (BUG-57-02). BUG-54-01 moved `singleLine` into the separate-border rule the
  sticky, virtual and bounded hosts share — and that rule also gives up the
  table's `overflow: hidden`, which those hosts need for scrolling and sticky
  cells but `singleLine` does not. Nothing clipped the cells to the frame's
  9 px corners any more, so the header and last row painted square over the
  rounded border. `singleLine` now has its own rule with the separate borders
  alone; a host that is also sticky, virtual or bounded still takes theirs.
  Measured: the corner is rounded again and the row line stays **+11.3 dark /
  −13.0 light**, the figure BUG-54-01 was fixed to.

Both are guarded by a spec that reads the component's own stylesheet, and the
visual baselines for the datagrid pages were re-approved with the fills in
them.

## [5.11.0] - 2026-10-15

HyperStruct's assistant chat window, rebuilt on the library (FR-51-01 … 06 of
`hyperstruct-assistant-chat.md`).

### Added

- **`strct-markdown`** (FR-51-02) — a model's reply drawn as components,
  never as HTML. Replies are Markdown: as plain text they leave tables as rows
  of pipes and `**` everywhere, and an app that reaches for a Markdown library
  ends up handing the browser HTML (`innerHTML` plus a sanitiser), which a
  sealed, reviewed build cannot accept. The reader returns a tree of plain
  objects and the templates draw it, so **every word reaches the page as a
  text node** and raw HTML is shown as the characters it is.
  - Paragraphs, ATX headings, fenced code (as `strct-code`), ordered and
    unordered lists with nesting, block quotes, thematic breaks, GFM tables
    with alignment, emphasis / strong / strikethrough with the flanking rule
    (so "2 * 3 * 4" stays arithmetic), inline code, links and autolinks.
  - **Link policy**: http(s) and `mailto:` open in a new tab with
    `rel="noopener noreferrer"` and a visible external mark; a `/path` is
    handed to `(navigate)`; `javascript:`, `data:`, `//host`, a relative path
    and anything unrecognised **stay the text the model wrote**. Images are
    never loaded — an image renders as its alt text.
  - **Streaming**: an unterminated fence is already a code block, so streamed
    code never flashes as a paragraph first, and the caret sits at the end of
    the last inline run rather than after the last block.
  - **`headingOffset`** pulls the model's headings under the surrounding
    outline (`#` → `h3` by default), because a message is a region in a dialog.
  - **`tokens` + `[strctMarkdownToken]`** let an app claim runs of text and
    draw them itself — an inventory identifier becomes an object chip —
    without forking the reader. Overlapping claims are dropped and a tokenizer
    that throws leaves the text alone.
  - Every loop is bounded (source, lines, nesting depth, delimiter runs),
    because the input is a remote model's output.
- **`strct-chat-composer [busy]` with `[stopLabel]` and `(stop)`**
  (FR-51-01). While a reply streams the one button becomes Stop, where every
  chat the operators know puts it — enabled whatever the draft holds, Enter
  still never sending, the draft still editable. A separate Stop beside a
  disabled Send was two buttons for one action.
- **`[strctChatMessageActions]`** (FR-51-03) — the quiet row under the bubble
  (Copy, a status, a "Used 3 tools" fold) that was going into the attachment
  slot, which is documented as a card the message carries.
- **`strct-tag [href]` and `[target]`** (FR-51-04). An object chip opens the
  object's page, so it must be a real link: a middle click, a Ctrl/Cmd-click
  and "copy link address" are things `role="button"` cannot give.
- **`strct-modal [closeOnEscape]` and `[closeOnBackdrop]`** (FR-51-05), apart
  at last: a chat window closes on Escape — nothing is lost — without closing
  on a stray click outside it. An Escape a focused control already handled
  (`defaultPrevented`) is left alone.
- **`strct-list-item [disabled]` with `[disabledReason]`** (FR-51-06). A row
  that cannot be activated keeps its tab stop and says `aria-disabled` with
  its reason as the description, where a `title` is something a keyboard or
  touch user never sees.

## [5.10.0] - 2026-10-15

What a results page grouped by what to do needs (FR-56-01 … 05), from
HyperStruct's redesigned cluster Validation tab.

### Added

- **Groups the consumer defines** (FR-56-01). `groupBy` made one header per
  distinct value, alphabetically, with the raw value as its label and no way
  to fold one. The new **`groups`** input gives each one its order, label,
  tone, a one-line note, a count of its own and whether it starts folded;
  values no group mentions follow as before. A declared group with no rows is
  dropped unless **`showEmptyGroups`**. **`[(collapsedGroups)]`** is two-way,
  so a summary counter can open the group it counts, and
  **`<ng-template strctGroupHeader>`** draws the row — the button, its
  `aria-expanded` and the keyboard stay the library's.
- **A usable detail pane** (FR-56-02). It collapsed the list to one 260px
  column, which cut a test name in half and hid the status the operator was
  triaging by. Now: **`paneListWidth`**, **`columns[].keepInPane`** for the
  columns that stay, two-way **`[(activeRowId)]`** so a page can open a row's
  pane itself (a chip, a URL fragment; `null` closes it), the header slots
  **`[strctDetailPaneTitle]` / `[strctDetailPaneMeta]` /
  `[strctDetailPaneActions]`**, and a narrow takeover below
  **`paneTakeoverWidth`** — the grid's own width, not the viewport's — where
  the pane replaces the list with a way back. The keyboard is a mail client's:
  Enter or Space opens a row, the arrows move the active row while the pane is
  open, Escape closes it.
- **`strct-status-dot [variant="ring"]`** (FR-56-03). "Inconclusive", "Not
  applicable" and "Unknown" are not outcomes, and must not read as Warning or
  Passed with only the colour to tell them apart. The tone moves from the fill
  to the edge, so the difference survives being read without colour.
- **A count on a segmented option** (FR-56-04): `count`, `countStatus` for a
  count that is itself the news, and `countLabel` so the option reads
  "History, 14 runs".
- **`strct-metric-tile [pressed]` and `size="sm"`** (FR-56-05). A verdict
  band's counters are filters: `pressed` is three-state, so a tile that is not
  a toggle never claims `aria-pressed`, and `sm` fits six counters beside a
  one-line verdict.

## [5.9.0] - 2026-10-15

The four gaps HyperStruct's inventory lists hit (`hyperstruct-o260-lists.md`).

### Added

- **`columns[].sortValue` and `columns[].comparator`.** A formatted cell sorted
  as text, so "1.5 TB" came before "900 GB" and a date written by
  `toLocaleString()` sorted across days and AM/PM by its characters. A column
  now says what it sorts by — its bytes, its timestamp — or takes the
  comparison outright. The two choices a consumer had were a `strctCell`
  template that exists only to format (and an export that then writes
  "1610612736"), or the wrong order.
- **`columns[].exportValue`.** `toCSV()` and `toXLSX()` wrote the raw row
  value, so a templated cell exported seconds, bytes, `true` or an enum code
  rather than what it showed.
- **`columns[].hidden`.** The default for a column no persisted or bound state
  mentions: a list that shows five of twenty columns says so on the columns,
  instead of seeding `columnState` only when
  `localStorage['strct-dg:<key>']` is empty — which made the consumer reach
  into the library's storage key.
- **The sort travels with the column state** (`sortKey` / `sortDir`). A list an
  operator sorted by Host CPU opened sorted by name again, and a `lazy` list
  asked the server for the wrong order first.

### Fixed

- **`toCSV()` wrote the declared column order while `toXLSX()` wrote the
  user's** — the same grid exported its columns two different ways. Both use
  the user's order now.
- **CSV formula injection.** A cell opening with `=`, `+`, `-` or `@` is a
  formula when the export is opened in a spreadsheet, so a VM named
  `=HYPERLINK(…)` ran. Those cells are prefixed with an apostrophe — the
  spreadsheet's own "this is text" (OWASP CSV Injection).
- **Unread values sorted first.** `null` became `''`, the smallest string, so
  an unread fact sat above every real value in an ascending sort. An unread
  value is neither the smallest nor the largest: it sorts **last in both
  directions**, which is what the reporting app and vCenter do.
- `compare()` also understands `Date` objects, which previously went through
  `String()`.

## [5.8.0] - 2026-10-15

The thirteen feature requests of HyperStruct's 5.6.0 adoption (FR-50-01 … 13):
small gaps that surfaced while every new API met a real screen.

### Added

- **`strct-select [ariaLabel]`** (FR-50-01). ARIA does not let a `combobox`
  take its name from its content, so a select outside a `strct-field` — a
  filter above a list, a cell editor — had no name at all.
- **`strct-toggle [ariaLabel]`** (FR-50-12), for a switch in a grid cell.
- **`[strctFieldValue="control"]`** (FR-50-02). The slot's 9px puts _text_ on
  the label's line; a 31px segmented control sat 8px low. A control is now
  centred where a real control in that column is — measured **−1.00px** from
  the label's line against a real control's **−0.55px**, where the text rule
  left it **+6.5px** low. `--strct-field-control-h` is the knob.
- **A footer wherever there is something to count** (FR-50-03): a grid with no
  pager now draws one as soon as a row is selected, so "3 selected" has
  somewhere to live. Two member pickers had gone `virtual` for it.
- **`code[strctCode] [copyLabel]`** (FR-50-04). Two spans in the same drawer
  were both "Copy"; they are "Copy thumbprint" and "Copy serial number".
- **`copyable` is a signal like any other** (FR-50-05). It was read once at
  first render, so a button that depends on state needed two template
  branches. It is created when it turns on and destroyed when it turns off.
- **Per-row editor options** (FR-50-06): `columns[].editorOptions` also takes
  `(row) => StrctOption[]`. A rule that holds a value the host no longer
  reports lists it for **that row only**, rather than every row's picker
  carrying every other row's. The column's display path asks the same
  function, so the cell reads as its own row's label.
- **`strct-list [flush]`** (FR-50-13): the rows give up their inline padding,
  so a statement list lines up with the paragraphs around it (measured 12px →
  **0px**) instead of sitting inside them.
- **`strct-window [data]` and `strct-window-dock [restoreLabel]`** (FR-50-08).
  The dock's chips had no name for what restoring them does, and the
  `[strctWindowDockItem]` context carried only the window — so an app kept its
  own window-to-session index. The template now also receives `let-data`.
- **`--strct-progress-value-w`** (FR-50-09, default `4ch`): a column of bars
  with `valuePosition="end"` ends level rather than ragged between "5%" and
  "100%". Measured: every value box 32.8px, with tabular figures.
- **`strct-legend items[].description`** (FR-50-11) — what a row _is_, for any
  row. `reason` stays the why-not of a row that cannot be picked; borrowing it
  for a description blurred the two.

### Fixed

- **The datagrid's number editor had no name** (FR-50-10), while the text
  editor had an `aria-label` and the select a `listLabel`. It takes the
  column's, as they do.
- **`strct-list [wrap]` still overflowed on a long token** (FR-50-07). A path
  or a GUID has no spaces to break at; wrapped rows now break anywhere.

### Note for consumers

`columns[].editorOptions` is now `StrctOption[] | ((row) => StrctOption[])`.
Passing an array is unchanged; code that _reads_ the property must narrow it
first (the showcase's own cell-edit echo did).

## [5.7.0] - 2026-10-15

Nine bugs from HyperStruct's 5.6.x adoption — every item that breaks something
a consumer does by following the documentation.

### Fixed

- **An unbound `selectedId` wiped what `initialSelection` seeded** (BUG-50-01).
  `selectedId` is a model, so its `null` means both "the consumer does not
  drive it" and "the consumer cleared the pick"; the effect added in 5.0.1 read
  the first as the second and cleared a single-mode grid's seed on its first
  run — the documented 4.8 pattern, broken silently. `null` is now "not
  driven" until `selectedId` has once been non-null.
- **Pruning a selection lost picks the rows would hold again** (BUG-50-02).
  - A poll that replaces `rows`, or a reload that blanks them, wiped the whole
    selection and emitted `selectionChange([])`. An empty array proves nothing
    was deleted, so the prune now skips it — and skips while `loading()`. A
    real delete still prunes and still emits once.
  - In single mode a row that left and came back stayed unchecked: `selected`
    had been pruned, `selectedId` still held the id, and nothing re-ran. The
    single-mode effect now follows `rows()` as well.
- **Utility columns had empty header cells** (BUG-50-03) — axe's
  `empty-table-header` on every grid with a row detail, and nothing announced
  where the detail, expand and single-select controls are. They carry hidden
  names from the new `detailColumn` / `expandColumn` / `selectColumn` labels,
  and every header cell now declares `scope="col"`.
- **`strct-window closeOnOutside` treated the window's own overlays as
  "outside"** (BUG-50-04). A menu, a modal or a toast opened from inside the
  window is appended to `<body>`, so choosing a menu entry minimised the window
  on the very click that chose it. Anything stacked at or above the window is
  now its own; a new **`(outsidePointer)`** fires first and `cancel()` vetoes
  the minimise.
- **The header's flat-button re-tone reached into overlays rendered inside the
  header** (BUG-50-05). A modal renders where it is written, so a wizard opened
  from a header control had its Back / Cancel painted in the header's
  near-white on the dialog's own light surface. The re-tone now stops at every
  overlay surface. Measured: the same button reads `rgb(255 255 255 / 0.65)` in
  the header and `rgba(0, 0, 0, 0.62)` inside a dialog there.
- **A reorder handle still offered `grab` in a display-only list** (BUG-50-06).
  It is gated on the item's `draggable`, as the item's own cursor already was.
- **On a phone the navigation drawer's backdrop covered the drawer and took
  its taps** (BUG-53-01). The backdrop was a `position: fixed` child of the
  transformed drawer, so the drawer was its containing block: `inset: 0` was
  the drawer's own box, the page beside it was never dimmed, and every tap on
  the rail or the menu landed on the backdrop and closed the drawer. It is now
  drawn by `strct-shell`, which owns the open state. Measured at 390px: the
  backdrop covers 390×780, and a tap at a menu entry's centre hits the entry.
- **A `singleLine` grid lost its row lines in dark and drew them 1.7× heavy in
  light** (BUG-54-01). A collapsed table paints a clipped cell's background
  inside its padding box only, so the device pixel under each row line was
  covered by neither cell and the translucent `--b1` composited over the
  table's `--bg-2` instead of over the cell. `singleLine` clips every cell, so
  it now draws in separate mode, as the sticky, virtual and bounded hosts
  already do. Measured in Chrome against the plain grid's designed line:
  **+11.2 dark and −13.0 light**, where it had been −2.6 (invisible) and −22.3.
- **Selected rows had no fill** (BUG-54-02). `.strct-dg tbody td` and its
  dark-theme twin out-specified `.strct-dg__row--selected td`, so a selected
  row looked exactly like an unselected one and the checkbox carried the state
  alone. The selected and active fills now win. Measured: a selected cell reads
  `--acc-m` in both themes, against the resting colour before.

### Added

- **`.strct-sr-only`** in the theme's base stylesheet — text that is read but
  not shown, in flow so it never extends a page's scrollable area. The library
  had this inlined in five components.
- **`strct-shell [closeNavLabel]`** names the drawer's backdrop.

### Changed

- The `anyComponentStyle` **error** budget is 16 kB (the warning stays at
  10 kB). The datagrid's stylesheet was 64 bytes over 14 kB with these fixes in
  it, and trimming explanatory comments buys nothing — the minifier already
  strips them.

## [5.6.1] - 2026-10-11

### Fixed

- **A checkbox's indeterminate dash was squeezed and off centre.** The hidden
  check icon stayed in the box's 17px flex row, so the dash — a second flex
  item — was shrunk from its 9px to **3px painted** and the pair was centred
  together, leaving the dash **5px right of centre**, hard against the edge.
  It is now drawn out of flow and centred with `inset: 0; margin: auto`:
  measured **9.0 × 2.0 with 4.00px clear on each side, 0.00px off centre**. The
  icon stays in flow, hidden, because taking it out changed the box's baseline
  and grew a datagrid's header row by 1.5px. It is the select-all checkbox of
  every `strct-datagrid` — header and group — and any consumer's tri-state box.

### Changed

- `scripts/visual-regression.mjs` can screenshot **a state and a component**,
  not only a whole page at rest: a route may carry a `prepare` expression (a
  checked row, an open panel) and a `selector` to crop to, shot at 4×. The new
  `datagrid-selectall` route covers the select-all checkbox while it is
  indeterminate. With the old CSS put back it fails at **1.95%**; a full-page
  shot of the same bug moved **0.002%** of the frame, which is why the gate
  never saw it.

## [5.6.0] - 2026-10-01

The last of the FR-49 backlog: **FR-49-06, 18, 19**. With it, every item
HyperStruct's 5.0.0 adoption raised — eleven bugs and twenty feature requests —
has shipped.

### Added

- **`strct-window`: the rest of what a console window needs** (FR-49-06).
  **`icon`** puts a mark before the heading, as `strct-page-header` has.
  **`labels.minimizeHint` / `maximizeHint` / `restoreHint` / `closeHint`** give
  each control a tooltip for what its name cannot carry — the console's
  minimise means _"the session stays connected"_. **`titleDblclick="none"`**
  leaves the double-click to the consumer, with **`(titleDblclicked)`** firing
  either way. **`strct-window-dock`** takes an **`[strctWindowDockItem]`**
  template (a status dot, a count — the window is its context) and a
  **`restoreMode="request"`** that hands the restore to the app through
  **`(restoreRequest)`**, for "one open window at a time".
- **`strct-dropdown [focusable]`** (FR-49-18). A popover's rows carried a
  menu's `tabindex="-1"`, so a theme switcher or a filter inside one was out of
  keyboard reach entirely. With `focusable` the rows keep a real tab stop; a
  menu is still roved with the arrow keys.
- **`strct-popover [maxWidth]`** (FR-49-18), with `--strct-popover-max-w` as
  the same knob in CSS. The 320px default suits a sentence; an alarm list or a
  drift table wants 340–360.
- **`strct-theme-switcher [tone="surface"]`** (FR-49-18). The switcher read
  only on `--hdr`; on a raised surface — a user menu, a settings popover — it
  now takes the body text colour. Measured: the same component draws
  `rgba(0, 0, 0, 0.9)` on a surface and `rgba(255, 255, 255, 0.9)` in the header.
- **`[strctLoginBrandMeta]`** (FR-49-19). What this install is — an
  _"APPLIANCE"_ pill — on the brand's own line, beside `brandName`.
- **`strct-input-otp [fill]`** (FR-49-19). The boxes spread across the row, so
  the code lines up with a full-width button under it. Measured: 280px with
  40px boxes becomes 320px with 47px boxes.

### Fixed

- **A window could be dragged out of reach** (FR-49-06). The title bar is the
  only handle a window has, so it is now clamped: after 60 hard moves into the
  top-left corner, 48px of the bar remains on screen and the top edge stays at 0.
- **`.strct-header` did not re-tone the buttons projected into it** (FR-49-18),
  so an app's header triggers had to be native buttons with `color: inherit`. A
  `flat` button in the header now takes the header's own foreground — measured
  `rgb(255 255 255 / 0.65)` inside against `rgba(0, 0, 0, 0.62)` outside. The
  showcase's own header links use it, and their hand-written CSS is deleted.

## [5.5.0] - 2026-09-30

### Added

- **`strct-progress`: `ariaLabel`, `captionStatus`, `valuePosition`** (FR-49-05).
  In meter mode the visible `label` was also the accessible name, so a column
  of per-cluster memory bars was a column of _"Memory"_; `ariaLabel` names the
  bar apart from it, defaulting to `label`. `captionStatus` tones the caption —
  _"2 GB left after the tightest node"_ is the warning, not an aside in `--t3`.
  `valuePosition="end"` puts `showValue`'s number **beside** the track, which is
  what a bar inside a table cell wants.
- **`strct-media-frame [fit]`** (FR-49-20). `contain` shows all of the picture:
  a console thumbnail must not crop the guest's screen, since the corner
  `cover` takes is where the error is.
- **`strct-chat-composer [sendDisabled]`** (FR-49-20). `disabled` also stopped
  the typing, so a reader could not draft their next question while a reply
  streamed. `sendDisabled` stops only the send — Enter included.
- **`strct-empty-state [titleLevel]`** (FR-49-20). The title was always an
  `h3`, so a loading state added a heading to the page outline. `null` renders
  a `<p>`, and the text looks exactly the same.
- **`strct-hero [live]` takes `'polite'` / `'assertive'`** (FR-49-20). A
  critical hero interrupts, because it usually answers something the user did;
  a page that renders its verdict on **navigation** would interrupt on every
  load, so `live="polite"` makes it a `status`. `true` is the old opt-in.

### Fixed

- **`strct-toolbar`'s roving took the arrow keys from a control inside it**
  (FR-49-20). A `strct-select` in a popover in the toolbar could not be walked
  from the keyboard. The bar now yields whenever the focused control says it
  has something open (`aria-expanded="true"`), or the key came from inside a
  `listbox` / `menu` / `dialog` / `tree` / `grid`.

## [5.4.0] - 2026-09-30

### Added

- **`strct-legend [appearance="picker"]` and `items[].disabled` / `items[].reason`**
  (FR-49-13). A catalogue picker is not a legend of what is drawn: in `picker`
  an off row is **simply not picked**, so it stays plain instead of struck
  through, and a check marks the picked ones. A counter this host does not
  collect takes `disabled` with a `reason`, which becomes the row's `title` and
  its `aria-description` — an item that cannot be picked must say why.
- **`strct-metric-tile [navigate="app"]`** (FR-49-14). `href` rendered a plain
  link, so a drill-down reloaded the whole single-page app. With `app` a plain
  primary click is prevented and `(activated)` fires, while a middle click or a
  modified one (Ctrl / Cmd / Shift / Alt) still opens the link the way the
  browser would — the tile stays a real link, with its URL in the status bar.
- **`strct-flow` `columns` as `{ heading, emptyText }`** and
  **`nodes[].emphasis: 'surface'`** (FR-49-15). A column no node lands in is
  still part of the answer — _"Lands on: no other member"_ — and is now drawn
  with its note; `surface` fills a node with its tone, for a node that **is**
  the finding rather than one that has a state.
- **`strct-steps`: the `planned` state, `label` and `wrap`** (FR-49-16). A plan
  shown before anything runs is not "pending": `planned` reads in `--t1` with a
  plain numbered marker (measured against `pending`'s `--t3`). `label` names the
  `<ol>`, and `wrap` lets a long pill keep its words — measured at 120px: two
  lines and nothing clipped, against one clipped line without it.

### Changed

- **`strct-metric-tile [status]` now draws the leading rail `strct-card` has**
  (FR-49-14). The tone was the value's alone, so a critical tile lost its edge
  in a row of tiles. Measured: a 3px rail in the status colour, and no rail at
  all on a neutral tile. Tiles without a `status` are unchanged.

## [5.3.0] - 2026-09-30

### Added

- **`[strctAlertActions]`** (FR-49-11). A warning that carries its own fix —
  _"3 VMs differ from the policy · **Remediate**"_ — puts the control at the end
  of the alert's row, on the body's first line and before the dismiss button.
  Measured: `order: 2` after the body, 13px from the alert's end, first line,
  and an empty slot draws nothing.
- **`[strctFieldValue]`** (FR-49-12). A settings form mixes editable rows with
  values that are read-only _here_ — a name, a badge, a switch that only shows
  state. Placed in an inline field's control column, such text sat **8.3px
  above the label's line**, because the column centres on a 34px control; the
  new slot puts it on the label's own line (measured: 0.5px). It stacks with
  the rest below 480px.
- **`strct-number [ariaLabel]`** (FR-49-10). The spinbutton had no name where
  the control is not inside a `strct-field` — in a grid cell, or beside a label
  it does not own. Measured in the accessibility tree: `spinbutton` named
  _"vCPUs"_.
- **`[strctInput] [mono]`** and `.strct-control--mono` (FR-49-10). A PEM block,
  a `key=value` mapping or an identifier reads as code: the monospace face with
  the tabular figures the rest of the library uses for data. Measured:
  JetBrains Mono with `tabular-nums`, against DM Sans for a plain control.
- **`strct-range [valueFormat]`** (FR-49-10). `showValue` printed the raw
  number; memory is "4 GB" and a weight is "20%". The format shapes the label
  only — the model stays the number.

## [5.2.0] - 2026-09-30

### Added

- **Keyboard access to editable cells** (FR-49-02). An editable cell opened
  only on `dblclick`, so a keyboard user could not reach one at all — which is
  why three of the reporting app's grids kept in-cell controls instead of
  adopting the editors. A grid's editable cells are now **one roving tab stop**:
  Tab reaches the grid, the arrow keys move between cells (along the row and
  down the column), **Enter or F2** opens the editor with its text selected,
  **Escape** closes it — focus returning to the cell either way — and while an
  editor is open **Tab commits it and opens the next cell**, the way a
  spreadsheet fills a row. The cells carry `aria-describedby` pointing at one
  hidden line of instructions (`editCellInstructions`, localizable), and the
  new **`editHint`** puts a pencil on an editable cell when it is hovered or
  focused.
- **`strct-datagrid [(selectedIds)]`** (FR-49-03). Multiple mode had only
  `initialSelection` plus `(selectionChange)`, so a consumer that also removes
  picks elsewhere on the screen could not tell the grid. `selectedIds` is what
  `selectedId` is for single mode: writing it checks those rows and counts
  them, **firing no `selectionChange`**, and the user's own picks write back in
  the order they were made. `null` (the default) means the consumer does not
  drive the selection, so a grid that only seeds is unchanged.
- **`strct-datagrid [maxHeight]`** (FR-49-04). What `viewportHeight` does for
  `virtual`, for every other grid, grouped or not: a bounded scroll box with a
  sticky header. Measured: a grouped grid goes 608px → 222px, scrolls, and its
  header stays put.

### Fixed

- **`paging="more"` replaced the whole footer** (FR-49-04). The column chooser
  and the sync button went with the pager, and with `pageSize > 0` every row
  past the first page became unreachable behind a pager that "more" does not
  draw. "Load more" now takes the **pager's** place only; the count, the
  chooser and the sync button are the footer's and stay. A cursor feed is no
  longer sliced client-side.
- **`[strctDatagridActionBarCaption]` rendered only alongside an action bar or
  `quickFilterable`** (FR-49-04), so a read-only grid with a note needed an
  empty action-bar element. The caption alone now draws the toolbar.
- A footer exists wherever it has something to hold: a grid with a
  `columnChooser` or `sync` but no pager had nowhere to put them.

## [5.1.0] - 2026-09-30

### Added

- **`strct-list` / `strct-list-item [wrap]`** (FR-49-01). Rows often carry a
  _sentence_ — why a VM stays down, what a check found — and both lines were
  one line with an ellipsis. `wrap` on the list turns it on for every row, on a
  row for that row: the title and description wrap, the row grows, and **the
  leading marker stays on the title's first line** instead of centring itself on
  a three-line row. Measured: a two-line row grows 51px → 69px with the marker
  exactly on the first line's centre, and `dense` still means **32px** for a
  one-line row.
- **`strct-tag [activateLabel]`** (FR-49-07). An interactive tag's body was
  named by its own text — _"Connected APP02"_, which says what the tag **is**,
  not what pressing it does. `activateLabel` names the action; the × keeps
  `removeLabel`. Measured in the accessibility tree: `button` named
  _"Show the console of APP01"_.
- **`strct-card-header [level] [wrap]` and `[strctCardHeaderLeading]`**
  (FR-49-08). `heading` rendered as a span, so no card title was in the page
  outline — a consumer's a11y gate saw an `h2` followed by an `h4`. `level`
  (2…6) renders the real heading element, `null` keeps the span. `wrap` lets a
  long title keep its words: at 250px, _"Host Update Manager"_ is clipped
  without it and whole with it. The new leading slot puts a drag grip or a
  status dot **before** the title.
- **`strct-card [fill]`** (FR-49-09). The card becomes a column inside the
  height its grid cell already gives it: the block takes the slack and the
  footer sits on the bottom edge. Measured on a row of three cards with very
  different bodies: the footers share one y (1102px) and the cards one height.
- **Status text utilities** — `.strct-text-success`, `.strct-text-warning`,
  `.strct-text-critical`, `.strct-text-accent` (FR-49-17). A status word inside
  a grid cell ("blocked", "fits") needs its tone without the box a badge draws.
  They use the badges' own tokens, so the vocabulary stays one vocabulary, and
  `scripts/a11y-smoke.mjs` now gates **all four** on `--bg-1` across the six
  schemes, as it did `--acc` alone: the worst reading is **4.59** (critical,
  sage/dark), all above AA.

### Changed

- `scripts/a11y-smoke.mjs` also drives `/components/card` and `/components/list`
  — the pages these demos live on.

## [5.0.2] - 2026-09-30

### Fixed

- **`strct-page-header size="pane"` titles were 14px** (BUG-49-04). FR-48-15's
  acceptance says 18px and the pane icon is already 18; the implementation used
  `--text-lg`, which is 14. The pane title is now **18px/600**. The variant had
  no showcase demo at all — which is how the wrong size shipped — so it has one
  now, beside the page header it is measured against.
- **A selection outlived its rows** (BUG-49-07). Nothing removed ids whose rows
  were gone, so after a delete the footer still said _"2 selected"_ and
  `selectionChange` consumers still held the dead ids. The grid now prunes the
  selection to the ids the current rows account for, emitting
  `selectionChange` **only when the pruning removed something**. A `lazy` grid is
  left alone: it cannot tell a deleted row from one on another page.
- **`strct-window [closeOnOutside]` was declared and never read** (BUG-49-08).
  `closeOnOutside="minimize"` now sends the window to the dock when the operator
  clicks the page beside it. The listener is added outside the zone one frame
  after opening, so the click that opened the window cannot close it, and a
  click _inside_ the frame never does. A window is still never dismissed by an
  outside click — only set aside.
- **A display-only reorder list still announced itself, and the drag states had
  no styles** (BUG-49-09). With `reorderDisabled`, items now drop the tab stop,
  `aria-roledescription="sortable"`, `aria-keyshortcuts`, `aria-posinset` /
  `aria-setsize` and `aria-describedby` — a list you cannot sort no longer tells
  a screen-reader user how to sort it. `.strct-reorder--dragging` and `--over`
  ship their styles from the tokens (`opacity .6` + `var(--shh)` on the dragged
  row, `inset 0 0 0 2px var(--acc50)` on the target), and the affordance comes
  with them: a draggable row shows `grab`, a row that delegates to a
  `[strctReorderHandle]` leaves the cursor to the handle, and a disabled row
  shows neither. Your own `.row.strct-reorder--dragging` still wins.
- **`code[strctCode] copyable` copied the text it had at first render**
  (BUG-49-10). A span bound to a value that resolves later — a path, a
  thumbprint — copied the placeholder. It now follows the element's text through
  a `MutationObserver`, and the new **`value`** input gives the button something
  else to copy, so a span can show `AB:1F:9C:04…5E:08` and copy all 20 octets.
  **`wrap`** lets a long id break instead of overflowing a narrow card.
- **`strct-chat-thread` stayed put when a message arrived** (BUG-49-11). The
  auto-scroll effect tracked only `busy()`, so a new message — or a streamed one
  growing — left the reader looking at the message before last. The thread now
  watches its list with a `ResizeObserver`, keeping the existing rule: it follows
  only while the reader is at the end, and never yanks them back down.

## [5.0.1] - 2026-09-30

### Fixed

- **A dev warning fired for hosts that are not in the document** (BUG-49-01). A
  component inside a closed modal or an unshown tab is not connected, so
  `getComputedStyle` reports `''` — and `strctCheckHostDisplay` read that as an
  override: _"needs display: block, but it computes to ."_ It fired on 69 of the
  reporting app's 129 screens, and because the warning deduplicates by key, each
  false positive **masked a real override later on the same page**. It now waits
  for the host to be connected and checks then.
- **`strct-spinner [caption]` shipped without its CSS** (BUG-49-02). The template
  emitted `__ring` and `__caption` while the host kept the ring's box, border and
  animation, so the caption sat _inside the rotating circle_ and turned with it.
  The captioned host is now a row and the ring is its own element; a spinner
  without a caption is unchanged.
- **`strct-empty-state size="sm"` shipped without its CSS** (BUG-49-03). It kept
  40px padding, the 56px icon chip and the 15px title. It is now the row the
  proposal described — 12px padding, a 16px icon inline with a 13px title —
  which takes the block from **260px to 66px** and fits the card it was written
  for.
- **`strct-desc` broke the `<dl>` content model** (BUG-49-05). A custom element
  between `<dl>` and its `dt` / `dd` is invalid, and axe reported
  **definition-list** and **dlitem** (both serious) on every list. `strctDesc`
  now also answers to **`div[strctDesc]`** — the way `StrctInput` gained
  `strct-input` — and that is the form to use inside a list. The showcase's own
  rows moved to it, and its page joined `scripts/a11y-smoke.mjs`: it was not
  covered, which is how this shipped.
- **`strct-datagrid [selectedId]` did not select the row it named** (BUG-49-06).
  The grid wrote `selectedId` when the user picked but never read it back, so a
  consumer restoring a pick saw no radio checked. It now follows `selectedId` in
  single mode — and an external write emits no `selectionChange`, while a user's
  own pick still does.

## [5.0.0] - 2026-09-30

A major for one reason: **FR-44-01 changes how every card looks.** Nothing else in
the API moved, and no input, output or selector was removed.

### Changed

- **One edge instead of two.** `--sh` no longer carries a `0 0 0 1px var(--b1)`
  ring, so a card is its 1px border and a soft drop shadow rather than a border
  plus a second ring — which at 2× read as two lines, and on a page of ten cards
  as ten double outlines. `--shh` (the raised/hover shadow) keeps its ring,
  because a raised state is a different one.
- **A surface step, in the same direction in both themes.** The surface tokens
  now carry **roles** rather than a single lightness direction:
  `--bg-0` is the page ground, `--bg-1` the **raised** surface (card, menu,
  window, modal), `--bg-2` the **recessed** fill (input, track, chip, table
  header), `--bg-3` / `--bg-h` / `--bg-a` the rest / hover / active fills. The
  three dark schemes had `--bg-1` _darker_ than `--bg-2`, so a card read as sunk
  into the page; their values are swapped. The light schemes keep their
  direction with a wider step — the card is now the palette's white.

  Measured in Chrome, a card against its ground: arctic **1.026 → 1.083** in
  light, and **sunk → raised** in dark; the same in ember and sage. Nested
  surfaces now agree between themes as well: a card header is recessed against
  its card, and a grid's cells sit above its frame, which sits above the page.
  Every text tone stays at or above AA on all three surfaces in all six schemes
  (worst: `--t3` on the raised surface in sage dark, 4.51).

- **`strct-shell` paints `--bg-0`**, the ladder's page ground, instead of
  `--bg-2`.
- **`strct-segmented`'s moving pill keeps a hairline of its own.** It had no
  border and took its definition from `--sh`'s ring, so it was given one
  explicitly.

### Fixed

- **The visual-regression gate could not see a palette change.** `pixelmatch`'s
  0.15 threshold tolerates antialiasing, which also means a few levels per
  channel across a whole page count as **zero** differing pixels: this change
  moved every surface and the gate reported every page as matching. It now also
  measures the **mean per-channel drift** and fails above 0.6/255. Against the
  old baselines this change measures 8.0–12.7, so it is caught; two consecutive
  runs of identical renders measure 0.00, so it is not flaky. The twelve
  baselines are refreshed to record the new surfaces.

### Migration

- If you painted a **raised** panel with `--bg-2`, switch it to `--bg-1`; if you
  painted a **recessed** fill with `--bg-1`, switch it to `--bg-2`. In the light
  schemes both keep their direction, so only dark-scheme work is affected.
- If something of yours relied on `--sh` for its **only** edge, give it a border
  (or add `0 0 0 1px var(--b1)` to its own shadow, as `strct-segmented` does).
- If you painted your page ground with `--bg-2` to match the shell, switch to
  `--bg-0`.

## [4.25.0] - 2026-09-30

### Added

- **Dev-mode diagnostics for attributes a component does not have** (FR-48-42).
  Writing a component the way a sibling component is written must not fail
  silently: `<strct-alert variant="warning">` compiles, because a static
  attribute is just an HTML attribute to Angular, renders the info-blue default,
  and nobody finds out — it shipped nine times in the audited app. Each of
  `strct-alert`, `strct-badge`, `strct-tag` and `strct-status-dot` now checks its
  host once, after first render, against a **closed** list of input names that
  exist on other strct components, and names the input that actually takes the
  value written. Ordinary HTML, ARIA, `class`, `style` and `data-*` are never
  flagged. `strct-alert` also warns when a consumer's `display` overrides the one
  its layout depends on.

  Every call site is guarded inline with `ngDevMode`, so production drops the
  calls and tree-shakes the diagnostics away with them: the production bundle
  contains no `[strct]` strings at all.

- **`StrctInput` answers to `strct-input` as well as `strctInput`** (FR-48-42).
  `<button strct-button>` is kebab-case, so that is what a consumer writes by
  analogy — and an unstyled browser input is the silent failure that follows. The
  alias is kinder than a warning and costs nothing.

- **CI asserts the showcase logs no `[strct]` diagnostics**
  (`scripts/dev-warnings.mjs`). The warnings are for consumers, so the library's
  own showcase must never trigger one. It runs against the **development** build,
  since production compiles the diagnostics out.

## [4.24.0] - 2026-09-30

### Added

- **`strct-login`: the showcase's aside, built in** (FR-48-40). What the library
  shows as its login screen, a consumer can have by asking for it: `art="network"`
  renders the glow, the dot grid and the pulsing node diagram — **palette tokens
  only**, so it follows all six schemes, decorative for assistive tech, and still
  under `prefers-reduced-motion`. `art="grid"` keeps the glow and grid alone.
  `brandIcon` / `brandName` put the icon tile and product name at the top,
  `tagline` is the kicker above your own copy, and `[strctLoginStatus]` is
  projected at the aside's foot.
- **`strct-qr`** (FR-48-41): a QR code **the library draws**, with the quiet zone
  and contrast a scanner needs in every theme — not an image the consumer frames
  on a hard-coded white box. The encoder ships with the library and has no
  dependencies (byte mode, versions 1–10, all four correction levels), and it is
  verified rather than assumed: the Reed–Solomon parity matches the published
  vector, and a reader written from the spec reads every code back — format bits,
  mask, zig-zag, de-interleaved blocks with zero syndromes, and the original
  text. Dark modules on a light quiet zone in every scheme is a deliberate
  exception to "tokens only", because a themed QR code is an unscannable one.

## [4.23.0] - 2026-09-30

### Added

- **Chat: `strct-chat-thread`, `strct-chat-message`, `strct-chat-composer`**
  (FR-48-39). An assistant panel is built from the library, like every other
  panel. The thread is a `role="log"` with `aria-live="polite"`, so a streaming
  reply is announced **once, when it finishes** rather than token by token;
  `busy` shows the typing indicator, and the newest message stays in view unless
  the reader has scrolled up. Each message is an `article` named by its author,
  with an icon avatar, a bubble drawn from tokens — no blur, no gradient — and
  room for a `[strctChatAttachment]` card under it, for the action the user must
  approve. The composer grows with the text to `maxRows`, sends on Enter, breaks
  a line on Shift+Enter, and **never sends mid-composition**, so an IME's Enter
  commits the candidate instead of the message. The caret and the typing dots
  hold still under `prefers-reduced-motion`.

## [4.22.0] - 2026-09-30

### Added

- **`strct-window` and `strct-window-dock`** (FR-48-33). Some work lives in a
  window beside the page: a VM console stays open while the operator browses. It
  can be moved (by the title bar, or Alt+arrows on it), resized from focusable
  corner grips (arrows 16px, Shift+arrows 64px), minimised to the dock and
  brought back from it — and it **does not block the page**, because a modal does
  that and a drawer is pinned to an edge.

  It is a `role="dialog"` with `aria-modal="false"` on a new **`--z-window`**
  layer (500), between the tour and the modal, so a modal opened from inside a
  window still comes up over it; the active window is raised above its
  neighbours. Focus moves to the title bar on open and returns to the opener on
  close, and **Escape minimises** rather than closing, because a window is not
  dismissed like a modal. `bounds` is two-way, so a window's place can be
  persisted; `palette="dark"` forces the dark scheme inside while keeping the
  palette in force outside — what a console wants.

## [4.21.0] - 2026-09-30

### Added

- **`strct-splitter`: pixel bounds and a collapsible pane** (FR-48-35). A sidebar
  is 280px, not 22%: `unit="px"` sizes and drags the start pane in pixels, with
  `minSize` / `maxSize` bounding it in the same unit, and `collapsible` lets
  Enter on the gutter fold the pane away and bring it back (`collapsed` is
  two-way, and the gutter says which with `aria-expanded`). Percent mode is
  unchanged.
- **`[strctResizeHandle]`** (FR-48-35): the same gutter, standalone, for a
  layout the splitter does not own — a shell grid, a docked panel. It draws the
  grip and brings the separator semantics with it: `role="separator"`, a tab
  stop, arrows that step (Shift × 4), Home / End for the bounds, Enter to
  collapse. The consumer owns the size, so it can be persisted or animated.
- **`[strctReorderGroup]` and `[strctReorderHandle]`** (FR-48-36). A dashboard's
  cards move within a column and between columns: the group connects the lists
  and emits `(moved) { item, fromList, toList, fromIndex, toIndex }`, while a
  handle — when an item has one — is the only place a drag may start, so text
  selection or a chart brush inside a card cannot begin a move. From the
  keyboard, Alt+ArrowLeft / Alt+ArrowRight move to the neighbouring list at the
  same index, and the live region names the column it landed in. A single list
  is unchanged.

## [4.20.0] - 2026-09-30

### Added

- **`strct-media-frame`** (FR-48-34): a live picture — a console thumbnail, a
  camera — sits in a fixed-ratio frame, and when there is no picture yet, or
  none at all, the frame says why **in its own small space**, because an empty
  state is too large for a 240px card. `state` covers content, loading, empty,
  `off` (black, because that reads as a screen) and error; `interactive` makes
  the whole frame one tab stop, so the thumbnail is the button that opens the
  console.
- **`strct-shell [skipLinkTarget]`** (FR-48-37): "Skip to main content" as the
  shell's first focusable element, invisible until focused. It moves **focus**
  (applying `tabindex="-1"` when needed), not only the scroll position, so the
  next Tab resumes inside the content. Without a target nothing is rendered.
  This site's own shell now carries one — press Tab.
- **`strct-accordion-panel appearance="quiet"`** (FR-48-38): "How this works" is
  a quiet fold in running text — a one-line, link-looking summary that opens in
  place — not a boxed accordion. It reads like the 17 raw `<details>` folds it
  replaces, while keeping the button + region semantics they never had.

## [4.19.0] - 2026-09-29

### Added

- **`strct-flow`: a fan-out layout, edges and node templates** (FR-48-31).
  Infrastructure diagrams fan out — one host lands its VMs on several others,
  one switch has several hosts each with its own uplinks — and a diagram node
  carries more than one line. `layout="fan-out"` places the nodes in columns and
  draws the **`edges`** between them as orthogonal connectors, measured from the
  boxes' real positions and re-measured on resize; `layout="tree"` derives those
  columns from each node's depth in the edge list. `columns` names each column,
  `nodes[].data` carries whatever an `<ng-template strctFlowNode>` needs, and an
  edge takes a `status`, a dashed `style` and an `animated` dash that holds still
  under `prefers-reduced-motion`. `chain` — the straight A → B connector — is
  unchanged.

  The diagram is described **structurally**: each column is a labelled group,
  each node says where it leads ("→ hv-02, hv-03"), and the SVG edges are
  `aria-hidden`. Below 480px the columns stack and the connectors become a
  leading rail, because orthogonal edges between stacked columns say nothing.

### Fixed

- **The a11y smoke no longer fails when Chrome is slow to start.** It now waits
  on the same 30s deadline the visual-regression script uses (after the same
  flake) and says that a launch failure is not an accessibility finding.

## [4.18.0] - 2026-09-29

### Added

- **`strct-steps`** (FR-48-30): a read-only status stepper for a process the
  user _watches_ rather than drives — an update run per host, or a numbered
  method on a landing page. A wizard's rail is the wrong control (the user did
  not start each step and cannot go back to one) and a timeline implies history;
  neither can say **skipped** or **blocked**. Six states with their own tones,
  each also said in words for assistive tech ("Install, in progress"), the
  active step pulsing its own edge and holding still under
  `prefers-reduced-motion`. Three appearances — `pills`, `dots` for a long run,
  `cards` for the numbered method with a description and a per-step
  `[strctStepAction]` template — plus `orientation`, `numbered` and `dense`.
- **`strct-change`** (FR-48-32): a value change as one phrase — the old value
  muted, the arrow the library's, the new one emphasised — read as "from v10.27
  to v10.28" rather than as an arrow glyph, with `mono` for versions and a
  localisable `label`.

## [4.17.0] - 2026-09-29

### Added

- **`strct-datagrid`: presentation as column metadata** (FR-48-26). The look of a
  cell is column metadata, not a cell template: **`mono`** for a GUID column,
  **`muted`** for a note, **`numeric`** for a counter (end-aligned with tabular
  figures, header included), **`emptyText`** for what a blank cell shows (in
  `--t3`) with **`emptyLabel`** for what assistive tech hears instead of the
  glyph, and **`descriptionKey`** for a quiet second line from the row. Plus
  **`caption`**, which gives the grid its own title and names the table
  (`aria-labelledby`), and **`flush`**, which drops the outer border, radius and
  shadow for a grid inside a panel that already has them — instead of a consumer
  stylesheet reaching into `.strct-dg-host`.
- **`strct-datagrid paging="more"`** (FR-48-27), with `hasMore`, `loadingMore`,
  `moreTotal` and `(loadMore)`. A feed that pages by cursor loads more at the
  end: `lazy` speaks page numbers, which a cursor API cannot answer. The footer
  becomes a count and a Load more button — a spinner while the slice arrives, no
  button once `hasMore` is false — and the consumer appends the rows, so the
  scroll position is kept.

## [4.16.0] - 2026-09-29

### Added

- **`strct-description-list align="grid"`, with `labelWidth`** (FR-48-25). A list
  of facts lines its values up: one label column sized to the longest label, so
  every value starts on the same vertical line — what about 33 hand-built
  `auto 1fr` grids in the audited app are for. The rows go `display: contents`,
  so their `dt` / `dd` become the grid's own items and the hairline moves with
  them.
- **`strct-desc`: `status`, `statusLabel`, `icon` and `note`** (FR-48-25). A fact
  can carry its state and a short note — "Agent · connected · last seen 12 s
  ago" is one row rather than a dot, a label, a value and a caption assembled by
  hand.
- **`strct-tree`: `framed` and `maxHeight`** (FR-48-28). A tree used as a picker
  inside a dialog sits in a frame and scrolls inside it, drawn from tokens
  instead of an inline-styled wrapper whose dark-theme colours are hard-coded.
  Keyboard navigation scrolls the focused node into view **inside the frame**,
  not the page.
- **`strct-avatar`: `icon`, `shape` and `tone`** (FR-48-29). Not every avatar is
  a person with initials: a group is a square, an assistant is an icon, a brand
  mark is an accent tile. An `src` image still wins over an icon, and the icon
  scales with the avatar (13 / 17 / 22px).

## [4.15.0] - 2026-09-29

### Added

- **`strct-legend`** (FR-48-23). A chart's key is a component: the same swatch ·
  label · value rows serve a line chart's series picker, a diagram's edge styles
  and a donut's categories, instead of 9px squares with inline backgrounds
  written per screen. The swatch takes a `shape` (`square`, `dot`, `line`,
  `dash`), a `status` tone or an explicit palette `color`; a category with
  nothing in it keeps its row, muted, because "0 failed" is information. With
  `interactive` each row is a toggle button carrying `aria-pressed`, so a
  switched-off series is announced rather than only dimmed.
- **`strct-donut`: `legendPosition` and `keepEmpty`** (FR-48-23). The legend can
  sit under the ring, for a card narrower than ring + key, and a zero-value
  category's row is muted rather than silently normal. `keepEmpty` defaults to
  `true` — the row already stayed — so it is the opt-out for the rare case where
  the noise is not worth it.

## [4.14.0] - 2026-09-29

### Added

- **`strct-status-dot pulse` and the new `strct-live-indicator`** (FR-48-19).
  Something happening now pulses once a second; something that should be live
  and is not says so. `pulse` animates the dot's **halo**, never its size, so a
  column of dots does not jitter — and under `prefers-reduced-motion` the halo
  is a static ring. `strct-live-indicator` makes "Live · updates every 5 s",
  "Connecting…", "Reconnecting…", "Paused" and "Last updated 3 min ago" states
  of one indicator rather than three captions beside three hand-rolled dots: it
  picks the wording and the tone from `state`, re-renders its relative time
  every 30 s, takes every string through `labels`, and is a polite
  `role="status"` so a change is announced once and a tick never is.
- **`strct-metric-tile`: `href`, `interactive`, `captionStatus` and
  `[strctMetricMeter]`** (FR-48-21). A KPI you can drill into is a link — the
  hit area covers the whole tile, border included, carries the tile's own focus
  ring and is named "<label>: <value>", instead of an anchor wrapped around the
  tile by hand. `captionStatus` tints only the caption, because "2 down" is the
  warning and the 14 nodes above it are not. A projected meter sits under the
  value and above the caption, for a number shown over its bar.
- **`strct-alert [icon]`** (FR-48-22) overrides the icon derived from `type` — a
  lock for a locked setting, a shield for a security note — when the tone alone
  does not say what kind of note it is.

### Fixed

- **`strct-alert` keeps its layout when a consumer sets the host's `display`.**
  The flex row moved to an inner element and the host is `display: block`, so
  the `style="display:block; margin…"` an app adds for spacing no longer puts
  the icon on its own line above the text.

## [4.13.0] - 2026-09-29

### Added

- **`StrctMenuService.open({ anchor, placement, offset })`** (FR-48-10). A menu
  opened from a control never covers it. Pass the control (an `Element` or a
  `DOMRect`) instead of `x` / `y`: the menu is measured after it renders and
  placed against the anchor — `bottom-start` by default, `bottom-end` to align
  the end edges, `top-*`, `right-start`, `left-start` — flipping to the other
  side when the preferred one has no room and clamping on the cross axis. It
  stays `visibility: hidden` for the frame it is being measured in, so it never
  appears in the wrong place first, and focus returns to the anchor on close.
  Callers that pass `x` / `y` are unchanged; consumers no longer have to guess
  the menu's width or estimate its height from a row count.
- **`[strctDropdownItemAction]`** (FR-48-11): a second action at the end of a
  menu item — "delete this saved view" beside "open it". Its click stays with
  it, so the item is not activated and the menu stays open, and it keeps out of
  the Tab order: the right arrow reaches it from its item, the left arrow
  returns, and Delete on the item triggers it, as the WAI-ARIA pattern for a
  secondary action does. Items without the slot are unchanged.

## [4.12.0] - 2026-09-29

### Added

- **`strct-button variant="link"`** (FR-48-09). An action inside running text
  looks like a link and behaves like a button — "Show all", a folder name in a
  cell, "Use another method". No padding, border or background; `--acc` text
  underlined on hover and on focus; `size` scales only the font; a disabled one
  goes `--t4` with no underline. It stays a real `<button>` (or an `<a href>`),
  unlike the `<a>` with a click handler and no `href` that no keyboard can
  reach.
- **`strct-breadcrumb-item interactive` + `(activated)`** (FR-48-09). A trail
  that does not route — a folder path inside a view — gets crumbs that are
  themselves the control: a tab stop answering Enter and Space. `interactive` is
  stated rather than inferred from the output having a listener, which Angular's
  output API does not expose.
- **`strct-icon [count]`**, with `countMax`, `countStatus` and `countLabel`
  (FR-48-12). A bell with seven alarms says 7. `badge` draws a status dot, so it
  can say that something is wrong but never how many. The count sits on the
  icon's top end corner, caps at `countMax` ("99+"), draws nothing for `0` or
  `null`, and replaces the status badge — an icon says one thing at a time. It
  is `aria-hidden`; `countLabel` folds it into the icon's own accessible name
  ("Alarms, 7 new"), so a decorative icon stays decorative and the count belongs
  to the button around it.

### Changed

- The a11y smoke now **gates accent-on-background contrast** in all six schemes,
  since `variant="link"` paints `--acc` straight onto the page. Measured:
  arctic 6.34 / 5.39, ember 6.96 / 5.78, sage 6.77 / 5.37 — all above AA.

## [4.11.0] - 2026-09-29

### Added

- **`strct-radio-group variant="card"`** (FR-48-02). A choice between a few kinds
  of thing, each needing a sentence to explain, is a set of radio cards: radio
  semantics with a card look. Each option becomes a tile with room for an `icon`
  and a `description`, the tiles lay out as many `--strct-radio-card-min` (220px)
  columns as fit and stack below that, and the selected tile takes the accent
  border and fill. The markup stays a native radio group — one `name`, arrow keys
  — rather than the buttons apps build, where screen readers hear unrelated
  buttons instead of one choice.
- **`strct-tag`: `interactive`, `shape="pill"`, `mono` and `[strctTagLeading]`**
  (FR-48-03). A tag is also the natural control for a thing you can reopen — a
  minimised console, a suggested question — and removing it is a separate act.
  `interactive` makes the body activate on click, Enter or Space and emit
  `activated`, while the × stays its own tab stop: two targets, two things to
  say. The body carries `role="button"` rather than being a `<button>`, because
  a template can project the same content into only one place, so branching the
  markup on `interactive` would drop it in the other branch — the shape
  `strct-list-item` and `strct-tree` rows use.
- **`description` on `strct-checkbox`, `strct-toggle` and `strct-radio`**
  (FR-48-04), plus `[strctControlDescription]` for one with markup in it. An
  option whose consequence needs a sentence carries that sentence as its
  description: rendered inside the control's own `<label>`, so clicking it still
  toggles the option, and linked with `aria-describedby`. Because the sentence
  shares the `<label>`, the accessible name is pinned to the label text — the
  accessibility tree reads name "Network", description "The cluster networks, IP
  addresses and Windows Firewall.", not the two run together. This replaces
  wrapping the control in an outer `<label>`, which nests a label inside the
  component's own.

## [4.10.0] - 2026-09-29

### Added

- **`strct-datagrid`: select and number editors for editable columns**
  (FR-48-08). Rows of structured settings — firewall rules, service bindings —
  are edited in the grid, and a value that is one of a set is chosen, not typed.
  - **`editor: 'select'`** with **`editorOptions`** (the library's own
    `StrctOption` shape) renders `strct-select` in the cell. The cell reads as
    the option's **label** at rest, and choosing is the commit.
  - **`editor: 'number'`** renders `strct-number` with **`editorMin`**,
    **`editorMax`** and **`editorStep`**, committing on Enter or blur. The
    bounds reach assistive tech as the spinbutton's `aria-valuemin` /
    `aria-valuemax`, and the grid **clamps a commit to them** — `strct-number`
    alone clamps only on blur, so Enter would otherwise commit an out-of-range
    value.
  - Focus lands on the field rather than on the stepper button beside it, and a
    stepper click keeps the editor open: only focus that actually leaves the
    editor is a blur.
  - `editor` defaults to `'text'`, so an `editable` column without it is
    unchanged.

### Changed

- `(cellEdit)` now also carries **`typedValue`** — the number a `number` editor
  holds, or the option's `value` a `select` editor chose. `value` stays the text
  form, so a handler written against `value: string` keeps compiling.

## [4.9.0] - 2026-09-29

### Added

- **`strct-field`: a label column, addons inside the box, and a hint with markup
  in it** (FR-48-05, FR-48-06, FR-48-07).
  - **`layout="inline"`** reads a long settings form as two columns: the label
    and its hint in a fixed-width column (`--strct-field-label-w`, 220px), the
    control beside them, a hairline between consecutive settings, and the error
    under the control rather than under the label. Below 480px of field width it
    falls back to stacked, so the same form works in a drawer. `[strctFieldGroup]`
    on a wrapper drops the hairlines for settings that read as one block.
    Stacked remains the default. The breakpoint is a literal rather than a custom
    property because a container query cannot read one.
  - **`[strctFieldPrefix]` / `[strctFieldSuffix]`** render inside the control's
    border: the field takes the border, radius and focus ring over from the
    input, so one ring covers the value and its unit, and a message box with a
    send button stops being a box drawn by hand. A text addon joins the control's
    description — a screen reader hears "Minimum memory, MB" — while an addon
    holding its own control stays its own tab stop and is left out of it.
  - **`<ng-template strctFieldHint>`** renders where the string `hint` renders,
    in the same style, and carries the same id, so a hint that names a thing in
    bold is still the control's description instead of a loose paragraph under
    the field. It takes precedence over `hint`.

  Measured in Chrome: five inline settings align every control on one line with
  the label's first line 0.5px off the control's centre; at 400px of field width
  they stack; an out-of-range value puts the error in the control's column; the
  input inside an addon box measures `border: 0px` with the ring on the box.

## [4.8.0] - 2026-09-29

### Added

- **`strct-datagrid`: single selection, per-row locks, and select-all on a
  group** (FR-48-01). A grid a user picks from is the grid's own selection,
  whatever the number of picks — it should not be a column of radios the
  consumer builds and wires outside the grid, where the arrow keys move within
  the radio group instead of along the rows, clicking a row does nothing, and
  `(selectionChange)` never fires.
  - **`selectionMode="single"`** with two-way **`selectedId`**. The column is a
    native radio group, one `name` per grid, so the arrow keys move between
    rows and Space picks without the grid inventing its own keyboarding.
    Clicking anywhere on the row picks it, `(selectionChange)` still fires with
    a one-element array so existing listeners keep working, and the footer count
    is hidden. `selectable` remains the boolean spelling of `multiple`.
  - **`rowSelectable`** returns `false` to lock a row, or a string to lock it
    and say why: the reason becomes the row's `title` and the control's
    `aria-description`. A locked row keeps its normal colours — a locked
    candidate is still worth reading — is skipped by `toggleRow` and by
    select-all, and stays reachable so its reason can be read.
  - **`groupSelect`** puts a tri-state checkbox on each group header: checked
    when every selectable row of the group is selected, indeterminate when only
    some are, and it ignores locked rows.

  Rows carry `aria-selected` whenever a selection mode is on, and a locked row
  is `aria-disabled`. Measured in Chrome: the arrow keys walk the radio group
  and skip the locked row (0 → 2 → 3), `selectedId` follows, and clicking a
  locked row changes nothing.

## [4.7.0] - 2026-09-29

### Added

- **`strct-list` + `strct-list-item` (new)** (FR-48-24). Short lists of things
  with a status are lists, not tables: a leading marker, a title, a secondary
  line, a quiet meta and a control at the end. A table needs a header row and
  columns, a timeline implies time order, and an alert per item is too heavy —
  so without a list every screen invents its own rows (ten hand-built patterns
  in the app this came from).

  `interactive` makes the row itself activate on click, Enter or Space and emit
  `activated`, while `[strctListItemTrailing]` stays a **separate tab stop**, so
  "open this alarm" and "acknowledge it" are two targets rather than one.
  `selected` sets `aria-current`, `status` draws the rail `strct-card` uses,
  `dense` gives 32px rows, `dividers` and `emptyText` cover the rest. Below a
  360px container the meta drops under the description instead of squeezing the
  title.

  The row carries `role="button"` rather than being a `<button>` element: a
  template can project the same content into only one place, so branching the
  markup on `interactive` would silently drop it in the other branch.
  `strct-tree` rows already work this way.

  Measured in Chrome: `list` / `listitem` roles, the slots in order across the
  row, the trailing control outside the activatable area, Tab reaching the row
  and then its button, and 32px dense rows against 44px default single-line ones.

## [4.6.0] - 2026-09-29

### Added

- **`strct-progress` meter mode** (FR-48-18). A capacity bar now says what it
  measures and how much, next to the bar: `visibleLabel` puts `label` at the
  start of a row above the track, `showValue` puts `valueText` (default
  `${value}%`) at its end, and `caption` adds a quiet line under it.
  `segments` stacks more than one fill — what a host runs now plus what would
  arrive if its neighbour failed — each with its own tone, with widths clamped
  so the total can never overflow the track and their labels joined into
  `aria-valuetext` ("Used 61%, Arriving 22%"). `indeterminate` is a task that
  is running but reports no percentage: a sweeping fill, no `aria-valuenow`,
  and a static striped fill under `prefers-reduced-motion`. `status` gained
  `neutral` for queued / idle / unknown. Everything is off by default.
- **`strct-spinner` `caption`** (FR-48-20). Visible text beside the ring, which
  also becomes the accessible name, so a spinner is not announced as "Loading"
  while it says "Reading…". Without a caption the host is still the ring itself,
  so every existing spinner is byte-identical.
- **`strct-empty-state` `size="sm"` and `variant="loading"`** (FR-48-20). `sm`
  is the inline row a small frame wants — a 16px icon with the title on one
  line — instead of a 56px chip and 40px of padding. `loading` swaps the icon
  chip for a spinner and marks the region `aria-busy`.

Measured in Chrome with the motion preference emulated both ways: the
indeterminate bar sweeps at 35% width with `prefers-reduced-motion:
no-preference` and becomes a static striped full-width fill under `reduce`,
and it never carries `aria-valuenow`.

## [4.5.0] - 2026-09-29

### Added

Headings and text (FR-48-13 … 17), the largest source of hand-written CSS in
the app this batch came from: ~60 uppercase "eyebrow" rules across 40 files and
147 inline muted paragraphs.

- **`strct-section-header` (new).** A page is made of titled sections, and a
  section title is a heading at the right level. `strct-page-header` is the
  page's `h1` and `strct-card-header` needs a card; the piece between them had
  no component. `level` (2–6) picks the element and `appearance`
  (`title` | `overline`) picks the look, so the document outline stays right
  whatever the section is styled like. `[strctSectionHeaderMeta]` follows the
  heading on its line, `[strctSectionHeaderActions]` goes to the end.
- **`strct-card-header`: `heading`, `appearance`, and meta / note / actions
  slots.** The header row is now name · status · what you can do with the card,
  in fixed places, so every card in an app lines up. A header that only projects
  content renders exactly as before.
- **`strct-page-header`: `level`, `size`, `icon` and `[strctPageHeaderTitleMeta]`.**
  A header can be a page's `h1` or a pane's `h2`, carry the kind of object the
  page is about, and hold a state badge beside the title. Defaults unchanged.
- **Text utilities** next to `.strct-mono`: `.strct-text-muted`,
  `.strct-text-hint`, `.strct-text-overline`, `.strct-text-lede`. Measured in
  Chrome in all six schemes: muted on `--bg-1` is 4.65–4.83:1 and overline
  5.55–6.15:1, so every tone clears AA. A `[strctToolbarCaption]` slot on
  `strct-toolbar` and `[strctDatagridActionBarCaption]` on the grid's action bar
  carry the same muted note on a button row.
- **`[strctCode]` (new directive)** for a command, a path or an identifier
  inside a sentence — `strct-code` is a block and `strct-kbd` means a key.
  Padding is horizontal only and the line-height is inherited, so a code span
  never changes a paragraph's leading. `copyable` appends the library's own
  `strct-copy` button rather than re-implementing the clipboard.

## [4.4.1] - 2026-09-29

### Fixed

- **`strct-progress`: the track stays visible on the surface it sits on**
  (FR-47-01). The track painted `--bg-3`, which is exactly a datagrid row's
  ground in the dark theme — so inside a row the track disappeared and only the
  fill was left: 37% read as a short dash with nothing to measure it against,
  93% as a line that could have been 100%. It now paints a translucent tint of
  the FOREGROUND, which steps off any surface the library places a bar on, plus
  a hairline inset ring so the full length reads even where the tint is subtle.
  `--strct-progress-track` overrides the colour.

  Measured in Chrome inside a datagrid row: dark, the row is `rgb(35, 40, 47)`
  and the old track was `#23282f` — the same colour, contrast 1.00. The track is
  now `rgb(59, 63, 70)`, contrast 1.40. Light goes 1.11 → 1.27. The showcase
  datagrid demo has a CPU column of progress bars, and the visual-regression
  gate covers it in both themes (its routes can now aim at an anchor, so a case
  below the fold can be pinned).

- **`strct-heatmap` `thresholds`: intensity no longer falls as the value rises**
  (FR-44-02). 4.3.0 scaled intensity inside each band and restarted every band
  at the same floor, so a cell just past a threshold came out PALER than the one
  just below it: with `{ warning: 85, critical: 95 }`, 84% mixed at ~99% and 86%
  at ~50%. Pale squares sat between dark ones and read as the quiet hours when
  they were the busiest. The bands now own ascending, non-overlapping intensity
  ranges (accent 8–80%, warning 80–92%, critical 92–100%; a warning band with no
  critical bound owns 80–100%). Crossing a threshold changes the hue and never
  lowers the strength, and a band still darkens with the value inside it.

  Verified in Chrome over 93 cells of the showcase grid: zero steps where
  luminance rose as the value rose.

## [4.4.0] - 2026-09-26

### Added

- **Drag and drop in `strct-tree`** (FR-43-04). Operators expect vCenter's
  gestures in an inventory tree — drag a VM into a folder, back out onto its
  datacenter, onto another host to migrate it. The tree had no API for it, so the
  consumer grafted one onto the rendered DOM (matching rows to data by
  `data-node-id`, re-scanning on every mutation and every 2s) and the operator
  still reported "drag-and-drop does not work in the trees".

  The tree now owns the gesture, the feedback and the identity of the two nodes;
  the consumer owns the rule:
  - **`canDrag`** — which nodes can be picked up. Default none, so a tree
    without it behaves exactly as before. Asked again whenever `nodes` changes,
    because a refresh can make a node movable.
  - **`canDrop(source, target)`** — asked during `dragover`, with both nodes. A
    browser does not let `dragover` read the drag's data, which is precisely the
    part a consumer cannot do cleanly from outside, so the tree keeps the source.
    Without this input nothing accepts a drop.
  - **`(nodeDrop)`** — `{ source, target, position: 'into' }`, for an accepted
    drop only. `position` exists so before/after reordering can be added later
    without changing the event's shape.
  - **Built in whatever `canDrop` returns:** a node is never dropped on itself,
    and never into its own subtree — a folder into its own subfolder is a cycle.
  - **Feedback in the library's tokens:** the source row dims, an accepting row
    is outlined, a refusing one keeps the browser's "not allowed" cursor (its
    `dragover` is not prevented). The highlight clears on `dragleave`, `drop`
    and `dragend`, including when the drop lands outside the tree.
  - **Reaching a target that is not visible:** hovering a collapsed node for
    `dragExpandDelay` (700ms) expands it, and holding near the top or bottom
    edge of a scrolling ancestor scrolls it. Without these, a collapsed
    thousand-VM inventory has no reachable targets at all.
  - **Announcements:** "Dragging <label>" and "Dropped <label> on <target>" in
    the polite live region. Rows stay `treeitem`s with their roving tabindex, so
    the keyboard routes the consumer already has (Move to Folder…, Migrate…) are
    untouched.

  Measured in Chrome on the new showcase demo: `draggable` only on the nodes
  `canDrag` accepts, the source at `opacity: 0.45`, an accepting target with a
  1px outline and a prevented `dragover`, a refusing one with neither, a
  collapsed folder still closed at 400ms and open at 850ms, a scrolling
  container moving 0 → 228px while a drag hovers its bottom edge and stopping at
  `dragend`, and the dropped node actually moved.

  HyperStruct can delete `tree-drag-drop.directive.ts` and its spec.

## [4.3.0] - 2026-09-26

### Added

- **`strct-heatmap` for a monitoring grid** (FR-43-01..03). Three things an
  operator reads a host × hour utilisation grid for were impossible or needed a
  workaround:
  - **`colLabelEvery` and `colLabel`** — 24 hourly columns in a 700px card leave
    ~26px per label, so "14:00" overlapped and consumers were forced down to
    "14", which reads as a number rather than a time. Label every n-th column
    and format the text, keying columns by something unique (an ISO time) and
    labelling them readably. Every cell is still drawn; only the labels thin out.
    Labels are now tracked by index, so a repeat is legitimate data — the DST
    fall-back really does have two 02s, and a thinned axis repeats the empty
    string. Before, that was a duplicate track key (NG0955).
  - **`valueFormat`** — the cell tooltip was fixed to `row × col: value`, which
    for a CPU grid reads `hv-05 × 14: 47` with no unit. `summaryFormat` existed
    for the aria summary but nothing for cells.
  - **`thresholds`** (the same `StrctThresholds` the gauge takes) — one hue
    answers "how much more than the others", not "is it past 80, past 95". A cell
    now takes its hue from its band and its intensity from the value's position
    inside that band, floored at 45% so a band reads as itself and a pale cell is
    never mistaken for no-data. Unset: today's single-hue ramp, unchanged.

  Verified in Chrome at 1280×900 on the showcase demo: 8 labels across 24 hourly
  columns with zero overlapping label boxes, 96 cells still drawn, the tooltip
  reading `hv-01 · 14:00 — 81% CPU`, and all three band hues present.

  HyperStruct can drop its `"HH"`-with-a-prime column labels, the "Hourly
  average, 0–100% · hover a square for its value" line above the grid, and the
  single `status="accent"` hue for both CPU and memory.

## [4.2.1] - 2026-09-26

### Fixed

- **A tall step no longer pushes the wizard footer out of a chromeless dialog**
  (BUG-41-01). Back / Next / Finish / Cancel stay on screen whatever a step
  renders; the step's content pane scrolls instead. The height chain broke in
  two places: the chromeless modal body sized to its content instead of growing
  inside the dialog's flex column, and the vertical wizard's grid had no bounded
  row track, so it grew to the step and the dialog's `overflow: hidden` cut the
  footer off the bottom. `overflow-y: auto` was already on the content pane — it
  just never received a bounded height. The horizontal layout gets the same
  guarantee when it is hosted in a height-capped surface (`flush`); an inline
  wizard still sizes to its content and keeps its block flow.

  Measured in Chrome at 1280×720 with a 1400px step: the footer's bottom sits at
  695px against the dialog's 696px and the pane scrolls; with the fix removed at
  runtime the footer jumps to 1645px, well past the dialog. jsdom cannot lay out,
  so the unit tests pin the chain (every `min-height: 0`, the `minmax(0, 1fr)`
  row track, the body's `flex-grow`) against a silent regression.

  HyperStruct can drop the "footer must never leave the dialog (O178)" block from
  its `styles.scss`, including the `.strct-modal__body { flex: 1; min-height: 0 }`
  half it carried as an upstream gap.

## [4.2.0] - 2026-09-22

### Added

- **`StrctMenuItem.hint` — a menu entry can say why it is disabled without
  putting it in its label** (FR-42-01). The label stays the action's name
  ("Clone"); the reason ("VM must be powered off to clone.") is the entry's
  tooltip and its accessible description (`aria-describedby` to a hidden
  node — kept out of the accessible name). It is never rendered inline, so
  the menu keeps its width: measured in Chrome at 191px with the hints and
  191px with the hint nodes removed. Works on enabled entries too, and in
  every place a `StrctMenuItem` renders — `[strctContextMenu]` (and so tree
  and datagrid row menus), its submenus, `strct-menubar` and its submenus,
  and `strct-split-button`. Adding it to only one would have left the others
  ignoring it silently.
- **`strct-dropdown-item` `hint` input**, the same thing for declarative
  menus (`strct-dropdown`, `strct-context-menu`, `strct-submenu`).

### Changed

- **Disabled menu entries use `aria-disabled`, not the native attribute**,
  in the context menu and menubar. A natively disabled button takes no focus
  and, in some browsers, no pointer — so neither the keyboard nor the hint's
  tooltip could reach it. Activation is still blocked, by click, Enter and
  Space alike.
- **A disabled entry WITH a hint is keyboard-reachable** so its reason can
  be announced — Chrome's accessibility tree reports it as a focusable,
  disabled menuitem whose description is the hint. A disabled entry WITHOUT
  a hint is skipped exactly as before, so nothing changes for menus that do
  not use hints. Menus still open on the first enabled entry.

### Fixed

- **Context menu: the arrow keys could strand focus on a disabled entry.**
  They moved the active index onto it, but `focus()` on a natively disabled
  button is a no-op, so focus stayed behind while Enter acted on the
  invisible "active" entry — i.e. did nothing. Unhinted disabled entries are
  now skipped, hinted ones really take focus.
- **A disabled parent entry opened its submenu on hover** (and, in the
  context menu, on ArrowRight). It no longer does.
- **Keyboard order in menus is DOM order in every DOM implementation.** The
  roving lists were built from comma-separated selectors, which browsers
  return in document order but jsdom does not — scrambling arrow-key order in
  tests. They now query one selector and filter (or sort explicitly).

## [4.1.0] - 2026-09-18

Implements HyperStruct's "silent failures" report: where a component is used
in a combination it cannot honour, it now says so instead of doing something
plausible and wrong. Every diagnostic is dev-mode only (`ngDevMode`), fires once
per condition, and names what was ignored and what to do instead. Each is guarded
inline, so a production build drops it entirely — checked: none of the
messages appear in the production showcase bundle. All
additive — no default or behaviour changes.

### Added

- **`<ng-template strctModalContent>` — a lazily rendered modal body.** Plain
  projected content is created by the parent along with the parent's own
  view, so a closed modal still instantiated everything inside it (four
  datagrids in one consumer dialog pushed unrelated specs past their render
  budget). Content in this template is built only while the modal is open and
  destroyed on close.
- **`let-row="row"` works in `strctCell` and `strctRowDetail` templates.**
  The row was only the implicit value, so the named spelling bound
  `undefined` without an error — and because `value` and `column` _are_
  named, it looked right. The context now carries `row` as well. The
  consumer that reported this hit it twice, months apart.
- **Dev-mode diagnostics:**
  - `strct-datagrid`: `rowId` resolving to the same value for several rows
    (they behave as one); `rowId` not resolving for some rows (they fall
    back to object identity, so their selection won't survive a refresh);
    `initialSelection` matching no row at all (the pre-selection is
    silently empty — skipped in lazy mode, where ids may be on other pages).
  - `strct-modal`: `size` set alongside `chromeless`, where it has no
    effect.
  - `strct-wizard`: `title` set on the horizontal layout, which has no
    title band — the usual cause is a test that omits the app's
    `provideStrctWizardDefaults({ vertical: true })`; and
    `--strct-wiz-content-min` set on the wizard inside a chromeless dialog,
    where the dialog cannot see it.

  Crawled all 115 showcase routes on a development build: no false positives.
  The one warning that fired was correct — the showcase's own wizard-dialog
  demo passed `size="xl"` to a chromeless modal. That demo is fixed.

### Fixed

- **Showcase: three icons rendered empty.** The route crawl surfaced the existing
  `strct-icon` warning for names that do not exist: `options` (the VM
  settings "General" section, now `settings`), `display` (the "DVD Drive"
  option, now `opticalDisc`) and `database` (storage and pools nav items,
  now `storage`). A development-build crawl of all 115 routes is now free of
  warnings.
- **Docs:** the chromeless modal description still said the dialog is
  `fit-content` and that `size` caps it; neither has been true since 4.0.
  It now documents the real width lever and where to set it.
- **4.0.0 migration note** showed `--strct-wiz-content-min` on
  `strct-wizard`. Measured in Chrome, that leaves a chromeless dialog at the
  new width; it has to be set on the `strct-modal` or an ancestor.

## [4.0.0] - 2026-09-18

The vertical wizard's content area is 80% wider. A visual change to a
default, so a major per the versioning policy. No API changed.

### Changed — BREAKING (visual)

- **`strct-wizard` content column: 480px → 864px.** The default of
  `--strct-wiz-content-min` rises 80%. A chromeless wizard dialog now
  measures 1098px (1378px with the summary aside) instead of 714px (994px),
  and the form keeps the same width whether or not the aside is shown.
- **Layout breakpoints follow the new geometry.** The aside yields below a
  1376px container (was 980px), and below 1096px the content column now
  shrinks instead of holding its minimum. It used to hold it and overflow the
  card, where `overflow: hidden` clipped the form (a 700–712px sliver in
  3.x, which the wider default would have widened to 700–1096px). The rail
  still compacts only below 700px.
- **`strct-modal chromeless` is capped only by the viewport**, not by its
  `size` class. Its width is derived from the wizard's geometry, and the
  `size="xl"` cap (1080px) would otherwise have squeezed the new 1098px
  dialog.

Measured in Chrome across 600–1920px viewports: 864px content wherever it
fits, graceful narrowing below, and no clipping at any width.

### Migration

To keep the 3.x width, set the token back — **on the `strct-modal` (or an
ancestor), not on the `strct-wizard`**. A chromeless dialog reads the
variable on itself; set on the wizard inside, it never reaches the dialog.
(This note originally showed `strct-wizard` as the selector, which does not
work for the dialog case — corrected in 4.1.0.)

```css
strct-modal,
strct-wizard {
  --strct-wiz-content-min: 480px;
}
```

Container-query conditions cannot read custom properties, so the breakpoints
stay tuned to 864px. With the override, the aside hides below a 1376px
container rather than 980px. The form is never clipped either way.

## [3.1.1] - 2026-09-18

### Fixed

- **`strct-datagrid` merged rows whose `rowId` field was missing.** When
  `rowId` named a field a row did not have (or a `rowId` function returned
  null/undefined), every such row resolved to the same `undefined` identity.
  Ticking one row's checkbox checked them all, lit up select-all, and
  `selectionChange` emitted every unkeyed row. Row identity now falls back to
  the row object — the same identity used when no `rowId` is given — so rows
  can never merge. `0` and `''` remain valid ids.

  The same identity drives more than selection, so the fix also closes:
  expanding one row's detail expanded its siblings; double-clicking a cell
  opened an inline editor in every sibling; and `detailPane` never opened for
  an unkeyed row at all, since a null identity reads as "nothing open".
  Reported by HyperStruct; its `_key` workaround keeps working but is no
  longer needed.

## [3.1.0] - 2026-08-28

### Added

- **`strct-datagrid` — Shift-click range selection.** Shift-clicking a row
  checkbox applies that box's new state to every row between it and the
  last one toggled on its own: Shift-click selects a block, and
  Shift-clicking an already-checked box clears one. The anchor stays where
  it was set, so successive Shift-clicks re-project the range from the same
  origin rather than walking it along.

  Purely additive — an unmodified click is still a plain toggle, and
  `toggleRow()` called programmatically is unaffected. The range spans the
  rows the user can actually see (the current page, or every row under the
  expanded groups), and degrades to a plain toggle if the anchor has since
  been paged or filtered away.

## [3.0.0] - 2026-08-28

Angular 22 adoption. No component API changed — the public surface is
byte-for-byte the same as 2.0.1. The major is the peer-dependency bump
alone, per the versioning policy ("majors are reserved for Angular major
adoptions").

### Changed — BREAKING

- **Angular 22 is now required.** `peerDependencies` moved from
  `^21.2.0` to `^22.0.0` for `@angular/common`, `core`, `forms`,
  `platform-browser` and `router`. The package is compiled in partial mode
  by ng-packagr 22, so an Angular 21 application cannot link it — consumers
  must update to Angular 22 first (`ng update @angular/core@22
@angular/cli@22`).
- **Node ^22.22.3 / ^24.15.0 / >=26 is now required** to build the
  workspace, per Angular 22's own engine range. Declared in `engines` and
  pinned in CI.

### Fixed

- **`strct-menubar` submenu** — dropped a redundant `?? []` in the
  submenu `@for`; Angular 22's sharper template narrowing proves
  `item.children` non-null inside the guarding `@if` (NG8102).

### Internal

- TypeScript 5.9 → 6.0, ng-packagr 21 → 22, angular-eslint 21 → 22.
- Angular's OnPush-by-default migration marked 41 spec host components
  across 38 files `ChangeDetectionStrategy.Eager` to preserve their pre-v22
  behavior. Only library _test hosts_ were affected — all 112 shipped
  components already declared `OnPush` explicitly, so the new default is a
  no-op for consumers.
- `npm test` now runs both projects (`strct` and `showcase`). It previously
  resolved to a single project and ran only the showcase's 2 tests, leaving
  the library's 783 tests out of CI and out of the pre-publish gate.

## [2.0.1] - 2026-07-25

### Fixed

- **Typography tokens scoped to arctic/dark** — `--font` and `--mono`
  were declared only inside `[data-palette='arctic'][data-theme='dark']`,
  so every light theme (and the ember/sage palettes) lost the bundled
  typeface and fell back to the browser default on theme switch. Both
  tokens now live in the scheme-independent `:root` block.

## [2.0.0] - 2026-07-25

A full-library UI/UX audit, applied: ~40 functional bugs fixed, a shared
focus-lifecycle helper rolled out to every transient surface, an RTL
sweep, a localization pass, ARIA-semantics corrections, design-token
consolidation — and ten new components.

### Added — new components

- **`strct-number`** — numeric stepper input (± buttons, Arrow/PageUp/Down,
  Home/End, min/max clamp, `role="spinbutton"`). CVA.
- **`strct-status-dot`** — status primitive whose state is never
  color-only (visually-hidden label, per-status defaults).
- **`strct-popover` + `[strctPopoverTrigger]`** — public anchored-overlay
  primitive: `[(open)]`, `placement`, optional focus `trap`, full focus
  lifecycle.
- **`strct-confirm-outlet` + `StrctConfirmService`** — promise-based
  confirmation (`confirm({...}): Promise<boolean>`) on top of the modal;
  initial focus on Cancel.
- **`strct-tree-select`** — hierarchical picker: the existing `strct-tree`
  in an anchored panel, label-path trigger, `clearable`. CVA.
- **`strct-datetime-picker`** — date + time in one control composing the
  datepicker; ISO local `YYYY-MM-DDTHH:mm`, `minuteStep`, calendar
  localization pass-through. CVA.
- **`strct-toolbar` (+ spacer)** — action bar with selection chip and
  `(cleared)` output; APG toolbar arrow roving.
- **`strct-inline-edit`** — click-to-edit text; Enter/blur commit, Escape
  cancel, committed value announced via the announcer. CVA.
- **`strct-notification-center`** — bell + history panel over the toast
  service's new shared history (`StrctToastService.history`,
  `unreadCount`, `markAllRead`, `clearHistory`).
- **`strct-heatmap`** — SVG density grid (`{row, col, value}` cells,
  luminance ramp, `role="img"` summary).
- **`overlay/focus.ts`** (public) — `saveFocusedElement`, `restoreFocus`,
  `focusFirstIn`, `keepTabInside`; **`overlay/scroll-lock.ts`** — the
  refcounted body scroll-lock extracted from the modal.

### Added — capabilities

- Datepicker localization: `monthNames`, `weekdayNames`,
  `weekdayNamesFull`, `weekStart`, `prevMonthLabel`/`nextMonthLabel`.
- `compareWith` on combobox/select/cascade-select (object values).
- Static `disabled` input on every CVA control, OR-merged with
  `setDisabledState` (no more clobbering).
- Tabs `keepAlive`; tree typeahead + `aria-owns`/`setsize`/`posinset`;
  datagrid treegrid row keyboard (arrows + expand/collapse); chart bar
  keyboard access; rating rebuilt as a radiogroup; password manager
  support (`autocomplete` input) + strength-meter live region.
- Localization inputs across file/password/breadcrumb/table/code/tree/
  rail/layout/theme-switcher/chart/toast/validation/metric-tile/pagination.
- Design tokens: `--z-*` ladder and `--backdrop`; all radii/spacing
  consolidated to tokens; arbitrary control width caps removed.

### Fixed — selected bugs

- Hotkeys: `shift+<printable>` combos never matched and shadowed their
  unshifted twins (register `shift+?` for the help overlay now).
- Log-viewer wrap mode broke virtualization (scroll/follow); ANSI
  non-SGR sequences leaked as garbage; `live` opt-out added.
- Drawer Escape was dead code; drawer now has focus trap/restore and
  scroll-lock. Cascade-select nested options were keyboard-unreachable —
  rebuilt on the menu pattern. Legacy context menu rebuilt (keyboard,
  misclick tolerance, real clamping) and deprecated in favor of the menu
  service.
- Datagrid: group-mode select-all under-selected; lazy cross-page
  selection payload/count disagreement; resize listener leak; per-row
  selection labels.
- Modal: one Escape closed every stacked modal. Wizard: focus dropped
  when Next swapped to Finish. Tooltip: leaked into `<body>` on host
  removal, no `role`/Escape/`aria-describedby`. Signpost: double-toggle
  with its own demo markup — trigger directive rewired. Splitter: stuck
  dragging state (zoneless), no touch drag, listener leak. File: same
  file couldn't be re-picked. Checkbox indeterminate had no visual. OTP
  `masked` and six other boolean inputs missed `booleanAttribute`.
- Escape no longer leaks from popups into a hosting modal/drawer
  (combobox, select, datepicker, color-picker, cascade, drawer, tour,
  speed-dial, signpost, datagrid popups, menubar, menus).
- RTL sweep: physical `left/right` converted to logical properties
  across ~25 components; overlay `start`/`end` placements are now
  direction-aware.

### Changed — possibly breaking

- Hero no longer implicitly announces on mount: `role="status"` is now
  opt-in via `live`; critical stays `role="alert"`. The accessible-name
  element is now a real `h2`.
- Alert/toast escalate `critical` to `role="alert"` (assertive).
- Donut legend rows are no longer focusable (they had no action).
- `StrctCascadeNode` (internal implementation detail) removed.
- Checkbox `isDisabled` is now a read-only computed (was a model).
- Width caps removed from password/range/input-mask/chips/file/
  datepicker/cascade-select — controls are full-width like combobox.
- Radii standardized to tokens (7px→`--radius-md`, 9/10px→`--radius-lg`)
  and backdrops unified to `--backdrop` (0.44/0.45→0.5).

## [1.22.0] - 2026-07-25

### Added — combobox: rich options and free-form values

- **`StrctOption.icon`** — a leading icon in the option row (and on the
  chip in `multiple` mode).
- **`StrctOption.description`** — a secondary, muted line under the label
  for pickers where the name alone is not enough.
- **`allowCustomValue`** — while the typed query has no exact label match,
  a `Use "…"` row pinned to the list end (Enter or click) commits the raw
  text as a free-form value; in `multiple` mode it is appended to the
  array and already-picked text is suppressed. The row joins the
  arrow-key order and carries `aria-activedescendant` like any option.
  The verb is localizable via the new `customText` input.
- A committed custom value no longer blanks on close — the raw text is
  echoed when it matches no option label.

## [1.21.0] - 2026-07-25

### Added — combobox expansion

The combobox catches up with the v1.19/1.20 select ergonomics and gains
variants:

- **Select ergonomics parity** — aligned ✓ lead slot on the current
  choice, opening (or clicking the focused input) highlights it, 9px
  option rows, list-padding clicks never blur or discard, Home/End jump.
- **`StrctOption.disabled` honoured** — grayed out, skipped by arrows,
  not committable. **`StrctOption.group`** renders group headers.
- **Match emphasis** — the typed query is bolded inside each label.
- **`clearable`** — an × resets the selection (null, or [] when
  multiple).
- **`multiple`** — the value becomes an array: picks render as
  removable chips in the control, the list stays open while picking,
  Backspace on an empty query removes the last chip;
  `aria-multiselectable` listbox semantics.
- Localizable `emptyText`, `clearLabel`, `removeLabel` inputs.

Defaults reproduce the previous single-select behaviour.

## [1.20.0] - 2026-07-25

### Added — `strct-select`: a real select component

"Select" used to mean a strctInput-styled native `<select>` — the option
popup was OS-drawn and matched neither the theme nor the v1.19 select
ergonomics. The native form stays supported; `strct-select` is the new
default recommendation:

- **APG select-only combobox** — a real button trigger wearing the
  shared `.strct-control` skin opens a token-styled listbox
  (overlay-positioned, width-matched to the trigger).
- **v1.19 select ergonomics carried over** — leading ✓ in an aligned
  lead slot on the current choice, reopening highlights it, clicks on
  list padding never discard the interaction, 9px option rows.
- **Full keyboard parity with the native select** — ArrowDown/Up and
  Enter/Space open, arrows move (skipping disabled options, wrapping),
  Home/End jump, **typeahead** (typed prefix jumps to the matching
  label; repeating a letter cycles its matches), Enter/Space commit,
  Escape/Tab close without committing; aria-activedescendant keeps
  focus on the trigger.
- **CVA-compatible** (ngModel / reactive forms) and wired for
  `strct-field` via the `strctField` marker — label `for`,
  `aria-describedby` and `aria-invalid` link automatically.
- `StrctOption` gained an optional `disabled` flag (grayed out, skipped
  by keyboard navigation) — additive for the combobox.
- Localizable `placeholder`, `listLabel`, `emptyText` inputs.

## [1.19.0] - 2026-07-25

### Added — dropdown select ergonomics

Driven by a hands-on behavioral analysis ("changing a selection after
reopening is hard"): the difficulty was a compound of near-miss clicks
silently discarding the menu, no visible current choice, and a dead
keyboard path. All four fixed:

- **A click closes the menu ONLY on a real item activation** — menu
  padding and divider clicks keep it open, so a 2px miss no longer throws
  the whole interaction away. (Menu-mode panels should project
  `strct-dropdown-item`s; arbitrary content belongs in `popover` mode.)
- **`strct-dropdown-item [selected]`** — bind it for select-like menus:
  the item becomes a `menuitemradio` with `aria-checked`, a leading ✓ in
  an aligned lead slot marks the current choice, and reopening focuses it.
- **Full APG menu keyboarding** — ArrowDown on the trigger opens with
  focus inside; arrows rove (skipping disabled, wrapping), Home/End jump,
  Enter/Space activate, Tab closes; Escape and selection restore focus to
  the trigger.
- **Bigger hit targets** — item rows 7→9px vertical padding (~31px).

## [1.18.1] - 2026-07-24

### Fixed

- **FR-18-01 — the header band reads as one line across both columns**: the
  rail's progress line and the content header's divider used to sit ~33px
  apart (and the gap was content-dependent — a step with a description
  shifted it further). The rail title band and the content header now share
  one height (**`--strct-wiz-header-h`**, default 64px) with the progress
  line bottom-aligned inside it, so both hairlines land on the SAME
  baseline whether the step has a description or not. A long lede truncates
  with an ellipsis rather than growing the band out of alignment; the
  compact narrow rail is unaffected.

## [1.18.0] - 2026-07-24

### Added — content header names the active step (vertical wizard)

- The content pane now opens with the active step's `label` as a heading
  and its `description` as the lede — the piece of the approved design the
  vertical mode was still missing, and in the compact narrow rail the only
  visible step name. Follows Back/Next/rail navigation. On by default for
  vertical mode; `[contentHeader]="false"` opts out. Horizontal mode is
  untouched.

## [1.17.0] - 2026-07-24

### Added — aside never squeezes the form (FR-17-03)

- **`--strct-wiz-content-min` token** (default `480px`) — the vertical
  wizard's content column now has a guaranteed minimum width the aside can
  never encroach on.
- **Chromeless dialogs size to the wizard's geometry** — width derives from
  rail + content-min (+ aside) explicitly (an inline-size container cannot
  size its own host intrinsically), so adding a summary aside GROWS the
  dialog by exactly the aside width while the step form keeps the identical
  width. `strct-modal size` only caps; when the cap bites, the wizard's
  container queries degrade gracefully (aside yields, rail compacts).
- Container-query thresholds gained tolerance for the host's borders
  (aside yields ≤980px of component width, rail compacts ≤700px).
- Acceptance held in-browser: content column 480px with AND without the
  aside; dialog width differs by exactly 280px.

## [1.16.0] - 2026-07-24

### Fixed

- **BUG-17-00 — empty aside broke every aside-less vertical wizard**: the
  `<aside>` rendered unconditionally while the grid only reserved two
  columns, so the empty element wrapped onto an implicit row and took a
  share of the height — the footer floated mid-dialog with dead space
  below. The aside now renders only when `strctWizardAside` content is
  projected (also removing a stray landmark), and its CSS reveal is scoped
  to the `--aside` modifier.

### Added — wizard as the dialog surface (FR-17-01/02)

- **`strct-wizard` aside padding** — the aside ships a default inset
  (`20px 18px`, same family as the rail) instead of every consumer
  re-padding a slot the component otherwise fully styles.
- **`strct-wizard flush`** — the wizard IS the surface: drops the vertical
  card (border/radius/background) and fills its host.
- **`strct-modal chromeless`** — wizard-hosting mode: no head, no body
  padding, no footer; `title` still names the dialog via `aria-label`.
  The natural composition is now first-class:
  `<strct-modal chromeless><strct-wizard vertical flush cancelable …>` —
  the rail reaches the dialog edges and the wizard's footer is the dialog
  footer. Keep `cancelable`: the head's X is gone.
- Docs carry the gotcha the FR hit: size the wizard host with width/height
  only — overriding its `display` silently breaks the grid layout.

## [1.15.0] - 2026-07-22

### Added

- **`provideStrctWizardDefaults({ vertical: true })`** — flip the wizard's
  default app-wide, for the house rule "steps are always vertical". A bound
  `[vertical]` on an instance still wins (so `[vertical]="false"` remains
  the explicit opt-out), and without the provider the default stays
  horizontal — the semver contract holds.

## [1.14.0] - 2026-07-22

### Added — vertical wizard

- **`strct-wizard vertical`** — steps become a left rail, per the approved
  design: dashed-ring states (idle ⊙ / active ●⊙ / done ✓ in success green),
  a rail `title`, a progress bar with an "n/N completed" counter (furthest
  step reached, remembered across back-navigation), per-step `description`
  sublabels revealed on the active step, and click-back navigation to
  visited steps (`goTo(index)` public; forward moves still gate through
  Next / `canAdvance`).
- **`strctWizardAside`** — an optional right column beside the vertical
  wizard for live summaries / impact meters; hides first as the component
  narrows.
- **Never flips horizontal** — container queries collapse the rail to a
  56px compact vertical ring column (with connector line) under ~720px of
  component width; the aside yields at ~800px.
- Localizable strings completed: `cancelLabel`, `submittingLabel`,
  `progressLabel`, `stepsLabel` (Cancel / "Submitting…" were hard-coded).
- The horizontal default is visually and behaviorally untouched.

## [1.13.0] - 2026-07-22

### Added — consumer-reported gaps (FR-16-04…07)

- **`strct-datagrid` `quickFilterAlign`** — the built-in quick-filter box
  now sits at the toolbar's END by default (action verbs lead on the left,
  view controls right — the vCenter/Grafana/GitHub convention, and a stable
  position across grids whose button sets differ). `'start'` restores the
  old order.
- **`strct-input-otp` `autofocus` + `focus(index = 0)`** — focus box 0
  declaratively when the second-factor step appears, and refocus
  programmatically after a rejected code — no more DOM-reach workarounds.
- **`strct-input-otp` `groupSize`** — a separator every N boxes
  (`groupSize=3` ⇒ `nnn – nnn`), mirroring how authenticator apps display
  the code. Separators are `aria-hidden`; keyboarding is untouched.
- **Loading skeletons read as loading** — the opacity pulse on `--bg-3` was
  near-invisible on dark themes ("I see 5–6 EMPTY rows while it loads").
  `strct-datagrid`, `strct-table` and `strct-skeleton` now share one moving
  sweep with a `--skeleton-hi` highlight token (default `--acc18`);
  `prefers-reduced-motion` gets a static highlight bar instead. No API
  change.

### Docs

- `docs/feature-requests/` gained an `archive/` (13 fully-shipped FR
  documents moved in) and a status ledger README mapping every FR to the
  release that shipped it.

## [1.12.0] - 2026-07-22

### Added — consumer-reported gaps (FR-16-01 + singleLine reveal)

- **`strct-icon` `strictName`** — the compile-time opt-in the icon note asked
  for: typed as the bare `StrctIconName` union, so a mistyped built-in name
  (`strictName="sheildCheck"`) fails the BUILD under strict templates. Wins
  over `name` when both are set; `name` (now optional, unchanged behavior)
  stays the escape hatch for runtime-registered custom icons.
- **`strct-datagrid` singleLine truncation reveal** — hovering (or keyboard-
  focusing into) a cell whose content is actually clipped reveals the full
  text as a native `title`. Hover-lazy: one delegated tbody listener, zero
  render cost, so virtual grids pay nothing for unhovered cells. Covers
  plain and `strctCell`-templated cells alike via `textContent`, clears the
  title again after a column resize, and cells that fit get none.
  `singleLine` off ⇒ behavior completely unchanged.

## [1.11.0] - 2026-07-22

### Added — consumer-reported gaps (FR-16-02 / FR-16-03)

- **`strct-datagrid` global quick filter** — the console-standard "filter
  this list fast" box, owned by the grid: two-way `quickFilter` OR-substring-
  matches one term across every column (`quickFilterFields` restricts the
  scan — skip opaque ids), ANDs with the per-column `filters`, resets paging
  and rides on `(lazyLoad)` in server mode. Opt-in `quickFilterable` renders
  the built-in toolbar searchbox with a "filtered / total" count, and the
  grid-owned term keeps selection/expansion identity across keystrokes —
  the three things the feed-it-filtered-rows stopgap could not do. Works in
  tree mode too (matches keep their ancestors, force-expanded).
- **`strct-time-range` `size`** — `'sm' | 'md'` (default `'md'`) forwarded
  to the trigger button, so the picker lines up inside `size="sm"` toolbars
  next to Live / Refresh buttons.

## [1.10.2] - 2026-07-22

### Fixed

- **`strct-dropdown` popover-attribute collision** — the static `popover`
  attribute collides with the native HTML Popover API, so the UA styled the
  host (Canvas background, medium border): the white frame around
  `strct-time-range`'s trigger in dark themes. The component now strips the
  DOM attribute after Angular reads the input — same API, no UA styling.
- **`strct-split-button` segment misalignment** — the chevron lives inside
  the dropdown's trigger wrapper and didn't stretch, rendering 4px shorter
  than the main segment (stepped, broken join). Both wrapper layers now
  stretch; segments join seamlessly in outline and solid looks.

### Added

- **`rocket` glyph** (deploy/launch — 181 icons). The split-button demo
  referenced it before it existed; the icon set's own dev warning flagged it.

## [1.10.1] - 2026-07-22

### Fixed

- **Native widgets now follow the theme** — the token layer declares
  `color-scheme: dark/light` on `[data-theme]`, so datetime/date fields,
  their popup calendars, select dropdowns, scrollbars and autofill render in
  the theme's scheme. Previously the page darkened via CSS while Chromium
  kept painting native UI in the light system scheme — the white fields the
  time-range picker showed in dark mode. `strct-time-range`'s inputs now
  inherit the root scheme instead of a local `light dark`.

## [1.10.0] - 2026-07-21

### Added — platform DX (Material / Blueprint infrastructure)

- **`StrctAnnouncer`** — screen-reader live announcements as a root service
  (Material's LiveAnnouncer pattern): hidden polite/assertive regions,
  clear-then-set so identical messages re-announce, 10s stale wipe.
- **`StrctHotkeysService` + `<strct-hotkeys-help/>`** — centrally registered
  application hotkeys (Blueprint pattern): `mod+k`-style combos (mod =
  Ctrl/⌘), plain keys suppressed while typing, dispose-function
  unregistration — plus the `?` cheatsheet overlay listing everything,
  grouped. The docs site dogfoods it (`?` anywhere).
- **`[strctReorder]` / `[strctReorderItem]`** — list drag-reorder primitive:
  HTML5 drag plus Alt+↑/↓ keyboard moves; emits `(reordered) { from, to }`
  and never touches the consumer's array; styling hooks via
  `--dragging`/`--over` classes.

The theme playground (palette generator + CSS token export) requested with
this package already shipped earlier — see /theme-playground on the docs
site.

## [1.9.0] - 2026-07-21

### Added — component tour (Ant / Carbon / Fluent / Blueprint gaps)

Six new components; the set is now 79:

- **`strct-splitter`** — two resizable panes with a draggable gutter
  (`strctPaneStart` / `strctPaneEnd`, two-way `split` %, `min`/`max` clamps,
  `vertical`); the gutter is a keyboard `role="separator"` with
  aria-valuenow/min/max, arrow nudge and Home/End.
- **`strct-transfer`** — dual-list picklist ("assign hosts to the cluster"):
  checkbox multi-select, per-side searchboxes, move buttons, two-way
  `assigned` id set, `(moved)` events.
- **`strct-split-button`** — main action + chevron of variants
  (`StrctMenuItem[]` with icons/dividers/critical); `(action)` / `(picked)`;
  outline and `solid` looks.
- **`strct-menubar`** — the "VM · Host · Cluster" application-menu strip:
  APG menubar keyboarding (roving tabindex, Left/Right switch the open
  menu), labeled `role="menu"` panels, `(picked)` with `{ menu, item }`.
- **`strct-tour`** — coach marks over live UI: CSS-selector targets get an
  accent spotlight ring + anchored dialog card (viewport-aware placement,
  `target: null` centers), Escape/skip vs. `finished` semantics.
- **`strct-watermark`** — pointer-transparent repeating diagonal text
  overlay for compliance consoles; XML-escaped, aria-hidden, content stays
  interactive.

Also: `strct-segmented` (already shipped) and `strct-metric-tile`'s
delta/trend covered the "content switcher" and "statistic" items of this
package — no duplicates added.

## [1.8.0] - 2026-07-21

### Added — Datagrid Pro

The Clarity / MUI X-tier grid features, additively:

- **Per-column filters** — `columns[].filterable` opens a contains-text
  popover in the header; `columns[].filterOptions` renders a checkbox value
  set instead. Filters AND together, are two-way via `[(filters)]`
  (`StrctDatagridFilters`), reset paging, and in `lazy` mode ride on the
  `(lazyLoad)` state instead of filtering client-side.
- **Tree grid** — `childrenKey` renders hierarchical rows (the vCenter
  inventory shape): indentation + carets, per-sibling-level sorting,
  `role="treegrid"` with `aria-level` / `aria-expanded`; an active filter
  shows matches with their ancestors, force-expanded. Works with paging and
  virtual mode over the flattened visible set.
- **Inline cell editing** — `columns[].editable` opens an input on
  double-click; Enter / blur commit via `(cellEdit)` `{ row, column, value,
previous }`, Escape cancels, unchanged commits don't emit. The grid never
  mutates rows — the consumer's store stays the single source of truth.

### Fixed

- Tree rows announce correctly: `aria-expanded`/`aria-level` are emitted
  under a `treegrid` role, not on plain table rows (axe
  `aria-conditional-attr`).

## [1.7.0] - 2026-07-21

### Added — the ops suite (monitoring-console trio + units)

Grafana / Blueprint-inspired components no general-purpose library ships
together, under a new **Ops** docs category:

- **`strct-time-range`** — the "Last 1 hour ▾" control charts hang off:
  Grafana-conventional quick ranges (15m…30d, customizable via `presets`)
  plus an absolute from/to editor, in one dialog popover (dogfoods
  `strct-dropdown`'s popover mode). Two-way `range`, `applied` output,
  `presetId` stamping and a `refresh()` method to re-resolve "last X"
  against now from your auto-refresh tick.
- **`strct-log-viewer`** — a virtualized log tail (`kubectl logs -f` as a
  component): only the visible window is in the DOM (5k lines ⇒ ~24 rows),
  two-way `follow` that sticks to the tail, pauses on scroll-up and resumes
  at the bottom, ANSI SGR colors (16-color + bold) parsed into safe spans
  mapped onto theme tokens, severity tinting from `StrctLogLine.level` or
  auto-detected ERROR/WARN tokens, and a wrap toggle. `role="log"`,
  keyboard-focusable scroll region.
- **`strct-diff`** — LCS line diff for change-approval screens: unified or
  side-by-side `split`, +/− symbol marking (never color alone), add/del
  counts, collapsible unchanged runs with expanders, copy-new-version
  button. `strctComputeDiff()` exported for programmatic "anything
  changed?" gating.
- **Unit formatting** — `strctFormatBytes` (binary KiB default / decimal
  opt-in), `strctFormatRate` (bit/s), `strctFormatDuration` ("2h 14m"),
  `strctFormatSi` ("12.4k IOPS") plus the matching `strctBytes` /
  `strctRate` / `strctDuration` / `strctSi` pipes.

### Fixed

- **`strct-dropdown` nested-interactive violation** (axe serious): the
  trigger wrapper was a `role="button"` around the consumer's real button.
  The wrapper is now inert; the new `StrctDropdownTrigger` directive
  (same `strctDropdownTrigger` attribute — import it to activate) carries
  `aria-haspopup` / `aria-expanded` on the actual trigger element.

## [1.6.0] - 2026-07-21

App-integration gaps found by a consumer adopting 1.5.0 (FR-15), plus icon-set
hardening.

### Added

- **`strct-dropdown` popover mode** (FR-15-01) — `popover` turns the panel
  into a home for form controls: inner clicks / Enter / Space no longer close
  it (only outside click and Escape do), and semantics switch from
  `role="menu"` to a labeled `role="dialog"` (`popoverLabel`, default
  "Filters"). The trigger now exposes `aria-haspopup` (menu/dialog) +
  `aria-expanded` in both modes. Filter/settings panels no longer need to
  hand-roll `strctOverlay`.
- **`strct-command-palette` server-backed search** (FR-15-02) — `query` is
  now a two-way `model<string>` (still resets on open), and `[filter]="false"`
  opts out of internal ranking: items render in the order given, for
  RBAC-filtered / API-served corpora. `maxResults` still caps rendering, not
  selection. Bonus: `loading` + `loadingText` render a spinner "Searching…"
  row while results are in flight, and the active option is clamped when async
  results shrink under the cursor.
- **`strct-code` `wrap`** (FR-15-03) — soft-wraps long unbroken text
  (PEM/CSR blocks, base64 thumbprints, one-liner commands) via
  `white-space: pre-wrap; overflow-wrap: anywhere`, so dialogs never scroll
  horizontally. `wrap` takes precedence over `lineNumbers` (wrapping would
  break the gutter's line alignment).
- **`StrctIconName` union + `STRCT_ICON_NAMES`** — every built-in icon name
  as a compile-time union type and a greppable sorted array; `STRCT_ICON_GROUPS`
  is now typed against the union, and the `strct-icon` `name` input
  autocompletes built-ins while still accepting runtime-registered names.
- **`shieldCheck` glyph** — the "protection on" state (2FA enabled, verified),
  sharing the `shield` silhouette; icon set is now 180 glyphs.
- **Dev-mode unknown-icon warning** — `strct-icon` warns once per unknown
  name (an invented name used to fail silently as an empty box).

## [1.5.0] - 2026-07-21

### Added — console patterns quartet

Four proven showcase/consumer patterns extracted into components:

- **`strct-copy`** — click-to-copy chip with ✓ "Copied" feedback (polite
  live-region announcement); for UUIDs, IPs, serials.
- **`strct-code`** — copyable mono code / rendered-config block: title +
  language tag + copy header, optional uncopyable line-number gutter,
  `maxHeight` scroll region, `collapsible` fold — the `<details><pre>`
  pattern, componentized.
- **`strct-page-header`** — breadcrumb slot + h1 title/subtitle + end-aligned
  actions + projected meta strip; the docs pages now run on it (dogfood).
- **`strct-filter-bar`** — `strct-searchbox` + removable filter chips +
  clear-all + live result count; presentation-only, intent via outputs.

## [1.4.0] - 2026-07-20

### Added — `strct-searchbox`

The docs-header search pattern as a component: a compact pill with a leading
search icon, a label / input and an optional keyboard-hint chip.

- **Input mode** (default): a real search field — two-way `value` (CVA-
  compatible), Enter emits `(search)`, Escape / the labeled × clears, the
  hint chip hides while typing. `role="searchbox"`, fully labeled.
- **`trigger` mode**: a button that only emits `(activated)` — the classic
  "search pill that opens the command palette" header pattern; show the
  palette hotkey via `hint="⌘K"`.
- Public `focus()` / `clear()` methods; localizable labels.
- Dogfooded: the docs site's own header search now runs on it.

## [1.3.0] - 2026-07-19

### Added — categorical chart palette `--chart-1..8` (FR-CHART-15)

- **Theme tokens** `--chart-1..8` in every palette × mode: a categorical data
  palette with a **fixed, colorblind-validated slot order per palette** (the
  CVD-safety mechanism). Slot 1 tracks the theme's accent hue at data-grade
  chroma, so a primary series feels on-theme without the muted UI `--acc`.
  Every set was run through the dataviz palette validator against its `--bg-0`
  surface — results and design rules in `docs/chart-palette.md`.
- **`StrctChartSeries.color`** — accepts a semantic status _or_ a categorical
  slot `'chart-1'..'chart-8'` (new `StrctChartColor` / `StrctChartSlot`
  types). Semantic statuses stay reserved for health; existing callers are
  untouched.

## [1.2.1] - 2026-07-19

### Fixed — `strct-chart` tooltip edge clamp (FR-CHART-14)

The hover tooltip now **edge-flips** instead of centering blindly: near the
left edge it left-aligns, near the right edge it right-aligns (single, multi
and gap tips alike), so the **first and last point's values are never
clipped** by an `overflow: hidden` ancestor (cards, scroll panes). The
crosshair stays on the true point-X — only the balloon shifts; mid-chart
hovers are unchanged. The y-axis value chip is likewise clamped into the
plot box.

## [1.2.0] - 2026-07-17

### Added — `strct-chart` advanced axes & composition (all additive)

- **`stacked`** — multi-series values stack cumulatively: each series draws
  at the running total and fills a solid layer band down to the series below;
  tooltips keep the original per-series values; nulls break the stack.
- **`times`** — per-point timestamps (`number | Date`): x positions map to
  real time, so uneven sampling renders honestly; hover snaps to the nearest
  point by pixel distance; labels/annotations/zoom all follow.
- **`scale="log"`** — logarithmic y-axis with equal decade spacing and decade
  ticks; the floor is the smallest positive visible value (or an explicit
  positive `min`).

## [1.1.0] - 2026-07-17

### Added — `strct-datagrid` power features (all additive)

- **Column drag-reorder** — `reorderable`: drag headers to rearrange data
  columns; the order persists through `columnState` / `stateKey` (new
  `order` field on `StrctDatagridColumnState`).
- **Row grouping** — `groupBy`: a collapsible header row per distinct value
  with a count chip; the current sort applies within groups. Paging is
  bypassed while grouped; not combinable with `virtual`.
- **Excel export** — `toXLSX()` / `downloadXLSX(filename)`: a real `.xlsx`
  workbook built with an in-house, **dependency-free** SpreadsheetML + ZIP
  writer (stored entries, correct CRC32). Numeric cells stay numeric; opens
  in Excel, LibreOffice and Google Sheets.

## [1.0.0] - 2026-07-17

**UIStruct is stable.** Every 1.0 criterion in [ROADMAP.md](ROADMAP.md) is
met: RTL/i18n audit (with fixes), strict APG datepicker grid, a visual
regression gate in CI, a full API review (327 signal members — the surface
freezes as-is, taxonomy in [docs/api-review.md](docs/api-review.md)), and
published reproducible benchmarks. From here on the
[semver contract](ROADMAP.md#after-10--semver-contract) applies: patches fix,
minors add, majors migrate — deprecations live for at least one minor first.

### Infrastructure — visual regression gate

- New `visual-regression` CI job: `scripts/visual-regression.mjs` screenshots
  key routes (dark + light) in headless Chrome and compares them against
  committed baselines (`tests/visual/baseline/`), failing on >0.5% pixel
  drift; diff images upload as artifacts. Animations/transitions are frozen
  and the showcase now **self-hosts DM Sans / JetBrains Mono** (fontsource),
  making rendering deterministic across machines — and giving every visitor
  the intended typography instead of a system-font fallback.

### Changed — 1.0 hardening

- **`strct-datagrid` sticky columns are RTL-correct** — frozen-column offsets
  use logical `inset-inline-start`, so they pin to the reading start under
  `dir="rtl"`; the edge shadow mirrors.
- **`strct-datepicker` implements the strict APG date-grid pattern** — real
  ARIA grid semantics (`grid` / `row` / `columnheader` / labeled `gridcell`s),
  roving focus on the day cells, `Home`/`End` (week edges),
  `Shift+PageUp/PageDown` (year), `aria-selected` / `aria-current="date"`,
  and focus returns to the input on close.

## [0.31.1] - 2026-07-17

### Fixed — RTL audit outcomes

Full `dir="rtl"` audit (static sweep + rendered verification — see
`docs/rtl-audit.md`). Text/spacing/borders were already fully logical; these
directional behaviors are now correct in RTL too:

- **`strct-toggle`** — the thumb travels toward inline-end
  (`:host-context([dir='rtl'])` — the component uses emulated encapsulation).
- **`strct-drawer`** — `start`/`end` anchor with logical insets; the slide-in
  animation mirrors.
- **`strct-nav`** — the mobile off-canvas panel anchors inline-start and
  slides from the correct edge.
- **Icon badges & rail dots** — anchored with `inset-inline-end`.
- **Datagrid** — column-resize grip and chooser alignment use logical insets.

Known caveat (tracked in ROADMAP): datagrid sticky-column offsets remain
physical-left; keep wide frozen grids in an LTR container for now.

## [0.31.0] - 2026-07-17

### Added — `strct-datagrid` enterprise pack (all additive)

- **Virtual scrolling** — `virtual` + `viewportHeight` + `rowHeight`: only the
  viewport rows (plus a small overscan) are in the DOM, with a sticky header —
  20k+ rows scroll smoothly. Assumes uniform row height; not combinable with
  `expandable`.
- **Server-side data** — `lazy` + `total` + `(lazyLoad)`: the grid never sorts
  or slices `rows` itself; it emits `{ page, pageSize, sortKey, sortDir }` on
  init and whenever the user pages or sorts, and shows rows as given. `total`
  drives the pager and footer count.
- **Sticky (frozen) columns** — `StrctDatagridColumn.sticky` pins leading
  columns (utility columns freeze automatically alongside) with exact
  cumulative offsets, opaque grounds and an edge shadow on the last frozen
  column. Give sticky columns an explicit px `width`.
- **Column state persistence** — two-way `columnState` (widths from resize +
  hidden from the chooser) and `stateKey` for built-in localStorage
  persistence (`strct-dg:<key>`), restored before first render.
- **CSV export** — public `toCSV()` / `downloadCSV(filename)` with proper
  quoting: header labels + every non-hidden column, all rows in the current
  order (full sorted set in client mode, as-given in lazy mode).

## [0.30.0] - 2026-07-17

### Added — navigation gaps (FR-NAV-01 / FR-NAV-02, all additive)

**`strct-rail`** (`StrctRailItem`):

- **`placement: 'bottom'`** — pins an item to the foot of the rail under a
  divider (vCenter-style Administration), in declaration order. The top group
  scrolls; the bottom group stays put.
- **`routerLink` / `href`** — the item renders as a real `<a>`: middle-click,
  ⌘/Ctrl-click and "open in new tab" work like a real link; `(select)` still
  fires on plain activation, and modified clicks never touch `activeId`. With
  `routerLink`, the router's own active state drives highlighting when no
  explicit `activeId` is provided (explicit wins).
- **`dot` + `dotStatus`, `trailingIcon`** — the same trailing vocabulary as the
  section menu (below), so the two nav objects stay consistent.

**`strct-section-menu`** (`StrctMenuLink`):

- **`badge` + `badgeStatus`** — trailing count/label chip (e.g. deviations).
- **`dot` + `dotStatus`** — small trailing status dot ("unsaved changes").
- **`trailingIcon`** — muted trailing glyph ("restart required"), rendered
  after the label and before any badge / dot.

Both share the `StrctRailStatus` tone union — no new status vocabulary. Items
without the new fields render identically to 0.29.0.

### Changed

- `@angular/router` is now a peer dependency (used by `strct-rail` link items).

## [0.29.0] - 2026-07-16

### Added — `strct-chart` monitoring suite (FR-CHART-08..13, all additive)

- **Data gaps** — `data` / `series.data` accept `(number | null)[]`; a `null`
  (or `NaN`) breaks the line into disjoint segments, so an outage never reads
  as a flat line. The gap keeps its x-slot; hovering it says `gapText`
  ("no data"); area fills drop to the baseline at gap edges.
- **Synced crosshairs** — new `(hoverIndex)` output + `[activeIndex]` input:
  wire one chart's hover into a sibling's crosshair for a vCenter-style
  multi-chart dashboard. A local pointer always wins.
- **Annotations** — `annotations: { index; label?; status?; dashed? }[]` draws
  vertical event markers ("alarm raised", "reboot") behind the data; the label
  joins the tooltip at that index.
- **Min–max band** — per-series `lower` / `upper` bounds fill a soft envelope
  behind the avg line, so downsampled spikes stay visible; the tooltip shows
  `avg (min–max)`.
- **Brush + zoom** — `brush` drag-selects a range and emits
  `(brushChange) [start, end]`; `zoom` **zooms the chart into the selection**
  (y rescales to the visible window) with a ⟲ reset chip — double-click or
  Escape zooms back out, emitting `null`.
- **Export** — public `toSVG()` / `toPNG(scale)` methods return the rendered
  chart with theme colors resolved, background and axis text baked in.

All defaults reproduce the previous behavior exactly; keyboard access extends
to the new surface (Escape unwinds brush → zoom → crosshair).

## [0.28.0] - 2026-07-16

### Added — `running` icon badge (vCenter lifecycle language)

Lifecycle states now speak vCenter's media-transport language, as glyphs
inside the badge disc: **green disc ▶ `running`** (new) · **amber disc ⏸
`paused`** · **grey disc ■ `off`**. Health states keep their silhouette
coding (circle ✓ / triangle ! / diamond × / circle i / wrench). `success`
now reads as _healthy_; use `running` for power state.

### Changed

- `paused` badge: grey → amber disc (lifecycle family).
- `off` badge: square – → neutral grey disc with a stop square ■.

## [0.27.0] - 2026-07-16

### Changed — icon badges: silhouette coding (CVD-safe at any size)

Badge states now differ by **outline silhouette**, not just hue + inner glyph,
so they stay distinguishable for color-blind users even at 16px where the
inner glyph is too small to read: circle ✓ success · triangle ! warning ·
**diamond × critical** (new shape) · **square – off** (new shape) ·
circle i info · wrench maintenance.

### Added — `paused` icon badge

New `StrctIconBadge` value for lifecycle states: a circle with two pause
bars (⏸), distinct from `off` — a paused VM no longer has to render as
powered-off.

## [0.26.0] - 2026-07-15

### Changed — `strct-datagrid` enclosed chrome

The action bar, grid and footer now share **one enclosing frame** (border +
radius + shadow on the host), separated by interior hairlines — the whole
component reads as a single object on the page instead of three floating
pieces. The table rounds only the frame corners it actually touches (no
toolbar above / no footer below). No API change.

## [0.25.0] - 2026-07-15

### Added — `strct-modal` draggable + styling hooks

- **`draggable`** — reposition the dialog by dragging its header (Pointer
  Events: mouse + touch). Clamped to the viewport, never starts from the close
  button or header controls, re-centers on every open. Keyboard/AT flows
  unchanged.
- **`panelClass` / `backdropClass`** — append custom class(es) to the dialog
  panel / backdrop, so consumers style modals from app-global CSS instead of
  piercing internal class names with `::ng-deep`.
- **`variant="glass"`** — built-in theme-aware frosted preset (translucent
  panel + blurred, tinted backdrop).

### Added — `strct-datagrid` single-line rows

- **`singleLine`** — keep every row exactly one line tall: cell content never
  wraps, long values truncate with an ellipsis (detail rows exempt), so tall
  content can't distort the grid.

## [0.24.0] - 2026-07-14

### Added — `strct-tree` density

- **`density`** input on `strct-tree` (`'compact' | 'comfortable'`, default
  `compact`). `comfortable` relaxes rows to 14px text / 18px icons with taller
  rows and wider indent — for touch-friendly or low-density consoles. The
  compact default renders pixel-identical to before.

## [0.23.0] - 2026-07-14

### Changed — `strct-card` grows rich, opt-in states

All backward-compatible; a plain composed card renders exactly as before.

- **`status`** — tone rail on the leading edge (same language as alert / hero).
- **`interactive`** — hover lift + accent border for clickable cards.
- **`selected`** — accent ring for card-picker layouts.
- **`dense`** — tighter paddings across header / block / footer.
- **`loading`** — indeterminate top bar + `aria-busy`; body and footer dim and
  ignore input. Reduced-motion collapses the bar to a static strip.
- **`collapsible` + two-way `collapsed`** — the header grows a labeled chevron
  toggle (`aria-expanded`); block and footer hide while collapsed.
- **`strct-card-header`** gains an `icon` input and localizable
  `collapseLabel` / `expandLabel`.

## [0.22.0] - 2026-07-14

### Added — `strct-command-palette` + `strct-kbd`

- **`strct-command-palette`** — a ⌘/Ctrl-K spotlight over app commands or pages.
  `items` (`{ id; label; group?; icon?; hint?; keywords?; data? }[]`), two-way
  `open`, built-in `hotkey`, ranked filtering (label prefix > word start >
  substring > keywords), `(picked)` output. ARIA combobox/listbox pattern with
  `aria-activedescendant`, full keyboard support, focus restore on close,
  reduced-motion safe, localizable strings. The docs site's own ⌘K now runs on
  it (dogfooded — and the wrapper shrank from 287 to ~60 lines).
- **`strct-kbd`** — inline keyboard-key chip for shortcut hints.

### Changed — overlay a11y audit outcomes

- Audit result: `strct-combobox`, `strct-context-menu` and `strct-cascade-select`
  already follow their APG patterns (combobox/listbox, menu/menuitem) — no
  changes needed. `strct-datepicker` uses a labeled dialog with button day cells
  and arrow-key focus; a strict APG grid refinement is noted for later.
- **`strct-tree`** — chevron toggles now have a 24×24px hit target
  (WCAG 2.5.8) without changing visual density, and their rotation honours
  `prefers-reduced-motion`.

## [0.21.2] - 2026-07-14

### Fixed — axe-core smoke findings

The new CI a11y gate (axe-core over eight key routes) caught and we fixed:

- **`strct-tree`** — expand/collapse chevrons were unnamed `role="button"`
  elements; they now expose "Expand/Collapse <label>".
- **`strct-progress`** — bars had no accessible name; new `label` input
  (falls back to "Progress").
- **`strct-table` / `strct-datagrid`** — horizontal scroll containers are now
  keyboard-focusable named regions (WCAG scrollable-region-focusable).

### Infrastructure

- **vitest 3 → 4** — resolves the `@angular/build` peer conflict; the lockfile is
  back in sync and `npm ci` works without `--legacy-peer-deps` (CI updated).
- **CI is green again** — fixed the stale showcase footer assertion that had
  failed every run since June 12.
- **New `a11y-smoke` CI job** — axe-core over key routes (fails on
  serious/critical) + per-page screenshots uploaded as artifacts.
- **New `Publish to npm` workflow** — pushing a `v*` tag builds, tests and
  publishes `@akcelik/strct` with provenance (requires the `NPM_TOKEN` secret).
  npm's latest was stuck at 0.11.0.
- **README** — real screenshots (dashboard, theming) and up-to-date counts.

## [0.21.1] - 2026-07-19

### Changed — "16 Native" icon render policy

- **Object / semantic glyphs now render at the grid's native 16px** instead of
  13–15px (a fractional downscale that blurred hairlines). 16 call sites updated
  across alert, toast, tree, datagrid (settings/refresh), context menu, section
  menu, field/validation adornments, segmented, metric-tile, datepicker,
  password and theme-switcher. Simple single-stroke glyphs (chevrons, close,
  check, dots, sort arrows) stay at 11–14px by design — the policy is documented
  in the icon source. This matches the 16px-grid convention of Octicons, Carbon,
  Fluent and Clarity.

### Fixed

- **`ellipsis` icon added** — `strct-pagination`'s gap indicator referenced an
  unregistered name and silently rendered nothing; the "…" between page numbers
  is now visible.

## [0.21.0] - 2026-07-19

### Icons — coverage, variants & small-size legibility (142 → 178 glyphs)

- **Added — time & communication:** `clock`, `history`, `timer`, `hourglass`,
  `mail`, `chat` (an NTP settings page finally has its clock).
- **Added — general UI:** `help`, `home`, `link`, `globe`, `star`, `pin`, `share`,
  `archive`, `zoomIn`/`zoomOut`, `fullscreen`/`exitFullscreen`, `listView`,
  `dragHandle`.
- **Added — direction set completed:** `chevronUp` (was missing!) and
  `chevronDoubleLeft/Up/Down`.
- **Added — infrastructure & identity:** `dns`, `vpn`, `api`, `bolt`, `queue`,
  `users`, `login`, `unlock`, `ban`.
- **Added — off-state composites & aliases:** `wifiOff`, `cloudOff`, `linkOff`
  (slash composites); `unlink` → `linkOff`, `webhook` → `bolt`.
- **Legibility repairs (verified at 14px, the real usage size):** 13 dense glyphs
  redrawn so parallel details keep ≥ 1.5px gaps on the 16-grid — `nic` and `hba`
  are now clearly distinct (one large square port vs two round ports), and
  `memory`, `ethernet`, `switch`, `portGroup`, `keyboard`, `motherboard`, `psu`,
  `gpu`, `sdCard`, `usb` no longer smudge; `braille` dots enlarged. The tree
  chevron stroke is standardized to the 1.3–1.5 guideline, and a **detail-budget
  rule** is documented in the icon source.

## [0.20.0] - 2026-07-19

### Accessibility & design-system hardening

A tri-lens audit (visual arts · HCI · vision science) of the whole library,
implemented end to end. All changes are backward-compatible; deprecations noted.

#### Fixed — contrast (WCAG AA, computed)

- **Light-mode semantic tones darkened** across all three palettes so colored
  _text_ meets AA ≥ 4.5:1 (previously: warning ≈ 3.4:1, success ≈ 3.9:1,
  accent ≈ 4.1:1). Matching translucent tints updated. Dark mode unchanged.
- **Text on solid status fills** now uses the new rule `color: var(--inv)` instead
  of hard-coded `#fff` (solid badges, hero chips, solid buttons, checkbox check,
  datepicker selected day, speed-dial, toggle thumb). Previously _every_ dark-mode
  solid badge failed AA (2.2–3.5:1); now ≥ 5:1 in both modes. No hard-coded colors
  remain in the library; header-anchored UI uses the new `--hdr-fg` token.
- **`strct-badge`**: the misspelled public class `strct-badge--warninging` is fixed
  to `strct-badge--warning`; the old class is still emitted as a deprecated alias.

#### Fixed — motion & typography

- `prefers-reduced-motion` now also disables the modal, drawer and toast entrance
  animations; charts track the OS setting _live_ instead of reading it once.
- **12px type floor restored**: chart axis/tooltip annotations, flow role tags,
  datepicker weekday header, section-menu category labels and metric-tile deltas
  (10–11.5px) are all ≥ 12px. Display sizes are tokenized: new `--text-2xl` (22px)
  and `--text-3xl` (26px) used by gauge, donut and metric-tile.

#### Added — keyboard & screen-reader access

- **`strct-tree`** implements the ARIA tree pattern: roving tabindex (one tab stop
  per tree instead of one per row), ArrowUp/Down/Left/Right + Home/End navigation,
  `aria-level`, and a visible `:focus-visible` ring on rows.
- **`strct-chart`** is now exposed to AT: `role="img"` with a generated data
  summary, keyboard-focusable crosshair (arrows / Home / End / Escape) and an
  `aria-live` announcement of the selected point. X-axis labels are positioned at
  their datapoint's real x (an honest axis under `xTicks` subsampling); overlays
  are anchored to the plot so the legend can't shift them.
- **`strct-donut`**: `role="img"` summary naming every slice; legend rows are
  keyboard-focusable and drive the center readout.
- **`strct-modal`**: the backdrop is no longer an unnamed `role="button"` phantom
  tab stop (keyboard dismissal is Escape, unchanged).

#### Added — color-vision safety

- Icon status badges are **shape-coded**: ✓ success · × critical · i info · – off
  (warning already had its ! triangle), so object state never relies on hue alone.
- **`strct-chart` series** accept `dash` (boolean or dasharray) as a second visual
  channel; the legend swatch mirrors the pattern.
- The donut fallback palette's translucent 5th color is replaced with an opaque
  accent mix.

#### Added — internationalization & RTL

- Every user-visible / assistive string is now an input: `strct-datagrid`
  `[labels]` (row/rows/selected + all aria labels), `strct-alert` `dismissLabel`,
  `strct-modal` `closeLabel`, `strct-spinner` `label`, toast outlet `regionLabel`,
  pagination `prevLabel/nextLabel/regionLabel`, wizard `backLabel/nextLabel`,
  chart `agoFormat`.
- Library styles converted to **CSS logical properties**
  (margin/padding/border-inline, text-align start/end) for RTL-readiness.

#### Added — API consistency

- **`strct-tabs`** `selectedIndex` and **`strct-wizard`** `current` are now
  two-way `model()`s, completing the controlled-state pattern alongside the tree's
  `expandedIds` and the datagrid's `initialSelection`.

## [0.19.0] - 2026-07-14

### Added

- **`strct-datagrid`** — `initialSelection` input seeds the checked rows (values are
  row ids matching `rowId`; requires `selectable`). Assigning a new array re-seeds —
  e.g. open a picker dialog with the current members already checked — while the
  user's later toggles are preserved until it changes. Additive; defaults to `null`
  (no selection), so existing grids are unchanged.

## [0.18.0] - 2026-07-14

### Added — `strct-tree` stable identity + observable / controlled expansion

All additive and backward-compatible:

- **Stable node identity** — `StrctTreeNodeData.id` gives each node a stable key,
  used for `trackBy`, expansion state and a `data-node-id` DOM attribute. Falls back
  to `label` when absent.
- **Observable expansion** — `(expandedChange)` emits the full set of expanded ids on
  every toggle; `(nodeToggled)` emits `{ node, expanded }` per toggle.
- **Controlled expansion** — `[(expandedIds)]` (two-way) makes the parent the single
  source of truth, so persisting/restoring which nodes are open is a one-liner. When
  null (default), expansion stays uncontrolled, seeded from each node's `expanded`
  flag exactly as before.

With no `id`, no `expandedIds` and no listeners, the tree behaves exactly as today.

## [0.17.1] - 2026-07-04

### Fixed

- **`strct-modal`** — a **dismissible** modal no longer closes when you press
  **Space** (or Enter) while typing in a field inside it. The keyboard-close
  handlers on the backdrop now ignore events that bubbled up from a child, and only
  act on a real backdrop click or Enter/Space while the backdrop itself is focused.
  No API change.

## [0.17.0] - 2026-06-25

### Added

- **`file`** — a plain document glyph (a file with a dog-ear fold, no field / text
  lines) for file-browser and file-list UIs, distinct from `template` (lined) and
  `form` (form fields).
- **`clipboard`** — a clipboard with a checklist, for "task list" semantics
  (distinct from `logs`, which reads as a stream). Icon count: 142.

## [0.16.0] - 2026-06-25

### Added — `strct-chart` gaps (all additive, back-compatible)

- **Multi-series** — new `series` input (`{ data; label?; status?; area?; curve? }[]`)
  draws several colored lines that share the x/y domain, with a per-series hover
  tooltip. Falls back to `data` when unset. Shorter series are right-aligned.
- **Legend** — `legend` renders a swatch + label per labeled series.
- **Persistent y-axis** — `yAxis` (+ `yTicks`, `axisFormat`) shows value labels
  aligned to the gridlines; a left gutter is reserved so the plot never overlaps.
- **Thresholds** — `thresholds` (`{ value; label?; status?; dashed? }[]`) draws
  horizontal reference lines (dashed by default) with an optional right-edge tag.
- **Y-axis floor** — `min` pins the baseline (defaults to 0, i.e. today's behavior).
- **Empty state** — `emptyText` (default "No data") renders a centered message at
  the normal height when there are no points, instead of an empty SVG.
- **X-axis tick control** — `xTicks` subsamples labels to ~N evenly spaced ticks and
  `xFormat` reformats them.

Every new input defaults to today's behavior, so existing single-series usage is
unchanged.

## [0.15.0] - 2026-06-25

### Added — 27 new icons

The datacenter icon set grows from 113 to 140 glyphs, in four new gallery groups:

- **Storage & media** — `opticalDisc` (CD/DVD), `ssd`, `usb`, `sdCard`, `tape`.
- **Hardware** — `gpu`, `psu`, `fan`, `battery`, `ups`, `motherboard`, `sensor`,
  `thermometer`.
- **AI** — `sparkles`, `brain`, `robot`, `neuralNetwork`, `aiChip`, `wand`, `model`.
- **Peripherals & network** — `router`, `loadBalancer`, `wifi`, `bluetooth`,
  `monitor`, `keyboard`, `printer`.

All are stroke glyphs on the shared 16×16 grid, so size, color and status badges
work as for every other icon.

## [0.14.1] - 2026-06-25

### Changed

- **`strct-donut`** — removed the glow on the hovered slice; the focus effect is now
  just the slice growing while the others dim (cleaner, flatter).

## [0.14.0] - 2026-06-25

### Changed — `strct-donut` is now interactive

- **Hover to focus** — hovering a slice (or its legend row) highlights it (it grows)
  while the others dim, and the center reads out that slice's value, label and
  share. `interactive` (default on) toggles this.
- **Legend** — new `legend` input renders a `color · label · value · %` list beside
  the ring, hover-linked to the slices in both directions.
- **Modern slices** — rounded caps with gaps between slices (new `gap`, in degrees)
  and a sweep-in entrance animation (honours `prefers-reduced-motion`).
- Back-compatible: existing `segments` / `size` / `thickness` / `centerValue` /
  `centerLabel` usage is unchanged.

## [0.13.0] - 2026-06-25

### Changed — `strct-chart` line chart overhaul

A ground-up rework of the line / area chart for trends and live telemetry:

- **Smooth curves** — lines now use monotone-cubic interpolation by default
  (curves that never overshoot the data). New `curve` input: `'smooth' | 'linear' |
'step'`.
- **Area toggle** — `area` is now an independent boolean (a soft vertical
  gradient), separate from `type`. `type="area"` still works.
- **Live streaming** — `live` scrolls the window left as new points arrive (a
  conveyor slide), with a pulsing head at the leading edge and a one-time draw-on.
  `interval` drives the scroll duration.
- **Ambient glow** — `glow` adds a layered neon glow to the line and head dot.
- **Hover crosshair + tooltip** — `interactive` (default on) shows a vertical +
  horizontal crosshair, a value chip on the y-axis edge, the highlighted x label,
  and a tooltip with the value, the ▲/▼ delta from the previous point, and the time
  (`Xs ago` while live).
- **Crisp at any size** — the SVG is now measured (1:1 coordinates via
  `ResizeObserver`) instead of stretched, so dots, the head and the glow stay
  perfectly round and sharp.
- New `strokeWidth`, `grid` and `dots` inputs. All animations honour
  `prefers-reduced-motion`.

## [0.12.0] - 2026-06-24

### Added

- **`strct-hero`** — a page-level status summary banner: a tone-colored surface with
  a leading icon chip, a heading, a description and optional right-aligned metadata
  (`[strctHeroMeta]`) / actions (`[strctHeroActions]`). `role="status"` (or `alert`
  when `status="critical"`), with the heading as the accessible name.
- **`strct-flow`** — an animated relationship between two (or N) endpoints: packets
  travel along the connector when `live`, with `direction` (`forward` / `reverse` /
  `both`) and horizontal / vertical orientation. Degrades to a static gradient +
  arrow when idle or under `prefers-reduced-motion`; `role="img"` with a summary
  label.
- **`strct-description-list` + `strct-desc`** — a compact `label → value` definition
  list, driven by an `items` input or projected `<strct-desc>` rows (so a value can
  host a badge or icon). Stacked rows plus an `inline` stat-strip variant.
- **`strct-segmented`** — a single-select segmented control with managed selected
  state, `ControlValueAccessor`-compatible. `role="radiogroup"` with roving tabindex
  and arrow-key navigation; `sm` / `md` sizes and a `block` width.
- **`strct-cell-status`** — a small "checking → ok / warning / error (reason)"
  affordance (spinner / icon + message, `aria-live`) for datagrid cells.
- Shared **`StrctStatus`** and **`StrctThresholds`** types in the public API.

  Component count: 63.

### Changed

- **`strct-progress` / `strct-gauge`** gained an optional `thresholds` input
  (`{ warning?, critical? }`). When set, the meter derives its own status from the
  value (≥ critical → critical, ≥ warning → warning, else the healthy base), so
  callers stop computing status for every disk / memory meter. Back-compatible: an
  explicit `status` still wins when no thresholds are given.
- **`strct-field`** gained a `validationState` input
  (`{ status: 'idle' | 'checking' | 'ok' | 'warning' | 'error'; message? }`),
  rendered as a trailing spinner / check / warning adornment plus the message in the
  hint / error slot (`aria-live`). An explicit `error` still takes precedence.

## [0.11.0] - 2026-06-12

### Added

- **`strct-section-menu`** — a two-level navigation menu (categories → items; not a
  tree). Categories are `collapsible` with chevrons (default) or render as static
  uppercase section labels; category / item icons can be hidden with `showIcons`;
  the active item gets a soft accent tint. Two-way `activeId`, `select` output.
  Standalone, token-themed. Component count: 59.

## [0.10.1] - 2026-06-09

### Changed

- **Reworked the modal size scale.** The old `sm` (380px) sat too close to `md`, so
  the two are merged: `sm` is now **480px** and the rest shift up one step —
  **md 640 · lg 860** — with a new, larger **xl 1080**. The default stays `sm`
  (480px = the previous default width), so untouched modals look the same; explicit
  `size="md" | "lg" | "xl"` now render one step wider.

## [0.10.0] - 2026-06-09

### Changed — behavior

- **Modals no longer close on a backdrop click or the Escape key by default.** A
  modal now closes only through its X button or an explicit action button, so a
  stray click outside (or an accidental Escape) can't discard in-progress work.
  The `dismissible` input (default now `false`) opts a modal back into backdrop /
  Escape dismissal for lightweight, transient dialogs.

  **Migration:** if you relied on click-outside / Escape to close a modal, add the
  `dismissible` attribute to that `<strct-modal>`.

## [0.9.2] - 2026-06-08

### Changed

- **Modal sizes are now a fixed 4-step scale.** `size` accepts `'sm' | 'md' | 'lg' | 'xl'`
  with set widths — **sm 380 · md 480 · lg 640 · xl 860 px** — so dialogs stay
  consistent (no arbitrary widths). Adds `xl` and rounds the existing presets
  (was sm 360 / md 460 / lg 720). Backward compatible; `sm`/`md`/`lg` still valid.

## [0.9.1] - 2026-06-08

### Changed

- **Tree rows are more compact.** Reduced tree-node row vertical padding (7px → 4px)
  and gap (7px → 6px), bringing row height from ~34px to ~28px for a denser
  navigation list. Legibility and click target preserved. Visual only; no API change.

## [0.9.0] - 2026-06-08

### Added — new components (development round, phase 1 of 5)

- **`strct-metric-tile`** — a dense KPI tile for dashboards: a label, a large value
  (+ unit), an optional change indicator (`delta` — its sign drives the arrow and
  colour; `invertDelta` for metrics where up is bad) and an inline sparkline.
- **`strct-empty-state`** — a centered zero / permission / error state with preset
  `variant`s (`empty` / `denied` / `error` / `notfound`), an icon, a title, an
  optional description and a projected call-to-action slot.

Component count: 58. Both are standalone, token-themed and backward compatible.

## [0.8.1] - 2026-06-08

### Changed

- **Accordion is now a unified stack.** Panels were previously detached cards
  separated by gaps; they now form one cohesive surface — a single rounded border
  with hairline dividers between consecutive panels and no gaps. Independent
  expand/collapse behaviour is unchanged. Visual only; no API change.

## [0.8.0] - 2026-06-08

### Added — Visual comfort & accessibility (eye-health round II)

Continuing the eye-strain work from 0.7.2, this round respects the user's
environment and their operating-system accessibility settings. Why each change:

- **OS-aware theming.** `StrctThemeService` now follows the operating system's
  `prefers-color-scheme` when the user has not made an explicit choice, and keeps
  following it live. An explicit selection still wins and is persisted. Reason: a
  user working at night or in a dim room should not be forced onto a bright screen
  on first load (high luminance + melanopic / blue-light load suppresses melatonin
  and shifts circadian phase). The showcase resolves the same preference before
  paint to avoid a flash.
- **High-contrast support (`prefers-contrast: more`).** When the OS asks for more
  contrast (low-vision users, bright ambient light), borders and secondary /
  tertiary text are strengthened and the focus ring becomes a solid 3px accent
  outline. It is active **only** when the OS requests it — the default look is
  unchanged.

### Changed

- **Type-size floor raised to 12px.** Every piece of readable text that previously
  sat at 11px (hints, captions, labels and metadata across components) is now
  ≥ 12px, and the default body line-height is 1.5. Reason: 11px sustained reading
  is below the comfortable acuity threshold for all-day console work; together
  with the 0.7.2 contrast fix this removes the remaining small-text strain. No
  layout regressions.

Backward compatible — no API or token-name changes. (`prefers-reduced-motion`
continues to be honoured by the base stylesheet.)

## [0.7.2] - 2026-06-08

### Changed — Visual comfort & eye health

These token tweaks come from a vision-science / WCAG review of the theme, aimed at
**reducing eye strain during long, all-day operations-console sessions**. Why each
change was made:

- **Tertiary text (`--t3`) now meets WCAG AA (≥ 4.5:1) in all six schemes.** It
  previously measured only ~2.4:1 (dark) and ~3.0:1 (light) — below the AA
  threshold — yet it is used for hints, captions, placeholders and metadata. Text
  that faint forces the eye into sustained accommodation to decode it, and on dark
  backgrounds off-axis halation lowers the effective contrast even further. `--t3`
  now measures **4.65–4.77:1** everywhere.
- **Secondary text (`--t2`) raised in the ember & sage palettes (to ~6:1).** Two
  reasons: (1) raising `--t3` would otherwise have inverted the text hierarchy, so
  `--t2` had to stay above it (the intended order is `--t1` > `--t2` > `--t3`); and
  (2) `--t2` itself was already slightly below AA (~4.2–4.4:1) in the ember/sage
  light schemes.
- **Light arctic surface (`--bg-1`) softened from pure `#ffffff` to `#fbfcfd`.**
  A pure-white surface produces discomfort glare (high luminance + high melanopic /
  blue-light load) in dim datacenter rooms and creates a harsh near-black-on-white
  contrast that triggers halation. A ~5% off-white reduces both while staying well
  within AA.

Values only — **no API or token-name changes, fully backward compatible.** The
`--t1` > `--t2` > `--t3` legibility hierarchy is preserved across every palette and
mode. (`prefers-reduced-motion` was already honoured in the base stylesheet.)

## [0.7.1] - 2026-06-08

### Changed

- **Trash icon** — redesigned the `trash` glyph as a clearer waste-bin (lid bar + handle + tapered rounded body + three vertical ridges) so it reads unmistakably as delete at small sizes.

## [0.7.0] - 2026-06-08

### Added

- **`strct-rail`** — collapsible, data-driven primary navigation rail for an application shell. Items are icon + label + optional status badge (`StrctRailItem`); collapsing shrinks it to an icon-only rail where badges become dots and labels become tooltips. Two-way `activeId` / `collapsed`, `select` output.
- **`strct-drawer`** — edge-anchored slide-out overlay panel (`side` = start/end/top/bottom, `size` = sm/md/lg) for inspector / edit flows without losing the underlying list's scroll or selection. Two-way `open`, backdrop + Escape dismiss, `strctDrawerFooter` slot.

### Notes

- These were identified as the highest-value gaps for infrastructure consoles (alongside the existing shell, vertical-nav and stack/property views). Component count: 56.

## [0.6.0] - 2026-06-08

### Added

- **Datagrid row actions** — set `[rowActions]="(row) => StrctMenuItem[]"` to give every row a trailing actions column with a vertical-dots (kebab) button that opens that row's data-driven, body-portaled menu. A new `(rowAction)` output emits `{ row, item }` on selection.
- **`StrctMenuService`** — imperatively open the data-driven menu panel at viewport coordinates; shared by the `[strctContextMenu]` directive and the datagrid kebab.

### Changed

- The `[strctContextMenu]` directive now delegates to `StrctMenuService` (no behavioral change).

## [0.5.31] - 2026-06-07

### Changed

- **Switch icon** — redesigned the `switch` glyph as a network switch front-panel view (chassis + two status LEDs + a row of RJ45 ports) instead of the previous box-with-legs shape that read as an insect.

## [0.5.27] - 2026-06-06

### Changed

- **Maintenance badge icon** — refined the badge SVG to closer match the classic hand-holding-wrench silhouette (open wrench head + fingers gripping the handle).

## [0.5.26] - 2026-06-06

### Changed

- **Maintenance badge icon** — refined the badge SVG to read as a hand holding a wrench for a more universal "under maintenance" meaning.
- **Maintenance badge size** — slightly enlarged so the hand+wrench detail is readable at small icon sizes.

## [0.5.25] - 2026-06-06

### Changed

- **Maintenance badge icon** — replaced the single-wrench SVG with a crossed wrench + screwdriver glyph to match classic maintenance/tooling iconography.
- **Icon badges** — all status badges (success, critical, off, info, warning, maintenance) are now slightly larger and positioned a bit further outside the glyph for better visibility.
- **Showcase footer version** — footer version is now bound to `App.version` so it stays in sync with releases.

## [0.5.24] - 2026-06-06

### Added

- **Icon maintenance badge** — new `badge="maintenance"` overlay renders a small wrench icon on a yellow badge, perfect for host/cluster/vm maintenance states.
- **Showcase icons page** — added `Maintenance` to the interactive state buttons and updated static state examples to use the new maintenance badge.

## [0.5.23] - 2026-06-06

### Changed

- **Icon warning badge** — enlarged the warning triangle badge (up to 14px) and added a black exclamation mark inside it so degraded states are much more readable at a glance.

## [0.5.22] - 2026-06-06

### Added

- **Showcase icons page** — new "Interactive object states" demo where you can click state buttons (Running / Maint / Critical / Stopped) to update the badge on Cluster, Host and VM icons in real time.
- **Object states gallery** — expanded the static state grid to cover every state for Cluster, Host and VM.

## [0.5.21] - 2026-06-06

### Changed

- **Icon badges** — the `warning` badge overlay is now a yellow triangle instead of a solid circle, making degraded/warning states more recognizable at a glance.
- **Showcase icons page** — added a "Cluster · degraded" state example so the new warning triangle badge is demonstrated on the cluster icon.

## [0.5.20] - 2026-06-06

### Changed

- **Icon set** — redesigned the `cluster` glyph as a group of three vertical server/rack units (center unit prominent, side units behind) with small indicator dots, inspired by classic datacenter cluster iconography.

## [0.5.19] - 2026-06-06

### Changed

- **Icon set** — redesigned the `cluster` glyph as a clearer 2×2 grid of connected nodes so it reads as a cluster/group at small sizes.

## [0.5.18] - 2026-06-06

### Changed

- **Showcase icons page** — vendor marks in the Vendors demo are now rendered as uppercase text labels (HPE, DELL, CISCO, VMWARE, KAYTUS) instead of abstract SVG glyphs.
- **Showcase data page** — Table and Datagrid demos now display cluster rows (`Cluster / Type / Hosts / Status`) instead of generic service rows, matching the datacenter theme.

## [0.5.11] - 2026-06-06

### Changed

- **Datagrid column chooser** — moved back to the left side of the footer, keeping the `strct-button` neutral small style.

### Fixed

- **Showcase app** — restored the component library documentation structure (landing page, component browser, sidebar categories) that was accidentally replaced by an appliance management app.

## [0.5.9] - 2026-06-06

### Changed

- **Datagrid column chooser placement** — the column visibility toggle has moved from the left side of the footer to the far right, next to pagination.
- **Datagrid column chooser button style** — the settings button now uses the standard `strct-button` component with `size="sm"` and `variant="neutral"` instead of a custom styled icon button.
- **Datagrid dropdown alignment** — the column chooser dropdown menu is now right-aligned so it no longer overflows the grid boundary.

### Added

- **Datagrid docs** — added missing API entries for `columnChooser`, `resizable` and `loading` inputs in the showcase registry.
- **Datagrid test** — added a unit test covering column chooser open/close and column visibility toggling.

## [0.5.0] - 2026-06-05

Major framework-quality release. Consolidates semantics, expands the icon set, introduces a scalable token system, loading states, responsive behaviours and accessibility improvements.

### Added

- **Expanded icon set** — 17 foundational action icons (`plus`, `minus`, `pencil`, `trash`, `refresh`, `filter`, `settings`, `user`, `logout`, `undo`, `redo`, `arrowUp`, `arrowDown`, `arrowLeft`, `arrowRight`, `externalLink`) plus 14 modern infrastructure icons (`pod`, `deployment`, `service`, `node`, `ingress`, `cloud`, `container`, `firewall`, `shield`, `certificate`, `key`, `metrics`, `logs`, `trace`).
- **Composite off icons** — `eyeOff` and `bellOff` now reuse their base glyph plus a slash overlay, eliminating duplicated SVG paths.
- **Design token expansion** — new `--space-*`, `--radius-*`, `--shadow-*`, `--text-*`, `--leading-*` and `--disabled-opacity` tokens across all six palettes/modes.
- **Loading states** — `StrctDatagrid`, `StrctTable` and `StrctCombobox` now accept a `[loading]` input and render skeleton placeholders.
- **Responsive breakpoint system** — new `--bp-sm/md/lg/xl` tokens plus mobile drawer for `StrctShell`, horizontal scroll for `StrctDatagrid`, scrollable tabs, responsive modal sizing and viewport-safe dropdowns.
- ** prefers-reduced-motion support** — global CSS reset disables animations and transitions when the user prefers reduced motion.
- **Icon accessibility** — `<strct-icon>` now accepts an `ariaLabel` input and exposes `role="img"` / `aria-hidden` accordingly.
- **Toast assertive announcements** — `critical` toasts now use `aria-live="assertive"` by default; other types remain `polite`.
- **CI pipeline** — GitHub Actions workflow runs lint, test and build on every push/PR.
- **Pre-commit hooks** — Husky + lint-staged run ESLint --fix and Prettier on staged files.
- **Bundle analysis** — `npm run bundle:analyze` generates a production build with source-map-explorer output.

### Changed

- **Unified semantic naming** — `danger` → `critical`, `ok` → `success`, `warn` → `warning`, `crt` → `critical` throughout types, CSS tokens, component APIs and documentation.
- `StrctModal.dismissable` renamed to `dismissible`.
- `ellipsis` icon removed (duplicate of `dots`).
- Production component-style budgets raised to 8 kB warning / 12 kB error.

### Added (tooling)

- ESLint with `@angular-eslint`, including template accessibility rules.
- 127 unit tests across 56 spec files (up from 9 spec files / 17 tests).
- JSDoc/TSDoc comments on all public APIs.

## [0.4.0] - 2026-06-04

Third feedback round. All additions are **backward-compatible**.

### Added

- **Per-node tree context menu** — `<strct-tree [nodeMenu]="fn">` takes a resolver
  `(node) => StrctMenuItem[]` and wires a `[strctContextMenu]` trigger on every node
  row; a new `(nodeMenuSelect)` output emits `{ node, item }`. Nodes whose resolver
  returns an empty array open no menu.

### Changed

- **Combobox** no longer caps its width at 280px (fills its container) and drops the
  dead absolute-position menu CSS that `StrctOverlay` already overrode.

### Fixed

- `StrctMenuItem.label` is now optional — a `divider` entry no longer needs a
  meaningless placeholder label.

## [0.3.0] - 2026-06-04

Second feedback round (SHOULD-FIX) — all additions are **backward-compatible**.

### Added

- **`strct-field`** — a form-field wrapper with label, required marker, hint and error
  message that auto-wires `aria-describedby` and `aria-invalid` on the projected control.
- **Self-hosted fonts** — DM Sans and JetBrains Mono (OFL) now ship as `woff2` under
  `styles/fonts/` and are referenced by `@font-face` in the theme, so the library renders
  in its intended type with no external request.
- **Icons** — added `folder`, `template`, `tag`, `resourcePool` and `portGroup` glyphs.

### Changed

- **Modal** now locks body scroll while open (reference-counted for nested modals) and
  restores it on close / destroy.
- **Overlay** flips horizontally (`left` / `right` placements) when it would overflow the
  viewport edge, instead of only clamping.
- **Submenu** flips to the left near the right edge and can be opened via click / tap and
  the keyboard (Enter / Space / →, closed with ← / Esc), not hover only.

## [0.2.0] - 2026-06-04

Feedback-driven release — all additions are **backward-compatible**.

### Added

- **Datagrid / Table cell templates** — a `*strctCell="key"` template per column for
  custom cell content (status pills, links, action buttons). Context exposes
  `let-row`, `let-value="value"` and `let-column="column"`.
- **Datagrid `rowId`** — a stable row identity (property key or function) so selection,
  expansion and the active detail row survive live data re-fetches that replace the row
  objects. `selectionChange` now emits fresh row objects resolved by id.
- **Data-driven tree** — `<strct-tree [nodes]>` self-recurses over a `StrctTreeNodeData[]`
  of any depth, with a new `(nodeActivated)` output and a per-node `badge` input for object
  state on the node.
- **Data-driven context menu** — a new `[strctContextMenu]="items"` directive that portals
  into `<body>` (no overflow / transform clipping), positions by its real measured size,
  supports full keyboard navigation (↑/↓/→/←/Enter/Esc with roving tabindex) and nested
  submenus, and runs each item's `action`.
- **Wizard step validation** — a per-step `[canAdvance]` gate for Next / Finish, plus wizard
  `[submitting]`, `[cancelable]`, `[finishLabel]` inputs and `(cancelled)`, `(stepChange)`
  outputs.

## [0.1.1] - 2026-06-04

### Added

- Published documentation & demo site on GitHub Pages: <https://akcelik.github.io/uistruct/>.
- Link to the live documentation site in the package README.

_No component API changes in this release._

## [0.1.0] - 2026-06-04

### Added

- Initial public release of `@akcelik/strct`.
- **53 standalone, signal-based Angular components** across eight categories — Controls,
  Forms, Surfaces, Navigation, Data, Charts, Feedback and Patterns.
- **Tokenised theme system**: three palettes (Arctic, Ember, Sage) × light/dark, driven
  entirely by CSS custom properties bound to `[data-palette][data-theme]` on the document root.
- **Datacenter-flavoured stroke icon set** with object-state badges (running / stopped /
  maintenance / off) layered via the icon `badge` input, plus generic vendor marks.
- **ControlValueAccessor** support on every form control (input, checkbox, toggle, radio,
  slider, combobox, datepicker, password, file, color picker, cascade select, rating, chips,
  OTP, knob, input mask).
- Dependency-free SVG charts (sparkline, line / area / bar, donut, gauge).
- Overlay-safe dropdowns, tooltips and menus; accessible modal with focus trap.
- Zoneless, `OnPush` change detection throughout. MIT licensed.

[0.4.0]: https://github.com/akcelik/uistruct/releases/tag/v0.4.0
[0.3.0]: https://github.com/akcelik/uistruct/releases/tag/v0.3.0
[0.2.0]: https://github.com/akcelik/uistruct/releases/tag/v0.2.0
[0.1.1]: https://github.com/akcelik/uistruct/releases/tag/v0.1.1
[0.1.0]: https://github.com/akcelik/uistruct/releases/tag/v0.1.0
