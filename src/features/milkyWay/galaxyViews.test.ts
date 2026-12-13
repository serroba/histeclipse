import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { IDENTITY, rotationZ } from '../../astro/matrix';
import { cameraAlong, faceOn, towardsCentre } from './galaxyViews';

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
