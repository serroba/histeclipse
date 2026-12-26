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

/** Rays in the table of turns: worked out at every frame of a zoom, so no more than it takes to
 * be exact, read between two of them, to a pixel of the sky behind. */
export const TURNS = 192;
/** Rays, and steps round the hole, in the table of paths; and how far round it goes, radians. */
export const PATHS = 192;
export const STEPS = 256;
export const ROUND = 3 * Math.PI;
/** The table of paths holds rays that would pass this near; past it light runs nearly straight. */
export const PATH_REACH = 60;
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

/** How near ray `index` of the table of paths would pass, crowded about the ones that wind. */
export function pathAim(index: number): number {
  const x = (2 * index) / (PATHS - 1) - 1;
  return x < 0 ? CAPTURE * (1 + x ** 3) : CAPTURE + (PATH_REACH - CAPTURE) * x ** 3;
}

/**
 * One over the distance from the hole, along each ray from `r0` at each angle round it from the
 * camera's side: below 0 once the ray has gone for good, 2 once it has fallen in.
 */
export function pathTable(r0: number): Float32Array {
  const table = new Float32Array(PATHS * STEPS);
  const h = ROUND / (STEPS - 1);
  const slope = (u: number) => -u + 1.5 * u * u;
  for (let ray = 0; ray < PATHS; ray += 1) {
    const b = Math.max(pathAim(ray), 1e-6);
    let u = 1 / r0;
    let w = Math.sqrt(Math.max(0, 1 / (b * b) - u * u * (1 - u)));
    for (let step = 0; step < STEPS; step += 1) {
      table[ray * STEPS + step] = u;
      if (u >= 1) {
        table.fill(2, ray * STEPS + step + 1, (ray + 1) * STEPS);
        break;
      }
      // Gone for good: straight on down, so where it went can be read between two steps.
      if (u <= 0) {
        u += h * w;
        continue;
      }
      // Two halves of Runge–Kutta a step: the rays that fall in steepen fast.
      for (let half = 0; half < 2 && u > 0 && u < 1; half += 1) {
        const d = h / 2;
        const [k1u, k1w] = [w, slope(u)];
        const [k2u, k2w] = [w + (d / 2) * k1w, slope(u + (d / 2) * k1u)];
        const [k3u, k3w] = [w + (d / 2) * k2w, slope(u + (d / 2) * k2u)];
        const [k4u, k4w] = [w + d * k3w, slope(u + d * k3u)];
        u += (d / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
        w += (d / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
      }
      u = Math.min(2, u);
    }
  }
  return table;
}
