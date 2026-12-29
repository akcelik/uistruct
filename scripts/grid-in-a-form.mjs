/**
 * A grid inside a form, and the defaults a grid should not leave to its app.
 *
 * FR-98 to FR-103, filed by HyperStruct on 8.10.0. One of them cost a firewall
 * rule nobody asked for: Enter in a number cell committed the cell and then
 * submitted the form around the grid, which presses that form's first submit
 * button, and a `<button strct-button>` without a type was one. None of this
 * can be seen in jsdom, which neither submits a form on Enter nor lays
 * anything out. So this gate types into the docs site's own grid in Chrome,
 * with real key events, and reads:
 *
 *   enter     Enter in an open text, number and select cell commits the cell,
 *             the form's submit never fires and no button is pressed; after
 *             it the cell has the focus, no editor is open, and the arrow
 *             keys move on from there (FR-100-01, -02).
 *   type      a strct-button that states no type is type="button", and one
 *             that says "submit" still submits (FR-100-03).
 *   bar       a text button, an icon button and a button with a trailing icon
 *             in the action bar, with no style of the app's, have equal tops
 *             and equal gaps; an action bar whose own class says
 *             `display: grid` still gets a grid (FR-101-01).
 *   blank     a blank cell's text starts where the value above it starts in a
 *             start-aligned column and ends where it ends in an end-aligned
 *             one, in both densities (FR-103-01).
 *   chooser   with twenty columns every box is named after its column, the
 *             menu lies inside the window for a grid near its top and for one
 *             at its bottom, and the first and last entry can be reached by
 *             the pointer and by Tab (FR-102-01, -02).
 *   corners   a bounded grid with no toolbar and no footer clips its rows to
 *             the frame's rounded corners, and one with both stays square
 *             inside (FR-98-01).
 *
 *   ng build showcase && node scripts/grid-in-a-form.mjs
 */
import { startGate, evaluate, settled, until } from './lib/browser.mjs';

const { PORT, server, closeChrome, openWindow } = await startGate({
  flags: ['--hide-scrollbars', '--window-size=1440,900'],
});
const { send } = await openWindow();
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
const size = (width, height) =>
  send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
await size(1440, 900);

const ROUTE = '/components/datagrid';
const FORM = `document.querySelector('form.dg-form')`;
const BARE = `document.querySelector('strct-datagrid[data-bare]')`;

const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok: !!ok, detail });
const calm = () =>
  evaluate(
    send,
    `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 60))))`,
  );

const load = async () => {
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${ROUTE}` });
  await settled(
    send,
    `document.readyState === 'complete' && ${FORM} ? document.querySelectorAll('app-root *').length : -1`,
    { quiet: 400, ready: (n) => n > 40 },
  );
  await evaluate(
    send,
    `(document.head.insertAdjacentHTML('beforeend', '<style>*, *::before, *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }</style>'), 1)`,
  );
};

const rectOf = (expr) =>
  evaluate(
    send,
    `(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`,
  );
const click = async (expr, clickCount = 1) => {
  const p = await rectOf(expr);
  if (!p) throw new Error(`nothing to click: ${expr}`);
  for (let n = 1; n <= clickCount; n++) {
    await send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      ...p,
      button: 'left',
      clickCount: n,
    });
    await send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      ...p,
      button: 'left',
      clickCount: n,
    });
  }
  return calm();
};
const KEYS = {
  Enter: ['Enter', 13, '\r'],
  Tab: ['Tab', 9],
  ArrowDown: ['ArrowDown', 40],
  Escape: ['Escape', 27],
};
const key = async (name, modifiers = 0) => {
  const [code, vk, text] = KEYS[name];
  await send('Input.dispatchKeyEvent', {
    type: text ? 'keyDown' : 'rawKeyDown',
    key: name,
    code,
    windowsVirtualKeyCode: vk,
    modifiers,
    ...(text ? { text } : {}),
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: name,
    code,
    windowsVirtualKeyCode: vk,
    modifiers,
  });
  return calm();
};
const type = async (text) => {
  await send('Input.insertText', { text });
  return calm();
};

/** What the form says happened to it, and where the focus is. */
const state = () =>
  evaluate(
    send,
    `(() => {
      const form = ${FORM};
      const echo = form.querySelector('[data-form-echo]').textContent.replace(/\\s+/g, ' ').trim();
      const a = document.activeElement;
      const td = a?.closest?.('td');
      return {
        submits: Number(/submitted (\\d+)/.exec(echo)?.[1]),
        adds: Number(/pressed (\\d+)/.exec(echo)?.[1]),
        echo,
        editors: form.querySelectorAll('.strct-dg__editinput, .strct-dg__editnumber, .strct-dg__editselect').length,
        focus: a === document.body ? 'body' : a?.tagName === 'TD' ? 'cell' : (a?.className || a?.tagName),
        row: td ? [...td.parentElement.parentElement.children].indexOf(td.parentElement) : -1,
        cell: td ? td.textContent.trim() : '',
      };
    })()`,
  );
const cell = (row, col) =>
  `${FORM}.querySelectorAll('tbody tr')[${row}].querySelectorAll('td')[${col}]`;

await load();

// ── type: what the buttons are ───────────────────────────────────
{
  const types = await evaluate(
    send,
    `[...${FORM}.querySelectorAll('button.strct-btn')].map((b) => [b.textContent.trim() || b.getAttribute('aria-label'), b.getAttribute('type')])`,
  );
  const untyped = types.filter(([, t]) => t !== 'button' && t !== 'submit');
  check(
    'type: every strct-button in the form states a type',
    types.length >= 4 && !untyped.length,
    JSON.stringify(types),
  );
  check(
    'type: "Add rule" is a button, "Save" a submit',
    types.find(([n]) => n === 'Add rule')?.[1] === 'button' &&
      types.find(([n]) => n === 'Save')?.[1] === 'submit',
  );
}

// ── enter: a number cell ─────────────────────────────────────────
{
  await click(cell(0, 2), 2);
  await until(send, `!!${FORM}.querySelector('.strct-dg__editnumber input')`);
  await evaluate(send, `(${FORM}.querySelector('.strct-dg__editnumber input').select(), 1)`);
  await type('2222');
  await key('Enter');
  await calm();
  const s = await state();
  check(
    'enter (number): the cell is committed',
    /Port of SSH from jump host → 2222/.test(s.echo),
    s.echo,
  );
  check('enter (number): the form is not submitted', s.submits === 0, `submitted ${s.submits}`);
  check('enter (number): no button is pressed', s.adds === 0, `Add rule pressed ${s.adds}`);
  check('enter (number): no editor is left open', s.editors === 0, `${s.editors} open`);
  check(
    'enter (number): the cell has the focus',
    s.focus === 'cell' && s.cell === '2222',
    `${s.focus} "${s.cell}"`,
  );
}

// ── enter: a text cell ───────────────────────────────────────────
{
  await click(cell(1, 0), 2);
  await until(send, `!!${FORM}.querySelector('.strct-dg__editinput')`);
  await evaluate(send, `(${FORM}.querySelector('.strct-dg__editinput').select(), 1)`);
  await type('DNS outbound');
  await key('Enter');
  await calm();
  const s = await state();
  check(
    'enter (text): the cell is committed',
    /Rule of DNS out → DNS outbound/.test(s.echo),
    s.echo,
  );
  check(
    'enter (text): the form is not submitted and no button is pressed',
    s.submits === 0 && s.adds === 0,
    s.echo,
  );
  check('enter (text): no editor is left open', s.editors === 0, `${s.editors} open`);
  check(
    'enter (text): the cell has the focus, not the page',
    s.focus === 'cell' && s.row === 1,
    `${s.focus}, row ${s.row}`,
  );
  await key('ArrowDown');
  const moved = await state();
  check(
    'enter (text): the arrow keys move on from there',
    moved.focus === 'cell' && moved.row === 2,
    `${moved.focus}, row ${moved.row}`,
  );
}

// ── enter: a select cell ─────────────────────────────────────────
{
  await click(cell(4, 1), 2);
  await until(send, `!!${FORM}.querySelector('.strct-dg__editselect')`);
  await calm();
  // The first arrow opens the list on the value the cell holds, the second
  // moves to the next one, and Enter takes it.
  await key('ArrowDown');
  await key('ArrowDown');
  await key('Enter');
  await calm();
  const s = await state();
  check(
    'enter (select): the cell is committed',
    /Protocol of Legacy RPC → udp/.test(s.echo),
    s.echo,
  );
  check(
    'enter (select): the form is not submitted and no button is pressed',
    s.submits === 0 && s.adds === 0,
    s.echo,
  );
  await key('Escape');
}

// ── type: a submit button still submits, and Enter on it is the one way in ──
{
  await evaluate(
    send,
    `([...${FORM}.querySelectorAll('button')].find((b) => b.type === 'submit').focus(), 1)`,
  );
  await key('Enter');
  const s = await state();
  check(
    'type: Enter on the type="submit" button submits the form once',
    s.submits === 1 && s.adds === 0,
    s.echo,
  );
}

// ── bar: the action bar lays its children out ────────────────────
{
  const bar = await evaluate(
    send,
    `(() => {
      const bar = ${FORM}.querySelector('[strctDatagridActionBar]');
      const kids = [...bar.children].map((b) => b.getBoundingClientRect());
      const cs = getComputedStyle(bar);
      document.head.insertAdjacentHTML('beforeend', '<style>.gate-own-grid { display: grid; }</style>');
      bar.classList.add('gate-own-grid');
      const own = getComputedStyle(bar).display;
      bar.classList.remove('gate-own-grid');
      return {
        tops: kids.map((r) => r.top),
        middles: kids.map((r) => r.top + r.height / 2),
        gaps: kids.slice(1).map((r, i) => r.left - kids[i].right),
        display: cs.display, own, cls: bar.className,
      };
    })()`,
  );
  const spread = (a) => Math.max(...a) - Math.min(...a);
  check('bar: three children', bar.tops.length === 3, `${bar.tops.length}`);
  check('bar: the app gave it no class of its own', bar.cls === '', bar.cls);
  check(
    'bar: the buttons have equal tops',
    spread(bar.tops) < 0.5,
    bar.tops.map((t) => t.toFixed(1)).join(' / '),
  );
  check(
    'bar: the gaps between them are equal and not zero',
    bar.gaps.every((g) => g > 3) && spread(bar.gaps) < 0.5,
    bar.gaps.map((g) => g.toFixed(1)).join(' / '),
  );
  check(
    'bar: a class of the app that says display: grid still gets a grid',
    bar.own === 'grid',
    bar.own,
  );
}

// ── blank: a blank cell lines up ─────────────────────────────────
for (const density of ['comfortable', 'compact']) {
  const r = await evaluate(
    send,
    `(() => {
      const host = ${BARE};
      host.classList.toggle('strct-dg-host--compact', ${JSON.stringify(density)} === 'compact');
      const text = (td) => { const w = document.createTreeWalker(td, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.trim()) { const g = document.createRange(); g.selectNodeContents(n); const t = n.data; g.setStart(n, t.length - t.trimStart().length); g.setEnd(n, t.trimEnd().length); return g.getBoundingClientRect(); } return null; };
      const rows = [...host.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')]);
      const col = (label) => [...host.querySelectorAll('thead th')].findIndex((th) => th.textContent.trim() === label);
      const [port, source] = [col('Port'), col('Source')];
      const pick = (c, blank) => text(rows.find((tds) => !!tds[c].querySelector('.strct-dg__empty') === blank)[c]);
      const out = {
        start: [pick(source, false).left, pick(source, true).left],
        end: [pick(port, false).right, pick(port, true).right],
        pad: getComputedStyle(host.querySelector('.strct-dg__empty')).paddingLeft,
      };
      host.classList.remove('strct-dg-host--compact');
      return out;
    })()`,
  );
  check(
    `blank (${density}): it starts where a value starts in a start-aligned column`,
    Math.abs(r.start[0] - r.start[1]) < 0.75,
    `${r.start.map((v) => v.toFixed(1)).join(' / ')} (padding ${r.pad})`,
  );
  check(
    `blank (${density}): it ends where a value ends in an end-aligned column`,
    Math.abs(r.end[0] - r.end[1]) < 0.75,
    r.end.map((v) => v.toFixed(1)).join(' / '),
  );
}

// ── corners ──────────────────────────────────────────────────────
{
  const c = await evaluate(
    send,
    `(() => {
      const read = (host) => { const s = host.querySelector('.strct-dg__scroll'); const cs = getComputedStyle(s); const h = getComputedStyle(host);
        return { radii: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius].map(parseFloat), host: parseFloat(h.borderTopLeftRadius), clips: cs.overflowX !== 'visible' && cs.overflowY !== 'visible',
          toolbar: !!host.querySelector('.strct-dg__toolbar'), foot: !!host.querySelector('.strct-dg__foot'), table: getComputedStyle(host.querySelector('.strct-dg')).overflow }; };
      return { bare: read(${BARE}), full: read(${FORM}.querySelector('strct-datagrid')) };
    })()`,
  );
  check(
    'corners: the bare grid has neither toolbar nor footer, and its table cannot clip',
    !c.bare.toolbar && !c.bare.foot && c.bare.table === 'visible',
    JSON.stringify(c.bare),
  );
  check(
    'corners: its scroll container clips, at the frame radius less the 1px border',
    c.bare.clips && c.bare.radii.every((r) => r === c.bare.host - 1) && c.bare.host > 1,
    `${c.bare.radii.join(' / ')} inside ${c.bare.host}`,
  );
  check(
    'corners: a grid with a toolbar and a footer stays square inside',
    c.full.toolbar && c.full.foot && c.full.radii.every((r) => r === 0),
    c.full.radii.join(' / '),
  );
}

// ── chooser ──────────────────────────────────────────────────────
const CHOOSER_BTN = `${FORM}.querySelector('.strct-dg__actions button')`;
const MENU = `${FORM}.querySelector('.strct-dg__chooser-menu')`;
const readMenu = () =>
  evaluate(
    send,
    `(() => {
      const m = ${MENU}; if (!m) return null;
      const r = m.getBoundingClientRect();
      const boxes = [...m.querySelectorAll('input[type=checkbox]')];
      const reach = (el) => { el.scrollIntoView({ block: 'nearest' }); const r = m.getBoundingClientRect(); const b = el.getBoundingClientRect(); const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!hit && m.contains(hit) && b.top >= r.top - 0.5 && b.bottom <= r.bottom + 0.5; };
      const items = [...m.querySelectorAll('.strct-dg__chooser-item')];
      return {
        top: r.top, bottom: r.bottom, vh: innerHeight, scrolls: m.scrollHeight > m.clientHeight + 1,
        names: boxes.map((b) => b.getAttribute('aria-label')), labels: items.map((i) => i.textContent.trim()),
        first: reach(items[0]), last: reach(items.at(-1)),
      };
    })()`,
  );
// The docs site scrolls inside its own pane, not the window.
const PLACE = (target) => `(() => {
  const b = ${CHOOSER_BTN};
  let pane = b.parentElement;
  while (pane && !(/(auto|scroll)/.test(getComputedStyle(pane).overflowY) && pane.scrollHeight > pane.clientHeight)) pane = pane.parentElement;
  pane ??= document.scrollingElement;
  b.scrollIntoView({ block: 'center' });
  const want = ${target};
  pane.scrollTop += b.getBoundingClientRect().bottom - want;
  return { bottom: b.getBoundingClientRect().bottom, want };
})()`;
for (const [where, place] of [
  ['200px below the top of the window', PLACE('200')],
  [
    'at the bottom of the pane the page scrolls in',
    PLACE('pane.getBoundingClientRect().bottom - 12'),
  ],
]) {
  await size(1440, 760);
  await load();
  const placed = await evaluate(send, place);
  await calm();
  check(
    `chooser (${where}): the grid's footer is where the case says`,
    Math.abs(placed.bottom - placed.want) < 2,
    `the button's bottom is at ${placed.bottom.toFixed(0)} of 760, asked for ${placed.want.toFixed(0)}`,
  );
  const at = await evaluate(
    send,
    `(() => { const r = ${CHOOSER_BTN}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.top }; })()`,
  );
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: at.x,
    y: at.y,
    button: 'left',
    clickCount: 1,
  });
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: at.x,
    y: at.y,
    button: 'left',
    clickCount: 1,
  });
  await until(send, `!!${MENU}`).catch(async () => {
    const hit = await evaluate(
      send,
      `(() => { const e = document.elementFromPoint(${at.x}, ${at.y}); return e ? e.tagName + '.' + e.className : 'nothing'; })()`,
    );
    throw new Error(
      `chooser (${where}): the click at ${at.x},${at.y} opened nothing; it landed on ${hit}`,
    );
  });
  await calm();
  const m = await readMenu();
  check(
    `chooser (${where}): twenty boxes, each named after its column`,
    m.names.length === 20 && m.names.every((n, i) => n && n === m.labels[i]),
    `${m.names.length} boxes, ${m.names.filter(Boolean).length} named`,
  );
  check(
    `chooser (${where}): the menu lies inside the window`,
    m.top >= 0 && m.bottom <= m.vh,
    `${m.top.toFixed(0)} … ${m.bottom.toFixed(0)} of ${m.vh} (button at ${at.top.toFixed(0)})`,
  );
  check(
    `chooser (${where}): the first and the last entry can be reached with the pointer`,
    m.first && m.last,
    `first ${m.first}, last ${m.last}, scrolls ${m.scrolls}`,
  );
  // By keyboard: Tab from the button walks the boxes; the last one must be drawn inside the menu when it has the focus.
  await evaluate(send, `(${MENU}.scrollTop = 0, ${MENU}.querySelector('input').focus(), 1)`);
  for (let i = 0; i < 19; i++) await key('Tab');
  const tabbed = await evaluate(
    send,
    `(() => { const m = ${MENU}; const a = document.activeElement; const r = m.getBoundingClientRect(); const b = a.closest('.strct-dg__chooser-item')?.getBoundingClientRect();
      return { name: a.getAttribute('aria-label'), inside: !!b && b.top >= r.top - 0.5 && b.bottom <= r.bottom + 0.5 }; })()`,
  );
  check(
    `chooser (${where}): Tab reaches the last box and scrolls it into view`,
    tabbed.name === 'Expires' && tabbed.inside,
    JSON.stringify(tabbed),
  );
  const before = await evaluate(send, `${FORM}.querySelectorAll('thead th').length`);
  await click(`${MENU}.querySelectorAll('.strct-dg__chooser-item')[19]`);
  const after = await evaluate(send, `${FORM}.querySelectorAll('thead th').length`);
  check(
    `chooser (${where}): clicking a row flips its column exactly once`,
    after === before + 1,
    `${before} → ${after}`,
  );
}

await closeChrome();
server.close();

const failed = checks.filter((c) => !c.ok);
for (const c of checks)
  console.log(`  ${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? `  — ${c.detail}` : ''}`);
if (checks.length < 30) {
  console.error(
    `\n✗ only ${checks.length} checks ran — the gate did not reach the page it was built for.`,
  );
  process.exit(1);
}
if (failed.length) {
  console.error(`\n✗ ${failed.length} of ${checks.length} checks failed.`);
  process.exit(1);
}
console.log(
  `\n✓ ${checks.length} checks: Enter in a text, number and select cell commits the cell and submits nothing, an untyped ` +
    `button is a button, the action bar lays its children out, a blank cell lines up, the column chooser names its ` +
    `twenty boxes and stays inside the window, and a bare bounded grid keeps its corners.`,
);
