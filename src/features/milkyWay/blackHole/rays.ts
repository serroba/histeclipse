/**
 * Tables of light's way past a black hole that does not spin, for a camera anywhere from beside
 * it to a billion times as far (`bend` in `lensing.ts` follows each ray). Lengths are in radii
 * of its horizon.
 *
 * - How far each ray is turned, by the angle `psi` it leaves the camera at from the way to the
 *   hole. A ray at `criticalAngle` winds round the hole for ever, so the rays are crowded there.
 * - How near each ray is to the hole at each angle round it: where it meets the disc of gas.
 *
 * Pure: numbers only.
 */

import { bend, CAPTURE } from '../lensing';
import { ROUND } from '../../../sky/lightPaths';
export { PATHS, STEPS, ROUND, PATH_REACH, pathTable, pathAim } from '../../../sky/lightPaths';

/** Rays in the table of turns: worked out at every frame of a zoom, so no more than it takes to
 * be exact, read between two of them, to a pixel of the sky behind. */
export const TURNS = 192;
/** Past this a ray's turn is worked out by the formula for weak bending. */
const WEAK = 200;
/** The least angle past the critical one in the table, as a share of the critical one. */
export const FINEST = 1e-4;

/** How near a ray leaving `r0` at angle `psi` would pass if it ran straight. */
const aim = (r0: number, psi: number): number => (r0 * Math.sin(psi)) / Math.sqrt(1 - 1 / r0);

/** Rays that leave the camera nearer the way to the hole than this fall in. */
export const criticalAngle = (r0: number): number =>
  Math.asin(Math.min(1, (CAPTURE * Math.sqrt(1 - 1 / r0)) / r0));

/** How far a ray that gets away is turned towards the hole, radians. */
export function turned(r0: number, psi: number): number {
  const b = aim(r0, psi);
  if (b > WEAK) return (1 + Math.cos(psi)) * (1 / b + (15 * Math.PI) / 32 / (b * b));
  const swept = bend(r0, psi);
  // A ray wound so often round that it is held fallen in: as far as the table's others go.
  return swept === null ? ROUND : swept - (Math.PI - psi);
}

/** The angle of ray `index` of the table of turns, from the critical one out to straight away. */
export function rayAngle(r0: number, index: number): number {
  const critical = criticalAngle(r0);
  const least = critical * FINEST;
  return critical + least * ((Math.PI - critical) / least) ** (index / (TURNS - 1));
}

/** How far each ray is turned from `r0`. */
export function turnTable(r0: number): Float32Array {
  return Float32Array.from({ length: TURNS }, (_, index) =>
    turned(r0, Math.min(rayAngle(r0, index), Math.PI)),
  );
}
