/**
 * Server-side rendering: the library has to survive a machine with no DOM.
 *
 * Until 8.2 nothing checked this, and the library did not survive it. Rendered
 * for real in Node — no `window`, no global `document`, Angular's own server
 * DOM — 33 of 132 components threw. Three kinds, all measured:
 *
 *   - 23 × `NotYetImplemented` from Angular's server DOM. `strct-icon` set
 *     `[innerHTML]` on an `<svg>`, and Angular builds `<svg>` with
 *     `createElementNS`; the server DOM implements `innerHTML` in the HTML
 *     namespace but not in the SVG one. Every component that draws an icon
 *     went down with it. 8.2 draws the glyph as real `<path>` / `<circle>` /
 *     `<rect>` elements instead, which is also why the existing
 *     `.strct-icon__raw` span always worked.
 *   - 5 × a global that does not exist on a server: `document` in three
 *     cleanup paths, `window` in one, `requestAnimationFrame` in one.
 *   - 5 × a host this gate does not give them (a shell service, a cascade
 *     host, a radio group) or an attribute selector with no element — the
 *     harness's limit, not the library's. They are listed, not counted.
 *
 * What it does:
 *
 *   1. Boots one server application with Angular's server DOM.
 *   2. Creates every exported component in it, filling required inputs it is
 *      told about (the error names them) with an empty value.
 *   3. Renders once, then destroys the views — a cleanup that reaches for a
 *      browser global throws there, which is where `document is not defined`
 *      came from in the first place.
 *
 * Run after `ng build strct`: it loads the published bundle, so what it checks
 * is what consumers install.
 */
import '@angular/compiler';
import { createComponent, DOCUMENT } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const BUNDLE = resolve('dist/strct/fesm2022/akcelik-strct.mjs');
if (!existsSync(BUNDLE)) {
  console.error(`No built library at ${BUNDLE} — run \`ng build strct\` first.`);
  process.exit(1);
}
if (typeof window !== 'undefined' || typeof document !== 'undefined') {
  console.error('This gate must run in plain Node: a DOM in scope would prove nothing.');
  process.exit(1);
}
const lib = await import(BUNDLE);

/**
 * Components that only exist inside a parent, because they inject something
 * the parent provides. Created under that parent's element injector, so they
 * are rendered here like everything else rather than excused.
 */
const PARENT_OF = {
  StrctHeader: 'StrctShell',
  StrctVerticalNav: 'StrctShell',
  StrctCascadeColumn: 'StrctCascadeSelect',
  StrctRadio: 'StrctRadioGroup',
};

/** Components whose selector is an attribute: they need that element as host. */
const HOST_TAG = { StrctButton: 'button' };

/**
 * Required inputs an empty array is the wrong shape for. The loop below fills
 * what the error names, which is right for the many components that take rows
 * or items; these take a string, and `[].split` is not a server finding.
 */
const FIXTURES = {
  StrctDiff: { before: 'one\ntwo', after: 'one\nthree' },
  StrctWatermark: { text: 'CONFIDENTIAL' },
  StrctQr: { value: 'https://example.com' },
};

const comps = Object.keys(lib)
  .filter((k) => /^Strct/.test(k) && lib[k]?.ɵcmp)
  .map((name) => ({ name, type: lib[name] }));

// Angular reports a render error through console.error and carries on.
let captured = [];
const realError = console.error;
const realWarn = console.warn;
console.error = (...a) => captured.push(a.map(String).join(' '));
console.warn = () => {};
process.on('uncaughtException', (e) => captured.push(`UNCAUGHT ${e?.message ?? e}`));
process.on('unhandledRejection', (e) => captured.push(`UNHANDLED ${e?.message ?? e}`));

const requiredInput = (s) => s.match(/Input "([^"]+)" is required/)?.[1];
const clean = (msgs) => msgs.filter((m) => !/running in development mode/.test(m));

const results = new Map();
let harnessError = null;
await renderApplication(
  async (context) => {
    const appRef = await bootstrapApplication(
      lib.StrctSpinner,
      { providers: [provideServerRendering()] },
      context,
    );
    const doc = appRef.injector.get(DOCUMENT);

    for (const c of comps) {
      const given = { ...(FIXTURES[c.name] ?? {}) };
      // A parent first, when this component only exists inside one.
      let elementInjector;
      const parentName = PARENT_OF[c.name];
      if (parentName) {
        captured = [];
        try {
          const parentHost = doc.createElement('div');
          doc.body.appendChild(parentHost);
          const parent = createComponent(lib[parentName], {
            environmentInjector: appRef.injector,
            hostElement: parentHost,
          });
          parent.changeDetectorRef.detectChanges();
          elementInjector = parent.injector;
        } catch (e) {
          results.set(
            c.name,
            clean([...captured, `its parent ${parentName} threw: ${e?.message ?? e}`]),
          );
          continue;
        }
      }
      // Fill required inputs as the error names them, a few rounds deep.
      for (let round = 0; round < 12; round++) {
        captured = [];
        let threw = null;
        let ref = null;
        try {
          const host = doc.createElement(HOST_TAG[c.name] ?? 'div');
          doc.body.appendChild(host);
          ref = createComponent(c.type, {
            environmentInjector: appRef.injector,
            hostElement: host,
            ...(elementInjector ? { elementInjector } : {}),
          });
          for (const [k, v] of Object.entries(given)) ref.setInput(k, v);
          // Render this view on its own rather than attaching 130 of them to
          // one application: attach-tick-destroy, repeated, saturates
          // Angular's scheduler and reports NG0103 against whichever
          // component the count happens to land on.
          ref.changeDetectorRef.detectChanges();
        } catch (e) {
          threw = String(e?.message ?? e);
        }
        // Destroying is part of the test: a cleanup path runs here.
        try {
          ref?.destroy();
        } catch (e) {
          threw ??= String(e?.message ?? e);
        }
        const msgs = clean([...captured, ...(threw ? [threw] : [])]);
        const missing = msgs.map(requiredInput).find(Boolean);
        if (missing && !(missing in given)) {
          given[missing] = [];
          continue; // try again with it filled
        }
        results.set(c.name, msgs);
        break;
      }
    }
    return appRef;
  },
  { document: '<!doctype html><html><body><strct-spinner></strct-spinner></body></html>' },
).catch((e) => {
  harnessError = String(e?.message ?? e).split('\n')[0];
});
console.error = realError;
console.warn = realWarn;

if (harnessError) {
  // The harness itself fell over, so the run proves nothing either way. Say
  // that, rather than exit 0 on an empty report — which is what this gate did
  // the first time it met 8.1.0, where StrctShell threw inside the bootstrap.
  console.error(`\nThe harness did not finish: ${harnessError}`);
  console.error(`Reached ${results.size} of ${comps.length} components.\n`);
  for (const [name, msgs] of [...results].filter(([, m]) => m.length)) {
    console.error(`  ✗ ${name}\n      ${msgs[0].split('\n')[0].slice(0, 180)}`);
  }
  process.exit(1);
}
if (results.size !== comps.length) {
  console.error(`\nOnly ${results.size} of ${comps.length} components were reached.\n`);
  process.exit(1);
}

const broken = [...results].filter(([, msgs]) => msgs.length);
const ok = [...results].filter(([, msgs]) => !msgs.length);
const nested = Object.keys(PARENT_OF).length;

if (broken.length) {
  console.error(`\n${broken.length} component(s) do not render on a server:\n`);
  for (const [name, msgs] of broken) {
    const first = msgs[0].split('\n')[0];
    console.error(`  ✗ ${name}\n      ${first.slice(0, 180)}`);
  }
  console.error(`\n(${ok.length} rendered and tore down cleanly.)\n`);
  process.exit(1);
}
console.log(
  `Server rendering: ${ok.length} components created, rendered and destroyed with no window, ` +
    `no global document and Angular's own server DOM — ${nested} of them under the parent they ` +
    `inject from.`,
);
