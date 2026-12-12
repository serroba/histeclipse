import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flowers.json';
import { FLOWER_FINDS } from './finds';
import { CLOCK_ROWS, FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“How flowers arose”, its tree’s layout (#1599)', () => {
  it('puts every find on one row, once, a row the tree has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(FLOWER_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('nests the six branches under the living flowering plants, the magnoliids with no find', () => {
    expect(TREE.childrenOf('living')).toEqual([
      'ana',
      'chloranthales',
      'magnoliids',
      'monocots',
      'ceratophyllales',
      'eudicots',
    ]);
    expect(FIND_ROWS.filter(([, row]) => row === 'magnoliids')).toEqual([]);
    expect(TREE_ROWS[0]?.label).toBe('Claimed Jurassic flowers (argued)');
    expect(TREE_ROWS.slice(-3).map((row) => row.label)).toEqual([
      'Flowering plants, unplaced',
      'Many branches',
      'Insects pollinating other seed plants',
    ]);
    expect(CLOCK_ROWS[0]).toBe('living');
  });

  it('reaches back to 256 million years ago for the clocks, from 260 to 60', () => {
    expect(TREE.axisTicks()[0]).toBe(260);
    expect(TREE.axisTicks().at(-1)).toBe(60);
    expect(TREE.axisFraction(256)).toBeGreaterThan(0);
    expect(TREE.cursorMa(270)).toBeNull();
  });

  it('gives every find with an age a dot, those close on a row in lanes', () => {
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(FLOWER_FINDS.length);
    // The two beetles and thrips of Peñacerrada, 2.5 million years apart.
    const insects = dots.filter((dot) => dot.row === 'gymnosperms');
    expect(insects.map((dot) => dot.lane)).toEqual([0, 1]);
  });
});
