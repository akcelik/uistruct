# FR-93-01: a glass modal that the person cannot close, light enough to read what is behind it

**Filed by:** HyperStruct (its decision O559), 2026-12-19, on strct **7.31.0**
**Reach:** any modal that stands for a state of the whole app rather than a question: HyperStruct puts its whole
interface behind glass while the appliance does not answer (`app-link-glass`); a maintenance window or a lost
session could do the same.
**App workaround:** three global rules in HyperStruct's `styles.scss` (`strct-modal.link-glass > .strct-modal__overlay`,
its `::before`, and its `.strct-modal__dialog`), marked to go when the release ships.

---

### What a reader sees

When the appliance stops answering, HyperStruct shows one modal with `variant="glass"`, `chromeless` and
`[dismissible]="false"` over the whole shell. The operator asked for the interface to look as if it were behind a
sheet of glass, the way the reference phone system draws it: "UI cam arkasında kalmış da elimizle
dokunamıyormuşuz gibi" (as if the UI were behind glass and we could not touch it).

With the library's glass variant as it is:

- the overlay blurs by 10px and darkens by about 38% (`#00000061`), so the last-known values behind it, which the
  operator still needs to read, are no longer legible;
- the glass is flat: there is no highlight on its edge and no sheen across it, so it reads as a dim layer rather
  than as glass;
- the panel is a regular dialog (`--radius-xl`, a 1px border), not the rounded capsule that floats on the glass;
- without `chromeless` the head draws a close button even when `[dismissible]="false"`, and `close()` closes the
  modal, so a modal that must not be closed has to be chromeless; chromeless then takes the wizard's width
  (`232px + --strct-wiz-content-min + 2px`), which the app has to override.

### Measured

From strct 7.31.0's code:

|                                    |                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| `.strct-modal__overlay--glass`     | `background:#00000061; backdrop-filter: blur(10px) saturate(1.25)`             |
| `.strct-modal__dialog--glass`      | `color-mix(in srgb, var(--bg-1) 72%, transparent)`, `blur(24px) saturate(1.4)` |
| head close button                  | drawn whenever `!chromeless()`; `close()` ignores `dismissible`                |
| `.strct-modal__dialog--chromeless` | `width: calc(232px + var(--strct-wiz-content-min, 864px) + 2px)`               |

HyperStruct's workaround (an 18% `--bg-0` tint, a diagonal sheen and an inset top highlight on the overlay; a 480px
capsule with a 26px radius and inset rim highlights) was looked at in headless Chrome on HyperStruct's test
appliance, arctic palette, 1440×900, with the browser's API requests cut (2026-12-19):

| overlay `backdrop-filter`               | light theme                              | dark theme                         |
| --------------------------------------- | ---------------------------------------- | ---------------------------------- |
| `blur(4px) brightness(.8)` (first try)  | headings blurred, 13px text not readable | not looked at                      |
| `blur(1.5px) brightness(.8)`            | 13px and 11px readable                   | 13px readable, 11px grey text weak |
| `blur(1.5px) brightness(.92)` (v10.623) | 13px and 11px readable                   | 13px and 11px readable             |
| `blur(1px) brightness(.8)`              | readable, close to 1.5px                 | not looked at                      |

So a glass meant to be read through wants about 1.5px of blur and almost no darkening; the library's 10px and
`#00000061` are right for a glass meant to hide. In the same run the glass came down 45 s after the requests were
cut, had no close button, kept Tab in the capsule for six presses, stayed after Escape and after a click on a
visible sidebar link (the element under the point was the overlay; the page did not change), and lifted as soon as the requests were let through; the console showed no error.

### Ask

One of:

1. **A `glassStrength` input** on `strct-modal` (`'light' | 'frosted'`, default `'frosted'` = today) where
   `'light'` is a blur that leaves text behind legible, plus the sheen and edge highlight on the overlay for both
   strengths; and a `shape` input (`'dialog' | 'capsule'`) for the panel.
2. Or a **`strct-glass-pane`** component: a full-viewport glass that traps focus and cannot be closed by the
   person, with a projected capsule; the app closes it by its own state.

Either way: a non-dismissible modal draws no close button (or `closeLabel` / a `closable` input hides it), so the
app does not need `chromeless` for it.

### Acceptance

- With the light strength, 13px table text behind the glass stays readable at the four palettes × two themes.
- The overlay shows an edge highlight and a sheen; `prefers-reduced-motion` changes nothing about it (nothing in it
  moves).
- A non-dismissible glass modal has no close button; Escape and a click on the glass leave it open; Tab stays in
  the capsule; focus returns to where it was when the app closes it.
- HyperStruct removes its three `strct-modal.link-glass` rules and the result looks the same.
