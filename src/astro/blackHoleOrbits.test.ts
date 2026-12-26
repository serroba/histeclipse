import { describe, expect, it } from 'vitest';

import {
  horizonKm,
  nearestSpeed,
  orbitAt,
  orbitPoint,
  rocheLobe,
  separationAu,
  shadowKm,
  type PlacedOrbit,
} from './blackHoleOrbits';

const size = (point: readonly number[]) => Math.hypot(...point);

describe('a black hole and its star', () => {
  it('has a horizon of 3 km a Sun, and a shadow √27 times that wide', () => {
    expect(horizonKm(10)).toBeCloseTo(29.5, 1);
    expect(shadowKm(10) / horizonKm(10)).toBeCloseTo(5.196, 3);
  });

  it('is as far apart as Gaia BH27’s paper gives, and goes round as Earth does', () => {
    expect(separationAu(8.88 + 1.1, 5945)).toBeCloseTo(13.83, 1);
    expect(separationAu(1, 365.25)).toBeCloseTo(1, 6);
    expect(nearestSpeed(1, 365.25, 0)).toBeCloseTo(29.8, 1);
    expect(nearestSpeed(1, 365.25, 0.6)).toBeCloseTo(59.6, 1);
  });

  it('holds a star to its share of the way, 0.38 for equals', () => {
    expect(rocheLobe(1)).toBeCloseTo(0.379, 3);
    expect(rocheLobe(0.1)).toBeLessThan(rocheLobe(1));
  });
});

describe('where the star is', () => {
  const orbit: PlacedOrbit = {
    a: 2,
    periodDays: 100,
    eccentricity: 0.5,
    tilt: 0,
    node: 30,
    periapsis: 0,
    nearestJd: 2_457_000,
  };

  it('is nearest on the day it is, farthest half a turn on, and back after a turn', () => {
    expect(size(orbitAt(orbit, 2_457_000))).toBeCloseTo(1, 9);
    expect(size(orbitAt(orbit, 2_457_050))).toBeCloseTo(3, 9);
    expect(size(orbitAt(orbit, 2_456_900))).toBeCloseTo(1, 9);
  });

  it('lies on the sky from north through east by its node, and away by its tilt', () => {
    const [north, east, away] = orbitAt(orbit, 2_457_000);
    expect(Math.atan2(east, north)).toBeCloseTo(Math.PI / 6, 9);
    expect(away).toBeCloseTo(0, 9);
    const edge = orbitPoint({ ...orbit, tilt: 90, periapsis: 90 }, 0);
    expect(edge[2]).toBeCloseTo(1, 9);
  });
});
