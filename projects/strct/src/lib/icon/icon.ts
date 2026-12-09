import {
  Component,
  ChangeDetectionStrategy,
  ViewEncapsulation,
  computed,
  input,
  isDevMode,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { inject } from '@angular/core';
import { StrctStatus } from '../status';

/**
 * Inner markup (path/shape contents) for each icon, drawn on a 0 0 16 16
 * viewBox with `currentColor` stroke. The pen is one number for the whole
 * library — see `strokeWidth`; a call site should not be picking one.
 *
 * RENDER SIZES ("16 Native" policy): object / semantic glyphs must render at the
 * grid's native 16px or larger — never downscaled (fractional scaling blurs
 * hairlines). Simple single-stroke glyphs (chevrons, close, check, dots) may
 * render at 11–14px; their wide details survive scaling.
 *
 * DETAIL BUDGET (small-size legibility): icons render as small as 14px, so keep
 * gaps between parallel details ≥ 1.5px on the 16-grid (≈ max 3 parallel lines),
 * prefer one large distinguishing feature over many small ones, and cap a glyph
 * at ~6 drawing elements. Filled dots should be r ≥ 0.55.
 *
 * The set is intentionally datacenter-flavoured (hosts, clusters, switches,
 * storage, VMs …). Object state — running / stopped / maintenance — is layered
 * on with the `badge` input rather than a separate icon per state.
 */
// Built-in stroke glyphs. Keys stay inferred so \`StrctIconName\` below is a
// compile-time union of every name.
const STRCT_ICON_DEFS = {
  // ── General UI ───────────────────────────────────────────────
  hexagon: '<path d="M8 1.6l5.5 3.2v6.4L8 14.4 2.5 11.2V4.8L8 1.6z"/>',
  chevronRight: '<path d="M6 3.5L10.5 8 6 12.5"/>',
  chevronLeft: '<path d="M10 3.5L5.5 8 10 12.5"/>',
  chevronDoubleRight: '<path d="M3.5 3.5L8 8l-4.5 4.5M8.5 3.5L13 8l-4.5 4.5"/>',
  chevronDown: '<path d="M3.5 6L8 10.5 12.5 6"/>',
  compass: '<circle cx="8" cy="8" r="6"/><path d="M10.6 5.4l-1.5 3.7-3.7 1.5 1.5-3.7 3.7-1.5z"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  check: '<path d="M3.5 8.5l3 3 6-7"/>',
  menu: '<path d="M3 4.5h10M3 8h10M3 11.5h10"/>',
  dots: '<circle cx="8" cy="3.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="12.5" r="1.1" fill="currentColor" stroke="none"/>',
  ellipsis:
    '<circle cx="3.5" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.5" cy="8" r="1.1" fill="currentColor" stroke="none"/>',
  search: '<circle cx="7" cy="7" r="4"/><path d="M10 10l3.5 3.5"/>',
  calendar:
    '<rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/>',
  eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
  upload: '<path d="M8 10.5V3M5 5.8L8 2.8l3 3M3 12.8h10"/>',
  download: '<path d="M8 2.5V10M5 7.2L8 10.2l3-3M3 12.8h10"/>',
  droplet: '<path d="M8 2.4S12 6.6 12 9.4a4 4 0 01-8 0c0-2.8 4-7 4-7z"/>',
  sortAsc: '<path d="M8 3.5v9M5 6.5L8 3.5l3 3"/>',
  sortDesc: '<path d="M8 12.5v-9M5 9.5l3 3 3-3"/>',
  sortNone: '<path d="M5.5 6.5L8 4l2.5 2.5M5.5 9.5L8 12l2.5-2.5"/>',
  sun: '<circle cx="8" cy="8" r="3.2"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.8 3.8l1 1M11.2 11.2l1 1M3.8 12.2l1-1M11.2 4.8l1-1"/>',
  moon: '<path d="M13 9a5 5 0 01-6-6 5.5 5.5 0 106 6z"/>',
  info: '<circle cx="8" cy="8" r="6"/><path d="M8 7.2v3.6M8 5.2v.2"/>',
  warning: '<path d="M8 2.5l6 11H2l6-11z"/><path d="M8 6.8v3M8 11.6v.2"/>',
  critical: '<circle cx="8" cy="8" r="6"/><path d="M8 5v3.6M8 10.8v.2"/>',
  success: '<circle cx="8" cy="8" r="6"/><path d="M5.2 8.2l2 2 3.6-4"/>',
  bell: '<path d="M8 2.6a3.4 3.4 0 00-3.4 3.4c0 2.9-1.1 3.9-1.1 3.9h9s-1.1-1-1.1-3.9A3.4 3.4 0 008 2.6z"/><path d="M6.8 12.8a1.3 1.3 0 002.4 0"/>',
  heart:
    '<path d="M8 13.3S2.7 10 2.7 6.3A2.6 2.6 0 018 4.9a2.6 2.6 0 015.3 1.4C13.3 10 8 13.3 8 13.3z"/>',
  layers:
    '<path d="M8 2l5.5 3-5.5 3-5.5-3L8 2z"/><path d="M2.5 8L8 11l5.5-3"/><path d="M2.5 11L8 14l5.5-3"/>',
  grid: '<rect x="2" y="2.5" width="5" height="5" rx="1"/><rect x="9" y="2.5" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
  form: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5 6h6M5 8.5h6M5 11h3.5"/>',
  chart: '<path d="M2.5 13V3M2.5 13H13"/><path d="M5 10l2.3-2.3 2 1.4L12.5 5.5"/>',
  bars: '<path d="M2.5 13V3M2.5 13H13"/><rect x="4.3" y="8.5" width="1.8" height="2.5"/><rect x="7.4" y="6.5" width="1.8" height="4.5"/><rect x="10.5" y="4.5" width="1.8" height="6.5"/>',
  sidebar:
    '<rect x="2" y="3" width="12" height="10" rx="1.5"/><line x1="6.2" y1="3" x2="6.2" y2="13"/>',
  palette:
    '<path d="M8 2.2a5.8 5.8 0 100 11.6c.9 0 1.4-.7 1.4-1.4 0-.9-.8-1.2-.8-1.9 0-.5.4-.9 1-.9h1A3.2 3.2 0 0013.8 6 5.9 5.9 0 008 2.2z"/><circle cx="5.4" cy="6.6" r=".7" fill="currentColor" stroke="none"/><circle cx="8" cy="5.2" r=".7" fill="currentColor" stroke="none"/><circle cx="10.4" cy="6.6" r=".7" fill="currentColor" stroke="none"/>',
  gauge:
    '<path d="M2.6 11.5a6 6 0 1110.8 0"/><path d="M8 8.5l2.6-2.2"/><circle cx="8" cy="8.6" r=".7" fill="currentColor" stroke="none"/>',
  copy: '<rect x="5" y="5" width="8" height="8" rx="1.4"/><path d="M11 5V3.9A1.4 1.4 0 0 0 9.6 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.7A1.4 1.4 0 0 0 3.9 11H5"/>',
  code: '<path d="M5.5 5L2.5 8l3 3M10.5 5l3 3-3 3M9 3.5l-2 9"/>',
  book: '<path d="M3 3.2h6a1.5 1.5 0 0 1 1.5 1.5v8.1H4.5A1.5 1.5 0 0 1 3 11.3z"/><path d="M13 3.2H9.5A1.5 1.5 0 0 0 8 4.7v8.1h5z"/>',
  terminal:
    '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M4.8 6.5L7 8.2 4.8 9.9M8.2 10.2h3"/>',
  folder:
    '<path d="M2 4.6a1 1 0 0 1 1-1h3.1l1.3 1.6H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
  template:
    '<path d="M4.3 2.5h4.6l3.1 3.1V13a.5.5 0 0 1-.5.5H4.3a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5z"/><path d="M8.7 2.6v3.1h3.1"/><path d="M5.8 9h4.2M5.8 11h2.6"/>',
  // Plain document — a file with a dog-ear fold, no field/text lines (vs `template` / `form`).
  file: '<path d="M4 2.5h4.9l3.1 3.1v7.9a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5z"/><path d="M8.8 2.6v3.1h3.1"/>',
  // Clipboard with a checklist — task list (vs `logs`, which reads as a stream).
  clipboard:
    '<rect x="3.3" y="3.2" width="9.4" height="10.4" rx="1.3"/><rect x="5.8" y="1.9" width="4.4" height="2.2" rx=".8"/><path d="M6 8.2l1 1 2.2-2.4M6 11h4"/>',
  tag: '<path d="M2.6 7.7V3.2a.6.6 0 0 1 .6-.6h4.5l5.6 5.6a1 1 0 0 1 0 1.4l-3.5 3.5a1 1 0 0 1-1.4 0z"/><circle cx="5.4" cy="5.4" r=".9" fill="currentColor" stroke="none"/>',

  // ── Actions ──────────────────────────────────────────────────
  plus: '<path d="M8 3v10M3 8h10"/>',
  minus: '<path d="M3 8h10"/>',
  pencil: '<path d="M11.5 2.5l2 2-8.5 8.5-3 .5.5-3z"/>',
  trash:
    '<path d="M3 4.5h10"/><path d="M6.3 4.5v-1a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v1"/><path d="M4.2 4.5L5 13.3a1 1 0 0 0 1 .9h4a1 1 0 0 0 1-.9L11.8 4.5"/><path d="M6.6 6.9v4.6M8 6.9v4.6M9.4 6.9v4.6"/>',
  refresh: '<path d="M13.5 7.5a5.5 5.5 0 11-2-5.2"/><path d="M13.5 2.5v3.5H10"/>',
  filter: '<path d="M2 3.5h12l-4.5 5.5v4.5h-3V9z"/>',
  settings:
    '<path d="M8 5.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"/><path d="M7.2 1.5h1.6l.3 1.8c.4.1.8.3 1.2.5l1.5-1.1 1.1 1.1-1.1 1.5c.2.4.4.8.5 1.2l1.8.3v1.6l-1.8.3c-.1.4-.3.8-.5 1.2l1.1 1.5-1.1 1.1-1.5-1.1c-.4.2-.8.4-1.2.5l-.3 1.8H7.2l-.3-1.8a5.4 5.4 0 01-1.2-.5l-1.5 1.1-1.1-1.1 1.1-1.5a5.4 5.4 0 01-.5-1.2l-1.8-.3V7.2l1.8-.3c.1-.4.3-.8.5-1.2L2.7 4.2l1.1-1.1 1.5 1.1c.4-.2.8-.4 1.2-.5z"/>',
  user: '<path d="M8 8a2.5 2.5 0 100-5A2.5 2.5 0 008 8z"/><path d="M3 14.5c0-2.8 2.2-5 5-5s5 2.2 5 5"/>',
  logout: '<path d="M10 3.5h2a1 1 0 011 1v7a1 1 0 01-1 1h-2M6.5 5.5L3.5 8l3 3M3.5 8h6.5"/>',
  undo: '<path d="M4.5 5.5L2 8l2.5 2.5M2.5 8h7a3 3 0 013 3v.5"/>',
  redo: '<path d="M11.5 5.5L14 8l-2.5 2.5M13.5 8h-7a3 3 0 00-3 3v.5"/>',
  arrowUp: '<path d="M8 13V3M3.5 6.5L8 2l4.5 4.5"/>',
  arrowDown: '<path d="M8 3v10M3.5 9.5L8 14l4.5-4.5"/>',
  arrowLeft: '<path d="M13 8H3M6.5 3.5L2 8l4.5 4.5"/>',
  arrowRight: '<path d="M3 8h10M9.5 3.5L14 8l-4.5 4.5"/>',
  externalLink:
    '<path d="M9 2.5h4.5V7M13.5 2.5L8.5 7.5M11.5 9v3.5a1 1 0 01-1 1h-7a1 1 0 01-1-1v-7a1 1 0 011-1H7"/>',

  // ── Datacenter / infrastructure ─────────────────────────────
  // A datacenter is a site, not a card. It used to be a rounded box with
  // three rules and a dot, which is the construction `node` uses — the same
  // mark one row of the inventory apart. A building says "a place that holds
  // the rest of this tree" with no detail to read at 14px.
  datacenter:
    '<path d="M1.8 13.7h12.4"/><path d="M3.4 13.7V3.4a1 1 0 011-1h7.2a1 1 0 011 1v10.3"/><path d="M5.3 5.4h2M9 5.4h2M5.3 8h2M9 8h2"/><path d="M6.9 13.7v-3h2.2v3"/>',
  rack: '<rect x="3.5" y="2" width="9" height="12" rx="1"/><path d="M3.5 5.2h9M3.5 8.4h9M3.5 11.6h9"/><circle cx="5.4" cy="3.6" r=".4" fill="currentColor" stroke="none"/><circle cx="5.4" cy="6.8" r=".4" fill="currentColor" stroke="none"/><circle cx="5.4" cy="10" r=".4" fill="currentColor" stroke="none"/>',
  // A cluster is several machines acting as one, so it is drawn from the same
  // unit `host` is: three chassis, stepped, each with its own lamp. The old
  // mark was three tall bars whose strokes met — at 14px it showed none of
  // the three lanes that make three machines three, so it read as one striped
  // block, and at the level above `host` that is the wrong object.
  cluster:
    '<rect x="1.9" y="2" width="7.8" height="2.8" rx="1"/><rect x="4.1" y="6.6" width="7.8" height="2.8" rx="1"/><rect x="6.3" y="11.2" width="7.8" height="2.8" rx="1"/><circle cx="3.4" cy="3.4" r=".5" fill="currentColor" stroke="none"/><circle cx="5.6" cy="8" r=".5" fill="currentColor" stroke="none"/><circle cx="7.8" cy="12.6" r=".5" fill="currentColor" stroke="none"/>',
  host: '<rect x="2.5" y="3" width="11" height="4.2" rx="1"/><rect x="2.5" y="8.8" width="11" height="4.2" rx="1"/><circle cx="4.7" cy="5.1" r=".55" fill="currentColor" stroke="none"/><circle cx="4.7" cy="10.9" r=".55" fill="currentColor" stroke="none"/><path d="M7 5.1h4M7 10.9h4"/>',
  // Identity in the frame: a host is a chassis, and a VM is that same chassis
  // inside a dashed one. The rule comes from the strct-icons proposal and is
  // drawn here in this set's own grid, so `host` is untouched and `cluster`
  // goes on being three of it. The old `vm` was a monitor, which said
  // "a screen", not "a machine that is not physical".
  vm: '<rect x="1.9" y="1.9" width="12.2" height="12.2" rx="2.6" stroke-dasharray="3.1 2.2" pathLength="53"/><rect x="4.4" y="6.2" width="7.2" height="3.6" rx=".9"/><circle cx="6.1" cy="8" r=".5" fill="currentColor" stroke="none"/><path d="M7.5 8h2.6"/>',
  // The derived objects. Their mark goes in the glyph's bottom-START corner,
  // which no badge uses — health has the top end and power/mode the bottom
  // one — so a VM template can still be alarmed and still be off. The dashed
  // frame opens to make room rather than being masked: a mask's soft edge
  // leaves the dash ends half translucent and Chrome draws ghosts.
  vmTemplate:
    '<path d="M6.6 14.1h4.9a2.6 2.6 0 0 0 2.6-2.6V4.5a2.6 2.6 0 0 0-2.6-2.6h-7A2.6 2.6 0 0 0 1.9 4.5v5" stroke-dasharray="3.1 2.2" pathLength="42"/><rect x="4.4" y="6.2" width="7.2" height="3.6" rx=".9"/><circle cx="6.1" cy="8" r=".5" fill="currentColor" stroke="none"/><path d="M7.5 8h2.6"/><path d="M1.9 15.2V10.2a.7.7 0 0 1 .7-.7h1.9l1.5 1.5v4.2a.7.7 0 0 1-.7.7H2.6a.7.7 0 0 1-.7-.7z"/><path d="M4.1 9.5v1.6h1.6"/>',
  vmSnapshot:
    '<path d="M6.6 14.1h4.9a2.6 2.6 0 0 0 2.6-2.6V4.5a2.6 2.6 0 0 0-2.6-2.6h-7A2.6 2.6 0 0 0 1.9 4.5v5" stroke-dasharray="3.1 2.2" pathLength="42"/><rect x="4.4" y="6.2" width="7.2" height="3.6" rx=".9"/><circle cx="6.1" cy="8" r=".5" fill="currentColor" stroke="none"/><path d="M7.5 8h2.6"/><circle cx="3.8" cy="12.9" r="2.5"/><path d="M3.8 11.4v1.5l1.1.8"/>',
  vmClone:
    '<path d="M6.6 14.1h4.9a2.6 2.6 0 0 0 2.6-2.6V4.5a2.6 2.6 0 0 0-2.6-2.6h-7A2.6 2.6 0 0 0 1.9 4.5v5" stroke-dasharray="3.1 2.2" pathLength="42"/><rect x="4.4" y="6.2" width="7.2" height="3.6" rx=".9"/><circle cx="6.1" cy="8" r=".5" fill="currentColor" stroke="none"/><path d="M7.5 8h2.6"/><rect x="1.3" y="11.2" width="3.8" height="3.8" rx=".8"/><path d="M3.4 11.2V10a.8.8 0 0 1 .8-.8h2.2a.8.8 0 0 1 .8.8v2.2a.8.8 0 0 1-.8.8H6"/>',
  vmMigration:
    '<path d="M6.6 14.1h4.9a2.6 2.6 0 0 0 2.6-2.6V4.5a2.6 2.6 0 0 0-2.6-2.6h-7A2.6 2.6 0 0 0 1.9 4.5v5" stroke-dasharray="3.1 2.2" pathLength="42"/><rect x="4.4" y="6.2" width="7.2" height="3.6" rx=".9"/><circle cx="6.1" cy="8" r=".5" fill="currentColor" stroke="none"/><path d="M7.5 8h2.6"/><path d="M1.5 12.9h4.8M4.4 11l1.9 1.9-1.9 1.9"/>',
  // Network switch — front-panel view: chassis + status LEDs + a row of RJ45 ports.
  switch:
    '<rect x="2.2" y="4.8" width="11.6" height="6.4" rx="1"/><circle cx="4.4" cy="7" r=".55" fill="currentColor" stroke="none"/><circle cx="6.2" cy="7" r=".55" fill="currentColor" stroke="none"/><path d="M4 9.4h1.8M7.1 9.4h1.8M10.2 9.4h1.8"/>',
  storage:
    '<ellipse cx="8" cy="3.6" rx="5" ry="2"/><path d="M3 3.6v8.8c0 1.1 2.2 2 5 2s5-.9 5-2V3.6"/><path d="M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
  network:
    '<circle cx="8" cy="3.4" r="1.7"/><circle cx="3.6" cy="12.4" r="1.7"/><circle cx="12.4" cy="12.4" r="1.7"/><path d="M8 5.1v2.6M7 8.8l-2.4 2M9 8.8l2.4 2"/>',
  cpu: '<rect x="4.5" y="4.5" width="7" height="7" rx="1"/><rect x="6.6" y="6.6" width="2.8" height="2.8" rx=".5"/><path d="M6.5 2.6v1.9M9.5 2.6v1.9M6.5 11.5v1.9M9.5 11.5v1.9M2.6 6.5h1.9M2.6 9.5h1.9M11.5 6.5h1.9M11.5 9.5h1.9"/>',
  memory:
    '<rect x="2.4" y="4.4" width="11.2" height="5.6" rx="1"/><path d="M4.6 10v2M8 10v2M11.4 10v2"/><path d="M5 7.2h2.2M8.8 7.2H11"/>',
  disk: '<circle cx="8" cy="8" r="5.6"/><circle cx="8" cy="8" r="1.3"/><path d="M8 2.4v2.3"/>',
  port: '<rect x="3" y="5" width="10" height="6" rx="1"/><path d="M6.5 5V3.6h3V5M5 11v1.6M11 11v1.6"/>',
  power: '<path d="M8 2.4v5"/><path d="M5.2 4.6a5 5 0 105.6 0"/>',
  // Network Adapter Card (NIC) — PCIe card with an RJ45 (square) port.
  nic: '<rect x="2.3" y="3.6" width="11.4" height="6.2" rx="1"/><rect x="4.1" y="5.3" width="3.6" height="2.8" rx=".4"/><path d="M9.6 6.7h2.4"/><path d="M5 9.8v2.4M11 9.8v2.4"/>',
  // Host Bus Adapter (HBA) — PCIe card with optical/SFP (round) ports.
  hba: '<rect x="2.3" y="3.6" width="11.4" height="6.2" rx="1"/><circle cx="5.4" cy="6.7" r="1.5"/><circle cx="9.2" cy="6.7" r="1.5"/><path d="M5 9.8v2.4M11 9.8v2.4"/>',
  // RJ45 ethernet port (switch / server) — keyed jack with contact pins.
  ethernet:
    '<rect x="3" y="4.8" width="10" height="6.6" rx="1"/><path d="M6 4.8V3.2h4v1.6"/><path d="M5.6 8.4v1.8M8 8.4v1.8M10.4 8.4v1.8"/>',
  // Resource pool — a proportional allocation (pie with two radii).
  resourcePool: '<circle cx="8" cy="8" r="5.6"/><path d="M8 8V2.4M8 8l4.9 2.7"/>',
  // Port group — a grouped set of switch ports under a shared rail.
  portGroup:
    '<path d="M2.5 5h11"/><rect x="3" y="6.8" width="2.7" height="3.6" rx=".4"/><rect x="6.65" y="6.8" width="2.7" height="3.6" rx=".4"/><rect x="10.3" y="6.8" width="2.7" height="3.6" rx=".4"/>',

  // ── Modern infrastructure ────────────────────────────────────
  pod: '<path d="M3 4.5c0-1.1 2.2-2 5-2s5 .9 5 2v7c0 1.1-2.2 2-5 2s-5-.9-5-2z"/><path d="M3 4.5c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
  deployment:
    '<rect x="2.5" y="2.5" width="11" height="4.5" rx="1"/><rect x="2.5" y="9" width="11" height="4.5" rx="1"/><path d="M11.5 5.5l2.5-1.5v4l-2.5-1.5"/>',
  service:
    '<circle cx="4.5" cy="8" r="2"/><circle cx="11.5" cy="4.5" r="2"/><circle cx="11.5" cy="11.5" r="2"/><path d="M6.2 6.8l3.3-1.3M6.2 9.2l3.3 1.3"/>',
  node: '<rect x="2.5" y="4" width="11" height="8" rx="1"/><path d="M5 7h6M5 10h3"/><circle cx="11" cy="10" r=".7" fill="currentColor" stroke="none"/>',
  ingress: '<path d="M1.5 4.5h10M1.5 8h8M1.5 11.5h10"/><path d="M10.5 6.5l3 1.5-3 1.5"/>',
  cloud: '<path d="M11.5 10.5a2.5 2.5 0 00-1.5-4.5 2.8 2.8 0 00-5.2.3A2.5 2.5 0 004 10.5z"/>',
  container:
    '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 5.5h11M5.5 5.5V3M8 5.5V3M10.5 5.5V3"/>',
  firewall: '<path d="M1.5 4h13v8h-13z"/><path d="M1.5 6.5h13M5 6.5V12M8 4V12M11 6.5V12"/>',
  shield: '<path d="M8 2.3l5.2 1.9v3.3c0 3.1-2.3 5.1-5.2 6.4C5.1 12.6 2.8 10.6 2.8 7.5V4.2z"/>',
  certificate:
    '<path d="M3 2.5h10v9H3z"/><path d="M3 5.5h10M6 8h4"/><circle cx="8" cy="11" r=".6" fill="currentColor" stroke="none"/><path d="M12 3.5l2 1.5-2 1.5V3.5z"/>',
  key: '<circle cx="5" cy="9" r="2.8"/><path d="M6.9 7.1l5.6-5.6M11 4.5h2.5V7"/>',
  metrics: '<path d="M2.5 13V3M2.5 13H13"/><path d="M4.5 10l2.5-4 2 2 3-5"/>',
  logs: '<path d="M3 4.5h10M3 7h10M3 9.5h7M3 12h4"/>',
  trace:
    '<circle cx="3.5" cy="5.5" r="1.2"/><circle cx="8" cy="11" r="1.2"/><circle cx="12.5" cy="5.5" r="1.2"/><path d="M4.5 6.3l2.5 3.4M9 9.2l2.5-3.4"/>',

  // ── Accessibility (original glyphs for generic concepts) ─────
  universalAccess:
    '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="4.9" r=".9" fill="currentColor" stroke="none"/><path d="M4.9 6.3c2 .8 4.2 .8 6.2 0M8 6.4v3.1M6.3 11.9 8 9.4l1.7 2.5"/>',
  wheelchair:
    '<circle cx="6.5" cy="3.1" r="1.3"/><path d="M6.5 4.5v3.3h3.1l1.7 3.4"/><circle cx="6.7" cy="11.3" r="2.6"/><path d="M9.3 11.3h2.1l-.5 1.6"/>',
  hearing:
    '<path d="M5 6.2a3 3 0 0 1 6 0c0 2.2-2.2 2.6-2.2 4.7A1.8 1.8 0 0 1 5 10.8"/><path d="M8.6 13.1a2.2 2.2 0 0 0 2.1-2.2"/>',
  lowVision:
    '<path d="M1.8 8S4.2 4 8 4s6.2 4 6.2 4"/><circle cx="8" cy="8.3" r="2.1"/><path d="M2.6 10.8 4 9.4M13.4 10.8 12 9.4"/>',
  braille:
    '<circle cx="5" cy="4.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="5" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="5" cy="11.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="9" cy="4.5" r="1.05" fill="currentColor" stroke="none"/><circle cx="9" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="11.2" cy="6" r="1.05" fill="currentColor" stroke="none"/>',
  signLanguage:
    '<path d="M5.6 9.4V5a1 1 0 0 1 2 0M7.6 8V4.3a1 1 0 0 1 2 0V8M9.6 8V5.3a1 1 0 0 1 2 0v4.2c0 2.1-1.7 3.7-3.8 3.7-1.2 0-2.3-.5-3.1-1.5L4.1 11.5a1 1 0 0 1 1.5-1.3z"/>',

  // ── Alert (original glyphs) ─────────────────────────────────
  siren: '<path d="M3.5 13h9M5 13V8a3 3 0 0 1 6 0v5M8 2.4V4M3.6 4.6l1 .9M12.4 4.6l-1 .9"/>',
  alarm:
    '<circle cx="8" cy="9" r="4.4"/><path d="M8 6.6V9l1.7 1M5 2.6 3.1 4.3M11 2.6l1.9 1.7M8 4.6V3"/>',
  megaphone: '<path d="M3 7.3v1.6l7 3V4.3zM10 5.7 12.5 4.2v7.6L10 10.3M4 9.6l.9 3.1h1.6l-.7-2.9"/>',
  flag: '<path d="M4 13.5V3M4 3.6h7.4L9.8 6.2l1.6 2.6H4"/>',
  shieldAlert:
    '<path d="M8 2.3l5.2 1.9v3.3c0 3.1-2.3 5.1-5.2 6.4C5.1 12.6 2.8 10.6 2.8 7.5V4.2z"/><path d="M8 5.5v3.1M8 10.6v.2"/>',
  rocket:
    '<path d="M8 1.8c1.9 1.3 2.9 3.1 2.9 5.3 0 1.5-.4 2.9-1 4.1H6.1c-.6-1.2-1-2.6-1-4.1 0-2.2 1-4 2.9-5.3z"/><circle cx="8" cy="6.3" r="1.1"/><path d="M5.1 8.9 3.5 11l2-.2M10.9 8.9l1.6 2.1-2-.2M6.9 11.2 8 14.1l1.1-2.9"/>',
  shieldCheck:
    '<path d="M8 2.3l5.2 1.9v3.3c0 3.1-2.3 5.1-5.2 6.4C5.1 12.6 2.8 10.6 2.8 7.5V4.2z"/><path d="M5.9 7.9l1.5 1.5 2.8-2.9"/>',

  // ── State / action (also usable as badges via the icon `badge` input) ─
  running: '<path d="M5.5 4l6 4-6 4z"/>',
  stopped: '<rect x="4.5" y="4.5" width="7" height="7" rx="1"/>',
  paused:
    '<rect x="5.2" y="4" width="2" height="8" rx=".5"/><rect x="8.8" y="4" width="2" height="8" rx=".5"/>',
  maintenance:
    '<path d="M10.8 3.2a2.7 2.7 0 00-3.5 3.4l-4.2 4.2L4.6 12.7l4.2-4.2a2.7 2.7 0 003.4-3.5L10.5 6.7 9.3 6.4 9 5.2z"/>',
  sync: '<path d="M12.5 7a4.5 4.5 0 00-8-2.5M3.5 9a4.5 4.5 0 008 2.5"/><path d="M12.5 3v2.5H10M3.5 13v-2.5H6"/>',
  snapshot:
    '<rect x="2.5" y="4.5" width="11" height="8" rx="1.5"/><circle cx="8" cy="8.5" r="2.3"/><path d="M6 4.5l1-1.5h2l1 1.5"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6" rx="1.5"/><path d="M5.5 7V5.4a2.5 2.5 0 015 0V7"/>',

  // ── Time & scheduling ────────────────────────────────────────
  clock: '<circle cx="8" cy="8" r="5.8"/><path d="M8 4.6V8l2.4 1.7"/>',
  history: '<path d="M3.2 5.4A5.8 5.8 0 112.4 9"/><path d="M3 2.6v3h3"/><path d="M8 5.4V8l2 1.4"/>',
  timer: '<circle cx="8" cy="9.2" r="4.6"/><path d="M6.4 2.2h3.2M8 2.2v2.4M8 9.2l1.9-1.9"/>',
  hourglass:
    '<path d="M4.4 2.5h7.2M4.4 13.5h7.2M5.2 2.5v2L8 8l2.8-3.5v-2M5.2 13.5v-2L8 8l2.8 3.5v2"/>',

  // ── Communication ────────────────────────────────────────────
  mail: '<rect x="2.2" y="3.6" width="11.6" height="8.8" rx="1.2"/><path d="M2.8 4.6L8 8.8l5.2-4.2"/>',
  chat: '<path d="M3.7 3h8.6a1.2 1.2 0 011.2 1.2v5a1.2 1.2 0 01-1.2 1.2H7l-3.3 2.8v-2.8h0a1.2 1.2 0 01-1.2-1.2v-5A1.2 1.2 0 013.7 3z"/><path d="M5.4 6h5.2M5.4 8h3.4"/>',

  // ── General additions ────────────────────────────────────────
  help: '<circle cx="8" cy="8" r="6"/><path d="M6.2 6.3a1.8 1.8 0 113 1.3c-.7.6-1.2 1-1.2 1.8"/><path d="M8 11.6v.2"/>',
  home: '<path d="M2.8 7.4L8 3l5.2 4.4"/><path d="M4.2 6.6V13h7.6V6.6"/><path d="M6.6 13V9.4h2.8V13"/>',
  link: '<path d="M6.4 9.6l3.2-3.2"/><path d="M7.4 4.7l1.3-1.3a2.6 2.6 0 013.7 3.7l-1.3 1.3"/><path d="M8.6 11.3l-1.3 1.3a2.6 2.6 0 01-3.7-3.7l1.3-1.3"/>',
  globe:
    '<circle cx="8" cy="8" r="5.8"/><ellipse cx="8" cy="8" rx="2.6" ry="5.8"/><path d="M2.2 8h11.6"/>',
  star: '<path d="M8 2.6l1.7 3.5 3.9.6-2.8 2.7.7 3.9L8 11.4l-3.5 1.9.7-3.9-2.8-2.7 3.9-.6z"/>',
  pin: '<path d="M9.6 2.4l4 4-1.7.5-2.3 2.3-.3 2.7L4.6 7.2l2.7-.3L9.6 4.6z"/><path d="M5.6 10.4l-2.8 2.8"/>',
  share:
    '<circle cx="11.6" cy="3.8" r="1.6"/><circle cx="4.2" cy="8" r="1.6"/><circle cx="11.6" cy="12.2" r="1.6"/><path d="M5.7 7.2l4.4-2.6M5.7 8.8l4.4 2.6"/>',
  archive:
    '<rect x="2.4" y="3" width="11.2" height="3.2" rx=".8"/><path d="M3.4 6.2V12a1 1 0 001 1h7.2a1 1 0 001-1V6.2"/><path d="M6.6 8.6h2.8"/>',

  // ── View / layout controls ───────────────────────────────────
  zoomIn: '<circle cx="7" cy="7" r="4"/><path d="M10 10l3.5 3.5M5.4 7h3.2M7 5.4v3.2"/>',
  zoomOut: '<circle cx="7" cy="7" r="4"/><path d="M10 10l3.5 3.5M5.4 7h3.2"/>',
  fullscreen: '<path d="M2.5 5.5v-3h3M13.5 5.5v-3h-3M2.5 10.5v3h3M13.5 10.5v3h-3"/>',
  exitFullscreen: '<path d="M5.5 2.5v3h-3M10.5 2.5v3h3M5.5 13.5v-3h-3M10.5 13.5v-3h3"/>',
  listView:
    '<path d="M5.6 4h7.9M5.6 8h7.9M5.6 12h7.9"/><circle cx="2.9" cy="4" r=".9" fill="currentColor" stroke="none"/><circle cx="2.9" cy="8" r=".9" fill="currentColor" stroke="none"/><circle cx="2.9" cy="12" r=".9" fill="currentColor" stroke="none"/>',
  dragHandle:
    '<circle cx="5.6" cy="3.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="10.4" cy="3.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="5.6" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="10.4" cy="8" r="1.05" fill="currentColor" stroke="none"/><circle cx="5.6" cy="12.4" r="1.05" fill="currentColor" stroke="none"/><circle cx="10.4" cy="12.4" r="1.05" fill="currentColor" stroke="none"/>',
  chevronUp: '<path d="M3.5 10L8 5.5 12.5 10"/>',
  chevronDoubleLeft: '<path d="M12.5 3.5L8 8l4.5 4.5M7.5 3.5L3 8l4.5 4.5"/>',
  chevronDoubleUp: '<path d="M3.5 12.5L8 8l4.5 4.5M3.5 8L8 3.5 12.5 8"/>',
  chevronDoubleDown: '<path d="M3.5 3.5L8 8l4.5-4.5M3.5 8L8 12.5 12.5 8"/>',

  // ── Infrastructure & identity ────────────────────────────────
  dns: '<circle cx="8" cy="3.4" r="1.5"/><circle cx="4" cy="12.4" r="1.5"/><circle cx="12" cy="12.4" r="1.5"/><path d="M8 4.9v2.7M8 7.6l-3.2 3.5M8 7.6l3.2 3.5"/>',
  vpn: '<path d="M8 2.3l5.2 1.9v3.3c0 3.1-2.3 5.1-5.2 6.4C5.1 12.6 2.8 10.6 2.8 7.5V4.2z"/><circle cx="8" cy="6.8" r="1.2"/><path d="M8 8v2.2"/>',
  api: '<path d="M5 3.5L2.5 8 5 12.5M11 3.5L13.5 8 11 12.5"/><circle cx="8" cy="8" r=".9" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M8.8 2.2L4.6 8.8h2.8L7.2 13.8l4.2-6.8H8.6z"/>',
  queue: '<path d="M3 4.6h10M3 8h10M3 11.4h5.6"/><path d="M11 10l2 1.4-2 1.4"/>',
  users:
    '<circle cx="6" cy="5.6" r="2.2"/><path d="M2.2 13.4c0-2.3 1.7-3.9 3.8-3.9s3.8 1.6 3.8 3.9"/><path d="M10.4 3.8a2.2 2.2 0 010 3.8M11.6 9.8c1.5.6 2.4 1.9 2.4 3.5"/>',
  login: '<path d="M9.5 3.5h2.5a1 1 0 011 1v7a1 1 0 01-1 1H9.5M6.5 5.5L9.5 8l-3 3M9.5 8H3"/>',
  unlock:
    '<rect x="3.5" y="7" width="9" height="6" rx="1.5"/><path d="M5.5 7V5.2A2.5 2.5 0 0110.4 4.4"/>',
  ban: '<circle cx="8" cy="8" r="5.8"/><path d="M3.9 3.9l8.2 8.2"/>',

  // ── Generic vendor marks (abstract glyphs, NOT real trademarked logos) ─
  vendorVmware:
    '<rect x="2.5" y="6.5" width="3" height="3.4" rx=".5"/><rect x="6.5" y="6.5" width="3" height="3.4" rx=".5"/><rect x="10.5" y="6.5" width="3" height="3.4" rx=".5"/>',
  vendorCisco: '<path d="M2.5 10.5V7.5M5.5 10.5V5M8 10.5V3.5M10.5 10.5V5M13.5 10.5V7.5"/>',
  vendorHpe: '<rect x="2.5" y="5" width="11" height="6" rx="1"/><path d="M5.5 5v6"/>',
  vendorDell: '<circle cx="8" cy="8" r="5.6"/><path d="M5.4 8h3.4M5.4 6.6h2.6M5.4 9.4h2.6"/>',
  vendorKaytus: '<path d="M5 3v10M5 8l4.5-4.5M5 8l4.5 5"/>',

  // ── Storage & removable media ────────────────────────────────
  // Optical disc (CD / DVD) — platter with a wide hub and a reflective sheen arc.
  opticalDisc:
    '<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="1.9"/><path d="M10.9 4.7a4.6 4.6 0 011.1 2.4"/>',
  // SSD — board with two memory chips and an edge connector.
  ssd: '<rect x="2.4" y="4.2" width="11.2" height="7.6" rx="1"/><rect x="4" y="6" width="2.6" height="4" rx=".4"/><rect x="7.2" y="6" width="2.6" height="4" rx=".4"/><path d="M11.2 6.6h1.2M11.2 9.4h1.2"/>',
  // USB flash drive — body with a metal connector (two contacts) and a label line.
  usb: '<rect x="6.2" y="4.3" width="7.3" height="7.4" rx="1.3"/><rect x="2.5" y="6" width="3.7" height="4" rx=".4"/><path d="M8.6 6.8h2.7M8.6 9.2h2.7"/>',
  // SD card — keyed (clipped corner) body with gold contact lines.
  sdCard:
    '<path d="M5 2.8h4.6l1.9 1.9v8.2a.5.5 0 01-.5.5H5a.5.5 0 01-.5-.5V3.3a.5.5 0 01.5-.5z"/><path d="M6.8 4.2v2M9.2 4.2v2"/>',
  // Backup tape (LTO cartridge) — shell with a label strip and two reels.
  tape: '<rect x="2.4" y="3.6" width="11.2" height="8.8" rx="1"/><path d="M2.4 5.7h11.2"/><circle cx="6.1" cy="9" r="1.6"/><circle cx="9.9" cy="9" r="1.6"/>',

  // ── Hardware components ──────────────────────────────────────
  // GPU — expansion card with a cooling fan, heatsink fins and a PCIe edge.
  gpu: '<rect x="2.3" y="4.4" width="10.4" height="6.6" rx="1"/><circle cx="6.2" cy="7.7" r="2"/><path d="M6.2 5.7v4M4.2 7.7h4"/><path d="M10.3 6.5h1.7M10.3 9h1.7"/><path d="M4.3 11v1.6M9 11v1.6"/>',
  // PSU — enclosure with a fan and an IEC power socket.
  psu: '<rect x="2.4" y="3.6" width="11.2" height="8.8" rx="1"/><circle cx="6.8" cy="8" r="2.5"/><path d="M6.8 5.5v5M4.3 8h5"/><path d="M11.8 6.6v2.8"/>',
  // Cooling fan — hub with four swept blades.
  fan: '<circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="1.2"/><path d="M8 6.8c2.1-1.6 4-1.2 4.7.5M8 9.2c-2.1 1.6-4 1.2-4.7-.5M9.2 8c1.6 2.1 1.2 4-.5 4.7M6.8 8c-1.6-2.1-1.2-4 .5-4.7"/>',
  // Battery — cell with terminal nub and charge bars.
  battery:
    '<rect x="2.4" y="4.8" width="10" height="6.4" rx="1.2"/><path d="M13 6.8v2.4"/><path d="M4.3 6.8v2.4M6 6.8v2.4M7.7 6.8v2.4"/>',
  // UPS — tower unit with a lightning bolt and a base line.
  ups: '<rect x="3.4" y="2.4" width="9.2" height="11.2" rx="1"/><path d="M8.5 4.6L6.3 8h1.9l-1.7 3.4"/><path d="M5.4 12.4h5.2"/>',
  // Motherboard — board with a CPU socket, RAM slots and traces.
  motherboard:
    '<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1"/><rect x="4.4" y="4.4" width="4" height="4" rx=".5"/><path d="M10.8 4.6v3.8"/><path d="M4.4 11.2h4.6"/><circle cx="11.2" cy="11.2" r=".6" fill="currentColor" stroke="none"/>',
  // Sensor — central node with symmetric detection arcs.
  sensor:
    '<circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/><path d="M5.3 5.3a4 4 0 000 5.4M10.7 5.3a4 4 0 010 5.4M3.5 3.5a6.5 6.5 0 000 9M12.5 3.5a6.5 6.5 0 010 9"/>',
  // Thermometer — stem, bulb and a fill line.
  thermometer:
    '<path d="M9.6 8.7V4.6a1.6 1.6 0 10-3.2 0v4.1a2.7 2.7 0 103.2 0z"/><path d="M8 5.6v3.3"/>',

  // ── AI / machine learning ────────────────────────────────────
  // Sparkles — the four-point "generate / AI" star plus a small twinkle.
  sparkles:
    '<path d="M7.5 2.6l1 2.9 2.9 1-2.9 1-1 2.9-1-2.9-2.9-1 2.9-1z"/><path d="M12 9.8l.45 1.3 1.3.45-1.3.45L12 13.3l-.45-1.3-1.3-.45 1.3-.45z"/>',
  // Brain — two lobed hemispheres with folds around a central fissure.
  brain:
    '<path d="M8 3.3a2.3 2.3 0 00-2.2 1.7 2 2 0 00-1.2 3 2 2 0 001 3 2.2 2.2 0 002.4 1.2"/><path d="M8 3.3a2.3 2.3 0 012.2 1.7 2 2 0 011.2 3 2 2 0 01-1 3 2.2 2.2 0 01-2.4 1.2"/><path d="M8 3.3v9.5"/><path d="M5.8 6.2c.9.2 1.4.9 1.4 1.8M10.2 6.2c-.9.2-1.4.9-1.4 1.8M6 9.6c.8-.1 1.3-.7 1.3-1.5M10 9.6c-.8-.1-1.3-.7-1.3-1.5"/>',
  // Robot — head with eyes, an antenna and a mouth.
  robot:
    '<rect x="3.6" y="5.2" width="8.8" height="7.4" rx="2"/><circle cx="6.4" cy="8.6" r="1" fill="currentColor" stroke="none"/><circle cx="9.6" cy="8.6" r="1" fill="currentColor" stroke="none"/><path d="M6.6 10.9h2.8"/><path d="M8 3.1v2"/><circle cx="8" cy="2.6" r=".75"/>',
  // Neural network — four nodes, fully connected.
  neuralNetwork:
    '<circle cx="4.5" cy="4.6" r="1.3"/><circle cx="4.5" cy="11.4" r="1.3"/><circle cx="11.5" cy="4.6" r="1.3"/><circle cx="11.5" cy="11.4" r="1.3"/><path d="M5.8 4.6h4.4M5.8 11.4h4.4M5.6 5.6l4.8 4.8M5.6 10.4l4.8-4.8"/>',
  // AI chip — a CPU frame with a sparkle inside instead of a plain core.
  aiChip:
    '<rect x="4.3" y="4.3" width="7.4" height="7.4" rx="1"/><path d="M8 5.9l.55 1.55L10.1 8l-1.55.55L8 10.1l-.55-1.55L5.9 8l1.55-.45z"/><path d="M6.5 2.6v1.7M9.5 2.6v1.7M6.5 11.7v1.7M9.5 11.7v1.7M2.6 6.5h1.7M2.6 9.5h1.7M11.7 6.5h1.7M11.7 9.5h1.7"/>',
  // Wand — magic wand with a sparkle at the tip.
  wand: '<path d="M3.8 12.2l6.4-6.4"/><path d="M10.4 3.1l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z"/><path d="M4.7 4.4l.32.9.9.32-.9.32-.32.9-.32-.9-.9-.32.9-.32z"/>',
  // Model — a packaged 3D artifact (solid box).
  model:
    '<path d="M8 2.4l4.9 2.7v5.8L8 13.6l-4.9-2.7V5.1z"/><path d="M3.2 5.2L8 7.9l4.8-2.7M8 7.9v5.7"/>',

  // ── Peripherals & networking ─────────────────────────────────
  // Router — chassis with status LEDs and two antennas.
  router:
    '<rect x="2.4" y="7" width="11.2" height="5.2" rx="1"/><circle cx="5" cy="9.6" r=".55" fill="currentColor" stroke="none"/><circle cx="7" cy="9.6" r=".55" fill="currentColor" stroke="none"/><path d="M10.6 9.6h1.4"/><path d="M6 7V4.4M10 7V4.4"/><path d="M6 4.4l-1-1.2M10 4.4l1-1.2"/>',
  // Load balancer — one source distributing to three targets.
  loadBalancer:
    '<circle cx="3.8" cy="8" r="1.4"/><circle cx="12.2" cy="4.4" r="1.3"/><circle cx="12.2" cy="8" r="1.3"/><circle cx="12.2" cy="11.6" r="1.3"/><path d="M5.2 8h1.2M6.4 8l4.5-3.4M6.4 8h4.5M6.4 8l4.5 3.4"/>',
  // Wi-Fi — three broadcast arcs over a node.
  wifi: '<path d="M2.6 6.6a8 8 0 0110.8 0"/><path d="M4.8 9a5 5 0 016.4 0"/><path d="M6.9 11.3a2 2 0 012.2 0"/><circle cx="8" cy="12.6" r=".6" fill="currentColor" stroke="none"/>',
  // Bluetooth — the rune.
  bluetooth: '<path d="M6 5.6l5 5-3 2.4V3.1l3 2.4-5 5"/>',
  // Monitor — screen on a stand.
  monitor:
    '<rect x="2.4" y="3" width="11.2" height="7.6" rx="1"/><path d="M6.4 13.2h3.2M8 10.6v2.6"/>',
  // Keyboard — keys and a spacebar.
  keyboard:
    '<rect x="2" y="4.4" width="12" height="7.2" rx="1"/><path d="M4.4 7h1.4M7.3 7h1.4M10.2 7h1.4M5.2 9.6h5.6"/>',
  // Printer — paper feed, body, output sheet and an LED.
  printer:
    '<path d="M5 6.4V3.2h6v3.2"/><rect x="2.8" y="6.4" width="10.4" height="4.8" rx="1"/><path d="M5 9.2h6v3.6H5z"/><circle cx="11" cy="8.4" r=".5" fill="currentColor" stroke="none"/>',

  // ── Data protection (FR-69-04) ───────────────────────────────
  // A backup product was borrowing `undo` for a restore, `queue` for a backup
  // run and `lock` for a retention lock that cannot be shortened. The last of
  // those is the most important fact on the screen and looked like a login.
  // `backup` and `restore` share the `archive` box deliberately: they are the
  // same store, and only the arrow says which way the data is going.
  backup:
    '<rect x="2.4" y="3" width="11.2" height="3.2" rx=".8"/><path d="M3.4 6.2V12a1 1 0 001 1h7.2a1 1 0 001-1V6.2"/><path d="M8 6.8v5.2M6.1 10.1L8 12l1.9-1.9"/>',
  restore:
    '<rect x="2.4" y="3" width="11.2" height="3.2" rx=".8"/><path d="M3.4 6.2V12a1 1 0 001 1h7.2a1 1 0 001-1V6.2"/><path d="M8 12V6.8M6.1 8.7L8 6.8l1.9 1.9"/>',
  // The padlock keeps its shackle but takes a taller body, so the silhouette
  // differs from `lock` before the clock inside it is even read.
  lockTimed:
    '<rect x="3.5" y="6.4" width="9" height="7" rx="1.5"/><path d="M5.6 6.4V5a2.4 2.4 0 014.8 0v1.4"/><circle cx="8" cy="9.9" r="1.9"/><path d="M8 8.7v1.2h1.1"/>',
  // The clock sits in the calendar's lower-right, where a date's day number
  // would be: a window, not a date.
  calendarClock:
    '<rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/><circle cx="9.7" cy="10.1" r="1.85"/><path d="M9.7 8.9v1.2h1.2"/>',
  skip: '<path d="M3.8 3.9L10 8l-6.2 4.1V3.9z"/><path d="M12.4 3.9v8.2"/>',
  // Two blocks become one. Not overlapping squares: that is `copy`.
  dedup:
    '<rect x="1.4" y="2.6" width="4.2" height="4.2" rx=".8"/><rect x="1.4" y="9.2" width="4.2" height="4.2" rx=".8"/><path d="M6.6 8h3.2M8.4 6.4L10 8 8.4 9.6"/><rect x="10.8" y="5.9" width="4.2" height="4.2" rx=".8"/>',
  compress:
    '<rect x="2.6" y="2.6" width="10.8" height="10.8" rx="1.2"/><path d="M8 4.8v2.4M6.6 6l1.4 1.2L9.4 6M8 11.2V8.8M6.6 10L8 8.8l1.4 1.2"/>',
  // Nested whorls, each 2.6 units from the next. Not concentric arcs over a
  // node: that is `wifi`.
  fingerprint:
    '<path d="M8 7.4a1.4 1.4 0 00-1.4 1.4c0 1.8.4 3.2 1 4.4"/><path d="M8 4.8a4 4 0 00-4 4c0 1.9.5 3.3 1.2 4.4"/><path d="M8 2.2a6.6 6.6 0 00-6.6 6.6"/><path d="M8 4.8a4 4 0 014 4c0 1.4-.2 2.6-.6 3.6"/><path d="M8 2.2a6.6 6.6 0 016.6 6.6"/>',
  // Two people, one approval: the second person's shoulders are the check.
  dualControl:
    '<circle cx="5.2" cy="4.4" r="1.9"/><circle cx="10.8" cy="4.4" r="1.9"/><path d="M2 10.6c0-1.8 1.4-3.1 3.2-3.1M13.9 9.4c-.5-1.2-1.7-1.9-3.1-1.9"/><path d="M5.6 12.4l1.8 1.8 3.4-3.6"/>',
  replicate:
    '<rect x="1.2" y="4.2" width="4.2" height="7.6" rx="1"/><rect x="10.6" y="4.2" width="4.2" height="7.6" rx="1"/><path d="M6.4 8h3.2M8.2 6.4L9.8 8 8.2 9.6"/>',
  // `scrub` was optional in the ask; `database` was too, and the set already
  // has one — `storage` is a cylinder.
  scrub:
    '<rect x="1.6" y="3.4" width="8.6" height="9.2" rx="1"/><path d="M1.6 6h8.6"/><circle cx="11.4" cy="10.6" r="2.6"/><path d="M13.3 12.5l1.5 1.5"/>',
};

// Composite "off" variants — re-use base glyph + diagonal slash — and aliases.
const STRCT_ICON_DERIVED_DEFS = {
  eyeOff: `${STRCT_ICON_DEFS.eye}<path d="M2.5 2.5l11 11"/>`,
  bellOff: `${STRCT_ICON_DEFS.bell}<path d="M2.6 2.6l10.8 10.8"/>`,
  wifiOff: `${STRCT_ICON_DEFS.wifi}<path d="M2.5 2.5l11 11"/>`,
  cloudOff: `${STRCT_ICON_DEFS.cloud}<path d="M2.5 2.5l11 11"/>`,
  linkOff: `${STRCT_ICON_DEFS.link}<path d="M2.5 2.5l11 11"/>`,
  unlink: `${STRCT_ICON_DEFS.link}<path d="M2.5 2.5l11 11"/>`,
  webhook: STRCT_ICON_DEFS.bolt,
};

/**
 * Every built-in icon name, as a compile-time union — a mistyped name is a
 * build error instead of a silently empty box:
 *
 *   const icon: StrctIconName = 'shieldCheck'; // ✓
 *   const icon: StrctIconName = 'sheildCheck'; // ✗ compile error
 */
export type StrctIconName = keyof typeof STRCT_ICON_DEFS | keyof typeof STRCT_ICON_DERIVED_DEFS;

/**
 * Icon name → glyph markup. Open (`Record<string, string>`) on purpose so
 * `registerStrctIcon` can add app-specific names at runtime.
 */
export const STRCT_ICONS: Record<string, string> = {
  ...STRCT_ICON_DEFS,
  ...STRCT_ICON_DERIVED_DEFS,
};

/** All built-in icon names — greppable, iterable (galleries, docs, tests). */
export const STRCT_ICON_NAMES = Object.keys(STRCT_ICONS).sort() as readonly StrctIconName[];

/** Icon names grouped for galleries / documentation. */
export const STRCT_ICON_GROUPS: { label: string; names: StrctIconName[] }[] = [
  {
    label: 'General',
    names: [
      'hexagon',
      'search',
      'menu',
      'dots',
      'ellipsis',
      'close',
      'check',
      'calendar',
      'calendarClock',
      'eye',
      'eyeOff',
      'upload',
      'download',
      'sun',
      'moon',
      'bell',
      'heart',
      'layers',
      'grid',
      'form',
      'chart',
      'bars',
      'gauge',
      'palette',
      'sidebar',
      'compass',
      'copy',
      'code',
      'book',
      'terminal',
      'folder',
      'file',
      'template',
      'clipboard',
      'tag',
      'clock',
      'history',
      'timer',
      'hourglass',
      'help',
      'home',
      'link',
      'linkOff',
      'star',
      'pin',
      'share',
      'archive',
      'backup',
      'restore',
      'mail',
      'chat',
      'globe',
      'listView',
      'dragHandle',
      'zoomIn',
      'zoomOut',
      'fullscreen',
      'exitFullscreen',
      'chevronUp',
      'chevronDown',
      'chevronDoubleLeft',
      'chevronDoubleRight',
      'chevronDoubleUp',
      'chevronDoubleDown',
    ],
  },
  {
    label: 'Actions',
    names: [
      'plus',
      'minus',
      'pencil',
      'trash',
      'refresh',
      'filter',
      'settings',
      'user',
      'logout',
      'login',
      'users',
      'dualControl',
      'unlock',
      'ban',
      'undo',
      'redo',
      'skip',
      'arrowUp',
      'arrowDown',
      'arrowLeft',
      'arrowRight',
      'externalLink',
    ],
  },
  {
    label: 'Status',
    names: ['info', 'success', 'warning', 'critical', 'sync', 'lock', 'lockTimed', 'snapshot'],
  },
  {
    label: 'Alert',
    names: ['bell', 'bellOff', 'siren', 'alarm', 'megaphone', 'flag', 'shieldAlert', 'warning'],
  },
  {
    label: 'Accessibility',
    names: ['universalAccess', 'wheelchair', 'hearing', 'lowVision', 'braille', 'signLanguage'],
  },
  {
    label: 'Datacenter',
    names: [
      'datacenter',
      'rack',
      'cluster',
      'host',
      'vm',
      'vmTemplate',
      'vmSnapshot',
      'vmClone',
      'vmMigration',
      'switch',
      'storage',
      'network',
      'cpu',
      'memory',
      'disk',
      'port',
      'nic',
      'hba',
      'ethernet',
      'power',
      'resourcePool',
      'portGroup',
    ],
  },
  {
    label: 'Infrastructure',
    names: [
      'pod',
      'deployment',
      'service',
      'node',
      'ingress',
      'cloud',
      'container',
      'firewall',
      'shield',
      'shieldCheck',
      'certificate',
      'fingerprint',
      'key',
      'metrics',
      'logs',
      'trace',
      'dns',
      'vpn',
      'api',
      'bolt',
      'queue',
      'rocket',
    ],
  },
  {
    label: 'Storage & media',
    names: [
      'disk',
      'ssd',
      'opticalDisc',
      'usb',
      'sdCard',
      'tape',
      'dedup',
      'compress',
      'replicate',
      'scrub',
      'snapshot',
    ],
  },
  {
    label: 'Hardware',
    names: ['gpu', 'psu', 'fan', 'battery', 'ups', 'motherboard', 'sensor', 'thermometer'],
  },
  {
    label: 'AI',
    names: ['sparkles', 'brain', 'robot', 'neuralNetwork', 'aiChip', 'wand', 'model'],
  },
  {
    label: 'Peripherals & network',
    names: [
      'router',
      'loadBalancer',
      'wifi',
      'wifiOff',
      'cloudOff',
      'bluetooth',
      'monitor',
      'keyboard',
      'printer',
    ],
  },
  {
    label: 'Object state',
    names: ['running', 'stopped', 'paused', 'maintenance'],
  },
  {
    label: 'Vendor (generic)',
    names: ['vendorVmware', 'vendorCisco', 'vendorHpe', 'vendorDell', 'vendorKaytus'],
  },
];

/**
 * Full-SVG icons that keep their own viewBox and colors (no stroke wrapper).
 * Use this for brand / vendor logos you have the rights to ship — register the
 * official asset's markup yourself; the library does not bundle any logos.
 */
export const STRCT_RAW_ICONS: Record<string, string> = {};

/**
 * Register an icon at runtime.
 *   registerStrctIcon('mything', '<path d="…"/>');                 // stroke glyph
 *   registerStrctIcon('vendorDell', '<svg viewBox="…">…</svg>', { raw: true });
 *
 * **Security:** `content` is trusted markup. `strct-icon` renders it through
 * `bypassSecurityTrustHtml`, so Angular does not sanitize it — markup with
 * `<script>`, `on*=` handlers or `javascript:` URLs would run in your app.
 * Register only SVG you ship yourself (bundled assets, build-time imports);
 * never pass strings from users, URLs, an API or a CMS without sanitizing
 * them first.
 */
export function registerStrctIcon(
  name: string,
  content: string,
  options: { raw?: boolean } = {},
): void {
  if (options.raw) {
    STRCT_RAW_ICONS[name] = content;
  } else {
    STRCT_ICONS[name] = content;
  }
}

/**
 * Icon status badge variants — two families, both color-blind safe:
 *
 * **Health** (silhouette-coded): circle ✓ success · triangle ! warning ·
 * diamond × critical · circle i info · circle wrench maintenance.
 *
 * **Lifecycle** (vCenter media language — glyphs in a badge disc):
 * green disc ▶ running · amber disc ⏸ paused · grey disc ■ off.
 */
export type StrctIconBadge =
  | 'none'
  | 'success'
  | 'warning'
  | 'critical'
  | 'running'
  | 'paused'
  | 'off'
  | 'info'
  /**
   * The health corner with nothing in it: a ring in the neutral tone, for an
   * object whose state could not be judged. It is the only health mark with a
   * hole in it, which is what "not known" looks like beside a filled alarm —
   * and it can be mistaken neither for no mark at all nor for an alarm.
   */
  | 'unknown'
  /**
   * The dot takes the glyph's own colour — Clarity's `badge="inherit"`. For a
   * glyph already toned by `status`, it says "and there is something here"
   * without introducing a second tone.
   */
  | 'inherit';

/**
 * The glyph's own tone — Clarity's `status`, which changes the colour of the
 * icon's fills and outlines rather than decorating a corner of it. An object
 * whose alarm is critical IS red in a vSphere inventory; a corner dot is the
 * second half of that sentence, not the whole of it. `critical` is this
 * library's word for what Clarity calls `danger`.
 *
 * Clarity's own guidance applies: colour alone is not enough, so a status
 * tone is paired with a shape that carries the same meaning (the badge
 * silhouettes, or the tree's row-end mark).
 */
export type StrctIconStatus = 'neutral' | 'info' | 'success' | 'warning' | 'critical';

/** The t-shirt sizes, as Clarity names them, against this library's scale. */
export type StrctIconSizeName = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
const ICON_SIZES: Record<StrctIconSizeName, number> = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
};

/**
 * A mode the operator put the object in, as opposed to its health: it takes no
 * new work. Drawn in its own corner, so a drained host with an open alarm
 * shows both.
 */
export type StrctIconMode = 'none' | 'maintenance' | 'maintenanceEntering';

/**
 * Inline stroke icon. `<strct-icon name="host" badge="success" />` renders the host
 * glyph with a green status dot (a "running host"). Unknown names render
 * nothing rather than throwing.
 */
// One warning per unknown name per app run — enough to surface the bug
// without flooding the console from a list render.
const warnedUnknownIcons = new Set<string>();

/** One drawn shape of a glyph, as the template renders it. */
interface StrctGlyphShape {
  tag: 'path' | 'circle' | 'rect' | 'ellipse' | 'line';
  attrs: Record<string, string>;
}

/**
 * Attributes the template binds, per shape. Measured across the 200 built-in
 * glyphs: `path` uses `d`, `stroke-dasharray`, `pathLength`; `circle` adds
 * `fill` and `stroke`; `rect` uses the box plus `rx`. The lists are a little
 * wider than that, and anything outside them sends the glyph down the
 * `[innerHTML]` branch rather than dropping an attribute nobody would notice
 * was gone — which is how the dashed frame on `vm` would have been lost.
 */
const GLYPH_ATTRS: Record<StrctGlyphShape['tag'], readonly string[]> = {
  path: ['d', 'fill', 'stroke', 'stroke-dasharray', 'pathLength'],
  circle: ['cx', 'cy', 'r', 'fill', 'stroke', 'stroke-dasharray', 'pathLength'],
  rect: [
    'x',
    'y',
    'width',
    'height',
    'rx',
    'ry',
    'fill',
    'stroke',
    'stroke-dasharray',
    'pathLength',
  ],
  ellipse: ['cx', 'cy', 'rx', 'ry', 'fill', 'stroke', 'stroke-dasharray', 'pathLength'],
  line: ['x1', 'y1', 'x2', 'y2', 'fill', 'stroke', 'stroke-dasharray', 'pathLength'],
};

/**
 * Glyph markup → shapes the template can draw as real elements.
 *
 * The built-in glyphs are a closed vocabulary — measured across all 200:
 * `path` (295), `circle` (123), `rect` (84), `ellipse` (2) and `line` (1),
 * with no `<g>`, no text node and no nesting. Drawing them as elements rather
 * than assigning `[innerHTML]` on the `<svg>` is what makes the icon render on
 * a server: Angular creates `<svg>` with `createElementNS`, and Angular's own
 * server DOM throws `NotYetImplemented` for `innerHTML` in the SVG namespace
 * (it supports it in the HTML namespace, which is why `.strct-icon__raw`
 * already worked).
 *
 * Returns `null` for anything this does not fully recognise, so a glyph an app
 * registered with `registerStrctIcon()` — which may hold `<g>`, `<text>` or a
 * gradient — still goes through `[innerHTML]` and renders in a browser exactly
 * as before, rather than silently losing parts of itself.
 */
function parseGlyph(markup: string): StrctGlyphShape[] | null {
  if (markup === '') return [];
  const shapes: StrctGlyphShape[] = [];
  let rest = markup;
  while (rest.length) {
    const m = rest.match(/^\s*<(path|circle|rect|ellipse|line)\b((?:[^>"]|"[^"]*")*?)\s*\/?>/);
    if (!m) return null; // a tag, a text node or a shape we do not model
    const attrs: Record<string, string> = {};
    let attrRest = m[2];
    while (attrRest.trim().length) {
      const a = attrRest.match(/^\s*([\w-]+)="([^"]*)"/);
      if (!a) return null; // an attribute shape we do not model
      if (!GLYPH_ATTRS[m[1] as StrctGlyphShape['tag']].includes(a[1])) return null; // not bound below
      attrs[a[1]] = a[2];
      attrRest = attrRest.slice(a[0].length);
    }
    shapes.push({ tag: m[1] as StrctGlyphShape['tag'], attrs });
    rest = rest.slice(m[0].length);
    if (!rest.trim().length) break;
  }
  return shapes;
}
/** One warning per app run for a count and a mode asking for the same corner. */
let warnedCountOverMode = false;

@Component({
  selector: 'strct-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `@if (isRaw()) {
      <span class="strct-icon__raw" [innerHTML]="rawSvg()"></span>
    } @else if (shapes(); as drawn) {
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        [attr.stroke-width]="strokeWidth()"
        stroke-linecap="round"
        stroke-linejoin="round"
        role="img"
        [attr.aria-label]="accessibleLabel() || null"
        [attr.aria-hidden]="accessibleLabel() ? null : 'true'"
      >
        @for (s of drawn; track $index) {
          @switch (s.tag) {
            @case ('path') {
              <path
                [attr.d]="s.attrs['d'] ?? null"
                [attr.fill]="s.attrs['fill'] ?? null"
                [attr.stroke]="s.attrs['stroke'] ?? null"
                [attr.stroke-dasharray]="s.attrs['stroke-dasharray'] ?? null"
                [attr.pathLength]="s.attrs['pathLength'] ?? null"
              />
            }
            @case ('circle') {
              <circle
                [attr.cx]="s.attrs['cx'] ?? null"
                [attr.cy]="s.attrs['cy'] ?? null"
                [attr.r]="s.attrs['r'] ?? null"
                [attr.fill]="s.attrs['fill'] ?? null"
                [attr.stroke]="s.attrs['stroke'] ?? null"
                [attr.stroke-dasharray]="s.attrs['stroke-dasharray'] ?? null"
                [attr.pathLength]="s.attrs['pathLength'] ?? null"
              />
            }
            @case ('rect') {
              <rect
                [attr.x]="s.attrs['x'] ?? null"
                [attr.y]="s.attrs['y'] ?? null"
                [attr.width]="s.attrs['width'] ?? null"
                [attr.height]="s.attrs['height'] ?? null"
                [attr.rx]="s.attrs['rx'] ?? null"
                [attr.ry]="s.attrs['ry'] ?? null"
                [attr.fill]="s.attrs['fill'] ?? null"
                [attr.stroke]="s.attrs['stroke'] ?? null"
                [attr.stroke-dasharray]="s.attrs['stroke-dasharray'] ?? null"
                [attr.pathLength]="s.attrs['pathLength'] ?? null"
              />
            }
            @case ('ellipse') {
              <ellipse
                [attr.cx]="s.attrs['cx'] ?? null"
                [attr.cy]="s.attrs['cy'] ?? null"
                [attr.rx]="s.attrs['rx'] ?? null"
                [attr.ry]="s.attrs['ry'] ?? null"
                [attr.fill]="s.attrs['fill'] ?? null"
                [attr.stroke]="s.attrs['stroke'] ?? null"
                [attr.stroke-dasharray]="s.attrs['stroke-dasharray'] ?? null"
                [attr.pathLength]="s.attrs['pathLength'] ?? null"
              />
            }
            @case ('line') {
              <line
                [attr.x1]="s.attrs['x1'] ?? null"
                [attr.y1]="s.attrs['y1'] ?? null"
                [attr.x2]="s.attrs['x2'] ?? null"
                [attr.y2]="s.attrs['y2'] ?? null"
                [attr.fill]="s.attrs['fill'] ?? null"
                [attr.stroke]="s.attrs['stroke'] ?? null"
                [attr.stroke-dasharray]="s.attrs['stroke-dasharray'] ?? null"
                [attr.pathLength]="s.attrs['pathLength'] ?? null"
              />
            }
          }
        }
      </svg>
    } @else {
      <!-- A glyph this component does not model: an app's own, registered with
           registerStrctIcon(). Unchanged in a browser; it is the one icon
           shape a server cannot draw. -->
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        [attr.stroke-width]="strokeWidth()"
        stroke-linecap="round"
        stroke-linejoin="round"
        [innerHTML]="svg()"
        role="img"
        [attr.aria-label]="accessibleLabel() || null"
        [attr.aria-hidden]="accessibleLabel() ? null : 'true'"
      ></svg>
    }
    @if (countText(); as text) {
      <!-- A bell with seven alarms says 7: the count replaces the status dot,
           and carries its own text for assistive tech when the icon is named. -->
      <span class="strct-icon__count strct-icon__count--{{ countStatus() }}" aria-hidden="true">{{
        text
      }}</span>
    } @else if (shownBadge() !== 'none') {
      <span class="strct-icon__badge strct-icon__badge--{{ shownBadge() }}"></span>
    }
    @if (!countText() && shownMode() === 'none' && lifecycle() !== 'none') {
      <!-- The object's own power, in the bottom corner, so an alarmed machine
           does not have to choose between saying it is alarmed and saying it
           is off. The mode tile shares this corner: a host has a mode, a
           machine has a power state, and when a call site sets both the mode
           wins, because "out of service" is the louder fact. -->
      <span
        class="strct-icon__badge strct-icon__badge--{{ lifecycle() }}"
        aria-hidden="true"
      ></span>
    }
    @if (!countText() && shownMode() !== 'none') {
      <!-- The mode's own corner (top end), so health keeps the bottom one and
           neither hides the other: a host drained for patching with a disk
           warning is both at once. A rounded square is the one silhouette no
           badge uses, and the stripes are the barrier mark for out of
           service — readable at the tree's 9px tile, where a wrench is a
           smudge (FR-61-01). -->
      <span class="strct-icon__mode strct-icon__mode--{{ shownMode() }}" aria-hidden="true">
        <svg
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          stroke-width="1.25"
          stroke-linecap="round"
        >
          <path d="M1.2 7.4L7.4 1.2M4.6 10.8L10.8 4.6" />
        </svg>
      </span>
    }`,
  host: {
    class: 'strct-icon',
    '[style.--icon-size.px]': 'sizePx()',
    '[style.--strct-icon-color]': 'statusColor()',
  },
  styles: [
    `
      .strct-icon {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
        /* The glyph's tone, as a property a call site can set directly —
           Clarity's own --color, under this library's prefix. */
        color: var(--strct-icon-color, inherit);
      }
      /* The dot takes the glyph's colour (Clarity's badge of inherit), so a
         toned glyph says one thing in one tone. */
      .strct-icon__badge--inherit {
        background: var(--strct-icon-badge-color, currentColor);
      }
      /* The size comes from a property, not from a binding, so a control can
         answer for an icon that was given no size of its own: a button sets
         --icon-size beside its --control-h and the icon in it follows. An
         icon that states a size sets the same property on itself, which is
         nearer, so it still wins. */
      .strct-icon > svg,
      .strct-icon__raw {
        width: var(--icon-size, 16px);
        height: var(--icon-size, 16px);
      }
      /* One pen, at every size (FR-68-01). A stroke width is in user units,
         so the 16-unit glyph scaled it with the icon and the one default of
         1.4 painted 1.4px at 16px and 2.8px at 32px — the same drawing with
         four different pens. vector-effect is not an inherited property and
         the attribute form on the <svg> does nothing for the shapes inside
         it, which are what draw; it has to reach them, so it is set here. */
      .strct-icon > svg * {
        vector-effect: non-scaling-stroke;
      }
      .strct-icon__raw {
        display: inline-flex;
      }
      .strct-icon__raw > svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      /* The count sits on the top end corner: 1.2em of the icon size, never
         under 14px, so a single digit stays round. */
      .strct-icon__count {
        position: absolute;
        inset-inline-end: -6px;
        top: -6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        /* The pill grows with its number. The height used to be a flat 14px
           while the font scaled with the icon, so from a 24px icon up the
           digit outgrew its own chip and was clipped — 13.9px of text in a
           14px pill at 24, 37px at 64. Both are clamped now, and the floor
           is the old 14px, so every size the library already drew is
           unchanged. */
        min-width: clamp(14px, calc(var(--icon-size, 16px) * 0.84), 22px);
        height: clamp(14px, calc(var(--icon-size, 16px) * 0.84), 22px);
        padding-inline: 4px;
        box-sizing: border-box;
        border-radius: var(--radius-pill);
        font-family: var(--font);
        /* 58% of the icon, never under 9px and never over 14 — in CSS rather
           than in a computed, because the icon's size can now come from the
           control around it. */
        font-size: clamp(9px, calc(var(--icon-size, 16px) * 0.58), 14px);
        font-weight: 600;
        line-height: 1;
        color: var(--inv);
        background: var(--t2);
        box-shadow: 0 0 0 1.5px var(--bg-1);
      }
      .strct-icon__count--accent {
        background: var(--acc);
      }
      .strct-icon__count--success {
        background: var(--success);
      }
      .strct-icon__count--warning {
        background: var(--warning);
      }
      .strct-icon__count--critical {
        background: var(--critical);
      }
      /* The mode tile: a rounded square in the top-end corner, 56% of the
         icon (9px at the tree's 16px, 12px at 24px), ringed in the surface so
         it separates from the glyph under it. Neutral on purpose — amber is
         "warning" and "paused", and the accent sits beside --warning in
         ember and --success in sage. */
      .strct-icon__mode {
        position: absolute;
        inset-inline-end: -3px;
        bottom: -3px;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 62%;
        height: 62%;
        min-width: 12px;
        min-height: 12px;
        max-width: 16px;
        max-height: 16px;
        box-sizing: border-box;
        border-radius: 22%;
        box-shadow: 0 0 0 2px var(--bg-1);
      }
      .strct-icon__mode > svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      /* In maintenance: the barrier, drawn in the body tone on the surface.
         It used to be a near-black tile — 12.43:1 against the page where the
         critical badge beside it measures 4.42:1, so a mode an operator CHOSE
         outweighed a fault the system REPORTED by nearly three to one. The
         mark is now the same ink as the label it sits beside: still the one
         silhouette no badge uses, no longer the heaviest thing on the row. */
      .strct-icon__mode--maintenance {
        background: var(--bg-1);
        border: 1.25px solid var(--t3);
        color: var(--t3);
      }
      /* On its way in (draining, evacuating): the same tile, dashed, because
         "it is going there" is not "it is there". The old hollow tile was
         white on a near-white page — 1.07:1, readable only by its ring. */
      .strct-icon__mode--maintenanceEntering {
        background: var(--bg-1);
        border: 1.25px dashed var(--t3);
        color: var(--t4);
      }
      /* The badge is read at arm's length on a 1920x1080 screen, where an
         8px disc carrying a 6px glyph is a smudge. It is 58% of the glyph,
         never below 11px, and it is ringed in 2px of the surface so it
         separates from the drawing under it at any size. */
      .strct-icon__badge {
        position: absolute;
        inset-inline-end: -3px;
        bottom: -3px;
        width: 58%;
        height: 58%;
        min-width: 11px;
        min-height: 11px;
        max-width: 16px;
        max-height: 16px;
        border-radius: 50%;
        box-shadow: 0 0 0 2px var(--bg-1);
      }
      /* Health goes in the TOP corner — where vCenter puts an object's alarm
         and where Clarity puts its badge — and lifecycle keeps the bottom
         one, beside the mode tile. An object kind has one or the other: a
         host has a mode, a machine has a power state. */
      .strct-icon__badge--success,
      .strct-icon__badge--warning,
      .strct-icon__badge--critical,
      .strct-icon__badge--info,
      .strct-icon__badge--unknown,
      .strct-icon__badge--inherit {
        top: -3px;
        bottom: auto;
      }
      /* Health states are silhouette-coded (circle ✓ · triangle ! · diamond ×
         · circle i); lifecycle states speak vCenter's media language inside a
         badge disc (▶ running · ⏸ paused · ■ off). Both read without color. */
      .strct-icon__badge--off,
      .strct-icon__badge--paused,
      .strct-icon__badge--running {
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
        color: var(--inv);
      }
      /* A tick inside an 11px disc is three strokes in six pixels. The
         silhouette carries the state on its own — a circle, a triangle, a
         diamond — which is the vSphere alarm language and survives both a
         greyscale render and a 1x screen. */
      .strct-icon__badge--success {
        background: var(--success);
      }
      /* Unknown: a ring, in the neutral tone. Every other health mark is
         solid, so the hole is the whole signal — "there is a slot here and
         nothing in it" — and it survives greyscale and a 1x screen, where a
         second hue would not. It is never an alarm's colour: an object whose
         health could not be read is not thereby a fault. */
      .strct-icon__badge--unknown {
        background: var(--bg-1);
        border: 2px solid var(--t3);
      }
      .strct-icon__badge--warning {
        background: var(--warning);
        border-radius: var(--radius-xs);
        /* The corners are filleted, not mitred. Every other mark in this set
           is drawn with round caps and joins, so a knife-edged triangle was
           the one hard shape on the glyph. The fillet is approximated in the
           polygon itself (clip-path cannot round a corner), which keeps it in
           percentage space and scaling with the badge. The radius is held at
           14: past about 22 the diamond beside it rounds into a disc, and the
           set's whole health language is circle / triangle / diamond. */
        clip-path: polygon(
          43.5% 18.4%,
          47.8% 12.9%,
          52.2% 12.9%,
          56.5% 18.4%,
          89.5% 81.6%,
          91.6% 88.5%,
          89.1% 92.6%,
          82% 94%,
          18% 94%,
          10.9% 92.6%,
          8.4% 88.5%,
          10.5% 81.6%
        );
        box-shadow: none;
        filter: drop-shadow(0 0 2px var(--bg-1)) drop-shadow(0 0 1px var(--bg-1));
        inset-inline-end: -3px;
        top: -3px;
        bottom: auto;
        width: 72%;
        height: 72%;
        min-width: 13px;
        min-height: 13px;
        max-width: 20px;
        max-height: 20px;
      }

      /* Critical: diamond silhouette (vSphere-style alarm language). */
      .strct-icon__badge--critical {
        background: var(--critical);
        border-radius: var(--radius-xs);
        /* Filleted to match the triangle; radius 16, which softens the four
           points while the diamond is still a diamond and not the disc that
           success and info use. */
        clip-path: polygon(
          38.7% 11.3%,
          46.2% 6.3%,
          53.8% 6.3%,
          61.3% 11.3%,
          88.7% 38.7%,
          93.7% 46.2%,
          93.7% 53.8%,
          88.7% 61.3%,
          61.3% 88.7%,
          53.8% 93.7%,
          46.2% 93.7%,
          38.7% 88.7%,
          11.3% 61.3%,
          6.3% 53.8%,
          6.3% 46.2%,
          11.3% 38.7%
        );
        box-shadow: none;
        filter: drop-shadow(0 0 2px var(--bg-1)) drop-shadow(0 0 1px var(--bg-1));
        top: -4px;
        bottom: auto;
        inset-inline-end: -4px;
        width: 76%;
        height: 76%;
        min-width: 14px;
        min-height: 14px;
        max-width: 21px;
        max-height: 21px;
      }

      /* Running: green disc with a play triangle. */
      .strct-icon__badge--running {
        background: var(--success);
      }
      .strct-icon__badge--running::before {
        content: '';
        width: 46%;
        height: 46%;
        min-width: 4px;
        min-height: 4px;
        background: var(--inv);
        /* Filleted like the two alarm shapes: at a 16px disc this triangle
           is 7.4px across, which is big enough for three sharp points to
           read as sharp. */
        clip-path: polygon(
          15% 20%,
          16.7% 11%,
          22% 7.9%,
          30.7% 10.9%,
          84.3% 41.1%,
          91.3% 47%,
          91.3% 53%,
          84.3% 58.9%,
          30.7% 89.1%,
          22% 92.1%,
          16.7% 89%,
          15% 80%
        );
        transform: translateX(9%);
      }
      /* Paused: amber disc with two pause bars. */
      .strct-icon__badge--paused {
        background: var(--warning);
      }
      .strct-icon__badge--paused::before {
        content: '';
        width: 1.6px;
        height: 42%;
        min-height: 4px;
        background: var(--inv);
        /* Capsule ends, so the two bars are not the one pair of square
           corners left inside a badge. The shadow that draws the second bar
           inherits the radius. */
        border-radius: var(--radius-pill);
        box-shadow: 2.6px 0 0 var(--inv);
        transform: translateX(-1.3px);
      }
      /* Off / stopped: neutral grey disc with a stop square. */
      .strct-icon__badge--off {
        background: var(--t3);
      }
      .strct-icon__badge--off::before {
        content: '';
        width: 40%;
        height: 40%;
        min-width: 3.5px;
        min-height: 3.5px;
        background: var(--inv);
        border-radius: var(--radius-xs);
      }
      .strct-icon__badge--info {
        background: var(--acc);
      }
      .strct-icon__badge--info::before {
        content: 'i';
      }
    `,
  ],
})
export class StrctIcon {
  private readonly sanitizer = inject(DomSanitizer);

  /**
   * Icon name. Typed to autocomplete the built-in set while still accepting
   * any string, since `registerStrctIcon` can add names at runtime. For a
   * compile-time guarantee use `strictName` instead.
   */
  readonly name = input<StrctIconName | (string & {})>('');
  /**
   * Strict alternative to `name`: typed as the bare `StrctIconName` union, so
   * a mistyped built-in name is a BUILD error under strict templates —
   * `strictName="sheildCheck"` fails to compile. Wins over `name` when both
   * are set. Use `name` for runtime-registered custom icons.
   */
  readonly strictName = input<StrctIconName | null>(null);
  /**
   * Icon size in pixels.
   *
   * Left unset, the icon is the size its surroundings ask for: a control
   * sets `--icon-size` beside its `--control-h`, so an icon in a small
   * button is 14px and the same icon in a large one is 18px without either
   * call site saying so. With no control around it the icon is 16px, as it
   * always was. Setting this still wins — it writes the same property on the
   * icon itself, which is nearer than anything enclosing it (FR-64-01).
   */
  readonly size = input<number | StrctIconSizeName | undefined>(undefined);
  /**
   * The glyph's own tone (Clarity's `status`): `neutral` (the default, which
   * takes the colour it inherits), `info`, `success`, `warning`, `critical`.
   * It writes `--strct-icon-color`, so a call site can set any tone it likes
   * on the same property — the equivalent of Clarity's `--color`.
   */
  readonly status = input<StrctIconStatus>('neutral');
  /**
   * The pen the glyph is drawn with, in rendered pixels.
   *
   * It is a device pixel, not a user unit: the glyph carries
   * `vector-effect="non-scaling-stroke"`, so the same number is the same
   * thickness whether the icon is 11px or 26px (FR-68-01). Before 7.2 the
   * number was scaled by the 16-unit viewBox, so the library's own default of
   * 1.4 drew a 1.23px line in a small button and a 2.28px line in a 26px
   * icon, and 55 call sites across 34 components each picked their own
   * number besides — measured at 380 icons over twelve routes, a 16px icon
   * was drawn at 1.30, 1.40 and 1.50px on the same screens.
   *
   * Setting it is for a glyph that genuinely needs a different pen, not for
   * correcting the size.
   */
  readonly strokeWidth = input(1.4);
  /** Optional status dot overlaid on the glyph (object state). */
  readonly badge = input<StrctIconBadge>('none');
  /**
   * A mode the operator chose, drawn in its own (bottom-end) corner so it
   * never displaces the health badge, which keeps the top one.
   */
  readonly mode = input<StrctIconMode>('none');
  /**
   * The object's own power, drawn in the bottom-end corner beside the glyph:
   * `running` (a play disc), `paused` (two bars), `off` (a stop square). It
   * is a second mark, not the badge's: an alarmed machine can say both that
   * it is alarmed and that it is off. A `mode` takes the same corner and
   * wins when both are set.
   */
  readonly lifecycle = input<'none' | 'running' | 'paused' | 'off'>('none');
  /** The mode's words, joined to the icon's name when it has one (i18n). */
  readonly modeLabel = input<(mode: StrctIconMode) => string>((mode) =>
    mode === 'maintenance'
      ? 'in maintenance'
      : mode === 'maintenanceEntering'
        ? 'entering maintenance'
        : '',
  );
  /** Accessible label for the icon. When empty the icon is hidden from assistive tech. */
  readonly ariaLabel = input<string>('');
  /**
   * A count on the icon's top end corner — "a bell with seven alarms says 7".
   * `null` or `0` draws nothing, and a count replaces `badge` (an icon says one
   * thing at a time). Above `countMax` it reads "99+".
   */
  readonly count = input<number | null>(null);
  /** The highest number shown in full; above it the badge reads "<max>+". */
  readonly countMax = input(99);
  /** Badge tone — `--{status}` background with `--inv` text. */
  readonly countStatus = input<StrctStatus>('critical');
  /**
   * How the count reads to assistive tech, appended to `ariaLabel` (so an icon
   * with no label stays decorative and the count belongs to its button).
   */
  readonly countLabel = input<(n: number) => string>((n) => `${n} new`);

  /** The badge's text, or null when there is nothing to say. */
  protected readonly countText = computed(() => {
    const n = this.count();
    if (n == null || n <= 0) return null;
    const max = this.countMax();
    return n > max ? `${max}+` : String(n);
  });
  /** 1.2em of the icon size, floored at 14px, as the badge's box. */

  /** The mode as drawn. */
  readonly shownMode = computed<StrctIconMode>(() => this.mode());

  /** The badge as drawn. */
  readonly shownBadge = computed<StrctIconBadge>(() => this.badge());

  /** The size in pixels, whether it was given as a number or as a name. */
  protected readonly sizePx = computed<number | undefined>(() => {
    const given = this.size();
    if (given === undefined) return undefined;
    return typeof given === 'number' ? given : ICON_SIZES[given];
  });

  /** The tone the glyph is drawn in, or null for whatever it inherits. */
  protected readonly statusColor = computed<string | null>(() => {
    const status = this.status();
    return status === 'neutral' ? null : `var(--${status})`;
  });

  /** The label the glyph carries: its own, plus the count and the mode. */
  protected readonly accessibleLabel = computed(() => {
    const base = this.ariaLabel();
    if (!base) return base;
    const parts = [base];
    const mode = this.shownMode();
    if (mode !== 'none') parts.push(this.modeLabel()(mode));
    const n = this.count();
    if (n != null && n > 0) parts.push(this.countLabel()(n));
    // A count and a mode want the same corner: the count wins, and dev mode
    // says so once, as an unknown icon name does.
    if (n != null && n > 0 && mode !== 'none' && isDevMode() && !warnedCountOverMode) {
      warnedCountOverMode = true;
      console.warn(
        `[strct-icon] count and mode both ask for the top-end corner — ` +
          `the count is drawn. Put the mode on the object's own icon instead.`,
      );
    }
    return parts.filter(Boolean).join(', ');
  });

  /** The effective name: `strictName` wins when set. */
  protected readonly iconName = computed(() => this.strictName() ?? this.name());

  /** True when the named icon is a full-SVG (raw) icon registered by the app. */
  protected readonly isRaw = computed(() =>
    Object.prototype.hasOwnProperty.call(STRCT_RAW_ICONS, this.iconName()),
  );

  protected readonly svg = computed<SafeHtml>(() => {
    const name = this.iconName();
    const glyph = STRCT_ICONS[name];
    if (
      name !== '' &&
      glyph === undefined &&
      !this.isRaw() &&
      isDevMode() &&
      !warnedUnknownIcons.has(name)
    ) {
      warnedUnknownIcons.add(name);
      console.warn(
        `[strct-icon] Unknown icon name "${name}" — it will render empty. ` +
          `Built-in names are exported as STRCT_ICON_NAMES (type StrctIconName); ` +
          `custom icons must be added with registerStrctIcon().`,
      );
    }
    return this.sanitizer.bypassSecurityTrustHtml(glyph ?? '');
  });
  /**
   * The glyph as shapes, or `null` when it is not one this component models —
   * which sends it down the `[innerHTML]` branch instead. Reads `svg()` for
   * the unknown-name warning, so a bad name still says so exactly once.
   */
  protected readonly shapes = computed<StrctGlyphShape[] | null>(() => {
    this.svg();
    return parseGlyph(STRCT_ICONS[this.iconName()] ?? '');
  });

  protected readonly rawSvg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(STRCT_RAW_ICONS[this.iconName()] ?? ''),
  );
}
