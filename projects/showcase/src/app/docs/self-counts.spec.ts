import { DICTS } from '../i18n/lang';
import { GATE_COUNT, SPEC_COUNT } from './self-counts';

/**
 * The copy must take the numbers from the modules that hold them.
 *
 * Four figures this project published about itself had drifted by 2026-12-01,
 * each the same way: typed once, correct once, then left behind by the work.
 * The landing page offered "1452 specs and 19 measurement gates" over a suite
 * of 1521 and a repository of 29 gates; the README offered "104 components ·
 * 185 icons" over 106 and 196. Nothing was broken and nobody lied — the
 * numbers simply had no owner.
 *
 * `COMPONENT_COUNT` and `ICON_COUNT` are counted from the registry and the
 * icon set, so the figures on screen cannot be wrong. The other two cannot be
 * derived in a browser: they live in `self-counts.ts`, and
 * `scripts/spec-count.mjs` and `scripts/gate-coverage.mjs` recount them
 * against the test run and the workflows. What is left for a spec is the step
 * in between — that the copy interpolates them instead of restating them.
 */
describe('the numbers the site publishes about itself', () => {
  const langs = ['en', 'tr'] as const;

  it('takes the gate count from self-counts.ts, in every language', () => {
    for (const lang of langs)
      expect(DICTS[lang].landing.facts.measured).toContain(String(GATE_COUNT));
  });

  it('keeps both figures whole numbers a gate can recount', () => {
    for (const n of [SPEC_COUNT, GATE_COUNT]) {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThan(0);
    }
  });

  it('leaves no gate count typed into the copy beside the interpolated one', () => {
    // The string used to read "19 measurement gates". If the number ever goes
    // back to being typed, this is where it shows: the only digits in that
    // fact are the ones GATE_COUNT put there.
    for (const lang of langs) {
      const digits = [...DICTS[lang].landing.facts.measured.matchAll(/\d+/g)].map((m) => m[0]);
      expect(digits).toEqual([String(GATE_COUNT)]);
    }
  });
});
