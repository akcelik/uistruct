/**
 * The two numbers this site publishes about its own testing — and the only
 * place either one is typed.
 *
 * The landing page's lead fact read "1452 specs and 19 measurement gates".
 * Both were typed by hand once and then left alone, and on 2026-12-01 both
 * were wrong: the suite had **1521** specs, the repository had **29** gate
 * scripts, and two of those gates — the ones backing eight claims printed on
 * the component pages — were run by no workflow at all. A number nobody
 * recounts is a claim, and the rest of this site does not publish claims.
 *
 * So each number here is held by a gate that counts it again and fails on the
 * difference:
 *
 * - `SPEC_COUNT` — `scripts/spec-count.mjs`, against the total the test run
 *   itself reports. It reads the output of the run CI already does, so the
 *   number comes from the suite rather than from a second count of it.
 * - `GATE_COUNT` — `scripts/gate-coverage.mjs`, against the number of scripts
 *   in `scripts/` that a workflow actually invokes.
 *
 * Neither can be edited to make its gate pass. Raising `SPEC_COUNT` without
 * writing specs fails the next run; raising `GATE_COUNT` without wiring a
 * gate into CI fails the same way, because the figure *is* the coverage.
 */

/**
 * Specs in `npm test` — both projects, as the runner counts them. 1521 at the
 * moment the drift was found; 1528 once that release's own specs were written;
 * 1536 with the eight that hold a menu fly-out shut until it is clicked;
 * 1551 with the fifteen for the three defects a dialog's popups had; 1569
 * once the review of 2026-12-08 replaced twelve assertions that could not
 * fail (`expect(fixture.nativeElement).toBeTruthy()`) and thirty-nine that
 * only asked whether a method existed, and gave `strct-input-mask` the specs
 * its published MAC and WWPN masks never had; 1650 with the nine for text an
 * app states once, five of which fail on 8.0.0; 1653 with the three for a
 * glyph drawn as elements rather than markup.
 */
export const SPEC_COUNT = 1661;

/**
 * Gate scripts a workflow runs: every script in `scripts/` except the
 * `migrate-6` codemod, which is shipped for consumers rather than run here.
 * 30 with the browser gate that drives a menu fly-out with a real pointer;
 * 31 with the one that asks a dialog's own popups to close; 32 with the one
 * that holds the API conventions `docs/api-review.md` codified at 1.0 and
 * nothing had checked since; 37 with the one that holds every label an app
 * can state once — 327 problems on 8.0.0; 38 with the one that renders every
 * component on a server, where 39 of 132 threw on 8.1.0.
 */
export const GATE_COUNT = 39;
