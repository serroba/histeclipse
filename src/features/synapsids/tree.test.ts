import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/synapsids.json';
import { SYNAPSID_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“From jaw to ear”, its layout (#1759)', () => {
  it('puts every find on one row, once, a row the figure has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(SYNAPSID_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('has the eighteen rows, the therapsids under the sphenacodontids, four dashed', () => {
    expect(TREE_ROWS).toHaveLength(18);
    expect(TREE_ROWS.map((row) => row.label)).toEqual(ROWS.map((row) => row.name));
    expect(TREE.childrenOf('synapsids')).toEqual([
      'caseasaurs',
      'varanopids',
      'ophiacodontids',
      'edaphosaurids',
      'sphenacodontians',
    ]);
    expect(TREE.childrenOf('sphenacodontians')).toEqual(['therapsids']);
    expect(TREE.childrenOf('crown-mammals')).toEqual(['monotremes', 'therians']);
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'varanopids',
      'therapsids',
      'crown-mammals',
      'therians',
    ]);
  });

  it('runs from 320 to 110 million years ago, every find on it', () => {
    expect(TREE.axisTicks()).toEqual([320, 290, 260, 230, 200, 170, 140, 110]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    expect(TREE.treeDots(AGES)).toHaveLength(SYNAPSID_FINDS.length);
  });
});
