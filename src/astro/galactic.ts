/**
 * The Galactic coordinate frame (#434): the Milky Way's plane and centre as seen from the Sun.
 * Shared by the sky's band (`sky/milkyWayBand.ts`) and the Galaxy in space.
 *
 * Pure.
 */

import type { Matrix3 } from './matrix';

/**
 * J2000 (ICRS) to Galactic coordinates: rows are the Galactic axes, x towards the centre, y
 * towards longitude 90° (the way the Galaxy turns), z to the north Galactic pole. Skyfield's
 * `galactic_frame` (Galactic System II), which agrees with the Hipparcos definition to 10⁻⁷.
 */
export const J2000_TO_GALACTIC: Matrix3 = [
  [-0.0548755394, -0.8734371047, -0.4838349918],
  [0.4941094536, -0.4448295943, 0.7469822487],
  [-0.8676661357, -0.1980763896, 0.4559837945],
];
