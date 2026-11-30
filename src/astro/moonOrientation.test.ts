import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { describe, expect, it } from 'vitest';

import { julianDayNumber } from '../time/julianDay';
import { apply, transpose, type Vector3 } from './matrix';
import { createMoonEphemeris } from './moon';
import { meanElements, moonToJ2000 } from './moonOrientation';

const DEGREE = Math.PI / 180;
const ephemeris = createMoonEphemeris(data, Moon);

/** Where Earth stands over the Moon (selenographic longitude east and latitude, degrees). */
function subEarth(jdTT: number): { lon: number; lat: number } {
  const moon = ephemeris.position(julianDayNumber(jdTT));
  const length = Math.hypot(...moon);
  const toEarth: Vector3 = [-moon[0] / length, -moon[1] / length, -moon[2] / length];
  const turn = moonToJ2000(julianDayNumber(jdTT));
  if (turn === null) throw new Error('out of reach');
  const [x, y, z] = apply(transpose(turn), toEarth);
  return { lon: Math.atan2(y, x) / DEGREE, lat: Math.asin(z) / DEGREE };
}

describe('the Moon’s orientation', () => {
  it('matches Meeus’s optical libration for 1992 April 12, 0h TD (example 53.a)', () => {
    const { lon, lat } = subEarth(2_448_724.5);
    // Meeus: l′ = −1.206°, b′ = +4.194° (the physical libration, left out, adds −0.025°, +0.006°).
    expect(lon).toBeCloseTo(-1.206, 1);
    expect(lat).toBeCloseTo(4.194, 1);
  });

  it('keeps Earth within the libration’s reach over a month, and swings it both ways', () => {
    const start = 2_460_676.5; // 2025 January 1
    const points = Array.from({ length: 60 }, (_, day) => subEarth(start + day / 2));
    const lons = points.map(({ lon }) => lon);
    const lats = points.map(({ lat }) => lat);
    expect(Math.max(...lons.map(Math.abs))).toBeLessThan(8.2);
    expect(Math.max(...lats.map(Math.abs))).toBeLessThan(6.9);
    expect(Math.max(...lons)).toBeGreaterThan(4);
    expect(Math.min(...lons)).toBeLessThan(-4);
    expect(Math.max(...lats)).toBeGreaterThan(5);
    expect(Math.min(...lats)).toBeLessThan(-5);
  });

  it('keeps step with the theory over millennia (3000 BCE and 3000 CE)', () => {
    for (const jdTT of [625_000.5, 2_816_788.5]) {
      const { lon, lat } = subEarth(jdTT);
      expect(Math.abs(lon)).toBeLessThan(8.5);
      expect(Math.abs(lat)).toBeLessThan(7);
    }
  });

  it('gives up beyond ten thousand years, where the elements and the theory part', () => {
    expect(moonToJ2000(julianDayNumber(2_451_545 - 101 * 36_525))).toBeNull();
    expect(moonToJ2000(julianDayNumber(2_451_545 + 101 * 36_525))).toBeNull();
  });

  it('is a rotation', () => {
    const m = moonToJ2000(julianDayNumber(2_451_545));
    if (m === null) throw new Error('out of reach');
    const product = apply(transpose(m), apply(m, [0.3, -0.5, 0.8]));
    expect(product[0]).toBeCloseTo(0.3, 12);
    expect(product[1]).toBeCloseTo(-0.5, 12);
    expect(product[2]).toBeCloseTo(0.8, 12);
  });

  it('starts its elements where ELP-2000/82 does', () => {
    const { F, node } = meanElements(0);
    expect(F / DEGREE).toBeCloseTo(93.272_095, 6);
    expect(node / DEGREE).toBeCloseTo(125.044_547_9, 6);
  });
});
