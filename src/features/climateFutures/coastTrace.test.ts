import { expect, it } from 'vitest';
import type { ElevationGrid } from '../../data/landSea';
import { coastCells } from './coastCells';
import { traceCoast, type Rise } from './coastTrace';

function lines(row: number[], rise: number) {
  const values = [...row, ...row];
  const result: number[][] = [];
  traceCoast({ values, lowest: 0, columns: row.length, rows: 2 }, rise, (...segment) =>
    result.push(segment),
  );
  return result;
}
it('moves the shoreline at sub-metre increments, connects over low ground and leaves isolated depressions dry', () => {
  const row = [-1, 1, 5, 0, 5, 1, -1];
  expect(lines(row, 0)).toEqual([
    [0.5, 0, 0.5, 1],
    [5.5, 0, 5.5, 1],
  ]);
  expect(lines(row, 0.5)).toEqual([
    [0.75, 0, 0.75, 1],
    [5.25, 0, 5.25, 1],
  ]);
  expect(lines(row, 2)).toEqual([
    [1.25, 0, 1.25, 1],
    [4.75, 0, 4.75, 1],
  ]);
  expect(lines([0, 3, 3, -1, 0], 1)).toHaveLength(2);
});

it('keeps opposite sea corners separate at saddles and draws horizontal shores', () => {
  const segments: number[][] = [];
  const run = (values: number[]) => {
    traceCoast({ columns: 3, rows: 2, lowest: 0, values }, 0, (...line) => segments.push(line));
  };
  run([-1, 1, -1, 1, -1, 1]);
  expect(segments).toHaveLength(4);
  expect(segments[0]).toEqual([1, 0.5, 0.5, 1]);
  expect(segments[1]).toEqual([0, 0.5, 0.5, 0]);
  run([-1, -1, -1, 1, 1, 1]);
  expect(segments[4]).toEqual([1, 0.5, 0, 0.5]);
});

it('follows relative sea level, respects coverage gaps and uses the upper stress value only on request', () => {
  const grid = { columns: 3, rows: 2, values: [-1, 1, -1, -1, 1, -1], lowest: 0 };
  const field = () => ({
    regional: { median: 0.5, low: 0, high: 2, cell: { longitude: 0, latitude: 0 }, distanceKm: 0 },
    reason: null,
  });
  const result: number[] = [];
  traceCoast(grid, { field, stress: false }, (x) => {
    result.push(x);
  });
  expect(result).toEqual([0.75, 1.25]);
  traceCoast(grid, { field, stress: true }, (x) => {
    result.push(x);
  });
  traceCoast(grid, { field: () => ({ regional: null, reason: 'inland' }), stress: false }, (x) => {
    result.push(x);
  });
  expect(result).toHaveLength(2);
});

function profile(row: number[]) {
  return { columns: row.length, rows: 2, lowest: 0, values: row.concat(row) };
}

function path() {
  const rings: number[][][] = [];
  return {
    rings,
    moveTo(x: number, y: number) {
      rings.push([[x, y]]);
    },
    lineTo(x: number, y: number) {
      rings.at(-1)?.push([x, y]);
    },
  };
}

function comparison(grid: ElevationGrid, rise: Rise) {
  const before = path();
  const after = path();
  const reference: number[][] = [];
  const projected: number[][] = [];
  traceCoast(grid, rise, (...args) => projected.push(args), {
    reference: (...args) => reference.push(args),
    before,
    after,
  });
  return { reference, projected, before: before.rings, after: after.rings };
}

it('fills up to the interpolated edge, including partial cells and newly submerged whole cells', () => {
  const grid = profile([-1, 1, 1, 5, 0, 5, -1]);
  const { before, after } = comparison(grid, 0.5);
  expect(before[0]).toEqual([
    [0, 0],
    [0.5, 0],
    [0.5, 1],
    [0, 1],
  ]);
  expect(after[0]).toEqual([
    [0, 0],
    [0.75, 0],
    [0.75, 1],
    [0, 1],
  ]);
  const higher = comparison(grid, 2);
  expect(higher.after[1]).toEqual([
    [1, 0],
    [2, 0],
    [2, 1],
    [1, 1],
  ]);
  expect(higher.after[2]).toEqual([
    [2, 0],
    [2.25, 0],
    [2.25, 1],
    [2, 1],
  ]);
  // The inland basin is still cut off.
  expect(higher.after).toHaveLength(4);
  expect(higher.reference).toEqual(comparison(grid, 0).projected);
});

it('connects through the date line but keeps the sea on opposite corners of a saddle apart', () => {
  const wrapped = comparison(profile([0, 0, 5, -1, 0]), 0.5);
  expect(wrapped.after[0]).toEqual([
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
  const grid = { columns: 3, rows: 2, values: [-1, 1, -1, 1, -1, 1], lowest: 0 };
  const saddle = comparison(grid, 0.5);
  expect(saddle.before).toHaveLength(4);
  expect(saddle.after).toEqual([
    [
      [1, 1],
      [1, 0.25],
      [0.25, 1],
    ],
    [
      [0, 0],
      [0, 0.75],
      [0.75, 0],
    ],
    [
      [2, 0],
      [1.25, 0],
      [2, 0.75],
    ],
    [
      [1, 1],
      [1.75, 1],
      [1, 0.25],
    ],
  ]);
});

it('reuses the current height band through the exact metre and recomputes when reversing across it', () => {
  const grid = profile([-1, 1, 0, 1, 5, -1]);
  const first = coastCells(grid, 0.2).cells;
  expect(coastCells(grid, 1).cells).toBe(first);
  expect(coastCells(grid, 1.01).cells).not.toBe(first);
  expect(coastCells(grid, 0.2).cells).not.toBe(first);
  for (const level of [0.01, 0.2, 0.99, 1, 1.01, 1.99, 2, 2.01, 5, 3.5, 1, 0.1, 0]) {
    expect(comparison(grid, level)).toEqual(comparison({ ...grid }, level));
  }
});

it('draws receding water only where the regional field has coverage', () => {
  const grid = profile([-1, 1, -1, 1, -1]);
  const { before, after, reference, projected } = comparison(grid, {
    stress: false,
    field: (cell) =>
      cell.longitude > 0
        ? { regional: null, reason: 'unavailable' }
        : { regional: { median: -0.5, low: -1, high: 0, cell, distanceKm: 0 }, reason: null },
  });
  expect(reference).toHaveLength(4);
  expect(projected).toEqual([
    [0.25, 0, 0.25, 1],
    [1.75, 0, 1.75, 1],
  ]);
  expect(before).toHaveLength(2);
  expect(after).toHaveLength(2);
  expect(before[0]).toEqual([
    [0, 0],
    [0.5, 0],
    [0.5, 1],
    [0, 1],
  ]);
  expect(after[0]).toEqual([
    [0, 0],
    [0.25, 0],
    [0.25, 1],
    [0, 1],
  ]);
});
