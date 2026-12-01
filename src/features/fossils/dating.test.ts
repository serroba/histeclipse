import { describe, expect, it } from 'vitest';

import { fossilDating } from './dating';

const card = { title: 'Ammonoids', facts: [], links: [] };

describe('how a cell’s fossils were dated (#1485)', () => {
  it('Given one find or many, Then it says how many, each by the rock it lay in', () => {
    expect(fossilDating(1, () => card).of(1, 1)).toBe('The one find here, by the rock it lay in');
    expect(fossilDating(1204, () => card).of(1, 1)).toBe(
      'All 1,204 finds here, each by the rock it lay in',
    );
    expect(fossilDating(3, () => card).each).toEqual([['biostratigraphy']]);
  });
});
