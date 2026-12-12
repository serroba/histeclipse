import { describe, expect, it } from 'vitest';

import {
  ARMS,
  armRadius,
  armsDrawn,
  barEnds,
  galacticYearMyr,
  longitudeOf,
  placed,
  R0_KPC,
  SUN,
  tangencyAzimuth,
} from './milkyWay';

const arm = (id: string) => {
  const found = ARMS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no arm ${id}`);
  return found;
};

describe('the Sun’s place in the Milky Way', () => {
  it('puts the Sun 8.15 kpc from the centre, which sees it at longitude 0 and the centre there too', () => {
    expect(SUN).toEqual([0, R0_KPC]);
    expect(longitudeOf([0, 0])).toBeCloseTo(0);
    // The way the Galaxy turns at the Sun is longitude 90°, away from it 270°.
    expect(longitudeOf([1, R0_KPC])).toBeCloseTo(90);
    expect(longitudeOf([-1, R0_KPC])).toBeCloseTo(270);
  });

  it('gives each arm its radius at the kink, and the pitch angle of the side it is on', () => {
    const norma = arm('norma');
    expect(armRadius(norma, norma.betaKink)).toBeCloseTo(4.46);
    // Beyond the kink Norma winds out steeply (19.5°): a larger azimuth, a smaller radius.
    expect(armRadius(norma, 40)).toBeLessThan(4.46);
    // Before it, nearly a circle (−1.0°).
    expect(armRadius(norma, 0)).toBeCloseTo(
      4.46 * Math.exp(-18 * (Math.PI / 180) * Math.tan((1.0 * Math.PI) / 180)),
      6,
    );
  });

  it('places β = 0 towards the Sun, growing the way the Galaxy turns', () => {
    expect(placed(8.15, 0)[0]).toBeCloseTo(0);
    expect(placed(8.15, 0)[1]).toBeCloseTo(8.15);
    expect(placed(8.15, 90)[0]).toBeCloseTo(8.15);
  });

  it('meets each fourth-quadrant arm’s line of sight within half a degree of the tangency the paper fits', () => {
    for (const each of ARMS) {
      const beta = tangencyAzimuth(each);
      if (each.tangency === undefined) {
        expect(beta, each.id).toBeNull();
        continue;
      }
      if (beta === null) throw new Error(`${each.id}: no tangency`);
      const l = longitudeOf(placed(armRadius(each, beta), beta));
      expect(Math.abs(l - each.tangency), each.id).toBeLessThan(0.5);
    }
  });

  it('draws each arm where the parallaxes reach, and the inner ones on to their tangencies', () => {
    const drawn = armsDrawn();
    expect(drawn.map(({ arm: each }) => each.id)).toEqual(ARMS.map(({ id }) => id));
    for (const { arm: each, measured, extended, band } of drawn) {
      expect(measured.length, each.id).toBeGreaterThan(1);
      expect(extended.length > 0, each.id).toBe(each.tangency !== undefined);
      expect(band.length, each.id).toBeGreaterThan(measured.length);
    }
  });

  it('lays the bar 5 kpc either side of the centre, its near end at positive longitudes', () => {
    const [near, far] = barEnds();
    expect(Math.hypot(...near)).toBeCloseTo(5);
    expect(near[0]).toBeGreaterThan(0);
    expect(far).toEqual([-near[0], -near[1]]);
    expect(longitudeOf(near)).toBeLessThan(90);
  });

  it('takes the Sun round in about 200 million years at 247 km/s and 8.15 kpc', () => {
    expect(galacticYearMyr()).toBeCloseTo(202.7, 0);
  });
});
