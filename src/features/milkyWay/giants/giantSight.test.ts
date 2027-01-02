import { PerspectiveCamera, Vector3, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import { axesOf, sightOf } from './giantSight';

const AT = { ra: 187.1, dec: 31.5 };
/** Millions of light-years: TON 618's. */
const DISTANCE = 18_200;
const place = equatorial(AT.ra, AT.dec, DISTANCE);
const away = (ly: number) => place.clone().multiplyScalar(1 - (ly * 1e-6) / DISTANCE);

/** A view of it from `ly` light-years off, on Earth's side, as the site's own is made: about
 * where the camera is, in doubles. */
function viewFrom(ly: number, looking = 1): Pick<Projection, 'matrix' | 'eye' | 'width'> {
  const eye = away(ly);
  const camera = new PerspectiveCamera(40, 1280 / 720, 1e-16, 1e6);
  camera.up.set(0, 0, 1);
  camera.lookAt(place.clone().sub(eye).multiplyScalar(looking));
  camera.updateMatrixWorld();
  return {
    matrix: camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse),
    eye,
    width: 1280,
  };
}

describe('how a giant lies in the view', () => {
  it('leans its axis as far from us as it is tilted, and turns it on the sky', () => {
    const toUs = place.clone().normalize().negate();
    const north = equatorial(AT.ra, AT.dec + 90, 1);
    for (const tilt of [0.001, 30, 90]) {
      const [x, y, z] = axesOf(AT, { tilt, turned: 0 });
      expect(y.angleTo(toUs) * (180 / Math.PI)).toBeCloseTo(tilt, 2);
      if (tilt > 1) expect(y.dot(north)).toBeGreaterThan(0);
      for (const [a, b] of [
        [x, y],
        [y, z],
        [z, x],
      ] as const)
        expect(a.dot(b)).toBeCloseTo(0);
      expect(new Vector3().crossVectors(x, y).distanceTo(z)).toBeCloseTo(0);
    }
    // A quarter turn from north is east.
    const [, east] = axesOf(AT, { tilt: 90, turned: 90 });
    expect(east.dot(equatorial(AT.ra + 90, 0, 1))).toBeCloseTo(1);
  });

  it('looks at its middle from as far off as it is, even light-days away', () => {
    const axes = axesOf(AT, { tilt: 62, turned: 45 });
    for (const ly of [1e6, 30, 0.2]) {
      const sight = sightOf(viewFrom(ly), place, axes);
      if (!sight) throw new Error('behind');
      expect(sight.away / ly).toBeCloseTo(1, 2);
      const middle = new Vector3(0, 0, 1).applyMatrix3(sight.rays).normalize();
      expect(middle.dot(sight.eye)).toBeCloseTo(-1, 2);
      // The eye stands a tilt away from the axis, as Earth does.
      expect(Math.acos(sight.eye.y) * (180 / Math.PI)).toBeCloseTo(62, 0);
      // 40° top to bottom over 720 pixels.
      expect(sight.pixel).toBeCloseTo((2 * Math.tan(Math.PI / 9)) / 720, 5);
    }
  });

  it('puts what is beside it where it is on screen', () => {
    const axes = axesOf(AT, { tilt: 62, turned: 45 });
    const sight = sightOf(viewFrom(30), place, axes);
    if (!sight) throw new Error('behind');
    const north = equatorial(AT.ra, AT.dec + 90, 2);
    const own = new Vector3(...axes.map((axis) => axis.dot(north)));
    const on = new Vector4(own.x, own.y, own.z, 1).applyMatrix4(sight.onScreen);
    expect(on.x / on.w).toBeCloseTo(0, 2);
    expect(on.y / on.w).toBeCloseTo(2 / (30 * Math.tan(Math.PI / 9)), 2);
  });

  it('is nowhere in the view once behind it', () => {
    expect(sightOf(viewFrom(30, -1), place, axesOf(AT, { tilt: 62, turned: 45 }))).toBeNull();
  });
});
