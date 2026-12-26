import { describe, expect, it } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { ThamesAreasSchema } from '../../data/thamesAreas';
import * as v from 'valibot';
import { overThames } from './overThames';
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
});
