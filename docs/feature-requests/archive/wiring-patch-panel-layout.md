# FR-96-01 … FR-96-06: `strct-wiring` as a patch-panel schematic — devices above, switch faceplates below

**Filed by:** HyperStruct, 2026-12-23, on strct **8.8.0**.
**Reach:** any map whose question is "which port of each machine lands on which port of which switch". HyperStruct's
Cluster / Host ▸ Network Health ▸ Wiring card will be replaced by this drawing (operator, 2026-12-23): hosts in a row
above, the switches as faceplates below, one curved cable from each host port down to its switch port. Up to 8 hosts
and one pair of switches are drawn at a time; the app pages and filters.
**Approved look:** https://claude.ai/artifact/MJeapquKbQbt2K8MKjrBnp — artboards 2 (state marks), 3 (a switch picked)
and 4 (the faceplate with every port; the operator picked the LEAF-A form). No colour carries meaning in the drawing.
**App workaround:** none within the library. The app would have to draw its own SVG, which it does not do.

---

### What the component does today

Devices sit in columns, left to right; a port is a row; a cable runs horizontally between two rows and is coloured by
its status. A device cannot group its ports, a port cannot carry a mark, a cable cannot say its state by its line, and
a device cannot show ports that have no row.

### The asks

- **FR-96-01 — vertical orientation.** `orientation="vertical"`: column 0 becomes the top row, column 1 the bottom
  row; devices in a row sit side by side and share the width; ports of a device run left to right along its lower
  (top row) or upper (bottom row) edge. A cable is a cubic curve that leaves and arrives vertically. Everything else
  (selection, `isolate`, `muted`, `collapsed`, `nodeActivate`, keyboard: ← → walk a row, ↑ ↓ follow the cable) keeps
  its meaning with the axes swapped.
- **FR-96-02 — port groups.** `StrctWiringPort.group?: string`: ports of one device that share a group are drawn
  inside one labelled inner box, in order (a host's "NIC1" with ports 1 and 2, "NIC2" with 1 and 2). No group = as
  today. The number of groups and of ports per group comes from the data; nothing assumes 2 × 2.
- **FR-96-03 — a faceplate device.** `StrctWiringNode.faceplate?: { slots: StrctWiringSlot[] }` where a slot is
  `{ id?: string; label?: string; gapBefore?: boolean }`: the device draws every slot as a small socket in one row,
  in order, whether or not a port with that `id` exists. A slot whose `id` is one of the node's `ports` is drawn
  filled and is where that port's cables land; the others are drawn empty and are not tab stops. `gapBefore` starts a
  new block (uplinks apart from access ports). Slot labels are drawn only where they fit (every n-th), the rest read
  on hover and by the screen reader. A device without `faceplate` draws only its ports, as today — the app uses that
  for a switch whose model it does not know, and never guesses a count.
- **FR-96-04 — the line says the state.** `StrctWiringLink.line?: 'solid' | 'dashed' | 'dotted' | 'thin-dashed'`
  (today's `style` keeps working), and `tone="none"` on the component (or `status: 'neutral'` everywhere) draws every
  cable in the text colour. The map must stay readable in greyscale: state is never colour alone.
- **FR-96-05 — a mark on a port.** `StrctWiringPort.mark?: 'alert' | 'unknown' | 'clock' | 'ring' | 'hollow'` with
  `markLabel?: string`: a small glyph beside the port ("!", "?", a clock, a ring) or the port drawn hollow; the label
  is its accessible name and its hover text. Marks are part of what the port's summary reads out.
- **FR-96-06 — picking a device highlights its cables.** `[(picked)]`: a device id. While set, the cables that touch
  it are drawn strong and all others recede (opacity about 0.1), the device's frame is drawn strong; activating it
  again clears it. This is `isolate` for a device rather than for one link, and it must not redraw the map.

### Security

Every label, sublabel, slot label and mark label is text from an unauthenticated protocol (LLDP/CDP). The component
must render them as text nodes only, as it does today.

### Acceptance

1. 4 hosts × 2 groups × 2 ports over two switches, all links plain: hosts above, switches below, 16 curved cables,
   in light and dark, matching artboard 1 of the approved look.
2. 8 hosts over two switches fit 1200 px of width with no overlapping device; labels of the ports stay legible.
3. A switch with `faceplate` of 48 + 6 slots draws 54 sockets in two blocks; the 16 with a port are filled and take
   the cables; a switch without `faceplate` beside it draws only its ports.
4. `dashed`, `dotted` and `thin-dashed` cables and the five marks are told apart in a greyscale screenshot.
5. With `picked` set to a switch, only its cables are strong; ← → ↑ ↓, Enter and Space reach every device and port;
   a screen reader hears each port's device, group, label, mark and far end.
6. A horizontal map without any of the new inputs draws exactly as 8.8.0 does.
