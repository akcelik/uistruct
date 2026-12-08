import { TestBed } from '@angular/core/testing';
import { StrctSparkline } from './sparkline';

describe('StrctSparkline', () => {
  it('applies the base host class', () => {
    const fixture = TestBed.createComponent(StrctSparkline);
    fixture.componentRef.setInput('data', [1, 2, 3]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList).toContain('strct-spark');
  });

  it('exposes role="img" with a localizable accessible name', () => {
    const fixture = TestBed.createComponent(StrctSparkline);
    fixture.componentRef.setInput('data', [1, 2, 3]);
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Sparkline chart');

    fixture.componentRef.setInput('ariaLabel', 'Requests per minute');
    fixture.detectChanges();
    expect(svg.getAttribute('aria-label')).toBe('Requests per minute');
  });

  // ── FR-88-01: a gap is a gap, not a zero ─────────────────────────────────
  //
  // Up to 7.29.0 `data` was `number[]`, so a series with holes had three bad
  // options: `null` counted as 0 through `Math.min` and `(v - min)`, drawing a
  // dip to a reading nobody made; `NaN` made every `y` NaN and the line
  // vanished; and leaving the holes out spaced the rest evenly, so the curve
  // claimed the host was read the whole hour. HyperStruct did the third.
  describe('gaps', () => {
    /** The `points` attribute of every polyline the component drew. */
    function lines(el: HTMLElement): string[] {
      return [...el.querySelectorAll('polyline.strct-spark__line')].map(
        (p) => p.getAttribute('points') ?? '',
      );
    }
    /** Every x,y pair across every line, as numbers. */
    function allPts(el: HTMLElement): { x: number; y: number }[] {
      return lines(el)
        .flatMap((s) => s.split(' '))
        .filter(Boolean)
        .map((pair) => {
          const [x, y] = pair.split(',').map(Number);
          return { x, y };
        });
    }
    function mount(data: (number | null)[], area = false) {
      const fixture = TestBed.createComponent(StrctSparkline);
      fixture.componentRef.setInput('data', data);
      if (area) fixture.componentRef.setInput('area', true);
      fixture.detectChanges();
      return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    it('breaks the line at a null, into two runs', () => {
      const { el } = mount([1, null, 3]);
      expect(lines(el)).toHaveLength(2);
      // Both runs are one reading long — the gap isolates each of them — so
      // each is drawn as a dot rather than a line, which is honest: there is
      // no trend between two readings with a hole between them. Hence the
      // repeated points.
      expect(lines(el)).toEqual(['0,29 0,29', '100,1 100,1']);
      // `y` runs 29 (min) to 1 (max) in this viewBox, scaled over the real
      // values only — 1 and 3 — so the two readings land on both ends of it.
      expect(allPts(el).map((p) => p.y)).toEqual([29, 29, 1, 1]);
      // And nothing is drawn at the gap's own x, which is 50.
      expect(allPts(el).map((p) => p.x)).toEqual([0, 0, 100, 100]);
    });

    it('treats NaN exactly as null', () => {
      expect(lines(mount([1, NaN, 3]).el)).toEqual(lines(mount([1, null, 3]).el));
    });

    it('scales min and max over the real values, so a gap is not a floor', () => {
      // The bug in one assertion: with `null` read as 0, the minimum would be
      // 0 and both real readings would sit in the top half of the box.
      const ys = allPts(mount([1, null, 3]).el).map((p) => p.y);
      expect(Math.max(...ys)).toBe(29);
      expect(ys).not.toContain(29 - ((1 - 0) / 3) * 28);
    });

    it('keeps a gap its width, so silent minutes do not close up', () => {
      // Four slots, the middle two missing: the survivors stay at 0 and 100,
      // where they would be at 0 and 100 in a two-point series too — but the
      // distance between them is three steps of the original series, not one.
      const { el } = mount([5, null, null, 9]);
      expect(lines(el)).toEqual(['0,29 0,29', '100,1 100,1']);
      // Had the holes been filtered out instead, a two-point series would
      // draw one line across the whole width and claim a reading at every
      // step of it.
      expect(lines(el)).not.toEqual(['0,29 100,1']);
    });

    it('draws a lone reading between two gaps as a dot', () => {
      // A one-point polyline paints nothing at all, so the point is repeated:
      // a zero-length segment under stroke-linecap: round is a dot of the
      // line's own weight. Without this, that reading would disappear.
      const { el } = mount([null, 2, null]);
      expect(lines(el)).toEqual(['50,29 50,29']);
    });

    it('draws nothing at all for a series with no real values', () => {
      const { el } = mount([null, null]);
      expect(lines(el)).toEqual([]);
      // Math.min() of nothing is Infinity; nothing may reach the DOM.
      expect(el.innerHTML).not.toContain('NaN');
      expect(el.innerHTML).not.toContain('Infinity');
    });

    it('fills each run down to its own ends, never across a gap', () => {
      const { el } = mount([1, 2, null, 4, 5], true);
      const areas = [...el.querySelectorAll('polygon.strct-spark__area')].map(
        (p) => p.getAttribute('points') ?? '',
      );
      expect(areas).toHaveLength(2);
      // Five slots: x steps of 25. The gap is the third, at x=50, and neither
      // fill may touch it.
      // Each polygon opens on the baseline under its first reading and closes
      // on the baseline under its last.
      expect(areas[0]).toBe('0,30 0,29 25,22 25,30');
      expect(areas[1]).toBe('75,30 75,8 100,1 100,30');
      for (const a of areas) expect(a).not.toContain('50,');
    });

    it('renders a plain number[] exactly as before', () => {
      const { el } = mount([3, 5, 4]);
      expect(lines(el)).toHaveLength(1);
      expect(lines(el)[0]).toBe('0,29 50,1 100,15');
    });
  });
});
