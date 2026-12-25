/**
 * A small list of oil and gas wells, in the shape Histeclipse Earth serves it (#2077).
 *
 * Test support.
 */

import type { Wells } from '../../../data/oilGasWells';

/** Wells of the 1900s and 1920s in one cell, and of no known date in it and in another. */
export function testWells(): Wells {
  return {
    schemaVersion: 1,
    sources: ['obrien2026Ogim', 'omara2023Ogim', 'eiaInternational', 'naturalEarth'],
    credit: 'A test.',
    licence: 'CC BY 4.0',
    accessed: '2026-12-25',
    changes: 'none',
    units: 'wells',
    note: 'A test.',
    last: 2025,
    decades: Array.from({ length: 18 }, (_, i) => 1850 + 10 * i),
    cell: 0.25,
    planned: 3,
    unlistedShare: 0.4,
    unlisted: [
      { code: 'RUS', name: 'Russia', at: [60, 90], share: 0.13 },
      { code: 'CHN', name: 'China', at: [35, 103], share: 0.06 },
    ],
    countries: [
      { code: 'USA', name: 'United States', at: [40, -100], wells: 11000, undated: 3000 },
    ],
    columns: ['latitude', 'longitude', 'undated', 'first', 'wells'],
    cells: [
      [32, -101, 1000, 5, 125, 0, 7875],
      [36, -97, 2000],
    ],
  };
}
