# Performance

Measured, reproducible numbers — not claims. Everything below comes from
`scripts/perf-grid.mjs`, which runs in CI on every push, so any fork can
re-run it and hold the same bar.

Until 7.28.0 that sentence was not quite true. The script printed this table
and **asserted nothing**, so it could not fail; the numbers on this page were
from a single run in July that no machine ever repeated, and by December four
of the five had moved. Worse, making the script assert its own shape
immediately found a defect it had been printing past for months — see
**The track** below.

## Datagrid — 20,000 rows, virtual scroll

The live demo (["Virtual scroll — 20.000 rows"](https://akcelik.github.io/uistruct/components/datagrid#datagrid-virtual))
renders a 20,000-row host inventory with `virtual`, a frozen (`sticky`) first
column, a sticky header, selection, resizing and a column chooser.

Latest run (2026-12-01 · headless Chrome, Linux, default desktop hardware;
median of four):

| Metric                                       | Result                  | Held by the gate                         |
| -------------------------------------------- | ----------------------- | ---------------------------------------- |
| Rows in the set, as the grid reports them    | **20,000**              | ≥ 10,000                                 |
| `<tr>` elements in the DOM                   | **19**                  | ≤ 60, and unchanged after five far jumps |
| Total DOM nodes inside the grid              | **433**                 | ≤ 900                                    |
| Row pitch, measured                          | **58 px**               | the track must match it                  |
| Scroll track                                 | **1,160,038 px**        | = rows × pitch, ±1 row                   |
| Docs page ready (navigate → grid rendered)   | **753 ms** (572–891)    | not asserted                             |
| Deep-scroll window swap (avg of 5 far jumps) | **45.8 ms** (35.7–59.3) | not asserted                             |
| Client-side sort of all 20,000 rows          | **33.0 ms** (23.2–33.4) | not asserted                             |

**No timing is asserted.** CI runs on whatever hardware it is given, and a
number from borrowed hardware is not a claim about this library. What the gate
holds is the _shape_, which is hardware-independent: a window that does not
grow with the data, a window that actually moves, and a track as long as the
rows really are.

What the numbers mean:

- **DOM stays constant** regardless of data size — the virtual window keeps
  ~viewport + overscan rows mounted, so 20k or 200k rows cost the same to
  render and to change-detect. The gate checks this by counting the rows
  before and after five far jumps **and** checking that the first row changed:
  a constant count proves nothing if the window never moved.
- **A "far jump" is the worst case** for windowed rendering (every visible row
  is replaced).
- **Sorting is a full client-side pass** over 20,000 rows (comparator +
  re-window). For larger sets, `lazy` mode moves sorting/paging to the server
  and the grid's cost stops depending on total size entirely.

## The track, and what asserting it found (BUG-86-01)

A virtual grid's whole geometry comes from one number: the height of a row.
Both spacers, the window's start index and the length of the scroll track are
computed from it. Until 7.28.0, `[virtual].rowHeight` defaulted to a flat
**38px** — and 38px is a pitch **no grid on this site renders**. It is 35px
compact, 39–43px ordinary, and **58px** in this very demo, whose cells carry a
progress bar and two badges.

Measured in Chrome on 7.27.1:

|                                            | 7.27.1         | 7.28.0           |
| ------------------------------------------ | -------------- | ---------------- |
| Row pitch, rendered                        | 58 px          | 58 px            |
| Scroll track for 20,000 rows               | **760,478 px** | **1,160,038 px** |
| Rows advanced by one viewport of scrolling | **9.5**        | **7**            |
| Rows visible in the viewport               | 6.55           | 6.55             |
| `<tr>` mounted for the window              | 22             | 19               |
| Docs page ready, median of four            | 830 ms         | 753 ms           |

The last row is there because measuring a row costs something, and the
question "did the fix slow the grid down?" deserves a number rather than a
shrug: both builds were measured back to back on the same machine, four runs
each, and the fix is not slower — it mounts three fewer rows, because the
window is now computed from the height the rows have.

Nothing looked broken, which is why it lasted: every row was still reachable,
and a slow drag showed them all. But a reader scrolling by pages moved 9.5
rows past a viewport that showed 6.5 — about **three rows a page** that were
never on screen. The row height is now **measured**, from the distance between
two consecutive rows' top edges, and re-read when the density, the one-line
rule, the columns or the rows change. `38` remains only as the figure to use
before there is any layout to read.

The gate now asserts the track is the row count times the measured pitch. On
7.27.1 it fails:

```
✗ the scroll track is 760478px for 20000 rows of 58px (1160000px) — the window
  is computed from a row height the rows do not have, so the content moves at a
  different speed from the scrollbar
```

## Reproduce it

```bash
npm ci
npx ng build showcase
node scripts/perf-grid.mjs
```

The script serves the built showcase, drives the real demo page in headless
Chrome over the DevTools protocol (no test doubles), prints the table above
plus a machine-readable JSON line, and exits non-zero if the shape does not
hold. Chrome/Chromium is auto-detected; override with `CHROME_BIN=/path/to/chrome`.

## Methodology notes

- Timings use `performance.now()` inside the page and settle on a double
  `requestAnimationFrame`, so they include Angular's change detection and the
  browser's style/layout pass for the swapped window.
- "Docs page ready" is polled every 200ms, so it is quantised to that step and
  includes the local server's first response. It is the least comparable number
  here, and the one most worth ignoring between machines.
- Numbers vary with hardware; the shape of the result is the point — constant
  DOM, a track that matches the rows, near-frame-budget window swaps, and
  linear-but-fast client sorting.
- The a11y story is verified the same way: `scripts/a11y-smoke.mjs` runs
  axe-core over **23** routes in CI and fails on serious/critical findings.
  (This page said "twelve" until 7.28.0, and then "21" against a real 20 until
  7.29.1 — the sentence was recounted by hand twice and got it wrong twice.
  `scripts/check-docs.mjs` now counts the gate's own route list and fails on
  the difference, here and in CONTRIBUTING.md, which was never corrected at
  all and still said twelve.)
