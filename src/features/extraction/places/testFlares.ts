/**
 * A small record of gas flares, in the shape Histeclipse Earth serves it (#2077).
 *
 * Test support.
 */

import type { Flares } from '../../../data/gasFlares';

const each = (gas: number): number[] => Array.from({ length: 14 }, () => gas);

/** Two flares, one of them looked for in 2025 alone, in two countries. */
export function testFlares(): Flares {
  return {
    schemaVersion: 1,
    sources: ['zhizhin2026Flares'],
    credit: 'Zhizhin et al. 2026',
    licence: 'CC BY-NC 4.0',
    accessed: '2026-12-25',
    changes: 'none',
    units: 'million cubic metres of gas a year',
    note: 'A test.',
    first: 2012,
    last: 2025,
    world: [...each(4000).slice(1), 5000],
    share: each(1),
    addedLast: 0.2,
    kinds: ['oil', 'gas', 'mixed-unknown'],
    countries: [
      { code: 'IRQ', name: 'Iraq', at: [33, 43], gas: each(4000) },
      { code: 'KWT', name: 'Kuwait', at: [29, 47], gas: [...each(0).slice(1), 1000] },
    ],
    columns: ['latitude', 'longitude', 'kind', ...each(0).map((_, i) => String(2012 + i))],
    flares: [
      [31, 47, 0, ...each(4000)],
      [29, 48, 1, ...Array.from({ length: 13 }, () => null), 1000],
    ],
  };
}
