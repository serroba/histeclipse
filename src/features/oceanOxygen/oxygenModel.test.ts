import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import index from '../../../public/data/ocean-oxygen/index.json';
import { OceanOxygenSchema } from '../../data/contracts/trendMaps';
import type { Packed } from '../../util/packedImage';
import { byDepth, grams, mapOf, oxygenWords, placeWords } from './oxygenModel';

const file = v.parse(OceanOxygenSchema, index);
const map = mapOf(file);

type Cell = readonly [latitude: number, longitude: number, mol: number, clear: boolean];

/** A 1° map with only these cells measured, mol/m² per decade. */
function packedWith(cells: readonly Cell[]): Packed {
  const [width, height] = [361, 181];
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [latitude, longitude, mol, clear] of cells) {
    const byte = Math.round(((mol + map.bound) / (2 * map.bound)) * 255);
    data.set([byte, 128, clear ? 255 : 0, 255], ((90 - latitude) * width + longitude + 180) * 4);
  }
  return { width, height, data };
}

describe('what Ocean oxygen says', () => {
  it('says the years, the loss, and how much of the sea clearly lost or gained, by its area', () => {
    // A cell at 60° is half the area of one at the equator; 180° east is 180° west again.
    const packed = packedWith([
      [0, 0, -3, true],
      [60, 0, 3, true],
      [60, 1, -3, false],
      [0, 180, -3, true],
    ]);
    expect(oxygenWords(packed, file)).toBe(
      '2004–2024: the top 2 km of the sea lost about 0.5% of its oxygen each decade. Clearly less on 50% of the area measured, clearly more on 25%. Where it is darker, the change is not clear.',
    );
  });

  it('says a gain as one', () => {
    const gaining = {
      ...file,
      inventory: file.inventory.map((each) => ({ ...each, trendPercentPerDecade: 0.24 })),
    };
    expect(oxygenWords(packedWith([[0, 0, 3, true]]), gaining)).toContain('gained about 0.2%');
    expect(byDepth(gaining)[0]?.change).toBe('+0.2%');
  });

  it('gives each depth its change, and says where that is not clear', () => {
    expect(byDepth(file)).toEqual([
      { depth: '0–200 m', change: '−0.3%' },
      { depth: '200–1,000 m', change: '−0.5%' },
      { depth: '1,000–2,000 m', change: '−0.5%, not clear' },
    ]);
    const still = file.inventory.map((each) => ({ ...each, trendPercentPerDecade: -0.01 }));
    expect(byDepth({ ...file, inventory: still })[0]?.change).toBe('0.0%');
  });

  it('says the change at a place in grams, at least so much where the colours stop', () => {
    const packed = packedWith([
      [10, 20, -3, true],
      [-30, 20, 1, false],
      [-50, 20, -6, true],
    ]);
    expect(placeWords(packed, map, { latitude: 10.2, longitude: 20.1 })).toBe(
      'At the place picked: 96 g less under each square metre each decade, a clear trend.',
    );
    expect(placeWords(packed, map, { latitude: -30, longitude: 20 })).toMatch(
      /: 3\d g more under each square metre each decade, not a clear trend\.$/,
    );
    expect(placeWords(packed, map, { latitude: -50, longitude: 20 })).toContain(
      'at least 192 g less',
    );
  });

  it('takes the nearest sea measured from land, and says when there is none', () => {
    const packed = packedWith([[0, 2, -3, true]]);
    expect(placeWords(packed, map, { latitude: 0, longitude: 0 })).toMatch(
      /^At the nearest sea measured, about 220 km away: 96 g less/,
    );
    expect(placeWords(packed, map, { latitude: 45, longitude: 90 })).toBe(
      'At the place picked: no sea measured nearby.',
    );
  });

  it('refuses a file without its map or its total', () => {
    expect(grams(1)).toBe(32);
    expect(() => mapOf({ ...file, maps: [] })).toThrow('No map');
    expect(() => oxygenWords(packedWith([]), { ...file, inventory: [] })).toThrow('No total');
  });
});
