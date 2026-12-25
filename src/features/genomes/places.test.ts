import { describe, expect, it } from 'vitest';

import type { Person } from '../../data/genomePeople';
import { placesOf } from './places';

const found = ['A cave', 'A mound', 'B mound', 'A mound'];
const personAt = (row: number): Person | undefined => {
  const name = found[row];
  return name === undefined
    ? undefined
    : [
        `I${String(row)}`,
        name,
        null,
        '',
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
      ];
};

describe('a region’s places', () => {
  it('Given people from several, Then each has its own, most people first, then by name', () => {
    expect(placesOf([0, 1, 2, 3], personAt)).toEqual([
      { name: 'A mound', rows: [1, 3] },
      { name: 'A cave', rows: [0] },
      { name: 'B mound', rows: [2] },
    ]);
  });

  it('Given people not known, Then none are made up', () => {
    expect(placesOf([7, 8], personAt)).toEqual([]);
  });
});
