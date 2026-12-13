import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/sea-returns.json';
import { SEA_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“Returns to the sea”, its layout (#1753)', () => {
  it('puts every find on one row, once, a row the figure has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(SEA_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('branches each of the fourteen returns off the land animals', () => {
    expect(TREE_ROWS.map((row) => row.label)).toEqual(ROWS.map((row) => row.name));
    expect(TREE.childrenOf('land-animals')).toHaveLength(14);
    expect(TREE_ROWS.slice(1).every((row) => row.parent === 'land-animals')).toBe(true);
  });

  it('dashes the argued returns: the mosasaurs and the desmostylians', () => {
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'mosasaurs',
      'desmostylians',
    ]);
  });

  it('dates each return by its oldest find here, in that order', () => {
    const returns = ROWS.slice(1).map((row) => row.returnedMa ?? 0);
    expect(returns).toEqual([...returns].sort((a, b) => b - a));
    for (const row of ROWS.slice(1)) {
      const oldest = Math.max(
        ...SEA_FINDS.filter((find) => find.row === row.id).map((find) => AGES.get(find.id) ?? 0),
      );
      expect(row.returnedMa, row.id).toBe(oldest);
    }
  });

  it('runs from 260 million years ago to today, every find on it', () => {
    expect(TREE.axisTicks()[0]).toBe(260);
    expect(TREE.axisTicks().at(-1)).toBe(0);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    expect(TREE.treeDots(AGES)).toHaveLength(SEA_FINDS.length);
  });
});
