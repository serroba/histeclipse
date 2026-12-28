import { describe, expect, it } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { ThamesAreasSchema } from '../../data/thamesAreas';
import * as v from 'valibot';
import { finerCorners } from '../../util/packedRings';
import { besideThames, overThames, REACH } from './overThames';
import { areasOf, closeOver, pinWords, RISK_ORDER, wholeThames } from './thamesRisk';

const plan = v.parse(ThamesAreasSchema, file);
const [twickenham] = plan.areas;

describe('what London’s plan means for each area (#2060)', () => {
  it('puts each of the 23 under one risk from the tide', () => {
    expect(RISK_ORDER.map((risk) => areasOf(plan, risk).length)).toEqual([8, 11, 4]);
  });

  it('says what area the pin is in, and where the river is another matter', () => {
    expect(pinWords(plan, { latitude: 51.522, longitude: 0.58 })).toBe(
      'Your pin is in Canvey Island: the same risk as today.',
    );
    if (twickenham === undefined) throw new Error('no areas');
    const [latitude, longitude] = twickenham.middle;
    expect(pinWords(plan, { latitude, longitude })).toBe(
      'Your pin is in Twickenham: less risk than today from the tide, but more risk than today from the river’s own floods.',
    );
    expect(pinWords(plan, { latitude: 51.56, longitude: -0.163 })).toContain('outside');
    expect(pinWords(plan, { latitude: -33.9, longitude: 151.2 })).toBeNull();
  });

  it('sees them only from close over the Thames, higher up on a phone', () => {
    if (twickenham === undefined) throw new Error('no areas');
    expect(wholeThames(false).distance).toBeGreaterThan(wholeThames(true).distance);
    for (const camera of [wholeThames(true), wholeThames(false), closeOver(twickenham)])
      expect(overThames({ camera })).toBe(true);
    const { target } = wholeThames(true);
    expect(overThames({ camera: { target, distance: 4 } })).toBe(false);
    expect(overThames({ camera: { target: { latitude: 40, longitude: 0 }, distance: 1.02 } })).toBe(
      false,
    );
  });

  it('offers the plan in and beside its areas, and no further (#2394)', () => {
    // The reach is the areas' own: no corner of theirs is outside it, and none is far inside.
    const corners = plan.areas.flatMap(({ pieces }) =>
      pieces.flat().map((ring) => finerCorners(ring, plan.perDegree)),
    );
    const latitudes = corners.flatMap((ring) => ring.filter((_, at) => at % 2 === 0));
    const longitudes = corners.flatMap((ring) => ring.filter((_, at) => at % 2 === 1));
    expect(Math.min(...latitudes) - REACH.south).toBeGreaterThanOrEqual(0);
    expect(Math.min(...latitudes) - REACH.south).toBeLessThan(0.02);
    expect(REACH.north - Math.max(...latitudes)).toBeGreaterThanOrEqual(0);
    expect(REACH.north - Math.max(...latitudes)).toBeLessThan(0.02);
    expect(Math.min(...longitudes) - REACH.west).toBeGreaterThanOrEqual(0);
    expect(Math.min(...longitudes) - REACH.west).toBeLessThan(0.02);
    expect(REACH.east - Math.max(...longitudes)).toBeGreaterThanOrEqual(0);
    expect(REACH.east - Math.max(...longitudes)).toBeLessThan(0.02);
    for (const { middle } of plan.areas)
      expect(besideThames({ latitude: middle[0], longitude: middle[1] })).toBe(true);
    const places: Readonly<Record<string, readonly [number, number, boolean]>> = {
      Westminster: [51.5, -0.12, true],
      Heathrow: [51.47, -0.45, true],
      Southend: [51.54, 0.71, true],
      Reading: [51.45, -0.97, false],
      Cambridge: [52.2, 0.12, false],
      Brighton: [50.82, -0.14, false],
      Paris: [48.86, 2.35, false],
    };
    for (const [name, [latitude, longitude, beside]] of Object.entries(places))
      expect(besideThames({ latitude, longitude }), name).toBe(beside);
  });
});
