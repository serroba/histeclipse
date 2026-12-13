import { describe, expect, it } from 'vitest';

import { eccentricAnomaly } from './moonOrbits';
import {
  auOf,
  horizonAu,
  hyperbolicAnomaly,
  onSky,
  orbitPath,
  skyAxes,
  starAt,
  type StarOrbit,
  yearOf,
} from './starOrbits';

const S2: StarOrbit = {
  a: 0.1255,
  e: 0.8839,
  i: 134.18,
  node: 226.94,
  periapsis: 65.51,
  tP: 2002.33,
  period: 16,
};
const S111: StarOrbit = {
  a: -12.3,
  e: 1.092,
  i: 102.68,
  node: 52.34,
  periapsis: 132.4,
  tP: 1947.7,
  period: null,
};
const [R0, MASS] = [8.32, 4.28];
const length = (p: readonly number[]): number => Math.hypot(...p);

describe('the stars round Sagittarius A*', () => {
  it('Given S2, Then it comes within some 120 AU, 18 billion km, every 16 years', () => {
    const a = auOf(S2.a, R0);
    expect(a).toBeCloseTo(1044.2, 1);
    const nearest = starAt(S2, S2.tP, R0, MASS);
    expect(length(nearest)).toBeCloseTo(a * (1 - S2.e), 6);
    expect(length(starAt(S2, S2.tP + 16, R0, MASS))).toBeCloseTo(a * (1 - S2.e), 6);
    expect(length(starAt(S2, S2.tP + 8, R0, MASS))).toBeCloseTo(a * (1 + S2.e), 6);
    // Its next nearest: 2018.33, as GRAVITY saw it in May 2018.
    expect(length(starAt(S2, 2018.33, R0, MASS))).toBeCloseTo(a * (1 - S2.e), 3);
  });

  it('Given the most stretched orbit, Then Kepler’s equation is still solved', () => {
    for (let mean = -3; mean <= 3; mean += 0.01) {
      const anomaly = eccentricAnomaly(mean, 0.9867);
      expect(anomaly - 0.9867 * Math.sin(anomaly)).toBeCloseTo(mean, 9);
    }
    for (const mean of [-50, -1, 0, 0.5, 30]) {
      const anomaly = hyperbolicAnomaly(mean, 1.092);
      expect(1.092 * Math.sinh(anomaly) - anomaly).toBeCloseTo(mean, 9);
    }
  });

  it('Given S111, Then its open orbit passes nearest at its time and goes off', () => {
    const nearest = length(starAt(S111, S111.tP, R0, MASS));
    expect(nearest).toBeCloseTo(Math.abs(auOf(S111.a, R0)) * (S111.e - 1), 3);
    expect(length(starAt(S111, S111.tP + 500, R0, MASS))).toBeGreaterThan(nearest * 5);
    const path = orbitPath(S111, R0, 10);
    expect(path).toHaveLength(11);
    expect(length(path[5] ?? [])).toBeCloseTo(nearest, 3);
  });

  it('Given the elements, Then the node lies on the sky, at the angle Ω from north to east', () => {
    // At the ascending node (ω + ν = 0) the star is in the plane of the sky.
    const node = onSky({ ...S2, periapsis: 0 }, 1, 0);
    expect(node[2]).toBeCloseTo(0, 12);
    expect(Math.atan2(node[1], node[0]) * (180 / Math.PI) + 360).toBeCloseTo(S2.node, 9);
    // A quarter turn on, past the node, it is beyond: further from Earth.
    expect(onSky({ ...S2, periapsis: 0 }, 1, Math.PI / 2)[2]).toBeGreaterThan(0);
  });

  it('Given an ellipse, Then its path closes on itself', () => {
    const path = orbitPath(S2, R0, 64);
    expect(path[0]?.[0]).toBeCloseTo(path[64]?.[0] ?? Number.NaN, 9);
    expect(length(path[0] ?? [])).toBeCloseTo(auOf(S2.a, R0) * (1 - S2.e), 6);
  });

  it('Given the sky at Sagittarius A*, Then north, east and away are at right angles', () => {
    const [north, east, away] = skyAxes();
    const dot = (p: readonly number[], q: readonly number[]) =>
      p.reduce((sum, x, k) => sum + x * (q[k] ?? 0), 0);
    expect(dot(north, east)).toBeCloseTo(0, 12);
    expect(dot(north, away)).toBeCloseTo(0, 12);
    expect(dot(east, away)).toBeCloseTo(0, 12);
    // Declination −29°: south of the equator, so away points down.
    expect(away[2]).toBeCloseTo(Math.sin((-29.007811 * Math.PI) / 180), 9);
    expect(north[2]).toBeGreaterThan(0);
  });

  it('Given its mass, Then the horizon is 0.08 AU across its radius; and a day is a year', () => {
    expect(horizonAu(4.28)).toBeCloseTo(0.0845, 4);
    expect(yearOf(2_451_545)).toBe(2000);
    expect(yearOf(2_451_545 + 365.25 * 18.33)).toBeCloseTo(2018.33, 9);
  });
});
