/**
 * Places lit by when they came, a step of years at a time: the wells' decades (#2077) and the
 * mined land's five years (#2078). What has no known date has a cooler colour, and shows only once
 * every step does: where it is is known, and not when it came.
 *
 * Pure.
 */

import type { DatedCell } from '../../../data/datedCells';
import type { Tint } from '../model';

/** What has a date, and what has none: a cooler, dimmer light. */
export const DATED: Tint = [1, 0.5, 0.06];
export const DATED_HEART: Tint = [1, 0.85, 0.45];
export const UNDATED: Tint = [0.1, 0.3, 0.72];

const css = (tint: Tint): string => `color(srgb-linear ${tint.join(' ')})`;
export const DATED_CSS = css(DATED);
export const UNDATED_CSS = css(UNDATED);

type Cells = readonly DatedCell[];

export const total = (counts: readonly number[]): number =>
  counts.reduce((sum, each) => sum + each, 0);

/** What came to each cell in the first `over` steps. */
export function cameIn(cells: Cells, over: number): readonly number[] {
  return cells.map(([, , , first = 0, ...counts]) => {
    let sum = 0;
    for (let i = 0; i < counts.length && first + i < over; i++) sum += counts[i] ?? 0;
    return sum;
  });
}

/** What each cell has of no known date. */
export const undatedIn = (cells: Cells): readonly number[] => cells.map(([, , undated]) => undated);

/** The most any cell has, dated or not: the scale every year's lights share. */
export function mostIn(cells: Cells): number {
  const dated = cameIn(cells, Infinity);
  let most = 1;
  cells.forEach(([, , undated], i) => {
    most = Math.max(most, undated, dated[i] ?? 0);
  });
  return most;
}

/** Each cell's light, 0 to 1, as the cube root of what it has: the least still shows. */
export const lightOf = (counts: readonly number[], most: number): Float32Array<ArrayBuffer> =>
  Float32Array.from(counts, (count) => Math.cbrt(count / most));
