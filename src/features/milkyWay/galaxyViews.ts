/**
 * Where the camera goes from the Galaxy's cards: the orbiting camera looks at Earth, so a view
 * of the Galaxy is a direction in space from Earth, as Earth is turned at the moment, and a
 * distance. Out there Earth and the Sun are one point, a light-week apart at most.
 *
 * Pure: no DOM.
 */

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { apply, IDENTITY, transpose, type Matrix3, type Vector3 } from '../../astro/matrix';
import { equatorial, KM_PER_MLY } from '../../globe/galaxyProjection';
import type { GlobeCamera } from '../../state/viewState';

/** Earth radii in a light-year. */
const RADII_PER_LIGHT_YEAR = 9_460_730_472_580.8 / 6378.137;

/** The camera `lightYears` out from Earth along `direction` (J2000), with Earth turned so. */
export function cameraAlong(
  direction: Vector3,
  lightYears: number,
  earthFixedToJ2000: Matrix3,
): GlobeCamera {
  const [x, y, z] = apply(transpose(earthFixedToJ2000), direction);
  const length = Math.hypot(x, y, z);
  return {
    target: {
      latitude: (Math.asin(z / length) * 180) / Math.PI,
      longitude: (Math.atan2(y, x) * 180) / Math.PI,
    },
    distance: lightYears * RADII_PER_LIGHT_YEAR,
  };
}

const [TOWARDS_CENTRE, , NORTH_POLE] = J2000_TO_GALACTIC;

/** The whole Galaxy face on, from above its north pole, as the rail's Milky Way stop. */
export function faceOn(earthFixedToJ2000: Matrix3): GlobeCamera {
  return cameraAlong(NORTH_POLE, 240_000, earthFixedToJ2000);
}

/**
 * Towards the centre past the Sun: from behind the Sun and above the plane, the Sun in the
 * middle of the view and the centre beyond it, 26,700 light-years on.
 */
export function towardsCentre(earthFixedToJ2000: Matrix3): GlobeCamera {
  const [c0, c1, c2] = TOWARDS_CENTRE;
  const [n0, n1, n2] = NORTH_POLE;
  // Behind the Sun (away from the centre), raised 35° above the plane.
  const back = Math.cos((35 * Math.PI) / 180);
  const up = Math.sin((35 * Math.PI) / 180);
  return cameraAlong(
    [-c0 * back + n0 * up, -c1 * back + n1 * up, -c2 * back + n2 * up],
    40_000,
    earthFixedToJ2000,
  );
}

/** A place to look at from beyond: a galaxy, a quasar. */
export interface Target {
  readonly ra: number;
  readonly dec: number;
  readonly distanceMly: number;
  /** How far beyond it the camera stands, Mly. */
  readonly standOff: number;
  /** A close-up stands `standOff` on Earth's side instead, facing it as the telescope did: for a
   * body with its picture in space (#2037). */
  readonly facing?: true;
}

/** The line, J2000, from Earth out past the target that the camera stands on: tilted off the
 * line of sight so that home shows beside the target on a wide display, above it on a phone. */
function lineOut(width: number, target: Target): Vector3 {
  const { ra, dec, distanceMly, standOff } = target;
  const offset = Math.min(0.21, (0.165 * standOff) / distanceMly);
  const axis =
    width < 740
      ? equatorial(ra, dec - (offset * 180) / Math.PI, 1)
      : equatorial(ra, dec, 1).addScaledVector(equatorial(ra + 90, 0, 1), -offset);
  return [axis.x, axis.y, axis.z];
}

/** From just beyond the target, look back through it toward Earth. At this scale
 * the two positions are distinct on screen. */
export function targetCamera(width: number, target: Target, turned: Matrix3): GlobeCamera {
  return cameraAlong(lineOut(width, target), (target.distanceMly + target.standOff) * 1e6, turned);
}

/**
 * The same place, for a camera turning round the target itself (#2036): `standOff` from it,
 * looking at it with home behind it, in J2000 axes, as a held point is orbited
 * (`globe/focus.ts`). One `facing` it stands between it and Earth, looking out along our line of
 * sight, north up, as a telescope sees it (#2037).
 */
export function closeCamera(width: number, target: Target): GlobeCamera {
  if (target.facing !== true)
    return cameraAlong(lineOut(width, target), target.standOff * 1e6, IDENTITY);
  const { x, y, z } = equatorial(target.ra, target.dec, -1);
  return cameraAlong([x, y, z], target.standOff * 1e6, IDENTITY);
}

/** Where the target is, J2000 km from Earth, for the scene to place it. */
export function targetKm(target: Target): Vector3 {
  const { x, y, z } = equatorial(target.ra, target.dec, target.distanceMly * KM_PER_MLY);
  return [x, y, z];
}
