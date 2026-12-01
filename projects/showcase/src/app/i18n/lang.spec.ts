import { COMPONENT_COUNT } from '../docs/registry';
import { DICTS, ENABLED_LANGS, Lang } from './lang';

/**
 * The component count used to be typed into six visible strings. Adding
 * `strct-alert-bar` in 7.26.0 made all six wrong at once, and the only thing
 * that noticed was a 0.004% pixel drift in an unrelated scenario screenshot —
 * under the visual gate's threshold, so it would have ridden along silently
 * until some later change pushed that page over the line.
 *
 * The strings now interpolate COMPONENT_COUNT. These keep it that way.
 */
describe('site copy', () => {
  const langs = ['en', 'tr'] as const;

  it('takes the component count from the registry, in every language', () => {
    for (const lang of langs) {
      const d = DICTS[lang];
      expect(d.landing.title).toContain(String(COMPONENT_COUNT));
      expect(d.landing.browse).toContain(String(COMPONENT_COUNT));
      expect(d.landing.catsTitle).toContain(String(COMPONENT_COUNT));
    }
  });

  it('has no component count typed in by hand anywhere in the copy', () => {
    const count = String(COMPONENT_COUNT);
    const walk = (value: unknown, path: string, out: string[]): void => {
      if (typeof value === 'string') {
        // A three- or four-digit run that is not today's count is a number
        // that was right once. Years and version numbers are allowed through.
        // Four digits were outside this net until 7.27.2, which is how the
        // landing page kept offering "1452 specs" over a suite of 1521.
        for (const m of value.matchAll(/\b(\d{3,4})\b/g)) {
          const n = m[1];
          if (n === count) continue;
          if (/^(19|20)\d\d$/.test(n)) continue;
          out.push(`${path}: "${value}" holds ${n}`);
        }
        return;
      }
      if (Array.isArray(value)) {
        value.forEach((v, i) => walk(v, `${path}[${i}]`, out));
        return;
      }
      if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`, out);
      }
    };

    const stale: string[] = [];
    for (const lang of langs) walk(DICTS[lang], lang, stale);
    expect(stale).toEqual([]);
  });

  it('offers only languages it has a dictionary for', () => {
    for (const lang of ENABLED_LANGS) {
      expect(DICTS[lang as Lang]).toBeTruthy();
    }
  });
});
