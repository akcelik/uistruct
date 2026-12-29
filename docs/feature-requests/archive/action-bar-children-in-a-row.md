# FR-101: `[strctDatagridActionBar]` should lay its buttons out in a row

**Filed by:** HyperStruct, 2026-12-29, against strct **8.10.0**.
**Kind:** a missing default. We carry a rule of our own until it ships.
**Measured** in Chrome with the built application at 1440 px.

## What happened

`strctDatagridActionBar` is a directive without a class or a style: the element that carries it is a plain `div`. The bar
around it lays out its own slots, but the buttons inside the consumer's `div` are left to inline layout. That has two effects:

- **They do not stand on one line.** Next to plain text buttons, a button with an icon sits about 3 px higher (top 656 against
  659), because inline boxes align on their baselines.
- **The gap between them depends on the template's whitespace.** Angular removes the whitespace between elements by default,
  so two buttons touch.

About 14 of our screens showed it. Others had a class of their own with `display: flex; gap: 8px`, each written by hand.

## FR-101-01: a default layout with no specificity

**Ask:** the library lays the children out, with a rule that any class of the consumer still overrides:

```css
:where([strctDatagridActionBar]) {
  display: flex;
  align-items: center;
  gap: 8px;
}
```

The gap should come from the library's own spacing token, and follow `toolbarSize`. `flex-wrap: wrap` would also help on a
narrow pane, if the bar around it can grow in height.

**Accept when:** a datagrid with a text button, an icon button and a menu button in its action bar, without any consumer
style, shows the three with equal tops and the same gap between them; and an action bar whose own class sets
`display: grid` still gets a grid.
