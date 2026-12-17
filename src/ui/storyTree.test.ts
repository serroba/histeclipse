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

describe('a story’s tree with an alternative, argued, second parent (#1767)', () => {
  const rows = [
    { id: 'root', label: 'Root' },
    { id: 'classic', label: 'Classic', parent: 'root' },
    { id: 'meat', label: 'Meat-eaters', parent: 'classic', altParent: 'proposed' },
    { id: 'proposed', label: 'Proposed', parent: 'root', argued: true, alternative: true },
    { id: 'plants', label: 'Plant-eaters', parent: 'root', altParent: 'proposed' },
  ] as const;
  const tree = storyTree(rows, [['find', 'meat']], { oldestMa: 250, youngestMa: 60, tickMa: 20 });

  it('keeps each row under its solid parent, and lists the rows an alternative puts under another', () => {
    expect(tree.childrenOf('root')).toEqual(['classic', 'proposed', 'plants']);
    expect(tree.childrenOf('classic')).toEqual(['meat']);
    expect(tree.childrenOf('proposed')).toEqual([]);
    expect(tree.altChildrenOf('proposed')).toEqual(['meat', 'plants']);
    expect(tree.altChildrenOf('classic')).toEqual([]);
  });

  it('nests a row by its solid parent alone', () => {
    expect(tree.rowDepth('meat')).toBe(2);
    expect(tree.rowDepth('plants')).toBe(1);
  });
});
