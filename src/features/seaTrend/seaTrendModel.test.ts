import { describe, expect, it } from 'vitest';

import index from '../../../public/data/sealevel-modern/index.json';
import type { Packed } from '../../util/packedImage';
import {
  FALLING,
  FASTEST,
  periodOf,
  placeWords,
  RISING,
  seaColours,
  seaWords,
  type SeaTrends,
} from './seaTrendModel';

// Bytes that are mm a year: 0 is −17, 255 is 238.
const trends: SeaTrends = { ...index.trends, lowest: -17, highest: 238, mean: 3 };

/** A 1° map with only these cells measured, mm a year. */
function mapOf(cells: readonly (readonly [latitude: number, longitude: number, mm: number])[]) {
  const [width, height] = [361, 181];
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [latitude, longitude, mm] of cells) {
    data.set([mm + 17, 17, 255, 255], ((90 - latitude) * width + longitude + 180) * 4);
  }
  return { width, height, data } satisfies Packed;
}

const colourAt = (map: Packed, latitude: number, longitude: number): number[] => {
  const at = ((90 - latitude) * map.width + longitude + 180) * 4;
  return [...seaColours(map, trends).slice(at, at + 4)];
};

describe('the map of sea level rise', () => {
  it('grades the rise to its fastest colour, sets a fall apart, and leaves the unmeasured clear', () => {
    const map = mapOf([
      [0, 0, 0],
      [0, 1, FASTEST],
      [0, 2, 20],
      [0, 3, -1],
      [0, 4, 3],
    ]);
    expect(colourAt(map, 0, 0).slice(0, 3)).toEqual([...(RISING[0] ?? [])]);
    expect(colourAt(map, 0, 1).slice(0, 3)).toEqual([...(RISING.at(-1) ?? [])]);
    expect(colourAt(map, 0, 2)).toEqual(colourAt(map, 0, 1));
    expect(colourAt(map, 0, 3).slice(0, 3)).toEqual([...FALLING]);
    expect(colourAt(map, 0, 4)[1]).toBeGreaterThan(RISING[1]?.[1] ?? 0);
    expect(colourAt(map, 0, 4)[1]).toBeLessThan(RISING[2]?.[1] ?? 0);
    expect(colourAt(map, 10, 10)).toEqual([0, 0, 0, 0]);
  });

  it('says the years, the average, the total and how much of the sea rose, by its area', () => {
    // A cell at 60° is half the area of one at the equator.
    const map = mapOf([
      [0, 0, 4],
      [60, 0, -1],
    ]);
    expect(seaWords(map, trends)).toBe(
      '1993–2025: up 3.0 mm a year on average, about 10 cm in all. The sea has risen on 67% of the area measured, but not evenly.',
    );
  });

  it('says the rise at a place, or a fall', () => {
    const map = mapOf([
      [10, 20, 6],
      [-30, 20, -5],
    ]);
    expect(placeWords(map, trends, { latitude: 10.2, longitude: 20.1 })).toBe(
      'At the place picked: up 6.0 mm a year, about 19 cm since 1993, 2.0 times the average.',
    );
    expect(placeWords(map, trends, { latitude: -30, longitude: 20 })).toBe(
      'At the place picked: down 5.0 mm a year, about 16 cm since 1993, while the world’s average rose.',
    );
  });

  it('takes the nearest sea measured from land, across 180° too, and says when there is none', () => {
    const map = mapOf([
      [0, 2, 3],
      [0, 3, 6],
      [0, -179, 6],
      [90, 0, 4],
    ]);
    expect(placeWords(map, trends, { latitude: 0, longitude: 0 })).toMatch(
      /^At the nearest sea measured, about 220 km away: up 3\.0/,
    );
    expect(placeWords(map, trends, { latitude: 0, longitude: 179.5 })).toMatch(
      /^At the nearest sea measured, about 170 km away: up 6\.0/,
    );
    expect(placeWords(map, trends, { latitude: 89.5, longitude: 0 })).toMatch(/up 4\.0/);
    expect(placeWords(map, trends, { latitude: 45, longitude: 90 })).toBe(
      'At the place picked: no sea measured nearby.',
    );
  });

  it('reads the served period, and refuses one it does not know', () => {
    expect(periodOf(index.trends)).toEqual([1992.96, 2025.1]);
    expect(() => periodOf({ ...trends, period: 'since 1993' })).toThrow('Unexpected sea-level');
  });
});
