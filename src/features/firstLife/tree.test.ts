import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/first-life.json';
import { LIFE_FINDS } from './finds';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“Traces of first life”, its layout (#1765)', () => {
  it('puts every find on its kind’s row, the context rows holding none', () => {
    expect(TREE_ROWS.map((row) => row.id)).toEqual([
      'earth',
      'impacts',
      'luca',
      'carbon',
      'mats',
      'microfossils',
      'biomarkers',
      'oxygen',
      'cyanobacteria',
    ]);
    expect(FIND_ROWS.map(([id]) => id).sort()).toEqual(LIFE_FINDS.map((find) => find.id).sort());
    const context = new Set(['earth', 'impacts', 'luca', 'cyanobacteria']);
    for (const [id, row] of FIND_ROWS) expect(context.has(row), id).toBe(false);
  });

  it('runs linearly from 4,500 to 2,400 million years ago, every find on it, the Dresser three in lanes', () => {
    expect(TREE.axisTicks()).toEqual([4500, 4200, 3900, 3600, 3300, 3000, 2700, 2400]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    const dots = TREE.treeDots(AGES);
    expect(dots).toHaveLength(LIFE_FINDS.length);
    const dresser = dots.filter((dot) => dot.id.startsWith('dresser-')).map((dot) => dot.lane);
    expect(new Set(dresser).size).toBe(3);
  });
});
