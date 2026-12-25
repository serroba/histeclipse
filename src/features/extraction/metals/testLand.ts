/**
 * A little land cleared for mines, in the shape Histeclipse Earth serves it (#2078).
 *
 * Test support.
 */

import type { MinedLand } from '../../../data/minedLand';

/** Land cleared by 1990 and by 2005 in one cell, and with no known year in it and in another. */
export function testLand(): MinedLand {
  return {
    schemaVersion: 1,
    sources: ['xu2026MinedLand'],
    credit: 'A test.',
    licence: 'CC BY-SA 4.0',
    accessed: '2026-12-25',
    changes: 'none',
    units: 'hectares',
    note: 'A test.',
    first: 1985,
    ends: [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2022],
    cell: 0.25,
    outlines: 11_000,
    undated: 3000,
    cleared: [125, 0, 0, 7875, 0, 0, 0, 0],
    regrown: [0, 0, 0, 0, 0, 0, 0, 100],
    countries: [
      {
        code: 'CHN',
        name: 'China',
        at: [32.5, 106.3],
        undated: 1000,
        cleared: [125, 0, 0, 7875, 0, 0, 0, 0],
      },
      {
        code: 'CHL',
        name: 'Chile',
        at: [-33, -71],
        undated: 2000,
        cleared: [0, 0, 0, 0, 0, 0, 0, 0],
      },
    ],
    columns: ['latitude', 'longitude', 'undated', 'firstStep', 'cleared'],
    cells: [
      [40, 110, 1000, 0, 125, 0, 0, 7875],
      [-23, -68, 2000],
    ],
  };
}
