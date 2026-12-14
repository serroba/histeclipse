import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/reefs.json';
import { BUILDERS } from './builders';
import { REEF_FINDS } from './finds';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“Who built the reefs”, its layout (#1770)', () => {
  it('puts every find on its builders’ row, once, a row for each group in the key’s order', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(REEF_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(TREE_ROWS.map((row) => row.id)).toEqual(BUILDERS.map((group) => group.id));
    expect(TREE_ROWS.every((row) => row.parent === undefined)).toBe(true);
  });

  it('runs from 540 million years ago to today, every find on it, the youngest stacked in lanes', () => {
    expect(TREE.axisTicks()).toEqual([540, 480, 420, 360, 300, 240, 180, 120, 60, 0]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(REEF_FINDS.length);
    const today = dots.filter((dot) => dot.row === 'scleractinians' && dot.ma < 1);
    expect(new Set(today.map((dot) => dot.lane)).size).toBe(today.length);
  });
});
