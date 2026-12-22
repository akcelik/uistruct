# FR-95-01 … FR-95-04: `strct-wiring` with many devices — compact devices, device-level links, muted links

**Filed by:** HyperStruct, 2026-12-22, on strct **7.31.0**.
**Reach:** any wiring map with more devices than fit open at once. HyperStruct's Network Health ▸ Wiring card draws
one device per cluster node; a cluster has up to 64 nodes with 4–8 adapters each, so 128–512 cables between two
columns. The operator's words (2026-12-22): at 32 hosts "wiring kartın algılanması gözlemlenmesi kontrolü
zorlaşabilir". He approved this design: a host that is not picked is a small card with its cables drawn faint; the
picked host and the switches it lands on open as the component draws them today.
**App workaround:** none that keeps the look. The app can only pass fewer devices (the picked one), which loses the
overview the operator asked to keep. The app waits for this release.

---

### What a reader sees today

Every device is drawn open, with every port and every cable at full strength. With 32 hosts of 4 adapters the cables
overlap between the columns and no single one can be followed; the column of hosts is about 32 × 150 px tall.

### The asks

- **FR-95-01 — a compact device.** `StrctWiringNode.collapsed?: boolean`: the device is drawn as its head only (icon,
  label, a tone dot), about one text line tall, and none of its ports are drawn. Its tone: a new optional
  `status?: StrctStatus` on the node; when absent, the worst of its ports' tones. Keyboard: a compact device is one
  stop in its column (↑ ↓), like a port.
- **FR-95-02 — links of a compact device.** A link whose end is a port of a collapsed device lands on the device's
  head. Several links between the same two drawn ends (two collapsed devices, or a collapsed device and one open
  port) are drawn as one line, with the worst tone of the group. So a collapsed host with four adapters on two
  switches draws two lines when the switches are collapsed too.
- **FR-95-03 — a muted link.** `StrctWiringLink.muted?: boolean` (or `emphasis: 'muted'`): thinner and at low
  opacity, no label pill, still its tone. The app mutes every link that does not touch the picked device. `isolate`
  acts on the selected link only and the app has no say in how the others are drawn; here the emphasis follows
  the picked device, and the others stay visible, faint.
- **FR-95-04 — activating a device.** `(nodeActivate)` emitting the node, on click and on Enter/Space on its head,
  for compact and open devices alike. The app opens the device (sets `collapsed: false` on it and on the devices its
  links reach) and collapses the one that was open.

### Acceptance

1. 32 collapsed hosts and 4 collapsed switches fit a 900 px tall map without overlapping heads; each host draws one
   faint line per switch it reaches.
2. One open host among them shows its ports and full-strength cables to the ports of its (open) switches; an open
   switch shows only the ports that have a drawn link when the app passes only those ports.
3. A collapsed device with a warning or critical port shows that tone on its head and on its merged line.
4. `nodeActivate` fires for a collapsed device from the keyboard; focus stays on that device after it opens.
5. A map with no collapsed device and no muted link draws exactly as 7.31.0 does.

### Not asked

A layout engine, grouping of identical devices, or a faceplate view: the app draws its switch view itself.
