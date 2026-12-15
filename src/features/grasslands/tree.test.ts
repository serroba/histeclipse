import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/grasslands.json';
import { GRASS_FINDS } from './finds';
import { REGIONS } from './regions';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“Where the grass spread”, its layout (#1781)', () => {
  it('puts every find on its region’s row, once, the regions none nested', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(GRASS_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(TREE_ROWS.map((row) => row.id)).toEqual(REGIONS.map((region) => region.id));
    expect(TREE_ROWS.every((row) => row.parent === undefined)).toBe(true);
  });

  it('runs from 120 million years ago to today, every find on it, the crowded late Miocene in lanes', () => {
    expect(TREE.axisTicks()).toEqual([120, 100, 80, 60, 40, 20, 0]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(GRASS_FINDS.length);
    for (const dot of dots) {
      const near = dots.filter(
        (other) => other !== dot && other.row === dot.row && Math.abs(other.ma - dot.ma) < 2,
      );
      for (const other of near) expect(other.lane, `${dot.id} ${other.id}`).not.toBe(dot.lane);
    }
    expect(dots.find((dot) => dot.id === 'optima-horses-eat-c4')?.lane).toBe(1);
  });
});
