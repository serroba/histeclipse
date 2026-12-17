import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/horses.json';
import { HORSE_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“The horse bush”, its layout (#1772)', () => {
  it('puts every find on its row, once, the rows as `rows.ts` gives them under one dashed base', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(HORSE_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    expect(TREE_ROWS.map((row) => row.id)).toEqual(ROWS.map((row) => row.id));
    expect(TREE_ROWS.filter((row) => row.parent === undefined)).toEqual([
      expect.objectContaining({ id: 'perissodactyls', argued: true }),
    ]);
  });

  it('draws the two other placements as second brackets: the Eocene equids to the base, the stilt-legged horse into Equus', () => {
    expect(TREE.altChildrenOf('perissodactyls')).toEqual(['hyracotheres']);
    expect(TREE.altChildrenOf('equus')).toEqual(['haringtonhippus']);
    expect(TREE.childrenOf('equins')).toEqual(['hippidion', 'haringtonhippus', 'equus']);
    expect(TREE.rowDepth('domestic')).toBe(7);
  });

  it('runs from 60 million years ago to today, every find on it, the youngest stacked in lanes', () => {
    expect(TREE.axisTicks()).toEqual([60, 50, 40, 30, 20, 10, 0]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(HORSE_FINDS.length);
    const late = dots.filter((dot) => dot.row === 'equus' && dot.ma < 1);
    expect(new Set(late.map((dot) => dot.lane)).size).toBe(late.length);
  });
});
