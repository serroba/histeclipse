import { expect, it } from 'vitest';
import { traceCoast } from './coastTrace';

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
