/**
 * A popup inside a dialog closes with the pointer, and a field that wraps is
 * as tall as what it holds.
 *
 * Three defects HyperStruct reported from the field (BUG-87-01/02/03), all in
 * one place because that is where the operator met them: the Scope step of a
 * token wizard, a `multiple` combobox in a modal.
 *
 *  - 87-01 the dialog carried `(click)="$event.stopPropagation()"`, so no
 *    click inside a modal reached `document` — and thirteen components close
 *    their popup from a `@HostListener('document:click')`. A `multiple`
 *    combobox, which keeps its list open while picking by design, had no
 *    pointer way out at all.
 *  - 87-02 the global `.strct-control:not(textarea)` rule held the wrapping
 *    field at one line's height with no block padding, so a second row of
 *    chips wrapped outside the field, over the hint below it.
 *  - 87-03 the caret was `pointer-events: none`, so a click on it landed on
 *    the field, which only focuses the input — nothing, when the input is
 *    already focused, which it is whenever the list is open.
 *
 * None of the three can be asked of jsdom: two are layout, and the third is
 * what a real pointer at real coordinates hits. So they are asked of Chrome,
 * on the docs site's own dialog-with-popups demo, with seven scope objects
 * chosen the way the operator chose them.
 *
 *   ng build showcase && node scripts/combobox-multi.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4727;
const CDP = 9427;

if (!existsSync(ROOT)) {
  console.error(`Missing ${ROOT} — run: npx ng build showcase`);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  let p = resolve(join(ROOT, rel));
  if (p !== ROOT && !p.startsWith(ROOT + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (!existsSync(p) || statSync(p).isDirectory()) p = join(ROOT, 'index.html');
  res.setHeader('Content-Type', MIME[extname(p)] ?? 'application/octet-stream');
  createReadStream(p).pipe(res);
}).listen(PORT, '127.0.0.1'); // loopback only

const chromeBin =
  process.env.CHROME_BIN ??
  ['google-chrome', 'google-chrome-stable', 'chromium-browser', 'chromium'].find((b) => {
    try {
      execSync(`command -v ${b}`, { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  });
if (!chromeBin) {
  console.error('No Chrome/Chromium binary found (set CHROME_BIN).');
  process.exit(1);
}
// Chrome clears its own scoped profile only when it exits by itself, and this
// script kills it. Hand it a directory we own and wait for it to be gone.
const profileDir = mkdtempSync(join(tmpdir(), 'strct-gate-'));
const dropProfile = () => {
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    /* best effort — a stray temp directory must not fail a gate */
  }
};
async function closeChrome() {
  const gone = new Promise((r) => chrome.once('exit', r));
  chrome.kill('SIGTERM');
  await Promise.race([gone, sleep(5000)]);
  dropProfile();
}
process.on('exit', () => {
  chrome.kill('SIGKILL');
  dropProfile();
});

const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${CDP}`,
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1600,1400',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdpTarget() {
  for (let i = 0; i < 120; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch {
      /* retry until Chrome is up */
    }
    await sleep(250);
  }
  throw new Error('Chrome never exposed a page target.');
}

function connect(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let i = 0;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const id = ++i;
      pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  return new Promise((res) => (ws.onopen = () => res({ send })));
}

async function evaluate(send, expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

/** The dialog as it stands: the field, its chips, the hint under it, the popups. */
const STATE = `(() => {
  const box = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1),
             top: +b.top.toFixed(1), bottom: +b.bottom.toFixed(1),
             left: +b.left.toFixed(1), right: +b.right.toFixed(1) };
  };
  const dialog = document.querySelector('.demo-popup-modal');
  if (!dialog) return { open: false };
  const field = dialog.querySelector('.strct-cbx__field--multi');
  const hint = dialog.querySelector('.strct-field__hint') ?? dialog.querySelector('.demo-popup-hint');
  const caret = dialog.querySelector('.strct-cbx__caret');
  return {
    open: true,
    dialog: box(dialog),
    field: field
      ? {
          box: box(field),
          scrollH: field.scrollHeight,
          offsetH: field.offsetHeight,
          controlH: getComputedStyle(field).getPropertyValue('--control-h').trim(),
          height: getComputedStyle(field).height,
          padTop: getComputedStyle(field).paddingTop,
          chips: [...field.querySelectorAll('.strct-cbx__chip')].map((c) => ({
            label: c.textContent.trim(),
            box: box(c),
          })),
        }
      : null,
    caret: caret ? { box: box(caret), pointerEvents: getComputedStyle(caret).pointerEvents } : null,
    hint: hint ? { text: hint.textContent.trim(), box: box(hint) } : null,
    list: !!dialog.querySelector('.strct-cbx__menu'),
    listOptions: [...dialog.querySelectorAll('.strct-cbx__menu .strct-cbx__opt')].map((o) =>
      o.textContent.trim(),
    ),
    dropdown: !!document.querySelector('.strct-dd__menu'),
    paragraph: box(dialog.querySelector('.demo-popup-hint')),
  };
})()`;

const checks = [];
const problems = [];
const check = (ok, line) => {
  checks.push(ok);
  if (!ok) problems.push(line);
};
let seen = 0;
const note = (line) => {
  const ok = problems.length === seen;
  seen = problems.length;
  console.log(`${ok ? '✓' : '✗'} ${line}`);
};
let up = false;

try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  up = true;

  const viewport = async (width, height = 1100) =>
    send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

  await viewport(1500);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/modal` });
  for (let i = 0; i < 120; i++) {
    if (await evaluate(send, `!!document.querySelector('[data-anchor="modal-popups"], #modal-popups')`))
      break;
    await sleep(200);
  }

  const read = () => evaluate(send, STATE);
  const clickBox = async (b) => {
    const x = Math.round(b.left + b.w / 2);
    const y = Math.round(b.top + b.h / 2);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(240);
    return read();
  };
  const clickSel = async (sel) => {
    const b = await evaluate(
      send,
      `(() => { const el = ${sel};
         if (!el) return null;
         el.scrollIntoView({ block: 'center' });
         const r = el.getBoundingClientRect();
         return { left: r.left, top: r.top, w: r.width, h: r.height }; })()`,
    );
    if (!b) return null;
    return clickBox(b);
  };
  const key = async (k, code, vk) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
    await sleep(240);
    return read();
  };
  const px = (v) => Number.parseFloat(v);

  // ── The dialog, and the field as the operator filled it ─────────────────
  let s = await clickSel(
    `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('Open a dialog with popups'))`,
  );
  check(!!s && s.open, 'the demo button opened no dialog — the gate cannot ask anything');
  if (!s?.open) throw new Error('no dialog');
  check(!!s.field, 'the dialog holds no multiple combobox');
  check(s.field?.chips.length === 1, `the field starts with ${s.field?.chips.length} chips, expected 1`);

  // Choose the rest the way the operator did: open the list, click each entry.
  s = await clickBox(s.field.box);
  check(s.list, 'a click on the field did not open the list');
  const wanted = [
    'virtual-machines:write',
    'hosts:read',
    'networks:read',
    'datastores:read',
    'backup-jobs:run',
    'audit-log:read',
  ];
  for (const label of wanted) {
    s = await clickSel(
      `[...document.querySelectorAll('.demo-popup-modal .strct-cbx__menu .strct-cbx__opt')]` +
        `.find((o) => o.textContent.trim() === ${JSON.stringify(label)})`,
    );
    if (!s) break;
  }
  s = await read();
  check(
    s.field?.chips.length === 7,
    `seven scope objects were picked and the field shows ${s.field?.chips.length} chips`,
  );
  check(s.list, 'the list closed while picking — a multiple combobox keeps it open by design');
  note(
    `picking: ${s.field?.chips.length} chips in the field, list still open ` +
      `(${s.listOptions.length} entries)`,
  );

  // ── BUG-87-02: the field is as tall as what it holds ────────────────────
  const f = s.field;
  const rows = new Set(f.chips.map((c) => Math.round(c.box.top))).size;
  check(rows >= 2, `the seven chips sit on ${rows} row(s) — this case needs them to wrap`);
  check(
    f.scrollH <= f.offsetH,
    `the field is ${f.offsetH}px tall and holds ${f.scrollH}px of content: ` +
      `${f.scrollH - f.offsetH}px of it is outside the field`,
  );
  check(
    f.height === 'auto' || px(f.height) > px(f.controlH || '32px'),
    `the field stands at ${f.height} against a control height of ${f.controlH} while wrapping`,
  );
  check(px(f.padTop) >= 3, `the field's block padding is ${f.padTop}, so the chips touch its border`);
  const spilling = f.chips.filter((c) => c.box.bottom > f.box.bottom + 1);
  check(
    spilling.length === 0,
    `${spilling.length} chip(s) hang below the field — e.g. "${spilling[0]?.label}" ends at ` +
      `${spilling[0]?.box.bottom} against the field's ${f.box.bottom}`,
  );
  check(
    !!s.hint && s.hint.box.top >= f.box.bottom - 1,
    `the hint "${s.hint?.text?.slice(0, 24)}…" starts at ${s.hint?.box.top}, above the field's ` +
      `bottom edge at ${f.box.bottom} — the chips are sitting on it`,
  );
  note(
    `height: ${rows} rows of chips in a field ${f.offsetH}px tall (content ${f.scrollH}px, ` +
      `control height ${f.controlH}, block padding ${f.padTop}); the hint below starts at ` +
      `${s.hint?.box.top} against the field's bottom at ${f.box.bottom}`,
  );

  // ── BUG-87-03: the caret is a hit target, and it closes ─────────────────
  check(
    s.caret?.pointerEvents !== 'none',
    `the caret computes pointer-events: ${s.caret?.pointerEvents}, so no click can reach it`,
  );
  s = await clickBox(s.caret.box);
  check(!s.list, 'a click at the caret\'s own coordinates did not close the list');
  note(
    `caret: pointer-events ${s.caret?.pointerEvents}, and a click on it at ` +
      `x=${Math.round(s.caret.box.left + s.caret.box.w / 2)} left the list ` +
      `${s.list ? 'open' : 'shut'}`,
  );

  // ── BUG-87-01: a click elsewhere in the dialog closes the popup ─────────
  // The dialog's own heading, which is where the operator clicked. Not the
  // paragraph under the field: an open list is drawn over it, so a click aimed
  // there lands on the list, as any popup over any content.
  s = await clickBox(s.field.box);
  check(s.list, 'the list would not reopen for the next question');
  s = await clickSel(`document.querySelector('.demo-popup-modal .strct-modal__title')`);
  check(s?.list === false, "a click on the dialog's heading did not close the list");
  check(s?.open === true, 'that click closed the whole dialog, not just the list');
  note(
    `elsewhere: a click on the dialog's heading left the list ${s.list ? 'open' : 'shut'} ` +
      `and the dialog ${s.open ? 'open' : 'gone'}`,
  );

  // The dropdown in the same dialog, which closes the same way.
  s = await clickSel(
    `[...document.querySelectorAll('.demo-popup-modal button')].find((b) => b.textContent.trim() === 'Expiry')`,
  );
  check(s.dropdown, 'the dropdown in the dialog did not open');
  s = await clickSel(`document.querySelector('.demo-popup-modal .strct-modal__title')`);
  check(s?.dropdown === false, 'a click elsewhere in the dialog did not close the dropdown');
  note(`dropdown: opened, and a click elsewhere in the dialog left it ${s.dropdown ? 'open' : 'shut'}`);

  // ── What must not have changed: Escape, and the backdrop ────────────────
  s = await clickBox(s.field.box);
  check(s.list, 'the list would not reopen for the Escape question');
  s = await key('Escape', 'Escape', 27);
  check(!s.list, 'Escape no longer closes the list');
  check(s.open, 'Escape closed the dialog as well as the list');
  // This dialog is not dismissible, which is right for one that creates a
  // token: a stray click on the backdrop must not throw the form away. That
  // is also why the operator had so little to work with — Escape and a pick
  // were the only exits a popup had inside it.
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 8, y: 8, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 8, y: 8, button: 'left', clickCount: 1 });
  await sleep(260);
  s = await read();
  check(s?.open === true, 'a click on the backdrop closed a dialog that is not dismissible');
  s = await clickSel(
    `[...document.querySelectorAll('.demo-popup-modal button')].find((b) => b.textContent.trim() === 'Cancel')`,
  );
  check(s?.open === false, 'Cancel did not close the dialog');
  note(
    'unchanged: Escape closes the list and not the dialog, the backdrop closes neither ' +
      '(not dismissible), and Cancel closes the dialog',
  );

  // ── And at phone width, where there is far more wrapping to hold ───────
  await viewport(420, 900);
  await sleep(400);
  s = await clickSel(
    `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('Open a dialog with popups'))`,
  );
  check(!!s?.field, 'the dialog did not reopen at 420px');
  const narrow = s.field;
  const narrowRows = new Set(narrow.chips.map((c) => Math.round(c.box.top))).size;
  check(
    narrowRows > rows,
    `at 420px the chips sit on ${narrowRows} row(s) against ${rows} at 1500px — nothing wrapped further`,
  );
  check(
    narrow.scrollH <= narrow.offsetH,
    `at 420px the field is ${narrow.offsetH}px tall and holds ${narrow.scrollH}px of content ` +
      `(${narrow.scrollH - narrow.offsetH}px outside it)`,
  );
  const spillNarrow = narrow.chips.filter((c) => c.box.bottom > narrow.box.bottom + 1);
  check(spillNarrow.length === 0, `${spillNarrow.length} chip(s) hang below the field at 420px`);
  check(
    !!s.hint && s.hint.box.top >= narrow.box.bottom - 1,
    `at 420px the hint starts at ${s.hint?.box.top}, above the field's bottom at ${narrow.box.bottom}`,
  );
  note(
    `at 420px: ${narrowRows} rows of chips in a field ${narrow.offsetH}px tall, hint at ` +
      `${s.hint?.box.top} against the field's bottom at ${narrow.box.bottom}`,
  );
} finally {
  if (up) {
    try {
      await closeChrome();
    } catch {
      chrome.kill('SIGKILL');
      dropProfile();
    }
  }
  server.close();
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks.length} combobox-multi checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} combobox-multi checks passed.`);
