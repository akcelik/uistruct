# FR-97-01 … FR-97-07: what 8.10.0's contrast pass left open, measured from its own tokens

**Filed by:** HyperStruct, 2026-12-23, on strct **8.10.0**.
**Reach:** every consumer. Two items (97-01, 97-02) are faults of the library's own themes; two (97-04, 97-05) appear
only when an app sets its own accent under `[data-accent]`, which the library documents and HyperStruct does for three
products; one (97-07) is about how a release that moves token values tells its consumers.
**How this was measured:** every figure below is computed from `styles/_tokens.scss` and `styles/_forms.scss` as
shipped in the 8.10.0 package, for all six schemes: WCAG 2.x relative luminance and contrast ratio, translucent inks
composited over the surface named, colour difference as ΔE (CIE76, the measure `scripts/colour-roles.mjs` cites) and
deuteranopia by the Machado 2009 matrix at severity 1. Nothing here was read off a screen: the adopting app had not
yet been looked at in a browser on 8.10.0 when this was filed, so this report makes no claim about how anything looks.
The script is short and can be sent; the library's own gates are the better home for these checks.
**App workaround:** 97-04 and 97-05 can be worked around by moving the app's colours (HyperStruct already darkened one
tone for 97-07). 97-01, 97-02, 97-03 and 97-06 cannot be fixed from outside without overriding library tokens.

---

### The bases the asks rest on

These are the rules each ask appeals to. All but the last two are rules 8.10.0 itself states or enforces; the proposal
is that they hold everywhere, including the places listed below where they do not yet.

| #   | Rule                                                                                                                                 | Where it comes from                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| B1  | Text is at least 4.5:1 on every surface it is read on                                                                                | WCAG 2.2 SC 1.4.3 (AA)                                                                                                    |
| B2  | The boundary and the state of a control, and any graphical object needed to understand it, are at least 3:1 against adjacent colours | WCAG 2.2 SC 1.4.11 (AA); the basis of 8.10.0's `--b-control`                                                              |
| B3  | Colour is not the only means of telling a state                                                                                      | WCAG 2.2 SC 1.4.1 (A)                                                                                                     |
| B4  | A focused control differs from its resting self by at least 1.5:1 in the edge, or by something other than the edge                   | 8.10.0's own gate (`control-boundary.mjs`: "fails if the only sign of focus is an edge under 1.5:1 from the resting one") |
| B5  | Each text tier has at least 1.3 times the contrast of the next                                                                       | 8.10.0's own gate (`colour-roles.mjs`)                                                                                    |
| B6  | An accent stays clear of the status colours, so a button and a verdict are never the same colour                                     | The comment above `[data-accent]` in `_tokens.scss`, held for the palette accents by `colour-roles.mjs`                   |
| B7  | A preference that asks for more contrast never yields less of it, nor a different order                                              | The intent of `prefers-contrast: more` (Media Queries Level 5); follows from B5                                           |
| B8  | A token's resolved value is part of the contract: a consumer told to measure against it must be told when it moves                   | The same comment: "The colour is the app's to pick, so its contrast is the app's to check: >= 4.5:1 on --bg-0/1/2"        |

---

### FR-97-01 — `prefers-contrast: more` inverts the text tiers in four schemes (B5, B7)

The `prefers-contrast: more` block replaces `--t2` and `--t3` with untinted black or white at 0.82 / 0.70 (light) and
0.78 / 0.62 (dark) for every palette, but leaves `--t1` as the palette's tinted ink. In ember and sage the tinted
`--t1` is weaker than the untinted replacement for `--t2`. On `--bg-1`:

| Scheme       | `--t1` | `--t2` (more) | `--t3` (more) |  t1 : t2 | default t1 : t2 |
| ------------ | -----: | ------------: | ------------: | -------: | --------------: |
| arctic dark  |  13.40 |         10.36 |          7.04 |     1.29 |            1.64 |
| arctic light |  17.49 |         13.60 |          8.52 |     1.29 |            1.89 |
| ember dark   |  11.71 |         10.50 |          7.11 |     1.11 |            1.54 |
| ember light  |  11.07 |     **13.52** |          8.49 | **0.82** |            1.37 |
| sage dark    |  11.07 |         10.40 |          7.06 |     1.06 |            1.44 |
| sage light   |  10.86 |     **13.56** |          8.50 | **0.80** |            1.36 |

In the two light schemes secondary text is stronger than primary text for the person who asked for more contrast; in
the two dark ones the tiers are 6 to 11% apart; even arctic falls just under the 1.3 the gate holds by default.
"Three text tiers that are three" is true at rest and false under this preference.

**Ask:** under `prefers-contrast: more`, raise `--t1` as well (per scheme, to that scheme's ink at full or near-full
alpha) and keep the palette's ink for `--t2` / `--t3` instead of pure black and white, so that B5 holds in all six
schemes; and run `colour-roles.mjs`'s tier check under the preference too.

### FR-97-02 — an invalid field is told from a resting one by hue alone (B2, B3, B4)

Before 8.10.0 a field at rest had no border, so `aria-invalid` showed as a border appearing. Now the resting field has
an edge and the invalid one only changes its colour to `--critical`. Contrast between the two edges, over the field's
fill (`--bg-3`):

|       | arctic | ember | sage |
| ----- | -----: | ----: | ---: |
| dark  |   1.20 |  1.28 | 1.16 |
| light |   1.74 |  1.94 | 2.06 |

In the dark schemes the invalid edge and the resting edge have the same lightness; only red against grey separates
them, which is exactly the axis the release set out to stop relying on for the verdicts. The focused invalid field
adds a halo in `--critical-bg` (12% alpha), which does not help a field that is not focused. By the library's own
focus rule (B4) a 1.2:1 change of edge is not a sign.

**Ask:** give the invalid state a second, non-colour sign that the skin itself draws: a 2px edge (the box is
border-box, so nothing moves if the padding gives the pixel back), or an inset rail on the leading side in the manner
of the new tone rail. Hold it in `control-boundary.mjs` beside the focus check: invalid differs from rest by ≥ 1.5:1
in the edge or by a change of shape.

### FR-97-03 — success and warning are under 4.5:1 as text on two light surfaces; critical on two dark ones (B1)

The release notes say no status colour lost contrast "on a surface it is read on". Measured as text:

| Scheme       | colour   | `--bg-0` | `--bg-1` | `--bg-2` | `--bg-3` | own `-bg` tint over `--bg-1` |
| ------------ | -------- | -------: | -------: | -------: | -------: | ---------------------------: |
| arctic light | success  | **4.38** |     5.52 |     4.92 | **4.45** |                         4.67 |
| arctic light | warning  | **4.36** |     5.50 |     4.90 | **4.44** |                         4.68 |
| ember light  | success  | **4.35** |     5.47 |     4.90 | **4.40** |                         4.63 |
| ember light  | warning  | **4.44** |     5.59 |     5.00 | **4.49** |                         4.75 |
| sage light   | success  | **4.42** |     5.57 |     5.00 |     4.50 |                         4.69 |
| arctic dark  | critical |     5.85 |     4.80 |     5.31 | **4.36** |                     **4.10** |
| ember dark   | critical |     6.22 |     5.10 |     5.64 |     4.62 |                     **4.32** |
| sage dark    | critical |     5.78 |     4.73 |     5.23 | **4.25** |                     **4.06** |

`--bg-0` is the page ground (a status word in a page header or a toolbar sits on it), `--bg-3` is the field's fill and
a hovered row, and a status colour on its own tint is every toned badge and alert body. The dark critical on its own
tint is the commonest of these and the weakest.

**Ask:** either the three colours clear 4.5:1 on `--bg-0` to `--bg-3` and on their own tint in every scheme, or the
library says in the token's comment which surfaces a status colour may be used as text on, and `colour-roles.mjs`
holds that list. HyperStruct needs at least `--bg-0`, `--bg-1`, `--bg-2` and the tint.

### FR-97-04 — under an app's accent, focus is under 1.5:1 from the resting edge in every light scheme (B4)

`.strct-control:focus` sets the edge to `--acc`. With the palette's own accent that is 2.59 to 2.73:1 from the resting
edge. With an accent set through `[data-accent]` it is whatever the app's colour happens to be, and a colour that
meets the documented 4.5:1 on the surfaces is, in a light theme, close in lightness to the new 0.5 to 0.64 alpha edge:

| Accent                                      | arctic light | ember light | sage light | dark schemes |
| ------------------------------------------- | -----------: | ----------: | ---------: | -----------: |
| the library's documented example, `#2f8f7a` |     **1.20** |    **1.15** |   **1.13** |    1.70–1.76 |
| HyperStruct Backup `#266f62`                |     **1.26** |    **1.31** |   **1.33** |    1.62–1.68 |
| HyperStruct Site Recovery `#6a4fa3`         |     **1.37** |    **1.42** |   **1.44** |    1.58–1.64 |
| HyperStruct Migrate `#9a3772`               |     **1.41** |    **1.46** |   **1.49** |    1.67–1.73 |

The remaining sign of focus is the 3px halo in `--acc18`, 18% of the same colour. The gate that holds B4 runs on the
docs site, where no page sets `[data-accent]`, so it cannot see this. Before 8.10.0 the question did not arise: there
was no resting edge to be confused with.

**Ask:** make the focus sign independent of the accent's lightness — a 2px edge on focus, or the halo at `--acc50` as
the eight boxes had it before but outside the edge — and add one `[data-accent]` page to the docs site so
`control-boundary.mjs` focuses a control under a foreign accent. Failing that, add "≥ 1.5:1 from `--b-control` over
`--bg-3`" to the list of what the app must check for its accent, in the `_tokens.scss` comment.

### FR-97-05 — the new success is the hue of the documented product accent (B6)

To separate the verdicts for red-green colour blindness the green moved to teal. Teal is also the hue the library's
own `[data-accent]` example uses, and the hue of HyperStruct's Backup product, chosen against the old green.
ΔE (CIE76) between `--success` and the accent, and the same under deuteranopia:

| Accent                                     | arctic dark |  ember dark | sage dark | arctic light | ember light |  sage light |
| ------------------------------------------ | ----------: | ----------: | --------: | -----------: | ----------: | ----------: |
| documented example (`#58b9a3` / `#2f8f7a`) |   4.4 (4.0) |   9.8 (9.9) | 5.8 (4.6) |    9.5 (9.3) | 10.6 (10.4) | 10.1 (10.0) |
| HyperStruct Backup (`#5fb3a3` / `#266f62`) |   6.6 (6.3) | 12.0 (12.2) | 6.8 (6.9) |    6.3 (2.7) |  11.7 (6.8) |  10.0 (4.4) |

The release holds every pair of verdicts at ΔE 20. A product accent 3 to 12 away from success means a Backup page's
primary button, links and check marks are the colour of "passed" — the fault the `[data-accent]` comment describes for
the palette accents ("a primary button and a verdict were the same colour") and that `colour-roles.mjs` now prevents
for them only. Moving the app's colour is the app's job and HyperStruct will ask its operator; but the app could not
have known, and the library's example now teaches the collision.

**Ask:** (a) state the status hues as reserved in the `[data-accent]` comment and in the docs, with a number: an app
accent should be at least ΔE 20 (CIE76, also under deuteranopia and protanopia) from `--success`, `--warning` and
`--critical` in every scheme it is used in; (b) change the example to a hue that passes; (c) ship the check — see
97-07.

### FR-97-06 — the native select's chevron is a fixed `#888` (B2)

`select.strct-control` draws its chevron from a data URL with `stroke='%23888'`. On the field's fill it is 4.15 to
4.24:1 in the dark schemes and **2.83 to 2.86:1** in the three light ones. The chevron is the only thing that tells a
select from a text field, so it is a graphical object under B2, and it is the one mark on a control that does not
follow the theme or `prefers-contrast`.

**Ask:** draw it in a token (a mask with `background-color: var(--t2)`, or one data URL per theme) at ≥ 3:1 on
`--bg-3`, `--bg-1` (focused) and `--bg-2` (disabled, before opacity), and add the select's chevron to
`control-boundary.mjs`.

### FR-97-07 — a release that moves token values should list them, and ship the values and the check (B8)

8.10.0 is announced as "No API changes". It changed the resolved value of `--bg-0`, `--b2`, `--b3`, `--t2`,
`--success`, `--warning`, `--critical` and their `-bg` tints in all six schemes, and added two tokens. The notes
describe the direction ("the page ground is a step further from the card") but give no values. The library tells apps
to measure their accent against `--bg-0/1/2`; HyperStruct does, in a test that reads `_tokens.scss`, and its Backup
tone, measured at 4.68:1 on ember light's page ground for 8.0, came out at 4.44:1 (arctic light 4.46:1) and failed
its gate. The test caught it; an app without such a test ships text under 4.5:1 and never learns of it.

**Asks:**

1. A "Token values" table in the changelog of any release that changes a resolved value: token, scheme, old, new. It
   can be generated by diffing the resolved tokens of the previous tag.
2. `styles/tokens.json` in the package: the resolved value of every colour token per scheme, including under
   `prefers-contrast: more`. Consumers' checks then stop parsing SCSS with regular expressions (HyperStruct's does).
3. A consumer-runnable form of the rules, for example `npx strct-check-accent '#266f62' --light --dark`, printing for
   each scheme: contrast on `--bg-0/1/2` (B1), on `--hdr` (≥ 3:1), distance of the focus edge from the resting edge
   (B4), and ΔE to the three status colours with and without the two simulations (B6). The rules already exist in
   `colour-roles.mjs` and `control-boundary.mjs`; this is their export. With it, the numbers above stop being one
   app's arithmetic and become the standard an app accent is held to.
4. Treat a change of a colour token's value as worth a line under a "Changed tokens" heading even in a minor release,
   so "No API changes" keeps meaning that nothing a consumer measured has moved.

---

### Acceptance

- 97-01: under `prefers-contrast: more`, t1 : t2 and t2 : t3 on `--bg-1` are ≥ 1.3 in all six schemes, and no tier is
  weaker than it is without the preference.
- 97-02: an invalid resting field differs from a valid resting field by ≥ 1.5:1 in the edge or by shape, in all six
  schemes, held by a gate.
- 97-03: the table above has no figure under 4.5, or the allowed surfaces are written down and held.
- 97-04: with `--acc: #2f8f7a` set through `[data-accent]` in a light theme, a focused `.strct-control` passes the
  library's own focus check.
- 97-05: the documented example accent is ≥ ΔE 20 from all three status colours in every scheme, and the rule is
  written where the example is.
- 97-06: the chevron is ≥ 3:1 on the field's fill in all six schemes.
- 97-07: the next release that moves a token value lists it; `tokens.json` is in the package.

### Not asked

Nothing here asks to undo 8.10.0. The resting edge, the separated verdicts and the stronger second tier are the right
direction, and each ask above is that release's own rule carried to a place it has not reached. Items about how the
new look sits in HyperStruct's screens (card titles a step larger in dense dashboards, the wider resize handle, the
header drag dots) are deliberately absent: they have not been looked at yet, and will be filed separately with
screenshots if anything is found.
