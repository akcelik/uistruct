/**
 * What a gap is, in one place.
 *
 * A metric series has holes: a host that did not answer for ten minutes, a
 * counter that restarted. `strct-chart` has taken `(number | null)[]` and
 * broken its line at those holes since 5.0, with these two functions deciding
 * where. `strct-sparkline` took `number[]` until 7.30.0 and had no way to be
 * told — so `null` arithmetic made a gap read as **0**, a dip to a reading
 * nobody made, and leaving the holes out spaced the rest evenly so ten silent
 * minutes vanished (FR-88-01, from HyperStruct).
 *
 * They now share the test, because two components that disagree about what a
 * gap is are worse than one that cannot draw one: the same series would read
 * differently in a card and in the chart it links to.
 */

/** A real value — `null` and `NaN` both mark a data gap. */
export function isVal(v: number | null | undefined): v is number {
  return v != null && !Number.isNaN(v);
}

/**
 * Split a nullable array into contiguous runs of real values, dropping the
 * gaps. A run of one is kept: it is a single reading between two gaps, and a
 * caller that draws runs as lines has to draw that one as a point instead.
 */
export function segs<T>(items: (T | null)[]): T[][] {
  const out: T[][] = [];
  let cur: T[] = [];
  for (const item of items) {
    if (item) cur.push(item);
    else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}
