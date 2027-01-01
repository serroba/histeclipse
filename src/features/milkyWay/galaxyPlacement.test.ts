import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { apply, transpose, type Vector3 } from '../../astro/matrix';
import { R0_KPC } from '../../astro/milkyWay';
import {
  galaxyNames,
  galaxyShown,
  KM_PER_KPC,
  modelToJ2000,
  placementMatrix,
  sunInModel,
} from './galaxyPlacement';

const SUN_KM: Vector3 = [1.2e8, -8e7, -3.5e7];
const today = sunInModel(0);

describe('where the Galaxy goes in the scene', () => {
  it('puts the Sun where it is in the model, 5.5 pc above the plane, and back round its orbit in deep time', () => {
    expect(today).toEqual([0, R0_KPC, 0.0055]);
    const then = sunInModel(66);
    expect(Math.hypot(then[0], then[1])).toBeCloseTo(R0_KPC);
    expect(then[0]).toBeLessThan(0);
  });

  it('carries the Sun to the Sun, and the centre to where Sagittarius A* is seen from it', () => {
    const sun = modelToJ2000(today, today, SUN_KM);
    expect(sun).toEqual(SUN_KM);
    const centre = modelToJ2000([0, 0, 0], today, SUN_KM);
    const fromSun: Vector3 = [
      (centre[0] - SUN_KM[0]) / KM_PER_KPC,
      (centre[1] - SUN_KM[1]) / KM_PER_KPC,
      (centre[2] - SUN_KM[2]) / KM_PER_KPC,
    ];
    // 8.15 kpc away, towards Galactic longitude and latitude about 0 (a hair south: the Sun is
    // above the plane).
    expect(Math.hypot(...fromSun)).toBeCloseTo(R0_KPC, 3);
    const galactic = apply(J2000_TO_GALACTIC, fromSun);
    expect(galactic[0] / R0_KPC).toBeCloseTo(1, 4);
    expect(Math.abs(galactic[1])).toBeLessThan(1e-9);
    expect(galactic[2]).toBeCloseTo(-0.0055, 6);
  });

  it('turns the model’s axes to the Galaxy’s: +x to longitude 90°, +z to the north Galactic pole', () => {
    const along = (point: Vector3): Vector3 => {
      const km = modelToJ2000(point, today, SUN_KM);
      return apply(J2000_TO_GALACTIC, [
        (km[0] - SUN_KM[0]) / KM_PER_KPC,
        (km[1] - SUN_KM[1]) / KM_PER_KPC,
        (km[2] - SUN_KM[2]) / KM_PER_KPC,
      ]);
    };
    const east = along([1, R0_KPC, 0.0055]);
    expect(east[1]).toBeCloseTo(1, 9);
    const north = along([0, R0_KPC, 1.0055]);
    expect(north[2]).toBeCloseTo(1, 9);
  });

  it('makes a matrix that does to model points what the scene’s own map does', () => {
    // A scene map like the globe's: a turn and a scale, about Earth.
    const turn = transpose(J2000_TO_GALACTIC);
    const toScene = (km: Vector3): Vector3 =>
      apply(turn, km).map((value) => value / 6378.137) as unknown as Vector3;
    const m = placementMatrix(toScene, today, SUN_KM);
    expect(m).toHaveLength(16);
    expect(m[15]).toBe(1);
    for (const point of [
      [0, 0, 0],
      [3, -4, 0.2],
      [-10, 12, -1],
    ] as Vector3[]) {
      const expected = toScene(modelToJ2000(point, today, SUN_KM));
      const placed = [0, 1, 2].map(
        (row) =>
          (m[row] ?? 0) * point[0] +
          (m[4 + row] ?? 0) * point[1] +
          (m[8 + row] ?? 0) * point[2] +
          (m[12 + row] ?? 0),
      );
      expected.forEach((want, k) => {
        expect(Math.abs((placed[k] ?? 0) - want) / Math.abs(want)).toBeLessThan(1e-9);
      });
    }
  });

  it('shows the Galaxy as the camera leaves the nearby stars: none within 7 light-years, all past 700', () => {
    expect(galaxyShown(1e7)).toBe(0);
    expect(galaxyShown(1e10)).toBe(0);
    expect(galaxyShown(1e11)).toBeCloseTo(0.5);
    expect(galaxyShown(1e12)).toBe(1);
    expect(galaxyShown(3.6e14)).toBe(1);
  });

  it('names the Sun and the centre always, the black holes today, the arms while their pattern is shown', () => {
    const now = galaxyNames(0, true);
    expect(now.map(({ key }) => key)).toEqual([
      'sun',
      'centre',
      'gaia-bh1',
      'gaia-bh3',
      'cygnus-x1',
      'omega-centauri',
      'threeKpc',
      'norma',
      'scutumCentaurus',
      'sagittariusCarina',
      'local',
      'perseus',
      'outer',
    ]);
    expect(galaxyNames(300, false).map(({ name }) => name)).toEqual(['Sun', 'Sagittarius A*']);
    // The arms' names turn back with their pattern.
    const local = now.find(({ key }) => key === 'local');
    const localThen = galaxyNames(20, true).find(({ key }) => key === 'local');
    expect(localThen?.at[0]).not.toBeCloseTo(local?.at[0] ?? 0, 3);
  });
});
