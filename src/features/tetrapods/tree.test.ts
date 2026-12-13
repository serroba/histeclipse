import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/tetrapods.json';
import { TETRAPOD_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“From fins to limbs”, its tree’s layout (#1728)', () => {
  it('puts every find on one row, once, a row the tree has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(TETRAPOD_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('nests the rows from the lobe-finned fishes to the amphibian and amniote lines', () => {
    expect(TREE_ROWS.map((row) => row.label)).toEqual(ROWS.map((row) => row.name));
    expect(TREE.childrenOf('sarcopterygians')).toEqual(['lungfishes', 'tetrapodomorphs']);
    expect(TREE.childrenOf('tetrapodomorphs')).toEqual([
      'lobe-fins',
      'elpistostegalians',
      'devonian-tetrapods',
      'carboniferous-stem',
      'crown',
    ]);
    expect(TREE.childrenOf('crown')).toEqual(['amphibian-side', 'amniote-side']);
  });

  it('dashes the argued rows, and keeps the unplaced foot outside the tree', () => {
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'carboniferous-stem',
      'crown',
      'amphibian-side',
      'amniote-side',
    ]);
    expect(TREE_ROWS.at(-1)).toMatchObject({ id: 'unplaced', outside: true });
    expect(FIND_ROWS.filter(([, row]) => row === 'unplaced')).toEqual([
      ['burnmouth-foot', 'unplaced'],
    ]);
  });

  it('runs from 420 to 310 million years ago, every find on it', () => {
    expect(TREE.axisTicks()[0]).toBe(420);
    expect(TREE.axisTicks().at(-1)).toBe(310);
    expect(TREE.cursorMa(300)).toBeNull();
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
  });

  it('gives every find a dot, the Burnmouth finds of one age in lanes', () => {
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(TETRAPOD_FINDS.length);
    const stem = dots.filter((dot) => dot.row === 'carboniferous-stem' && dot.ma === 347.8);
    expect(new Set(stem.map((dot) => dot.lane)).size).toBe(stem.length);
  });
});
