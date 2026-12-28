import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../../public/data/black-holes.json' with { type: 'json' };
import { BlackHolesSchema } from '../../../data/blackHoles';
import { holeScale } from './ruler';
import { holeSpace } from './space';
import { nearestView } from './views';

const spaces = v.parse(BlackHolesSchema, file).holes.map(holeSpace);
const named = (key: string) => {
  const space = spaces.find(({ hole }) => hole.key === key);
  if (space === undefined) throw new Error(key);
  return { space, labels: holeScale(space).stops.map(({ label }) => label) };
};

describe('the ruler in to a black hole', () => {
  it('names what there is on the way in, nearest first', () => {
    expect(named('v616-mon').labels).toEqual([
      'Black hole',
      'Inner disc',
      'Whole disc',
      'Its star',
    ]);
    expect(named('gaia-bh1').labels).toEqual(['Black hole', 'Its star']);
    expect(named('ogle-2011-blg-0462').labels).toEqual(['Black hole']);
  });

  it('keeps every stop within reach and in order, for every black hole', () => {
    for (const space of spaces) {
      const { stops, position } = holeScale(space);
      const { nearest, farthest } = nearestView(space);
      let last = nearest;
      for (const { distance } of stops) {
        expect(distance).toBeGreaterThan(last);
        expect(distance).toBeLessThanOrEqual(farthest);
        last = distance;
      }
      expect(position(nearest)).toBe(0);
      expect(position(farthest)).toBe(1);
    }
  });

  it('is even to the eye: each tenth as many times nearer as the last, and no farther than its ends', () => {
    const { space } = named('v616-mon');
    const { position, distance } = holeScale(space);
    const { nearest, farthest } = nearestView(space);
    expect(distance(0.5)).toBeCloseTo(Math.sqrt(nearest * farthest), 6);
    expect(distance(0.3) / distance(0.2)).toBeCloseTo(distance(0.9) / distance(0.8), 9);
    expect(position(distance(0.37))).toBeCloseTo(0.37, 9);
    expect(distance(-1)).toBeCloseTo(nearest, 6);
    expect(distance(2) / farthest).toBeCloseTo(1, 9);
  });
});
