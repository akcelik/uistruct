# Migrating to 8.0

8.0 removes one input default and one CSS flag. **No input, output, exported
name or class name is renamed or deleted**, and every template that compiled
against 7.31.0 compiles against 8.0.0 unchanged.

What changed is what colour means. In 7.x each palette picked its own accent,
and two of the three picked a colour that was already spoken for:

| scheme         | `--acc` | nearest status      | ΔE (OKLab) | hue  |
| -------------- | ------- | ------------------- | ---------- | ---- |
| `sage-dark`    | #7aab90 | `--success` #82aa82 | **0.019**  | 15°  |
| `sage-light`   | #3f7355 | `--success` #467a48 | **0.034**  | 12°  |
| `ember-light`  | #7d5e3f | `--warning` #7d6e2c | **0.057**  | 31°  |
| `ember-dark`   | #c49a6c | `--warning` #c4b060 | **0.065**  | 27°  |
| `arctic-dark`  | #7b9ec8 | `--success` #7da87e | 0.121      | 108° |
| `arctic-light` | #4a6b8f | `--success` #4c7a4f | 0.123      | 106° |

ΔE 0.019 is about one just-noticeable difference: on a sage screen the primary
button, the "98% OK" badge and an unconfigured memory gauge were the same
green. A reading nobody had judged was drawn in the colour that means the
verdict is good.

So green, amber and red now belong to the status roles and to nothing else,
and `--acc` is monochrome: each palette's own hue at a chroma too low to read
as a colour, at the far end of the lightness range. The warmth of `ember` and
`sage` lives where it always really lived — in the surfaces, the borders, the
text tint — plus the accent's own tint.

`scripts/colour-roles.mjs` holds the line at ΔE 0.12 in all six schemes, which
is the separation `arctic` already had and the only one of the three that was
never misread.

## What moved

### The accent

| scheme         | 7.31.0  | 8.0.0       |
| -------------- | ------- | ----------- |
| `arctic-dark`  | #7b9ec8 | **#ccd2d9** |
| `arctic-light` | #4a6b8f | **#31363b** |
| `ember-dark`   | #c49a6c | **#d6d0c9** |
| `ember-light`  | #7d5e3f | **#3a342f** |
| `sage-dark`    | #7aab90 | **#cbd3ce** |
| `sage-light`   | #3f7355 | **#313733** |

Every translucent accent tint (`--acc-m`, `--acc-s`, `--acc50`, `--acc30`,
`--acc18`) still derives from `--acc`, so nothing else had to move. The accent
also got brighter against its surfaces: 4.66–6.47:1 before, 10.25–10.85:1 now.

### `--acc-h`, a new token

`--hdr` is dark in both themes, and the light accent sat on it at 2.67–2.85:1
— under the 3:1 WCAG 1.4.11 asks of a graphical object. The accent line under
`strct-header` now falls back to `--acc-h`, the palette's accent at the
lightness the header needs: 10.05–12.20:1 in all six schemes.

If you set `--strct-header-accent` yourself, nothing changes.

### Links are underlined

Measured on 7.31.0, the accent stood at 1.72–2.24:1 against the body text
beside it in five of the six schemes, with `text-decoration: none` — under the
3:1 WCAG 1.4.1 asks of a link told apart by colour alone. With a monochrome
accent it would be 1.01–1.24:1.

```css
a {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
}
```

Hover thickens the line rather than adding it. To opt a link out — a nav item,
a card that is a link — set `text-decoration: none` on it as you would have
before.

### `strct-gauge` states no verdict unless asked

`status` defaulted to `'accent'`, so an unconfigured meter borrowed the
palette's colour. It now defaults to `null`:

| gauge                             | 7.31.0    | 8.0.0         |
| --------------------------------- | --------- | ------------- |
| no `status`, no `thresholds`      | `accent`  | **`neutral`** |
| no `status`, under its thresholds | `success` | `success`     |
| `status="accent"`                 | `accent`  | `accent`      |
| `status="neutral"`, under them    | `success` | **`neutral`** |
| any `status`, over a threshold    | threshold | threshold     |

Thresholds are what turn a reading into a verdict, so an unstated gauge still
goes green under them. The one behaviour that changed beyond the default: an
**explicit** status is no longer overridden by the thresholds' healthy branch.
A meter asked to be neutral stays neutral.

To keep a gauge exactly as it looked, give it the status it was getting:

```html
<!-- 7.31.0 -->
<strct-gauge [value]="54" label="Memory" />
<!-- 8.0.0, same pixels -->
<strct-gauge [value]="54" status="accent" label="Memory" />
```

Though in most cases the reading has no verdict and the new default is the one
you want.

### A donut's first default slice

The default slice palette ran `--acc`, `--success`, `--warning`, `--critical`,
so a ring drew its largest slice in the interaction colour and the rest in
verdicts. The first slot is `--chart-neutral` now — not `--chart-1` either,
which is amber in `ember` and would read as a warning.

A segment that names its own `color` is untouched.

### `strct-progress`, the neutral fill

`--neutral` drew `var(--t3)`, a text colour that happened to be grey. It draws
`var(--chart-neutral)` now, so "neutral" means one thing in a bar, a gauge and
a stacked column. The default fill is still `--acc` — a progress bar is how far
along a task is, not a reading of a resource.

## The 6.x flag is gone

`data-visual="6"` is removed, as 7.0 said it would be. If a screen still needs
6.5.0's type, radius and surfaces, pin `@akcelik/strct@7` until it does not.

## Keeping the 7.x accents

Nothing stops you. `--acc` is a plain custom property and the library already
documents overriding it per subtree:

```css
[data-palette='sage'][data-theme='dark'] {
  --acc: #7aab90;
}
[data-palette='sage'][data-theme='light'] {
  --acc: #3f7355;
}
```

Do check what you are choosing: `scripts/colour-roles.mjs` will tell you how
close your accent sits to a verdict in each scheme, and the numbers at the top
of this page are what that measurement said about the old ones.
