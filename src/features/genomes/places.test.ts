import { describe, expect, it } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import { placesCamera, placesIn, regionCell, regionKey } from './places';

const data = {
  cells: [
    [48, 14],
    [-54, -72],
  ],
  places: [
    ['A cave', 48.5, 14.2],
    ['A mound', 49.9, 15.8],
    ['A shore', -53.4, -70.9],
  ],
  genomes: [
    [0, 4450, 0, 0, 0, 0],
    [0, 4460, 0, 0, 0, 1],
    [0, 4470, 0, 0, 0, 1],
    [0, 9000, 0, 0, 0, 0],
    [1, 100, 0, 0, 0, 2],
  ],
} as unknown as AncientGenomes;
const all = () => true;

describe('the places in a region (#2209)', () => {
  it('Given people from two places near the year, Then each place has its own, most first', () => {
    const places = placesIn(data, 0, -2500, all);
    expect(places.map(({ name, rows }) => [name, rows])).toEqual([
      ['A mound', [1, 2]],
      ['A cave', [0]],
    ]);
    expect(placesIn(data, 1, -2500, all)).toEqual([]);
  });

  it('Given a link, Then its region is found by its corner, and an unknown one is not', () => {
    expect(regionKey(data, 1)).toBe('-54,-72');
    expect(regionCell(data, '-54,-72')).toBe(1);
    expect(regionCell(data, '0,0')).toBeNull();
    expect(regionCell(data, null)).toBeNull();
  });

  const desktop = { width: 1280, height: 720, sheet: false };
  const phone = { width: 412, height: 839, sheet: true };

  it('Given places apart, Then the view is over their middle, nearer than for one alone', () => {
    const several = placesCamera(placesIn(data, 0, -2500, all), desktop);
    expect(several.target.latitude).toBeCloseTo(49.2);
    expect(several.target.longitude).toBeCloseTo(15);
    expect(several.distance).toBeGreaterThanOrEqual(1.1);
    const one = placesCamera(placesIn(data, 1, 1850, all), desktop);
    expect(one).toEqual({ target: { latitude: -53.4, longitude: -70.9 }, distance: 1.3 });
  });

  it('Given a phone, whose card is a sheet, Then the view looks south of them, so they show above it', () => {
    const places = placesIn(data, 0, -2500, all);
    const { target, distance } = placesCamera(places, phone);
    expect(target.latitude).toBeLessThan(49.2);
    expect(target.latitude).toBeGreaterThan(46);
    expect(distance).toBe(placesCamera(places, desktop).distance);
    const polar = places.map((place) => ({ ...place, latitude: -89 }));
    expect(placesCamera(polar, phone).target.latitude).toBe(-89);
  });
});
