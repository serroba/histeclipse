import { describe, expect, it } from 'vitest';

import { countryGlow, mineGlint } from './lightsMarks';
import { testExtraction } from './testExtraction';

const record = testExtraction();

describe('what the lights draw (#2076)', () => {
  it('lights each country as wide as the root of its CO₂, coal red and bright when at its most', () => {
    const [britain, states] = countryGlow(record, 1753);
    // Britain: 10 of the brightest year's 31; the United States: 10.
    expect(britain?.size).toBeCloseTo(0.02 + 0.34 * Math.sqrt(10 / 31));
    expect(britain?.at).toEqual([54, -2]);
    expect(states?.size).toBeCloseTo(britain?.size ?? 0);
    const [brightest] = countryGlow({ ...record, countries: record.countries.slice(1) }, 1754);
    expect(brightest?.size).toBeCloseTo(0.36);
    expect(brightest?.tint).toEqual([1, 0.42, 0.18]);
  });

  it('shows nothing for a country before it emitted, and dims a small one', () => {
    const [britain, states] = countryGlow(record, 1750);
    expect(states?.size).toBe(0);
    const light = 0.35 + 0.65 * Math.min(1, Math.sqrt(10 / 31) * 1.6);
    expect(britain?.tint[0]).toBeCloseTo(light);
  });

  it('glints each mine from the first year it reported, the largest widest', () => {
    expect(mineGlint(record, 1990).map((glint) => glint.size)).toEqual([0, 0]);
    const [big, small] = mineGlint(record, 2005);
    expect(big?.size).toBeCloseTo(0.062);
    expect(small?.size).toBeCloseTo(0.012 + 0.05 * Math.cbrt(1 / 8));
    expect(small?.at).toEqual([-23, -70]);
  });
});
