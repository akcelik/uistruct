/**
 * FR-96: a wiring map drawn as a patch panel.
 *
 * Reads the docs site's two cases in Chrome: four hosts of two adapters over
 * two switches, and eight hosts with one of everything that goes wrong over a
 * switch with a faceplate and one without. Where each cable starts and ends and
 * that it does so straight up and down, that nothing overlaps at the width the
 * report names, that the sockets and the labels under them are the ones asked
 * for, that four lines and five marks are told apart with the colour taken out
 * of the pixels, that picking a device redraws nothing, that the arrow keys
 * reach every stop, and what a screen reader is handed.
 *
 *   node scripts/wiring-panel.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';
import { PNG } from 'pngjs';

const ROOT = resolve(process.env.WIRING_PANEL_ROOT ?? 'dist/showcase/browser');
const PORT = 4728;
const CDP = 9428;
/** The width the filed report asks 8 hosts and two switches to fit. */
const FITS = 1200;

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
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push(ok);
  console[ok ? 'log' : 'error'](`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

/** One map, in its own coordinates. */
const READ = (id) => `(() => {
  const host = document.querySelector('#${id} strct-wiring');
  const map = host.querySelector('.strct-wiring__map');
  const base = map.getBoundingClientRect();
  const rel = (e) => { const r = e.getBoundingClientRect(); return { l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top }; };
  const nodes = [...map.querySelectorAll('.strct-wiring__node')].map((n) => ({
    id: n.dataset.wiringNode,
    row: [...map.querySelectorAll('.strct-wiring__col')].indexOf(n.closest('.strct-wiring__col')),
    box: rel(n),
    frame: getComputedStyle(n).borderTopColor + ' ' + getComputedStyle(n).boxShadow,
    name: (() => { const e = n.querySelector('.strct-wiring__nodelabel'); return { text: e.textContent.trim(), cut: e.scrollWidth > e.clientWidth + 1 }; })(),
    groups: [...n.querySelectorAll('.strct-wiring__group')].map((g) => ({ label: g.querySelector('.strct-wiring__grouplabel').textContent.trim(), box: rel(g), ports: [...g.querySelectorAll('[data-wiring-port]')].map((p) => p.dataset.wiringPort) })),
    cells: [...n.querySelectorAll('.strct-wiring__portrow')].map((c) => {
      const dot = c.querySelector('.strct-wiring__dot');
      const label = c.querySelector('.strct-wiring__portlabel:not(.strct-wiring__portlabel--own)');
      const mark = c.querySelector('.strct-wiring__mark');
      const text = document.createRange();
      text.selectNodeContents(label);
      return {
        port: c.querySelector('[data-wiring-port]')?.dataset.wiringPort ?? null,
        stop: !!c.querySelector('[tabindex]'),
        dot: rel(dot), fill: getComputedStyle(dot).backgroundColor,
        label: { text: label.textContent.trim(), box: rel(text), shown: getComputedStyle(label).opacity !== '0', size: parseFloat(getComputedStyle(label).fontSize), cut: getComputedStyle(label).overflowX === 'hidden' && label.scrollWidth > label.clientWidth + 1 },
        mark: mark && rel(mark), title: dot.getAttribute('title'),
      };
    }),
    ranges: [...n.querySelectorAll('.strct-wiring__range')].map((r) => ({ text: r.textContent.trim(), box: rel(r) })),
  }));
  const links = [...map.querySelectorAll('.strct-wiring__link')].map((p) => {
    const cs = getComputedStyle(p);
    const n = p.getTotalLength();
    const at = (d) => { const q = p.getPointAtLength(d); return { x: q.x, y: q.y }; };
    return { a: at(0), a1: at(2), m: at(n / 2), b1: at(n - 2), b: at(n), stroke: cs.stroke, width: Number(/[\\d.]+/.exec(cs.strokeWidth)[0]), opacity: Number(cs.opacity), dash: cs.strokeDasharray, cls: p.getAttribute('class') };
  });
  const swatch = document.createElement('i');
  document.body.append(swatch);
  swatch.style.color = 'var(--t1)';
  const t1 = getComputedStyle(swatch).color;
  swatch.remove();
  const f = document.activeElement;
  return {
    w: base.width, h: base.height, nodes, links, t1,
    scrolls: host.scrollWidth - host.clientWidth,
    stops: map.querySelectorAll('[tabindex="0"]').length,
    focus: f?.dataset?.wiringHead ?? f?.dataset?.wiringPort ?? f?.tagName,
    pressed: f?.getAttribute?.('aria-pressed') ?? null,
    drawn: getComputedStyle(map.querySelector('.strct-wiring__links')).display !== 'none',
  };
})()`;

const target = await cdpTarget();
const { send } = await connect(target.webSocketDebuggerUrl);
const size = (width, height = 1000) =>
  send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
await send('Page.enable');
// A focus ring and a card that opens on focus need a page that has it.
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});
await size(1600);
await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/components/wiring` });
/** A map once two readings agree: a pending measurement is not a result. */
const settle = async (id) => {
  let last = '';
  for (let i = 0; i < 80; i++) {
    await sleep(60);
    const now = await evaluate(
      send,
      `document.querySelector('#${id} .strct-wiring--measured .strct-wiring__link') && document.fonts.status === 'loaded' ? JSON.stringify(${READ(id)}) : ''`,
    );
    if (now && now === last) return JSON.parse(now);
    last = now;
  }
  throw new Error(`${id} never settled`);
};
await settle('wiring-panel');
await settle('wiring-faceplate');
/** The two paddings of the host are part of the width it is given. */
const width = (id, px) =>
  evaluate(
    send,
    `(() => { const h = document.querySelector('#${id} strct-wiring'); h.style.boxSizing = 'border-box'; h.style.width = '${px}px'; h.scrollIntoView({ block: 'center' }); })()`,
  );
const KEYS = {
  Enter: 13,
  ' ': 32,
  ArrowDown: 40,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowLeft: 37,
};
const press = async (key) => {
  const e = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: KEYS[key] };
  const text = key === 'Enter' ? { text: '\r' } : key === ' ' ? { text: ' ' } : {};
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...e, ...text });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...e });
  return evaluate(
    send,
    `document.activeElement.dataset.wiringHead ?? document.activeElement.dataset.wiringPort ?? ''`,
  );
};
const focus = (id, sel) =>
  evaluate(send, `document.querySelector('#${id} ${sel}').focus({ preventScroll: true })`);
const click = async (id, sel) => {
  const p = await evaluate(
    send,
    `(() => { const r = document.querySelector('#${id} ${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`,
  );
  for (const type of ['mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
};
const mid = (b) => (b.l + b.r) / 2;
const hits = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
const clash = (boxes) => boxes.some((a, i) => boxes.slice(i + 1).some((b) => hits(a, b)));
/** The port an end of a cable is on: at its socket's centre, on the edge of
 *  the device that faces the run. */
const landsOn = (m, p) => {
  for (const n of m.nodes) {
    if (Math.abs(p.y - (n.row === 0 ? n.box.b : n.box.t)) > 1) continue;
    const c = n.cells.find((c) => c.port && Math.abs(mid(c.dot) - p.x) <= 1);
    if (c) return { node: n.id, port: c.port };
  }
  return null;
};
const upright = (l) =>
  Math.abs(l.a.x - l.a1.x) < 0.1 &&
  Math.abs(l.b.x - l.b1.x) < 0.1 &&
  l.a1.y - l.a.y > 1.9 &&
  l.b.y - l.b1.y > 1.9;
/** Text drawn on a device, and whether any of it runs into the rest. */
const written = (n) => [
  ...n.cells.filter((c) => c.label.shown && c.label.text).map((c) => c.label.box),
  ...n.cells.filter((c) => c.mark).map((c) => c.mark),
  ...n.ranges.map((r) => r.box),
];

// ── Four hosts, everything plain ─────────────────────────────────
console.log('\nFour hosts of two adapters over two switches');
for (const theme of ['dark', 'light']) {
  await evaluate(send, `document.documentElement.dataset.theme = '${theme}'`);
  await width('wiring-panel', FITS);
  const m = await settle('wiring-panel');
  const top = m.nodes.filter((n) => n.row === 0);
  const low = m.nodes.filter((n) => n.row === 1);
  if (theme === 'dark') {
    check(
      'the hosts stand in a row above the switches',
      top.length === 4 &&
        low.length === 2 &&
        Math.max(...top.map((n) => n.box.b)) < Math.min(...low.map((n) => n.box.t)) &&
        new Set(top.map((n) => n.box.t)).size === 1 &&
        new Set(low.map((n) => n.box.t)).size === 1,
    );
    check('no two devices overlap', !clash(m.nodes.map((n) => n.box)));
    check(
      'each host has two labelled boxes of two ports',
      top.every(
        (n) =>
          n.groups.map((g) => `${g.label}:${g.ports.length}`).join() === 'NIC1:2,NIC2:2' &&
          n.groups.every((g) => g.box.l > n.box.l && g.box.r < n.box.r),
      ),
    );
    const ends = m.links.map((l) => [landsOn(m, l.a), landsOn(m, l.b)]);
    check(
      '16 cables, each from a host port to a switch port',
      m.links.length === 16 &&
        ends.every(([a, b]) => a && b && /^h/.test(a.node) && /^leaf/.test(b.node)) &&
        new Set(ends.map(([a]) => a.port)).size === 16 &&
        new Set(ends.map(([, b]) => b.node + b.port)).size === 16,
      `${m.links.length}`,
    );
    check('every cable leaves and arrives straight up and down', m.links.every(upright));
    check(
      'and is a curve between the two',
      m.links.every((l) => Math.abs(l.a.x - l.b.x) < 2 || Math.abs(l.a1.x - l.m.x) > 5),
    );
  }
  check(
    `${theme}: every cable and host port is drawn in the text colour`,
    m.links.every((l) => l.stroke === m.t1 && l.opacity === 1) &&
      top.every((n) => n.cells.every((c) => c.fill === m.t1)),
    m.t1,
  );
}

// ── Eight hosts ──────────────────────────────────────────────────
console.log(`\nEight hosts over two switches, ${FITS}px`);
const F = 'wiring-faceplate';
await width(F, FITS);
let m = await settle(F);
check('they fit without scrolling', m.scrolls <= 0 && m.nodes.length === 10, `${m.w}px of map`);
check('no two devices overlap', !clash(m.nodes.map((n) => n.box)));
check(
  'every device name is whole',
  m.nodes.every((n) => !n.name.cut),
);
const cells = m.nodes.flatMap((n) => n.cells);
const shown = cells.filter((c) => c.label.shown && c.label.text);
check(
  'every port label that is drawn is whole, and 11px or more',
  shown.every((c) => !c.label.cut && c.label.size >= 11),
  `smallest ${Math.min(...shown.map((c) => c.label.size))}px`,
);
check(
  'every host port and every port of the plain switch has its label drawn',
  m.nodes.filter((n) => n.id !== 'leaf-a').every((n) => n.cells.every((c) => c.label.shown)),
);
check('no label or mark covers another', !m.nodes.some((n) => clash(written(n))));
check(
  'and none of them a socket',
  !m.nodes.some((n) => written(n).some((t) => n.cells.some((c) => hits(t, c.dot)))),
);

// ── The faceplate ────────────────────────────────────────────────
console.log('\nA faceplate beside a switch without one');
const a = m.nodes.find((n) => n.id === 'leaf-a');
const b = m.nodes.find((n) => n.id === 'leaf-b');
check(
  '54 sockets in one row',
  a.cells.length === 54 && new Set(a.cells.map((c) => c.dot.t)).size === 1,
  `${a.cells.length}, ${(a.cells[0].dot.r - a.cells[0].dot.l).toFixed(1)}px wide`,
);
const pitch = a.cells.slice(1).map((c, i) => mid(c.dot) - mid(a.cells[i].dot));
const wideAt = pitch.flatMap((p, i) => (p > pitch[0] * 1.5 ? [i + 1] : []));
check(
  'in two blocks, 48 and 6',
  wideAt.join() === '48',
  `gap after ${wideAt}, ${pitch[47]?.toFixed(1)}px against ${pitch[0].toFixed(1)}`,
);
const filled = a.cells.filter((c) => c.fill === m.t1);
check(
  'the 16 with a port are filled, the other 38 are not and are no stops',
  filled.length === 16 &&
    filled.every((c) => c.port && c.stop) &&
    a.cells.filter((c) => !c.port && !c.stop && c.fill !== m.t1).length === 38,
  `${filled.length} filled`,
);
const lands = m.links.map((l) => landsOn(m, l.b)).filter((e) => e?.node === 'leaf-a');
check(
  'the cables to it land on filled sockets',
  lands.length === 15 && m.links.every((l) => landsOn(m, l.a) && landsOn(m, l.b)),
  `${lands.length} cables, port 16 is the capture that failed`,
);
check(
  'the switch with no faceplate draws the ports it has',
  b.cells.length === 16 && b.cells.every((c) => c.port),
  `${b.cells.length}`,
);
const ruler = a.cells.filter((c) => c.label.shown).map((c) => c.label.text);
check(
  'its numbers are drawn where they fit',
  ruler.join() === '1,8,16,24,32,40,48' && a.ranges.map((r) => r.text).join() === '49–54',
  [...ruler, ...a.ranges.map((r) => r.text)].join(' '),
);
check(
  'and the rest on hover',
  a.cells.every((c) => c.title),
  a.cells[20].title,
);
await focus(F, '[data-wiring-port="a3"]');
await press('ArrowRight');
await sleep(50); // reduced motion shortens a transition, it does not remove it
const onFocus = await evaluate(
  send,
  `(() => { const l = document.activeElement.querySelector('.strct-wiring__portlabel--slot'); return { text: l.textContent.trim(), opacity: getComputedStyle(l).opacity }; })()`,
);
check(
  'a focused socket shows its number',
  onFocus.text === '4' && onFocus.opacity === '1',
  JSON.stringify(onFocus),
);

// ── Without colour ───────────────────────────────────────────────
console.log('\nTold apart in greyscale');
/** A crop of the page as luminance, 0 to 1, twice or four times its size. */
const grey = async (clip, scale) => {
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { ...clip, scale },
  });
  const png = PNG.sync.read(Buffer.from(data, 'base64'));
  const out = new Float32Array(png.width * png.height);
  for (let i = 0; i < out.length; i++)
    out[i] =
      (0.2126 * png.data[i * 4] + 0.7152 * png.data[i * 4 + 1] + 0.0722 * png.data[i * 4 + 2]) /
      255;
  return { w: png.width, h: png.height, at: (x, y) => out[y * png.width + x], px: out };
};
await evaluate(send, `document.activeElement.blur()`);
const LINES = ['solid', 'dashed', 'dotted', 'thin-dashed'];
/** Each line is photographed alone, along the straight stretch a cable leaves
 *  its port by, so what is read is its own ink and not a crossing. */
const profile = {};
for (const line of LINES) {
  const clip = await evaluate(
    send,
    `(() => {
      const all = [...document.querySelectorAll('#${F} .strct-wiring__link')];
      const kind = (p) => ['dashed', 'dotted', 'thin-dashed'].find((k) => p.classList.contains('strct-wiring__link--' + k)) ?? 'solid';
      const p = all.find((p) => kind(p) === '${line}');
      for (const q of all) q.style.visibility = q === p ? '' : 'hidden';
      const s = p.getPointAtLength(0), r = p.ownerSVGElement.getBoundingClientRect();
      return { x: r.left + s.x - 10, y: r.top + s.y + 1, width: 20, height: 44 };
    })()`,
  );
  const g = await grey(clip, 4);
  const ground = g.at(0, 0);
  // How wide the ink is on each row of the crop, in CSS pixels.
  const rows = Array.from({ length: g.h }, (_, y) => {
    let ink = 0;
    for (let x = 0; x < g.w; x++) if (Math.abs(g.at(x, y) - ground) > 0.25) ink++;
    return ink / 4;
  });
  const runs = [];
  for (const on of rows.map((w) => w > 0.3)) {
    if (runs.at(-1)?.on === on) runs.at(-1).n++;
    else runs.push({ on, n: 1 });
  }
  const inner = runs.slice(1, -1).filter((r) => r.on);
  profile[line] = {
    wide: Math.max(...rows),
    dash: inner.length ? inner.reduce((s, r) => s + r.n, 0) / inner.length / 4 : Infinity,
  };
}
await evaluate(
  send,
  `for (const p of document.querySelectorAll('#${F} .strct-wiring__link')) p.style.visibility = ''`,
);
const told = Object.entries(profile)
  .map(([k, v]) => `${k} ${v.wide.toFixed(1)}px${v.dash < Infinity ? `/${v.dash.toFixed(1)}` : ''}`)
  .join(', ');
check(
  'four lines: whole, dashes, dots, and thin dashes',
  profile.solid.dash === Infinity &&
    profile.dashed.dash > profile.dotted.dash * 1.5 &&
    profile['thin-dashed'].wide < profile.dashed.wide * 0.7 &&
    profile['thin-dashed'].wide < profile.dotted.wide * 0.7 &&
    profile['thin-dashed'].dash < Infinity,
  told,
);
/** Two crops of a port, its socket and what stands beside its number: the
 *  number itself is left out, or two ports would differ by being 1 and 2. */
const MARKS = {
  none: 'h1n1p1',
  alert: 'h3n2p1',
  unknown: 'h8n2p1',
  clock: 'h6n2p2',
  ring: 'h7n1p1',
  hollow: 'h5n1p2',
};
const pics = {};
for (const [mark, id] of Object.entries(MARKS)) {
  const at = await evaluate(
    send,
    `(() => { const r = document.querySelector('#${F} [data-wiring-port="${id}"] .strct-wiring__dot').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top) }; })()`,
  );
  const socket = await grey({ x: at.x - 8, y: at.y - 1, width: 16, height: 20 }, 4);
  const beside = await grey({ x: at.x + 5, y: at.y - 19, width: 16, height: 16 }, 4);
  pics[mark] = { px: [...socket.px, ...beside.px] };
}
let near = { share: 1, pair: '' };
const names = Object.keys(pics);
for (const [i, x] of names.entries())
  for (const y of names.slice(i + 1)) {
    let differ = 0;
    for (let p = 0; p < pics[x].px.length; p++)
      if (Math.abs(pics[x].px[p] - pics[y].px[p]) > 0.25) differ++;
    const share = differ / pics[x].px.length;
    if (share < near.share) near = { share, pair: `${x} and ${y}` };
  }
check(
  'five marks and an unmarked port, no two alike',
  near.share > 0.02,
  `closest are ${near.pair}, ${(near.share * 100).toFixed(1)}% of the pixels apart`,
);

// ── Picking a device ─────────────────────────────────────────────
console.log('\nA switch picked');
await evaluate(
  send,
  `(() => {
    window.__moved = 0;
    new MutationObserver((l) => { window.__moved += l.filter((r) => r.type === 'childList' || r.attributeName === 'd').length; })
      .observe(document.querySelector('#${F} .strct-wiring__map'), { childList: true, subtree: true, attributes: true, attributeFilter: ['d'] });
  })()`,
);
const before = await settle(F);
await click(F, '[data-wiring-head="leaf-b"]');
m = await settle(F);
const touches = m.links.map((l) => landsOn(m, l.b)?.node === 'leaf-b');
check(
  'only its cables are strong',
  touches.filter(Boolean).length === 16 &&
    m.links.every((l, i) => (touches[i] ? l.opacity >= 0.9 : l.opacity <= 0.1)),
  `${touches.filter(Boolean).length} strong, ${touches.filter((t) => !t).length} at ${m.links[touches.indexOf(false)].opacity}`,
);
check(
  'and bolder than they were',
  m.links.every((l, i) => !touches[i] || l.width > before.links[i].width + 0.5),
  `${before.links[touches.indexOf(true)].width}px to ${m.links[touches.indexOf(true)].width}px`,
);
const framed = m.nodes.filter((n, i) => n.frame !== before.nodes[i].frame).map((n) => n.id);
check('its frame is the one that changes', framed.join() === 'leaf-b', framed.join());
const still = (x) =>
  JSON.stringify([x.nodes.map((n) => n.box), x.links.map((l) => [l.a, l.m, l.b])]);
check(
  'nothing is redrawn or moved',
  still(m) === still(before) && (await evaluate(send, `window.__moved`)) === 0,
  `${await evaluate(send, `window.__moved`)} changes to the map`,
);
await click(F, '[data-wiring-head="leaf-b"]');
m = await settle(F);
check(
  'pressing it again clears it',
  m.links.every((l, i) => l.opacity === before.links[i].opacity),
);

// ── The keyboard ─────────────────────────────────────────────────
console.log('\nReal keys');
check('the map is one tab stop', m.stops === 1, `${m.stops}`);
const wanted = (row) =>
  m.nodes
    .filter((n) => n.row === row)
    .flatMap((n) => [n.id, ...n.cells.flatMap((c) => (c.port ? [c.port] : []))]);
for (const [row, first] of [
  [0, 'h1'],
  [1, 'leaf-a'],
]) {
  const want = wanted(row);
  await focus(F, `[data-wiring-head="${first}"]`);
  const went = [first];
  for (let i = 1; i < want.length; i++) went.push(await press('ArrowRight'));
  check(
    `→ reaches every device and port of row ${row + 1}, in order`,
    went.join() === want.join(),
    `${new Set(went).size} of ${want.length}`,
  );
}
await focus(F, '[data-wiring-port="h4n2p2"]');
const down = await press('ArrowDown');
const up = await press('ArrowUp');
const left = await press('ArrowLeft');
check(
  '↓ and ↑ follow the cable, ← goes back along the row',
  [down, up, left].join() === 'b8,h4n2p2,h4n2p1',
  [down, up, left].join(' '),
);
for (const key of ['Enter', ' ']) {
  await focus(F, '[data-wiring-head="h4"]');
  await press(key);
  const on = (await settle(F)).pressed;
  await press(key);
  const off = (await settle(F)).pressed;
  check(
    `${key === ' ' ? 'Space' : key} picks a device and clears it`,
    on === 'true' && off === 'false',
  );
}
await focus(F, '[data-wiring-port="h4n2p2"]');
await press('Enter');
m = await settle(F);
check(
  'Enter on a port selects its cable',
  m.links.filter((l) => l.opacity === 1).length === 1 &&
    m.links.some((l) => /link--on/.test(l.cls)),
);
await evaluate(send, `document.querySelector('#${F} strct-wiring').dir = 'rtl'`);
// The map is read again when its size changes, as it is on a page that loads
// right to left; turning the direction alone changes no size.
await width(F, FITS - 1);
await settle(F);
await focus(F, '[data-wiring-port="h4n1p2"]');
const x0 = await evaluate(send, `document.activeElement.getBoundingClientRect().left`);
await press('ArrowRight');
const x1 = await evaluate(send, `document.activeElement.getBoundingClientRect().left`);
check('→ goes right on a right-to-left page too', x1 > x0, `${x0.toFixed(0)} to ${x1.toFixed(0)}`);
m = await settle(F);
check(
  'where every cable still lands on its port',
  m.links.every((l) => landsOn(m, l.a) && landsOn(m, l.b)),
);
await evaluate(send, `document.querySelector('#${F} strct-wiring').removeAttribute('dir')`);
await width(F, FITS);
await settle(F);

// ── The card behind a port ───────────────────────────────────────
/** Whether the card is up once things are quiet: opened, and not closed again. */
const cardStays = () =>
  evaluate(
    send,
    `new Promise((done) => {
      const t0 = performance.now();
      let up = 0;
      const look = () => {
        const placed = document.querySelector('#${F} .strct-wiring__card--placed');
        up = placed ? up || performance.now() : 0;
        if (up && performance.now() - up > 250) done(true);
        else if (performance.now() - t0 > 2000) done(false);
        else requestAnimationFrame(look);
      };
      look();
    })`,
  );
// Focus brings a port that is off screen into view, and the scroll event for
// that comes after the card has opened. It used to close it.
const kept = [];
for (let i = 0; i < 3; i++) {
  await evaluate(
    send,
    `(() => {
      document.activeElement.blur();
      for (let e = document.querySelector('#${F}'); e; e = e.parentElement) e.scrollTop = 0;
    })()`,
  );
  await sleep(200);
  const moved = await evaluate(
    send,
    `(() => {
      const p = document.querySelector('#${F} [data-wiring-port="h2n1p1"]');
      const y = p.getBoundingClientRect().top;
      p.focus();
      return Math.abs(p.getBoundingClientRect().top - y);
    })()`,
  );
  kept.push([moved > 50, await cardStays()]);
}
check(
  'a port the page had to scroll to shows its card',
  kept.every(([moved, up]) => moved && up),
  `${kept.filter(([, up]) => up).length} of ${kept.length}, ${kept.filter(([m]) => m).length} scrolled`,
);
await evaluate(send, `document.activeElement.blur()`);
await width(F, FITS);
await focus(F, '[data-wiring-port="h2n1p1"]');
await cardStays();
const covered = await evaluate(
  send,
  `(() => {
    const card = document.querySelector('#${F} .strct-wiring__card--placed')?.getBoundingClientRect();
    if (!card) return null;
    const svg = document.querySelector('#${F} .strct-wiring__links').getBoundingClientRect();
    const port = document.activeElement.querySelector('.strct-wiring__dot').getBoundingClientRect();
    const p = [...document.querySelectorAll('#${F} .strct-wiring__link')].find((l) => Math.abs(l.getPointAtLength(0).x + svg.left - port.left - port.width / 2) < 1);
    const n = p.getTotalLength();
    let under = 0;
    for (let i = 0; i <= 40; i++) { const q = p.getPointAtLength((n * i) / 40); const x = q.x + svg.left, y = q.y + svg.top; if (x > card.left && x < card.right && y > card.top && y < card.bottom) under++; }
    return under;
  })()`,
);
check("a port's card keeps off its cable", covered === 0, `${covered} of 41 points under it`);

// ── What is read out ─────────────────────────────────────────────
console.log('\nWhat a screen reader is handed');
await send('Accessibility.enable');
const { nodes: tree } = await send('Accessibility.getFullAXTree');
const said = tree
  .filter((n) => n.role?.value === 'button' && !n.ignored)
  .map((n) => n.name?.value ?? '');
const says = (text) => said.some((s) => s.replace(/\s+/g, ' ').trim() === text);
for (const text of [
  'hv-node-03, NIC2 1 Mismatch, expected LEAF-A Eth1/6. → LEAF-A Eth1/6; LEAF-B 16',
  'hv-node-08, NIC2 2 Capture failed. not read',
  'LEAF-A Eth1/3 → hv-node-02 NIC1 1',
  'LEAF-B 9 → hv-node-05 NIC1 2',
])
  check(`"${text}"`, says(text), says(text) ? '' : said.find((s) => s.includes(text.slice(0, 16))));

// ── No room for a picture ────────────────────────────────────────
console.log('\nToo narrow for a picture');
await width(F, 700);
m = await settle(F);
check(
  '700px: it scrolls, and no name, label or device runs into another',
  m.scrolls > 0 &&
    !clash(m.nodes.map((n) => n.box)) &&
    m.nodes.every((n) => !n.name.cut || n.id.startsWith('leaf')) &&
    !m.nodes.some((n) => clash(written(n))),
  `${m.scrolls}px to scroll`,
);
await width(F, 390);
m = await settle(F);
await focus(F, '[data-wiring-port="h4n1p1"]');
const listed = await press('ArrowDown');
check(
  '390px: a list, whose keys are a list’s',
  !m.drawn && listed === 'h4n1p2' && new Set(m.nodes.map((n) => n.box.l)).size === 1,
  listed,
);

await closeChrome();
server.close();
const failed = checks.filter((ok) => !ok).length;
if (failed) {
  console.error(`\n✗ ${failed} of ${checks.length} wiring-panel checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks.length} wiring-panel checks passed.`);
process.exit(0);
