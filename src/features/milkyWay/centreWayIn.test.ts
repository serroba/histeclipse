import { describe, expect, it } from 'vitest';

import sStars from '../../../public/data/s-stars.json' with { type: 'json' };
import { horizonAu } from '../../astro/starOrbits';
import { centreVantage, fromEarth } from './centreView';
import { auInWords, CENTRE_WAY_IN, centreStop, centreStretchAt } from './centreWayIn';

/** Of S2's row: how big its orbit is, arcseconds, and how far from round. */
function s2() {
  const row = sStars.stars.find(([name]) => name === 'S2');
  const at = (column: string) => Number(row?.[sStars.columns.indexOf(column)]);
  return { a: at('a') * sStars.distanceKpc * 1000, e: at('e'), period: at('period') };
}

describe('the way in to Sagittarius A*', () => {
  it('has each stretch begin where its stop is well inside it, nearer in each time', () => {
    for (const [index, { from, stop }] of CENTRE_WAY_IN.entries()) {
      expect(stop).toBeLessThan(from);
      expect(stop).toBeGreaterThan(CENTRE_WAY_IN[index + 1]?.from ?? 0);
      expect(centreStretchAt(stop)).toBe(CENTRE_WAY_IN[index]);
    }
  });

  it('stops where the camera arrives: at the orbits, and as from Earth at the shadow', () => {
    const [orbits, , shadow] = CENTRE_WAY_IN;
    expect(centreStop(orbits ?? { stop: 0 })).toBeCloseTo(centreVantage().distance, -2);
    expect(centreStop(shadow ?? { stop: 0 })).toBeCloseTo(fromEarth().distance, 0);
  });

  it('says of S2 what its measured orbit gives', () => {
    const { a, e, period } = s2();
    const text = CENTRE_WAY_IN.find(({ id }) => id === 'pass')?.text ?? '';
    expect(text).toContain(`Every ${String(period)} years`);
    const nearest = a * (1 - e);
    expect(Math.round(nearest / 10) * 10).toBe(120);
    // By Kepler's laws: AU a year there, an AU a year being 4.74 km/s.
    const speed =
      4.74 *
      Math.sqrt(((sStars.massMillionSuns * 1e6 * 4 * Math.PI ** 2) / a) * ((1 + e) / (1 - e)));
    expect(Math.round(speed / 100) * 100).toBe(7700);
    expect((100 * speed) / 299_792).toBeCloseTo(2.5, 0);
  });

  it('gives the edge of no return and the real ring in kilometres', () => {
    const words = CENTRE_WAY_IN.flatMap(({ how }) => how).join(' ');
    const km = 149_597_870.7;
    const edge = 2 * horizonAu(sStars.massMillionSuns) * km;
    expect(words).toContain(`about ${String(Math.round(edge / 1e6))} million km across`);
    // 51.8 µas (EHT 2022) at 8,178 parsecs (GRAVITY 2019): an arcsecond at a parsec is an AU.
    const ring = 51.8e-6 * 8178 * km;
    expect(words).toContain(`about ${String(Math.round(ring / 1e6))} million km, as`);
  });

  it('says how wide a view is against Neptune’s orbit, or Earth’s distance from the Sun', () => {
    expect(auInWords(3640)).toEqual(['3,600 AU wide', '61 × Neptune’s orbit']);
    expect(auInWords(1.75)).toEqual(['1.8 AU wide', '1.8 × the way from Earth to the Sun']);
  });
});
