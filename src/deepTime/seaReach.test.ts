import { describe, expect, it } from 'vitest';

import { seaReach } from './seaReach';

const LOWEST = -200;

/** Heights in metres, a row a line; the last column repeats the first, as the shelf's does. */
function reached(rows: readonly (readonly number[])[], highest: number): number[][] {
  const closed = rows.map((row) => [...row, row[0] ?? 0]);
  const columns = closed[0]?.length ?? 0;
  const values = closed.flat().map((height) => height - LOWEST);
  const out = seaReach({ values, columns, rows: rows.length, lowest: LOWEST }, highest);
  return closed.map((_, row) =>
    [...out.values.slice(row * columns, (row + 1) * columns)].map((byte) => byte + LOWEST),
  );
}

describe('how high the sea must stand to reach a place', () => {
  it('Given a slope up from the shore, Then each place keeps its height', () => {
    expect(reached([[-5, 2, 6, 30, 30, 30]], 9)).toEqual([[-5, 2, 6, 30, 30, 30, -5]]);
  });

  it('Given low land behind a sill, Then the sea reaches it at the sill’s height', () => {
    expect(reached([[-5, 7, 2, 3, 30, 30]], 9)).toEqual([[-5, 7, 7, 7, 30, 30, -5]]);
  });

  it('Given low land behind high ground, Then the sea never reaches it', () => {
    expect(reached([[-5, 30, 2, 3, 30, 30]], 9)).toEqual([[-5, 30, 10, 10, 30, 30, -5]]);
  });

  it('Given two ways in, Then the lower counts, across the date line and from row to row', () => {
    expect(reached([[-5, 8, 1, 4]], 9)).toEqual([[-5, 8, 4, 4, -5]]);
    const rows = [
      [30, -5, 30, 30],
      [30, 3, 1, 30],
      [30, 30, 2, 30],
    ];
    expect(reached(rows, 9).map((row) => row.slice(1, 3))).toEqual([
      [-5, 30],
      [3, 3],
      [30, 3],
    ]);
  });

  it('Given a level between metres, Then land up to the next metre is followed', () => {
    expect(reached([[-5, 20, 21, 30]], 19.2)).toEqual([[-5, 20, 21, 30, -5]]);
  });
});
