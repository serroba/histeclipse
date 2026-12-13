import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-animals.json';
import { ANIMAL_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“The early animal tree”, its layout (#1757)', () => {
  it('puts every find on one row, once, a row the figure has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(ANIMAL_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('sets comb jellies and sponges side by side at the base, both dashed, then the rest', () => {
    expect(TREE_ROWS.map((row) => row.label)).toEqual(ROWS.map((row) => row.name));
    expect(TREE.childrenOf('animals').slice(0, 2)).toEqual(['ctenophores', 'sponges']);
    expect(TREE.childrenOf('bilaterians')).toEqual(['ecdysozoans', 'spiralians', 'deuterostomes']);
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'ctenophores',
      'sponges',
      'stem-eumetazoans',
    ]);
    expect(TREE_ROWS.filter((row) => row.outside === true).map((row) => row.id)).toEqual([
      'outside',
    ]);
  });

  it('runs from 620 to 500 million years ago, every find on it, Weng’an too', () => {
    expect(TREE.axisTicks()).toEqual([620, 600, 580, 560, 540, 520, 500]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    expect(TREE.treeDots(AGES)).toHaveLength(ANIMAL_FINDS.length);
  });
});
