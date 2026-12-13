import { describe, expect, it } from 'vitest';

import sites from '../../../public/data/flight.json';
import { FLIGHT_FINDS } from './finds';
import { ROWS } from './rows';
import { FIND_ROWS, TREE, TREE_ROWS } from './tree';

const AGES: ReadonlyMap<string, number> = new Map(sites.sites.map((site) => [site.id, site.ma]));

describe('“Four wings”, its layout (#1763)', () => {
  it('puts every find on one row, once, a row the figure has', () => {
    const ids = FIND_ROWS.map(([id]) => id);
    expect([...ids].sort()).toEqual(FLIGHT_FINDS.map((find) => find.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    const rows = new Set(TREE_ROWS.map((row) => row.id));
    for (const [id, row] of FIND_ROWS) expect(rows.has(row), id).toBe(true);
  });

  it('keeps the insects apart from the four-limbed animals, the lagerpetids beside the pterosaurs, and dashes the gliders, the dead end and Rhyniognatha', () => {
    expect(TREE_ROWS).toHaveLength(ROWS.length);
    expect(TREE.childrenOf('animals')).toEqual(['arthropods', 'four-limbed']);
    expect(TREE.childrenOf('arthropods')).toEqual(['rhyniognatha', 'insects']);
    expect(TREE.childrenOf('pterosauromorphs')).toEqual(['lagerpetids', 'pterosaurs']);
    expect(TREE_ROWS.filter((row) => row.argued === true).map((row) => row.id)).toEqual([
      'rhyniognatha',
      'weigeltisaurids',
      'kuehneosaurs',
      'sharovipteryx',
      'scansoriopterygids',
      'haramiyidan-gliders',
    ]);
  });

  it('dates the four origins of flight, solid', () => {
    const fliers = ROWS.filter((row) => row.kind === 'flier');
    expect(fliers.map((row) => [row.id, row.firstMa])).toEqual([
      ['insects', 325],
      ['pterosaurs', 219],
      ['birds', 150],
      ['bats', 56],
    ]);
  });

  it('runs from 420 million years ago to today, every find on it', () => {
    expect(TREE.axisTicks()).toEqual([420, 360, 300, 240, 180, 120, 60, 0]);
    for (const ma of AGES.values()) expect(TREE.cursorMa(ma)).toBe(ma);
    expect(TREE.treeDots(AGES)).toHaveLength(FLIGHT_FINDS.length);
  });
});
