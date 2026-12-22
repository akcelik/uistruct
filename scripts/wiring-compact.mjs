/**
 * FR-95: a wiring map with more devices than fit open at once.
 *
 * Reads the docs site's own case, 32 hosts of four adapters on four switches,
 * in Chrome: a closed device is one line with no ports, its cables land on its
 * head and fold into one line per device it reaches, the ones that do not
 * touch the open host are faint, and pressing a head opens the device under
 * focus that does not move. All of it is geometry, paint and real keys, so
 * none of it can be asked of jsdom.
 *
 *   node scripts/wiring-compact.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve(process.env.WIRING_COMPACT_ROOT ?? 'dist/showcase/browser');
const PORT = 4714;
const CDP = 9414;
/** The height the filed report asks 32 closed hosts to fit. */
const FITS = 900;
/** WCAG 2.5.8: the pitch a stacked pointer target needs. */
const TARGET = 24;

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
    '--window-size=1440,900',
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

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push(ok);
  console[ok ? 'log' : 'error'](`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const READ = `(() => {
  const map = document.querySelector('#wiring-compact strct-wiring .strct-wiring__map');
  const base = map.getBoundingClientRect();
  const rel = (r) => ({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top });
  const tone = (c) => (/--(neutral|accent|success|warning|critical)\\b/.exec(c) ?? [])[1];
  const nodes = [...map.querySelectorAll('.strct-wiring__node')].map((n) => {
    const head = n.querySelector('.strct-wiring__nodehead');
    const dot = head.querySelector('.strct-wiring__dot');
    const label = head.querySelector('.strct-wiring__nodelabel');
    return {
      id: n.getAttribute('data-wiring-node'),
      compact: n.classList.contains('strct-wiring__node--compact'),
      box: rel(n.getBoundingClientRect()),
      dot: dot && getComputedStyle(dot).backgroundColor,
      clipped: label.scrollWidth > label.clientWidth + 1,
      ports: [...n.querySelectorAll('[data-wiring-port]')].map((p) => ({ id: p.getAttribute('data-wiring-port'), box: rel(p.getBoundingClientRect()) })),
    };
  });
  const links = [...map.querySelectorAll('.strct-wiring__link')].map((p) => {
    const cs = getComputedStyle(p);
    const a = p.getPointAtLength(0);
    const b = p.getPointAtLength(p.getTotalLength());
    return { tone: tone(p.getAttribute('class')), stroke: cs.stroke, opacity: Number(cs.opacity), width: parseFloat(cs.strokeWidth), a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } };
  });
  const swatch = document.createElement('i');
  map.append(swatch);
  const colour = (v) => ((swatch.style.color = 'var(' + v + ')'), getComputedStyle(swatch).color);
  const tones = { success: colour('--success'), warning: colour('--warning'), critical: colour('--critical') };
  swatch.remove();
  const at = document.activeElement;
  return {
    height: base.height, width: base.width, nodes, links, tones,
    tags: [...map.querySelectorAll('[data-wiring-tag]')].map((t) => t.textContent.trim()),
    stops: map.querySelectorAll('[tabindex="0"]').length,
    focus: at?.getAttribute('data-wiring-head') ?? at?.getAttribute('data-wiring-port') ?? at?.tagName,
    expanded: at?.getAttribute('aria-expanded') ?? null,
    drawn: getComputedStyle(map.querySelector('.strct-wiring__links')).display !== 'none',
    said: [...map.querySelectorAll('.strct-wiring__nodehead .strct-wiring__sr')].map((s) => ({ text: s.textContent.trim(), w: s.getBoundingClientRect().width })),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const target = await cdpTarget();
const { send } = await connect(target.webSocketDebuggerUrl);
const size = (width) =>
  send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
await send('Page.enable');
await size(1440);
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/wiring` });
/** The map once two readings 100ms apart agree: a transition or a pending
 *  measurement is not a result. */
const settle = async () => {
  let last = '';
  for (let i = 0; i < 80; i++) {
    await sleep(100);
    const now = await evaluate(
      send,
      `document.querySelector('#wiring-compact .strct-wiring--measured') ? JSON.stringify(${READ}) : ''`,
    );
    if (now && now === last) return JSON.parse(now);
    last = now;
  }
  throw new Error('the compact map never settled');
};
const KEYS = {
  Enter: 13,
  ArrowDown: 40,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowLeft: 37,
  Home: 36,
  End: 35,
};
const press = async (key) => {
  const e = { key, code: key, windowsVirtualKeyCode: KEYS[key] };
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    ...e,
    ...(key === 'Enter' ? { text: '\r' } : {}),
  });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...e });
  return settle();
};
const click = async (id) => {
  const p = await evaluate(
    send,
    `(() => { const h = document.querySelector('[data-wiring-head="${id}"]'); h.scrollIntoView({ block: 'center' }); const r = h.getBoundingClientRect(); return { x: r.left + 30, y: r.top + r.height / 2 }; })()`,
  );
  for (const type of ['mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
  return settle();
};
/** Which device, and which port of it, an end of a line touches: on the edge
 *  of the card, at the centre of the row, within a pixel. */
const landsOn = (m, p) => {
  for (const n of m.nodes) {
    if (Math.min(Math.abs(p.x - n.box.l), Math.abs(p.x - n.box.r)) > 1) continue;
    const rows = n.compact ? [{ id: null, box: n.box }] : n.ports;
    const row = rows.find((r) => Math.abs((r.box.t + r.box.b) / 2 - p.y) <= 1);
    if (row) return { node: n.id, port: row.id };
  }
  return null;
};
const isHost = (id) => /^many-h/.test(id);

// ── Everything closed ────────────────────────────────────────────
await settle();
let m = await click('many-h7'); // the demo opens on one host: close it
console.log('\n32 hosts and 4 switches, all closed');
const hosts = m.nodes.filter((n) => isHost(n.id));
check(
  'every device is its head only',
  m.nodes.length === 36 && m.nodes.every((n) => n.compact && !n.ports.length),
);
check(`the map fits ${FITS}px`, m.height <= FITS, `${Math.round(m.height)}px`);
const pitch = Math.min(...hosts.slice(1).map((h, i) => h.box.t - hosts[i].box.t));
const gap = Math.min(...hosts.slice(1).map((h, i) => h.box.t - hosts[i].box.b));
check('no two heads overlap', gap > 0, `${gap.toFixed(1)}px apart`);
check(`a head is a ${TARGET}px target`, pitch >= TARGET, `one every ${pitch.toFixed(1)}px`);
check(
  'every name is whole',
  m.nodes.every((n) => !n.clipped),
);
const ends = m.links.map((l) => [landsOn(m, l.a), landsOn(m, l.b)]);
check(
  'every line runs from a head to a head',
  ends.every(([a, b]) => a && b && isHost(a.node) !== isHost(b.node)),
);
const per = hosts.map(
  (h) =>
    new Set(
      ends.filter((e) => e.some((x) => x?.node === h.id)).map((e) => e.map((x) => x.node).join()),
    ).size,
);
check(
  'a host draws one line per switch it reaches',
  m.links.length === 64 && per.every((n) => n === 2),
  `${m.links.length} lines for 128 cables`,
);
check(
  'every line is faint and thin',
  m.links.every((l) => l.opacity < 0.5 && l.width < 1.5),
  `opacity ${m.links[0].opacity}, ${m.links[0].width}px`,
);
check('no line carries a label', m.tags.length === 0, `${m.tags.length}`);
for (const [id, tone] of [
  ['many-h7', 'critical'],
  ['many-h21', 'warning'],
  ['many-h1', 'success'],
]) {
  const n = hosts.find((h) => h.id === id);
  check(
    `${id}: its head wears its worst port's tone`,
    n.dot === m.tones[tone],
    `${n.dot}, --${tone} ${m.tones[tone]}`,
  );
  const mine = m.links.filter((_, i) => ends[i].some((e) => e.node === id));
  const worst = mine.filter((l) => l.stroke === m.tones[tone]).length;
  check(
    `${id}: and so does the line of that cable`,
    worst === (tone === 'success' ? 2 : 1),
    mine.map((l) => l.tone).join(', '),
  );
}

// ── Opened from the keyboard ─────────────────────────────────────
console.log('\nOpened with the keyboard');
await evaluate(send, `document.querySelector('[data-wiring-head="many-h1"]').focus()`);
m = await press('ArrowDown');
check('↓ goes from one closed device to the next', m.focus === 'many-h2', m.focus);
m = await press('End');
check('End goes to the last of the column', m.focus === 'many-h32', m.focus);
await evaluate(send, `document.querySelector('[data-wiring-head="many-h7"]').focus()`);
m = await press('ArrowRight');
check('→ lands on the head of the closed switch', m.focus === 'many-s0', m.focus);
await evaluate(send, `document.querySelector('[data-wiring-head="many-h7"]').focus()`);
m = await press('Enter');
check(
  'Enter opens the device and focus stays on it',
  m.focus === 'many-h7' && m.expanded === 'true',
  `${m.focus}, aria-expanded ${m.expanded}`,
);
check('the map is still one tab stop', m.stops === 1, `${m.stops}`);
const open = m.nodes.filter((n) => !n.compact);
check(
  'the host and the two switches it lands on are open',
  open.map((n) => n.id).join() === 'many-h7,many-s0,many-s1',
  open.map((n) => n.id).join(),
);
const strong = m.links.filter((l) => l.opacity === 1);
const strongEnds = strong.map((l) => [landsOn(m, l.a), landsOn(m, l.b)]);
check(
  'its four cables are at full strength, port to port',
  strong.length === 4 && strongEnds.every(([a, b]) => a?.port && b?.port),
  `${strong.length} at full strength`,
);
const reached = new Set(
  m.links.flatMap((l) => [landsOn(m, l.a), landsOn(m, l.b)]).map((e) => e?.port),
);
const idle = open.flatMap((n) => n.ports).filter((p) => !reached.has(p.id));
check(
  'every port an open device shows has a line',
  idle.length === 0,
  idle.map((p) => p.id).join(),
);
check(
  'the other 31 hosts keep a faint line per switch',
  m.links.length === 66 && m.links.filter((l) => l.opacity < 0.5).length === 62,
  `${m.links.length} lines`,
);
check('only the cable being read says its words', m.tags.join() === 'PFC 3 ≠ 4', m.tags.join());
m = await press('ArrowDown');
check('↓ goes from the open head to its first port', m.focus === 'many-c24', m.focus);
m = await click('many-h20');
check(
  'a click opens another and closes the first',
  m.nodes
    .filter((n) => !n.compact && isHost(n.id))
    .map((n) => n.id)
    .join() === 'many-h20',
);

// ── A phone ──────────────────────────────────────────────────────
console.log('\n390px wide');
await size(390);
m = await settle();
check(
  'the lines are gone and each head says where it lands',
  !m.drawn && m.said.every((s) => s.w > 40 && /→/.test(s.text)),
  m.said[0]?.text,
);
check('nothing runs off the page', m.overflow <= 0, `${m.overflow}px`);

await closeChrome();
server.close();
const failed = checks.filter((ok) => !ok).length;
if (failed) {
  console.error(`\n✗ ${failed} of ${checks.length} wiring-compact checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} wiring-compact checks passed.`);
process.exit(0);
