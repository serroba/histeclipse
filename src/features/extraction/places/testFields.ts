/**
 * A small list of fields and mines, in the shape of `extraction/fuel-fields.json` (#2077).
 *
 * Test support.
 */

import type { FuelFields } from '../../../data/fuelFields';

/** Three dated places, one closed mine, and two of no known year. */
export function testFields(): FuelFields {
  return {
    schemaVersion: 1,
    sources: ['gemOilGas2026', 'gemCoalMines2026'],
    credit: 'A test.',
    licence: 'CC BY 4.0',
    accessed: '2026-12-25',
    changes: 'none',
    units: { energy: 'PJ/yr' },
    note: 'A test.',
    first: 1920,
    last: 2025,
    kinds: ['coal', 'oil', 'gas'],
    dated: { fields: 0.8, mines: 1 },
    undated: [{ code: 'USA', name: 'USA', at: [39, -97], fields: 2, undated: 2 }],
    named: [
      [0, 'Ghawar', 'Saudi Arabia'],
      [1, 'North Field', 'Qatar'],
      [3, 'Yallourn', 'Australia'],
      [4, 'Hazelwood', 'Australia'],
    ],
    columns: ['latitude', 'longitude', 'kind', 'opened', 'closed', 'energy'],
    places: [
      [25, 49, 1, 1951, null, 10000],
      [26, 52, 2, 1991, null, 3430],
      [32, -102, 1, null, null, 1250],
      [-38, 146, 0, 1920, null, 80],
      [-38.3, 146.4, 0, 1971, 2017, 10],
      [36, -120, 2, null, null, null],
    ],
  };
}
