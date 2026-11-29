/**
 * What a stack of alerts costs, and whether one bar can replace it honestly.
 *
 * Five alerts on one page used to be five banners. Each one is its own
 * surface, its own rail and its own 10px radius, stacked with a gap, so the
 * page's actual content starts below all of them and five rails compete for
 * the same glance. `strct-alert-bar` pages the same five through one alert's
 * worth of space.
 *
 * The saving is the easy part. The claim worth testing is the one that keeps
 * a single bar from being a carousel that buries bad news: the rail, the tone
 * and the leading icon belong to the WORST alert present, whichever one is
 * being read. That cannot be checked by reading the template — the rail is a
 * border-inline-start whose colour a palette sets, a tone is a 12 per cent
 * layer over the alert's own surface, and "whichever one is being read" only
 * exists after a real click. So all of it is asked of a browser:
 *
 *   - both heights, measured off the real demos rather than computed;
 *   - the rail's colour after paging onto a milder alert, read back from the
 *     stylesheet's own output;
 *   - the ledger's counts, and that the lit chip differs from an unlit one in
 *     more than hue (1.4.1);
 *   - the ledger glyphs against the surface they actually sit on, with every
 *     tint composited down to the page first — a 12 per cent tone read as
 *     opaque gives a contrast figure that is simply wrong;
 *   - a fresh critical arriving while another alert is being read: the view
 *     must not move, and the ledger must show it;
 *   - the arrow keys, with real key events.
 *
 * All of it over six palettes, because a rail that holds in arctic dark and
 * collapses in ember light has not held.
 *
 *   node scripts/alert-stack.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, execSync } from 'node:child_process';

const ROOT = resolve('dist/showcase/browser');
const PORT = 4723;
const CDP = 9423;
/** WCAG 2.1 1.4.11 — a graphic that carries meaning. */
const AA_GRAPHIC = 3;
/** A bar may cost a little chrome, but never half a stack. */
const MAX_BAR_FRACTION = 0.5;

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

const profileDir = mkdtempSync(join(tmpdir(), 'strct-gate-'));
const dropProfile = () => {
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {
    /* best effort — a stray temp directory must not fail a gate */
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

/**
 * Colour helpers, injected into the page.
 *
 * `surfaceOf` is the one that matters. This library layers a severity tone as
 * `linear-gradient(var(--tone-bg), var(--tone-bg))` on top of the alert's own
 * `--bg-1`, and those tones are 12 per cent alpha. Reading `backgroundColor`
 * alone misses the tone entirely; reading the tone as if it were opaque
 * reports a contrast that does not exist on screen. So every ancestor's
 * background colour AND flat gradient are composited down to the page before
 * anything is measured.
 */
const HELPERS = `
  const parse = (c) => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(',').map((v) => parseFloat(v));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const L1 = lum(a), L2 = lum(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };
  const surfaceOf = (el) => {
    const chain = [];
    for (let n = el; n; n = n.parentElement) chain.push(n);
    chain.reverse();
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (const n of chain) {
      const cs = getComputedStyle(n);
      const bc = parse(cs.backgroundColor);
      if (bc && bc.a > 0) base = bc.a === 1 ? bc : over(bc, base);
      const gi = cs.backgroundImage;
      const g = gi && gi !== 'none' ? parse(gi) : null;
      if (g && g.a > 0) base = over(g, base);
    }
    return base;
  };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
`;

/** Everything about the bar as it currently stands. */
const BAR = `(() => {
  ${HELPERS}
  const sec = document.querySelector('#alert-bar');
  if (!sec) return { missing: 'section' };
  const bar = sec.querySelector('.strct-alertbar__alert');
  if (!bar) return { missing: 'bar' };
  const cs = getComputedStyle(bar);
  const chips = [...sec.querySelectorAll('.strct-alertbar__sev')];
  const surface = surfaceOf(bar);
  return {
    height: +bar.getBoundingClientRect().height.toFixed(2),
    role: bar.getAttribute('role'),
    label: bar.getAttribute('aria-label'),
    classes: [...bar.classList].filter((c) => c.startsWith('strct-alert--')),
    rail: cs.borderInlineStartColor,
    railWidth: cs.borderInlineStartWidth,
    message: sec.querySelector('.strct-alertbar__msg')?.textContent?.trim() ?? null,
    position: sec.querySelector('.strct-alertbar__pos')?.textContent?.trim() ?? null,
    iconColour: getComputedStyle(sec.querySelector('.strct-alert__icon')).color,
    surface: hex(surface),
    chips: chips.map((c) => {
      const ccs = getComputedStyle(c);
      const glyph = c.querySelector('strct-icon');
      const gcol = parse(getComputedStyle(glyph).color);
      return {
        type: (c.className.match(/sev--(\\w+)/) ?? [])[1] ?? null,
        count: c.querySelector('span:last-of-type')?.textContent?.trim() ?? null,
        lit: c.classList.contains('strct-alertbar__sev--on'),
        pressed: c.getAttribute('aria-pressed'),
        label: c.getAttribute('aria-label'),
        border: ccs.borderTopColor,
        background: hex(surfaceOf(c)),
        glyphOnChip: +ratio(gcol, surfaceOf(c)).toFixed(2),
      };
    }),
  };
})()`;

/** The stack the bar replaces, measured off the alert demo itself. */
const STACK = `(() => {
  const sec = document.querySelector('#alert');
  if (!sec) return { missing: 'section' };
  const alerts = [...sec.querySelectorAll('.strct-alert')];
  const box = sec.querySelector('.stack');
  return {
    count: alerts.length,
    tallest: +Math.max(...alerts.map((a) => a.getBoundingClientRect().height)).toFixed(2),
    shortest: +Math.min(...alerts.map((a) => a.getBoundingClientRect().height)).toFixed(2),
    total: +box.getBoundingClientRect().height.toFixed(2),
    gap: getComputedStyle(box).rowGap,
  };
})()`;

const problems = [];
let checks = 0;
const check = (ok, line) => {
  checks++;
  if (!ok) problems.push(line);
};

const PALETTES = [
  ['arctic', 'light'],
  ['arctic', 'dark'],
  ['ember', 'light'],
  ['ember', 'dark'],
  ['sage', 'light'],
  ['sage', 'dark'],
];

let up = false;
try {
  const target = await cdpTarget();
  const { send } = await connect(target.webSocketDebuggerUrl);
  up = true;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1600,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const open = async (route, ready) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
    for (let i = 0; i < 120; i++) {
      if (await evaluate(send, `!!document.querySelector(${JSON.stringify(ready)})`)) break;
      await sleep(200);
    }
    await sleep(400);
  };
  const wear = async (palette, theme) => {
    await evaluate(
      send,
      `document.documentElement.setAttribute('data-palette', ${JSON.stringify(palette)}),
       document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)})`,
    );
    await sleep(220);
  };
  /** A real mouse press, so a click swallowed by a parent still fails. */
  const clickAt = async (selector) => {
    const at = await evaluate(
      send,
      `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
      })()`,
    );
    if (!at) throw new Error(`nothing to click at ${selector}`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', {
        type,
        x: at.x,
        y: at.y,
        button: 'left',
        clickCount: 1,
      });
    }
    await sleep(160);
  };
  const press = async (key) => {
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: 0 });
    }
    await sleep(160);
  };

  // ── the harness checks itself first ───────────────────────────────────
  // Six palettes applied to one loaded page is fast, and a fast green is
  // worth distrusting: if the attribute swap stopped working, every reading
  // below would be the same palette six times over and say nothing.
  await open('/components/alert-bar', '#alert-bar .strct-alertbar__alert');
  const accents = new Set();
  for (const [palette, theme] of PALETTES) {
    await wear(palette, theme);
    accents.add(
      await evaluate(
        send,
        `getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() + '/' +
         getComputedStyle(document.body).backgroundColor`,
      ),
    );
  }
  check(
    accents.size === PALETTES.length,
    `the palette swap moves the tokens — ${accents.size} distinct accent/ground pairs over ${PALETTES.length} schemes, expected ${PALETTES.length}`,
  );
  console.log(
    `✓ harness: ${accents.size} distinct accent/ground pairs over ${PALETTES.length} schemes`,
  );

  await wear('arctic', 'dark');

  // ── 1. what the stack costs ──────────────────────────────────────────
  await open('/components/alert', '#alert .strct-alert');
  await wear('arctic', 'dark');
  const stack = await evaluate(send, STACK);
  check(!stack.missing, `the alert demo is there — ${stack.missing ?? 'it is'}`);
  check(
    stack.count >= 4,
    `the stack is a stack — ${stack.count} alerts in the demo, gap ${stack.gap}`,
  );

  await open('/components/alert-bar', '#alert-bar .strct-alertbar__alert');
  await wear('arctic', 'dark');
  const bar0 = await evaluate(send, BAR);
  check(!bar0.missing, `the bar renders — ${bar0.missing ?? 'it does'}`);

  const fraction = bar0.height / stack.total;
  check(
    fraction <= MAX_BAR_FRACTION,
    `the bar costs a fraction of the stack — ${bar0.height}px against ${stack.total}px for ${stack.count} stacked (${(fraction * 100).toFixed(1)}%, ceiling ${MAX_BAR_FRACTION * 100}%)`,
  );
  console.log(
    `✓ height: bar ${bar0.height}px vs stack ${stack.total}px for ${stack.count} alerts ` +
      `(each ${stack.shortest}–${stack.tallest}px, gap ${stack.gap}) — ${(fraction * 100).toFixed(1)}% of the stack, ` +
      `saving ${(stack.total - bar0.height).toFixed(2)}px`,
  );

  // ── 2. the bar is not its own live region ────────────────────────────
  check(
    bar0.role === 'group',
    `the bar is a group, not a live region — role="${bar0.role}", label "${bar0.label}"`,
  );

  // ── 3. the rail belongs to the worst alert, over every palette ───────
  const railReadings = [];
  for (const [palette, theme] of PALETTES) {
    await wear(palette, theme);

    const start = await evaluate(send, BAR);
    const onWorst = {
      scheme: `${palette}/${theme}`,
      at: start.position,
      message: start.message,
      classes: start.classes.join(' '),
      rail: start.rail,
      width: start.railWidth,
    };
    check(
      start.classes.includes('strct-alert--critical'),
      `${palette}/${theme}: the bar opens on the worst alert — classes "${start.classes.join(' ')}", at ${start.position}, reading "${start.message}"`,
    );

    // page twice, onto milder alerts, and read the rail again
    await clickAt('#alert-bar .strct-alertbar__btn[aria-label="Next alert"]');
    const next1 = await evaluate(send, BAR);
    await clickAt('#alert-bar .strct-alertbar__btn[aria-label="Next alert"]');
    const next2 = await evaluate(send, BAR);

    check(
      next1.message !== start.message && next2.message !== next1.message,
      `${palette}/${theme}: paging actually moves — "${start.message}" then "${next1.message}" then "${next2.message}"`,
    );
    check(
      next1.rail === start.rail && next2.rail === start.rail,
      `${palette}/${theme}: the rail keeps the worst alert's colour while a milder one is read — ${start.rail} at ${start.position}, ${next1.rail} at ${next1.position}, ${next2.rail} at ${next2.position}`,
    );
    check(
      next1.railWidth === start.railWidth && next2.railWidth === start.railWidth,
      `${palette}/${theme}: and its weight — ${start.railWidth} throughout, ${next1.railWidth} / ${next2.railWidth} after paging`,
    );
    check(
      next1.iconColour === start.iconColour,
      `${palette}/${theme}: the leading icon stays the worst alert's tone — ${start.iconColour} then ${next1.iconColour}`,
    );
    railReadings.push({ ...onWorst, paged: next2.rail, pagedAt: next2.position });

    // the lit chip follows the alert being read, and is not hue alone
    const lit = next2.chips.filter((c) => c.lit);
    check(
      lit.length === 1,
      `${palette}/${theme}: exactly one ledger chip is lit — ${lit.length} lit of ${next2.chips.length}`,
    );
    if (lit.length === 1) {
      const unlit = next2.chips.find((c) => !c.lit);
      check(
        lit[0].pressed === 'true',
        `${palette}/${theme}: the lit chip says so to assistive tech — aria-pressed="${lit[0].pressed}", label "${lit[0].label}"`,
      );
      check(
        !unlit || lit[0].background !== unlit.background,
        `${palette}/${theme}: lit is not hue alone — lit chip sits on ${lit[0].background}, an unlit one on ${unlit?.background}`,
      );
    }

    // every ledger glyph against the surface it really sits on
    for (const chip of next2.chips) {
      check(
        chip.glyphOnChip >= AA_GRAPHIC,
        `${palette}/${theme}: the ${chip.type} glyph reads on its chip — ${chip.glyphOnChip}:1 against ${chip.background}, floor ${AA_GRAPHIC}`,
      );
    }

    // back to where it started, so the next palette reads the same bar
    await clickAt('#alert-bar .strct-alertbar__btn[aria-label="Previous alert"]');
    await clickAt('#alert-bar .strct-alertbar__btn[aria-label="Previous alert"]');
  }
  console.log(
    `✓ rail: the worst alert keeps the rail over ${railReadings.length} schemes — e.g. ${railReadings[0].scheme} ${railReadings[0].rail} at ${railReadings[0].at} and still ${railReadings[0].paged} at ${railReadings[0].pagedAt}`,
  );

  await wear('arctic', 'dark');

  // ── 4. the ledger counts what is there ───────────────────────────────
  const led = await evaluate(send, BAR);
  const counts = led.chips.map((c) => `${c.type} ${c.count}`).join(', ');
  check(
    led.chips.length >= 3 && led.chips.every((c) => Number(c.count) > 0),
    `the ledger counts every severity present — ${counts}`,
  );
  check(
    led.chips[0].type === 'critical',
    `the ledger reads worst first — ${led.chips.map((c) => c.type).join(' > ')}`,
  );
  const total = led.chips.reduce((n, c) => n + Number(c.count), 0);
  check(
    String(total) === (led.position ?? '').split('/')[1]?.trim(),
    `the ledger adds up to the position's total — ${total} counted, position "${led.position}"`,
  );

  // a chip jumps to the first alert of its severity
  await clickAt('#alert-bar .strct-alertbar__sev--warning');
  const jumped = await evaluate(send, BAR);
  check(
    jumped.chips.find((c) => c.lit)?.type === 'warning',
    `a ledger chip jumps to its own severity — landed on "${jumped.message}" at ${jumped.position}, lit chip ${jumped.chips.find((c) => c.lit)?.type}`,
  );

  // ── 5. the arrow keys page ───────────────────────────────────────────
  await evaluate(
    send,
    `document.querySelector('#alert-bar .strct-alertbar__btn[aria-label="Next alert"]').focus()`,
  );
  const beforeKey = await evaluate(send, BAR);
  await press('ArrowRight');
  const afterRight = await evaluate(send, BAR);
  await press('ArrowLeft');
  const afterLeft = await evaluate(send, BAR);
  check(
    afterRight.message !== beforeKey.message,
    `ArrowRight pages — "${beforeKey.message}" at ${beforeKey.position} then "${afterRight.message}" at ${afterRight.position}`,
  );
  check(
    afterLeft.message === beforeKey.message,
    `ArrowLeft pages back — "${afterLeft.message}" at ${afterLeft.position}, started at ${beforeKey.position}`,
  );

  // ── 6. a fresh critical does not move the reader ─────────────────────
  await clickAt('#alert-bar .strct-alertbar__sev--info');
  const onInfo = await evaluate(send, BAR);
  const criticalsBefore = Number(onInfo.chips.find((c) => c.type === 'critical')?.count ?? 0);
  await clickAt('#alert-bar button[strct-button]');
  const after = await evaluate(send, BAR);
  const criticalsAfter = Number(after.chips.find((c) => c.type === 'critical')?.count ?? 0);
  check(
    after.message === onInfo.message,
    `a critical arriving does not yank the view — reading "${onInfo.message}" before, "${after.message}" after`,
  );
  check(
    criticalsAfter === criticalsBefore + 1,
    `and the ledger shows it — ${criticalsBefore} criticals before, ${criticalsAfter} after`,
  );
  check(
    after.classes.includes('strct-alert--critical'),
    `and the rail is still the worst alert's — classes "${after.classes.join(' ')}" while reading an info note`,
  );

  // ── 7. one alert draws no chrome at all ──────────────────────────────
  // dismissed down to one, through the bar's own button each time, with real
  // mouse events — so a dismiss whose click never lands still fails here
  for (let i = 0; i < 16; i++) {
    const left = await evaluate(
      send,
      `document.querySelectorAll('#alert-bar .strct-alertbar__sev').length`,
    );
    if (left === 0) break;
    await clickAt('#alert-bar .strct-alert__close');
  }
  const single = await evaluate(
    send,
    `(() => {
      const sec = document.querySelector('#alert-bar');
      const alert = sec.querySelector('strct-alert');
      return {
        alerts: sec.querySelectorAll('strct-alert').length,
        chrome: sec.querySelectorAll('.strct-alertbar__ctl').length,
        ledger: sec.querySelectorAll('.strct-alertbar__ledger').length,
        nav: sec.querySelectorAll('.strct-alertbar__nav').length,
        role: alert?.getAttribute('role') ?? null,
        text: alert?.textContent?.trim() ?? null,
      };
    })()`,
  );
  check(
    single.alerts === 1 && single.chrome === 0 && single.ledger === 0 && single.nav === 0,
    `one alert draws no chrome — ${single.alerts} alert, ${single.chrome} control group, ${single.ledger} ledger, ${single.nav} nav`,
  );
  check(
    single.role === 'alert' || single.role === 'status',
    `and it takes its live region back — role="${single.role}" on "${single.text}"`,
  );

  await evaluate(
    send,
    `document.documentElement.setAttribute('data-palette', 'arctic');` +
      `document.documentElement.setAttribute('data-theme', 'light')`,
  );
} catch (err) {
  check(false, `the gate ran — ${String(err)}`);
} finally {
  if (up) await closeChrome();
  else {
    chrome.kill('SIGKILL');
    dropProfile();
  }
  server.close();
}

for (const line of problems) console.log(`✗ ${line}`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} of ${checks} alert-stack checks failed.`);
  process.exit(1);
}
console.log(`\nAll ${checks} alert-stack checks passed.`);
