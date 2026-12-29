import type { ElevationGrid } from '../../data/landSea';
import { valueAt } from '../../util/arrays';
import type { CoastField } from './seaLevel';

export type Rise = number | { field: CoastField; stress: boolean };

// The regional maps span −3 to +7 m. Only sample offshore points near the
// shore. Missing samples must leave a gap even where all four corners change.
function regionalLevel(grid: ElevationGrid, rise: Exclude<Rise, number>) {
  const cache = new Map<number, number>();
  return (k: number) => {
    const known = cache.get(k);
    if (known !== undefined) return known;
    const latitude = 90 - (180 * Math.floor(k / grid.columns)) / (grid.rows - 1);
    const longitude = (360 * (k % grid.columns)) / (grid.columns - 1) - 180;
    const { regional } = rise.field({ latitude, longitude });
    const level = regional ? regional[rise.stress ? 'high' : 'median'] : Number.NaN;
    cache.set(k, level);
    return level;
  };
}

// The shelf excludes disconnected basins. Extend its open ocean only through
// adjacent low nodes, wrapping the repeated date line. No diagonal shortcuts.
function connected(grid: ElevationGrid, below: (k: number) => boolean) {
  const { columns, rows, values, lowest } = grid;
  const width = columns - 1;
  const wet = new Uint8Array(width * rows);
  const front: number[] = [];
  function reach(i: number) {
    if (i < 0 || i >= wet.length || wet[i] === 1 || !below(i + Math.floor(i / width))) return;
    wet[i] = 1;
    front.push(i);
  }
  function grow(i: number) {
    reach(i - width);
    reach(i + width);
    reach(i % width === 0 ? i + width - 1 : i - 1);
    reach(i % width === width - 1 ? i - width + 1 : i + 1);
  }
  for (let i = 0; i < wet.length; i++) {
    const k = i + Math.floor(i / width);
    if (valueAt(values, k) + lowest < 0 && below(k)) wet[i] = 1;
  }
  for (let i = 0; i < wet.length; i++) if (wet[i] === 1) grow(i);
  for (const i of front) grow(i);
  return wet;
}

// Retain just the cells along either shore and those between them. Each
// triple has a north-west index and two wet-corner masks, clockwise from NW.
function changes(grid: ElevationGrid, below: (k: number) => boolean) {
  const { columns, rows, values, lowest } = grid;
  const width = columns - 1;
  const wet = connected(grid, below);
  const cells: number[] = [];
  const sea = (k: number) => valueAt(values, k) + lowest < 0;
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const j = x === width - 1 ? i - x : i + 1;
      const k = y * columns + x;
      const before =
        (sea(k) ? 1 : 0) |
        (sea(k + 1) ? 2 : 0) |
        (sea(k + columns + 1) ? 4 : 0) |
        (sea(k + columns) ? 8 : 0);
      const after =
        valueAt(wet, i) |
        (valueAt(wet, j) << 1) |
        (valueAt(wet, j + width) << 2) |
        (valueAt(wet, i + width) << 3);
      if (before === after && (before === 0 || before === 15)) continue;
      cells.push(k, before, after);
    }
  }
  return Uint32Array.from(cells);
}

// Heights are integer metres. Through (0,1], for example, exactly the same
// nodes are below water. Keep one such band per shelf, never one per cm.
const bands = new WeakMap<ElevationGrid, { top: number; cells: Uint32Array }>();

export function coastCells(
  grid: ElevationGrid,
  rise: Rise,
): {
  cells: Uint32Array;
  level: (k: number) => number;
} {
  const { values, lowest } = grid;
  if (typeof rise === 'number') {
    const top = Math.ceil(rise);
    let band = bands.get(grid);
    if (band?.top !== top) {
      band = { top, cells: changes(grid, (k) => valueAt(values, k) + lowest < rise) };
      bands.set(grid, band);
    }
    return { cells: band.cells, level: () => rise };
  }
  const level = regionalLevel(grid, rise);
  const cells = changes(grid, (k) => {
    const z = valueAt(values, k) + lowest;
    return z < -3 || (z < 7 && z < level(k));
  });
  return { cells, level };
}
