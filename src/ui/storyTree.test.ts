import { describe, expect, it } from 'vitest';

import { storyTree } from './storyTree';
import { standingClass } from './storyFinds';

const ROWS = [{ id: 'row', label: 'A row' }] as const;
const AGES: ReadonlyMap<string, number> = new Map([
  ['older', 3480],
  ['younger', 3430],
]);

describe('a story’s tree through time, its lanes (#1765)', () => {
  it('stacks dots closer than 4 Ma on a row by default, and leaves dots 50 Ma apart on its line', () => {
    const tree = storyTree(
      ROWS,
      [...AGES.keys()].map((id) => [id, 'row'] as const),
      {
        oldestMa: 4500,
        youngestMa: 2400,
        tickMa: 300,
      },
    );
    expect(tree.treeDots(AGES).map((dot) => dot.lane)).toEqual([0, 0]);
  });

  it('stacks them within a long axis’s own reach, so dots a few pixels apart do not overlap', () => {
    const tree = storyTree(
      ROWS,
      [...AGES.keys()].map((id) => [id, 'row'] as const),
      {
        oldestMa: 4500,
        youngestMa: 2400,
        tickMa: 300,
        closeMa: 60,
      },
    );
    expect(tree.treeDots(AGES).map((dot) => [dot.id, dot.lane])).toEqual([
      ['older', 0],
      ['younger', 1],
    ]);
  });
});

describe('a find’s standing on its mark (#1765)', () => {
  it('is a dashed outline when disputed, hollow when withdrawn, and nothing otherwise', () => {
    expect(standingClass('disputed')).toBe('is-disputed');
    expect(standingClass('withdrawn')).toBe('is-withdrawn');
    expect(standingClass(undefined)).toBe('');
  });
});
