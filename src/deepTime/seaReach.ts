/**
 * How high the sea must stand to reach each low place on land (#2328): a height alone would drown
 * inland lowlands the ocean has no way into. Worked out in the page from today's coasts and
 * shelves (`data/shelf.ts`), so nothing more is served.
 */

import type { ElevationGrid } from '../data/landSea';
import { valueAt } from '../util/arrays';

/** The bytes of a map like the shelf's, row by row from the north, a metre a byte from `lowest`. */
export interface SeaReach {
  readonly values: Uint8Array<ArrayBuffer>;
  readonly columns: number;
  readonly rows: number;
  readonly lowest: number;
}

/**
 * The shelf's map with each place on land up to `highest` metres raised to the level at which the
 * sea reaches it from the ocean, going from node to node by their sides; what it does not reach by
 * `highest` is set a metre above that. The first and last columns are the same meridian.
 */
export function seaReach(grid: ElevationGrid, highest: number): SeaReach {
  const { columns, rows, lowest } = grid;
  const top = Math.ceil(highest);
  const width = columns - 1;
  const sea = -lowest;
  const values = Uint8Array.from(grid.values);
  const met = new Uint8Array(columns * rows);
  // The nodes to go on from, by the level the sea reached them at: the lowest are taken first.
  const fronts: number[][] = Array.from({ length: top + 1 }, () => []);

  /** The sea, at `level`, comes to a node beside one it has reached. */
  function reach(k: number, level: number): void {
    if (met[k] === 1) return;
    const height = valueAt(values, k) - sea;
    if (height < 0 || height > top) return;
    met[k] = 1;
    const at = Math.max(level, height);
    values[k] = at + sea;
    fronts[at]?.push(k);
  }
  function spread(k: number, level: number): void {
    const column = k % columns;
    if (k >= columns) reach(k - columns, level);
    if (k < columns * (rows - 1)) reach(k + columns, level);
    reach(column === 0 ? k + width - 1 : k - 1, level);
    reach(column >= width - 1 ? k - column : k + 1, level);
  }

  for (let k = 0; k < values.length; k += 1) {
    if (k % columns !== width && valueAt(values, k) < sea) spread(k, 0);
  }
  for (let level = 0; level <= top; level += 1) {
    const front = fronts[level] ?? [];
    // Grows as it is gone through: a node reached at this level goes on at this level.
    for (const k of front) spread(k, level);
  }
  for (let k = 0; k < values.length; k += 1) {
    const height = valueAt(values, k) - sea;
    if (met[k] !== 1 && height >= 0 && height <= top) values[k] = top + 1 + sea;
  }
  for (let row = 0; row < rows; row += 1) {
    values[row * columns + width] = valueAt(values, row * columns);
  }
  return { values, columns, rows, lowest };
}
