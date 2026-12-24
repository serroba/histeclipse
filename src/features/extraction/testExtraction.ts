/**
 * A small fossil carbon record for the extraction tests (#2076): five years, two countries and
 * two mines, numbers easy to add up by hand. And two paths that carry it on (#2178).
 *
 * Pure.
 */

import type { Extraction } from './model';
import type { PathAhead } from './paths';

/**
 * Two paths from 1753 to 1758, over the record's last two years: one falls below zero, one
 * climbs to 80 Mt, twice the record's most.
 */
export function testPaths(): readonly PathAhead[] {
  return [
    {
      id: 'SSP1-1.9',
      name: 'Very low',
      first: 1753,
      values: [20, 30, 10, 0, -10, -20],
      belowZeroBy: 1757,
    },
    {
      id: 'SSP5-8.5',
      name: 'Very high',
      first: 1753,
      values: [20, 40, 50, 60, 70, 80],
      belowZeroBy: null,
    },
  ];
}

/** 1750 to 1754: the world's CO₂ 10, 10, 20, 20, 40 Mt (coal, then oil and gas from 1753). */
export function testExtraction(): Extraction {
  return {
    schemaVersion: 1,
    sources: ['gcpFossilCo2', 'naturalEarth', 'jasansky2023'],
    credit: 'Test',
    licence: 'CC BY 4.0',
    accessed: '2026-12-22',
    changes: 'None',
    units: 'Mt CO2/yr',
    first: 1750,
    last: 1754,
    world: {
      coal: [10, 10, 20, 12, 16],
      oil: [0, 0, 0, 4, 12],
      gas: [0, 0, 0, 2, 8],
      cement: [0, 0, 0, 1, 2],
      flaring: [0, 0, 0, 1, 1],
      other: [0, 0, 0, 0, 1],
    },
    countries: [
      {
        iso: 'GBR',
        name: 'United Kingdom',
        at: [54, -2],
        from: 1750,
        coal: [10, 10, 20, 8, 6],
        oil: [0, 0, 0, 2, 2],
        gas: [0, 0, 0, 0, 1],
        rest: [0, 0, 0, 0, 0],
      },
      {
        iso: 'USA',
        name: 'United States',
        at: [39, -98],
        from: 1753,
        coal: [4, 10],
        oil: [2, 10],
        gas: [2, 7],
        rest: [2, 4],
      },
    ],
    mines: [
      { name: 'Big', at: [-23, 119], what: 'Iron', country: 'Australia', tonnes: 800, from: 2000 },
      { name: 'Small', at: [-23, -70], what: 'Copper', country: null, tonnes: 100, from: 2005 },
    ],
  };
}
