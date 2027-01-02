/**
 * How a giant black hole lies in the view: which way the camera looks from it, in the hole's own
 * axes and lengths. It is so small beside its distance from Earth that the GPU's numbers cannot
 * place it: all of it is worked out here, in full precision, about the hole itself.
 *
 * Pure: numbers only.
 */

import { Matrix3, Matrix4, Vector3 } from 'three';
import { equatorial, type Projection } from '../../../globe/galaxyProjection';

/** The hole's own axes on the sky: x and z across its plane, y along its axis, which leans
 * `tilt` degrees from the line to Earth, `turned` from north to east. */
export function axesOf(
  { ra, dec }: { readonly ra: number; readonly dec: number },
  { tilt, turned }: { readonly tilt: number; readonly turned: number },
): readonly [Vector3, Vector3, Vector3] {
  const sight = equatorial(ra, dec, 1);
  const north = equatorial(ra, dec + 90, 1);
  const east = equatorial(ra + 90, 0, 1);
  const [lean, round] = [(tilt * Math.PI) / 180, (turned * Math.PI) / 180];
  const onSky = north.multiplyScalar(Math.cos(round)).addScaledVector(east, Math.sin(round));
  const y = onSky.multiplyScalar(Math.sin(lean)).addScaledVector(sight, -Math.cos(lean));
  const x = new Vector3().crossVectors(y, sight).normalize();
  return [x, y.normalize(), new Vector3().crossVectors(x, y)];
}

export interface GiantSight {
  /** The way each place on screen looks, in the hole's axes: times (x, y, 1), x and y from −1
   * to 1. */
  readonly rays: Matrix3;
  /** The way from the hole to the camera, in its axes, one long; and how far, light-years. */
  readonly eye: Vector3;
  readonly away: number;
  /** The angle a CSS pixel in the middle of the view is across, radians. */
  readonly pixel: number;
  /** From light-years about the hole, in its axes, onto the screen. */
  readonly onScreen: Matrix4;
}

/** None with the hole behind the camera. */
export function sightOf(
  { matrix, eye: from, width }: Pick<Projection, 'matrix' | 'eye' | 'width'>,
  place: Vector3,
  axes: readonly [Vector3, Vector3, Vector3],
): GiantSight | null {
  const e = matrix.elements;
  const row = (k: number) => new Vector3(e[k], e[k + 4], e[k + 8]);
  const [across, up, ahead] = [row(0), row(1), row(3)];
  const to = from.clone().sub(place);
  const deep = -ahead.dot(to);
  if (deep <= 0) return null;
  const unit = ahead.length();
  // Each line of the matrix, along the hole's own axes.
  const along = (line: Vector3) =>
    new Vector3(...axes.map((axis) => line.dot(axis))).divideScalar(unit);
  const [a, b, c] = [along(across), along(up), along(ahead)];
  const rays = new Matrix3().set(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z).invert();
  // Millions of light-years to light-years, and all over how deep the hole lies: near 1.
  const scale = (1e-6 * unit) / deep;
  const shift = (line: Vector3) => -line.dot(to) / deep;
  const near = ({ x, y, z }: Vector3, end: number) => [x * scale, y * scale, z * scale, end];
  const onScreen = new Matrix4().fromArray([
    ...near(a, shift(across)),
    ...near(b, shift(up)),
    // Depth is not tested: kept within what is drawn.
    ...[0, 0, 0, 0],
    ...near(c, 1),
  ]);
  const inMiddle = new Vector3(0, 0, 1).applyMatrix3(rays).length();
  return {
    rays,
    eye: new Vector3(...axes.map((axis) => to.dot(axis))).normalize(),
    away: to.length() * 1e6,
    pixel: new Vector3(2 / width, 0, 0).applyMatrix3(rays).length() / inMiddle,
    onScreen: onScreen.transpose(),
  };
}
