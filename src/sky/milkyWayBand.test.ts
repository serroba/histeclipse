import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../astro/galactic';
import { apply, type Vector3 } from '../astro/matrix';
import { julianDayNumber, type JulianDay } from '../time/julianDay';
import { horizonMatrix } from './horizon';
import { bandGlow, bandVisibility, galacticOf, sceneToGalactic, SkyBand } from './milkyWayBand';
import { toScene } from './skyFrame';

const RAD = Math.PI / 180;

/** A J2000 direction from right ascension and declination, degrees. */
function radec(ra: number, dec: number): Vector3 {
  return [
    Math.cos(dec * RAD) * Math.cos(ra * RAD),
    Math.cos(dec * RAD) * Math.sin(ra * RAD),
    Math.sin(dec * RAD),
  ];
}

/** The Julian day of a UTC instant, and in Terrestrial Time near it (ΔT about 69 s). */
function moment(iso: string): { ut: JulianDay; tt: JulianDay } {
  const ut = 2440587.5 + Date.parse(iso) / 86_400_000;
  return { ut: julianDayNumber(ut), tt: julianDayNumber(ut + 69 / 86_400) };
}

const projection = {
  skyScale: { value: { x: 1, y: 1 } },
  skyShift: { value: { x: 0, y: 0 } },
  skyClip: { value: -0.8 },
  skyViewport: { value: { x: 1, y: 1 } },
} as never;

describe('the Milky Way’s band in the sky', () => {
  it('turns J2000 into Galactic axes: a rotation, with the north Galactic pole where the Hipparcos frame puts it', () => {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const dot = [0, 1, 2].reduce(
          (sum, k) => sum + (J2000_TO_GALACTIC[i]?.[k] ?? 0) * (J2000_TO_GALACTIC[j]?.[k] ?? 0),
          0,
        );
        expect(dot).toBeCloseTo(i === j ? 1 : 0, 8);
      }
    }
    // The north Galactic pole: RA 192.85948°, Dec 27.12825° (ICRS).
    expect(galacticOf(apply(J2000_TO_GALACTIC, radec(192.85948, 27.12825))).b).toBeCloseTo(90, 4);
    // Sagittarius A*, RA 266.417°, Dec −29.008°: a few hundredths of a degree from the centre.
    const sgrA = galacticOf(apply(J2000_TO_GALACTIC, radec(266.41684, -29.00781)));
    expect(Math.abs(sgrA.l)).toBeLessThan(0.1);
    expect(Math.abs(sgrA.b)).toBeLessThan(0.1);
  });

  it('finds, for any place and moment, the same Galactic place for a star in the scene as for it in J2000', () => {
    const { ut, tt } = moment('2026-07-25T21:30:00Z');
    const horizon = horizonMatrix({ latitude: -33.9, longitude: 18.4 }, ut, tt);
    const toGalactic = sceneToGalactic(horizon);
    for (const star of [radec(266.4, -28.9), radec(83.6, 22.0), radec(10, 41)]) {
      const scene = toScene(apply(horizon, star));
      const viaScene = apply(toGalactic, scene);
      const direct = apply(J2000_TO_GALACTIC, star);
      for (let k = 0; k < 3; k++) expect(viaScene[k]).toBeCloseTo(direct[k] ?? 0, 9);
    }
  });

  it('puts the Galactic centre high on winter nights in the south, and under the horizon on summer midnights there', () => {
    // The Galactic centre's altitude, seen from Cape Town at local midnight in July and January.
    const altitude = (iso: string): number => {
      const { ut, tt } = moment(iso);
      const horizon = horizonMatrix({ latitude: -33.9, longitude: 18.4 }, ut, tt);
      const up = apply(horizon, radec(266.4, -28.9))[2];
      return Math.asin(up) / RAD;
    };
    expect(altitude('2026-07-25T22:45:00Z')).toBeGreaterThan(45);
    expect(altitude('2026-01-25T22:45:00Z')).toBeLessThan(0);
  });

  it('glows most along the plane towards the centre, wider there, and fades away from it', () => {
    expect(bandGlow(0, 0)).toBeCloseTo(1);
    expect(bandGlow(180, 0)).toBeCloseTo(0.35, 2);
    expect(bandGlow(0, 8)).toBeGreaterThan(bandGlow(180, 8));
    expect(bandGlow(0, 30)).toBeLessThan(0.01);
    expect(bandGlow(-30, 0)).toBeCloseTo(bandGlow(30, 0));
  });

  it('shows only in a dark sky: none at twilight’s limit, all by the stars’ dark-sky limit', () => {
    expect(bandVisibility(3)).toBe(0);
    expect(bandVisibility(4.5)).toBe(0);
    expect(bandVisibility(5.25)).toBeCloseTo(0.5);
    expect(bandVisibility(6)).toBe(1);
    expect(bandVisibility(6.5)).toBe(1);
  });

  it('sets its matrix and how much shows at each moment, hiding itself in daylight', () => {
    const band = new SkyBand(projection);
    const { ut, tt } = moment('2026-07-25T21:30:00Z');
    const horizon = horizonMatrix({ latitude: 51.5, longitude: 0 }, ut, tt);
    band.place(horizon, 6.5);
    expect(band.mesh.visible).toBe(true);
    expect(band.uniforms.visibility.value).toBe(1);
    const m = sceneToGalactic(horizon);
    // three.js keeps it column by column: the first row's numbers are 0, 3 and 6.
    expect(band.uniforms.sceneToGalactic.value.elements[3]).toBeCloseTo(m[0][1]);
    band.place(horizon, 2);
    expect(band.mesh.visible).toBe(false);
  });
});
