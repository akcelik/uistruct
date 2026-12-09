# Server-side rendering

Status of UIStruct under Angular's server renderer, from rendering **every
exported component** in plain Node — no `window`, no global `document`,
Angular's own server DOM. Measured by `scripts/ssr.mjs`, which runs in CI
against the published bundle. First audit: **2026-12-09** (8.2.0).

## Summary

- **All 132 components render and tear down on a server.** Each one is
  created, rendered and destroyed; a cleanup path that reaches for a browser
  global throws during the destroy, which is where three of the four global
  failures below were found.
- **Before 8.2.0, 39 of 132 threw.** Nothing had ever rendered the library on
  a server, so this was not a regression — it had never worked.

## What 8.2.0 fixed

| Count | Failure                                | Cause                                          |
| ----- | -------------------------------------- | ---------------------------------------------- |
| 34    | `NotYetImplemented`                    | `strct-icon` set `[innerHTML]` on an `<svg>`   |
| 2     | `document is not defined`              | `document.addEventListener` in drag teardown   |
| 1     | `window is not defined`                | `window.removeEventListener` in `strct-knob`   |
| 1     | `requestAnimationFrame is not defined` | tail-follow effect in `strct-log-viewer`       |
| 1     | its parent threw                       | `strct-cascade-column`, taken down by the icon |

### The icon was the whole story

Angular builds `<svg>` with `createElementNS`, and its server DOM implements
`innerHTML` in the HTML namespace but **not** in the SVG one. So one line —
`<svg [innerHTML]="svg()">` — took down every component that draws an icon,
which is most of them. (The neighbouring `.strct-icon__raw` span always
worked, because a `<span>` is in the HTML namespace.)

8.2.0 draws the glyph as real elements instead:

```html
<svg …>
  @for (s of shapes(); track $index) { @switch (s.tag) { @case ('path') {
  <path [attr.d]="s.attrs['d']" … />
  } … } }
</svg>
```

This is possible because the built-in glyph vocabulary is closed — measured
across all 200: `path` (295), `circle` (123), `rect` (84), `ellipse` (2),
`line` (1), with no `<g>`, no text node and no nesting. The DOM is unchanged
(`svg > path`, as before), which 126 visual baselines confirm at 0.000% drift.

A glyph the component does **not** model — one an app registered with
`registerStrctIcon()`, which may hold a `<g>`, a gradient or text — still goes
through `[innerHTML]` and renders in a browser exactly as it did. The parser
returns `null` for anything outside the modelled tags and attributes rather
than dropping a part of the glyph silently: that is how `vm`'s dashed frame
would otherwise have been lost, and a spec now holds every glyph to the shape
count it declares.

## Using it

The library needs no provider and no configuration for server rendering, and
it does not depend on `@angular/platform-server` — that is a devDependency
here, for the gate. An app renders strct components the way it renders its
own.

## Limits

- **Four components are created under the parent they inject from**
  (`strct-header` and `strct-vertical-nav` under `strct-shell`,
  `strct-cascade-column` under `strct-cascade-select`, `strct-radio` under
  `strct-radio-group`), because that is the only place they exist. They are
  rendered, not excused.
- **An app's own unmodelled glyph is the one icon shape a server cannot
  draw.** It renders empty there and fills in on hydration.
- **The gate renders; it does not interact.** A pointer drag, a resize
  observer or a keyboard handler is browser-only by nature. What it holds is
  that creating, rendering and destroying a component never reaches for
  something a server does not have.
