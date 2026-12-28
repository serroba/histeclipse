import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { IDENTITY, rotationZ } from '../../astro/matrix';
import {
  cameraAlong,
  closeCamera,
  faceOn,
  fittedDistance,
  targetCamera,
  targetKm,
  towardsCentre,
} from './galaxyViews';
import { KM_PER_MLY } from '../../globe/galaxyProjection';
import { MILKY_WAY_DISTANCE } from '../../state/viewState';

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

  /** Where a view's camera is from Earth, a unit vector in J2000 (Earth not turned). */
  const from = (view: { target: { latitude: number; longitude: number } }) => {
    const lat = (view.target.latitude * Math.PI) / 180;
    const lon = (view.target.longitude * Math.PI) / 180;
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  };
  const along = (a: readonly number[], b: readonly number[]) =>
    a.reduce((sum, x, k) => sum + x * (b[k] ?? 0), 0);

  it('looks on the Galaxy face on from its north, the Sun below the centre (#2331)', () => {
    const [centre, turning, pole] = J2000_TO_GALACTIC;
    const view = faceOn(IDENTITY);
    // Within 3° of straight above, leaning back behind the Sun and to neither side: with the
    // Galaxy's pole the way up, the centre is then above the Sun on the screen.
    expect(along(from(view), pole)).toBeCloseTo(Math.cos((3 * Math.PI) / 180), 6);
    expect(along(from(view), centre)).toBeCloseTo(-Math.sin((3 * Math.PI) / 180), 6);
    expect(along(from(view), turning)).toBeCloseTo(0, 6);
    // At the stop's nearest unless the screen asks for more.
    expect(view.distance).toBeCloseTo(MILKY_WAY_DISTANCE, -3);
    expect(faceOn(IDENTITY, 3e14).distance).toBeCloseTo(3e14, -3);
  });

  it('leans back from the centre wherever the Sun was in deep time', () => {
    const [centre, turning] = J2000_TO_GALACTIC;
    // A quarter of the way round: the Sun on the model's +x, the centre along −x from it,
    // which from the Sun is the way it does not turn towards.
    const view = faceOn(IDENTITY, MILKY_WAY_DISTANCE, [8, 0, 0]);
    expect(along(from(view), turning)).toBeCloseTo(Math.sin((3 * Math.PI) / 180), 6);
    expect(along(from(view), centre)).toBeCloseTo(0, 6);
  });

  it('stands as far out as fills the free width or height, whichever is smaller', () => {
    // A phone upright: the free height is more than the width, so the width is filled, at
    // the stop's nearest, about 155,000 light-years.
    const phone = { width: 409, height: 879 };
    expect(fittedDistance(phone, { width: 409, height: 599 })).toBe(MILKY_WAY_DISTANCE);
    expect(MILKY_WAY_DISTANCE / RADII_PER_LIGHT_YEAR).toBeCloseTo(155_000, -3);
    // The disc, 100,000 light-years across, then spans 0.89 of it at the lens's 40°.
    const seen = 2 * Math.tan((20 * Math.PI) / 180) * (MILKY_WAY_DISTANCE / RADII_PER_LIGHT_YEAR);
    expect(100_000 / seen).toBeCloseTo(0.886, 3);
    // A short phone, and one on its side: the free height is the smaller, and the camera
    // stands as much farther out as the height is less than the screen's narrower side.
    expect(fittedDistance({ width: 360, height: 640 }, { width: 360, height: 300 })).toBeCloseTo(
      (MILKY_WAY_DISTANCE * 360) / 300,
      -3,
    );
    expect(fittedDistance({ width: 844, height: 390 }, { width: 488, height: 220 })).toBeCloseTo(
      (MILKY_WAY_DISTANCE * 390) / 220,
      -3,
    );
    // A wide screen with a panel at the bottom.
    expect(fittedDistance({ width: 1280, height: 720 }, { width: 1280, height: 594 })).toBeCloseTo(
      (MILKY_WAY_DISTANCE * 720) / 594,
      -3,
    );
  });

  it('never comes nearer than the stop’s nearest, nor farther than the Galaxy’s names reach', () => {
    const screen = { width: 800, height: 600 };
    expect(fittedDistance(screen, { width: 900, height: 900 })).toBe(MILKY_WAY_DISTANCE);
    expect(fittedDistance(screen, { width: 800, height: 100 })).toBe(2 * MILKY_WAY_DISTANCE);
    // Nothing measured yet: the nearest.
    expect(fittedDistance({ width: 0, height: 0 }, { width: 0, height: 0 })).toBe(
      MILKY_WAY_DISTANCE,
    );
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
