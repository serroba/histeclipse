/**
 * Where a ray of light comes from on the sky, and where to watch it from: beside its path, far
 * enough out to see the whole of what light could have come from. Pure.
 */

import { Vector3 } from 'three';
import type { Matrix3 } from '../../../astro/matrix';
import { equatorial } from '../../../globe/galaxyProjection';
import { CAMERA_DISTANCE_RANGE, type GlobeCamera } from '../../../state/viewState';
import { DISTANT_POSITIONS } from '../distantPositions';
import { cameraAlong, RADII_PER_LIGHT_YEAR } from '../galaxyViews';

/** The sky's north: up, this far out (`globe/galaxyFrame.ts`). */
const UP = new Vector3(0, 0, 1);
const ASIDE = new Vector3(1, 0, 0);
/** How far above the path's side the camera stands, so that its grid lies in space. */
const TILT = (22 * Math.PI) / 180;

/** The way to where the light from `id` left, J2000. The oldest light comes from everywhere: one
 * ray of it is drawn, along the same line as the galaxy this opens with. */
export function lightFromWhere(id: string): Vector3 {
  const { ra, dec } = DISTANT_POSITIONS[id] ?? { ra: 150.093, dec: 2.273 };
  return equatorial(ra, dec, 1);
}

/** The plane of the grid, which the path lies in: along it, and across it towards up. */
export function pathPlane(along: Vector3): { readonly along: Vector3; readonly across: Vector3 } {
  const across = UP.clone().addScaledVector(along, -UP.dot(along));
  // Light from over the pole itself: any way across will do.
  if (across.lengthSq() < 0.01) across.copy(ASIDE).addScaledVector(along, -ASIDE.dot(along));
  return { along, across: across.normalize() };
}

/** From beside the path of the light from `id`, its source to the right of home. */
export function lightCamera(id: string, turned: Matrix3): GlobeCamera {
  const { along, across } = pathPlane(lightFromWhere(id));
  const out = along
    .clone()
    .cross(across)
    .multiplyScalar(Math.cos(TILT))
    .addScaledVector(across, Math.sin(TILT));
  return cameraAlong(
    [out.x, out.y, out.z],
    CAMERA_DISTANCE_RANGE.max / RADII_PER_LIGHT_YEAR,
    turned,
  );
}
