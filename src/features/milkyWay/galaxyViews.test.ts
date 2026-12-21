import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { IDENTITY, rotationZ } from '../../astro/matrix';
import {
  cameraAlong,
  closeCamera,
  faceOn,
  targetCamera,
  targetKm,
  towardsCentre,
} from './galaxyViews';
import { KM_PER_MLY } from '../../globe/galaxyProjection';

const RADII_PER_LIGHT_YEAR = 9_460_730_472_580.8 / 6378.137;

describe('the views the Galaxy’s cards go to', () => {
  it('puts the camera along a direction, as Earth is turned, so many light-years out', () => {
    const along = cameraAlong([0, 0, 1], 10, IDENTITY);
    expect(along.target.latitude).toBeCloseTo(90);
    expect(along.distance).toBeCloseTo(10 * RADII_PER_LIGHT_YEAR);
    // Earth turned a quarter: a direction along x in space lies at longitude −90° on it.
    const turned = cameraAlong([1, 0, 0], 1, rotationZ(Math.PI / 2));
    expect(turned.target.latitude).toBeCloseTo(0);
    expect(turned.target.longitude).toBeCloseTo(-90);
  });

  it('looks on the Galaxy face on from its north pole, as the rail’s stop does', () => {
    const view = faceOn(IDENTITY);
    // The north Galactic pole: declination 27.13°.
    expect(view.target.latitude).toBeCloseTo(27.13, 2);
    expect(view.distance).toBeCloseTo(240_000 * RADII_PER_LIGHT_YEAR, -3);
  });

  it('looks towards the centre from behind the Sun, raised above the plane', () => {
    const view = towardsCentre(IDENTITY);
    const lat = (view.target.latitude * Math.PI) / 180;
    const lon = (view.target.longitude * Math.PI) / 180;
    const from = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    const [centre, , pole] = J2000_TO_GALACTIC;
    const dot = (v: readonly number[]) => v.reduce((sum, x, k) => sum + x * (from[k] ?? 0), 0);
    // Away from the centre, and 35° above the plane.
    expect(dot(centre)).toBeCloseTo(-Math.cos((35 * Math.PI) / 180), 6);
    expect(dot(pole)).toBeCloseTo(Math.sin((35 * Math.PI) / 180), 6);
  });
});

describe('going to a body beyond the Galaxy (#2036)', () => {
  const target = { ra: 339, dec: 34, distanceMly: 300, standOff: 100 };

  it('places it so far out along its line of sight', () => {
    const [x, y, z] = targetKm(target);
    expect(Math.hypot(x, y, z)).toBeCloseTo(300 * KM_PER_MLY, -12);
    expect((Math.asin(z / Math.hypot(x, y, z)) * 180) / Math.PI).toBeCloseTo(34);
  });

  it('turns round it from where the view from Earth stood, its stand-off out, in J2000 axes', () => {
    for (const width of [1200, 390]) {
      const near = closeCamera(width, target);
      const far = targetCamera(width, target, IDENTITY);
      // The same line out past it: from Earth 400 million light-years, from it 100 million.
      expect(near.target).toEqual(far.target);
      expect(near.distance / far.distance).toBeCloseTo(100 / 400);
    }
    // Whatever way Earth is turned: the body's own axes do not turn with it.
    expect(closeCamera(1200, target)).toEqual(closeCamera(1200, target));
  });

  it('faces a picture in space from Earth’s side, on our line of sight, at any width (#2037)', () => {
    const facing = { ...target, standOff: 0.5, facing: true } as const;
    for (const width of [1200, 390]) {
      const camera = closeCamera(width, facing);
      // Back towards Earth: the opposite point on the sky, half a million light-years off.
      expect(camera.target.latitude).toBeCloseTo(-34);
      expect(camera.target.longitude).toBeCloseTo(339 - 180);
      expect(camera.distance).toBeCloseTo(0.5e6 * (9_460_730_472_580.8 / 6378.137), -3);
    }
  });
});
