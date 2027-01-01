/**
 * The seven stars at Omega Centauri's centre that move faster than the cluster could hold
 * ([Häberle et al. 2024](haberle2024OmegaCen), Extended Data Table 1): where each is, how it
 * moves, and how near it a black hole of a given mass would have to be to hold it.
 *
 * Pure.
 */

import { OMEGA_CENTAURI_AT } from '../omegaCentauri';

/** A star the cluster cannot hold, lettered as the paper does. */
export interface FastStar {
  readonly letter: string;
  /** J2000, degrees. */
  readonly ra: number;
  readonly dec: number;
  /** East and north, thousandths of an arcsecond a year, against the cluster's own motion. */
  readonly motion: readonly [east: number, north: number];
  /** Across the sky, km/s, at the distance below. */
  readonly speed: number;
}

/** Of the cluster, from its centre, km/s: what the paper takes. */
export const ESCAPE_SPEED = 62;

export const FAST_STARS: readonly FastStar[] = [
  { letter: 'A', ra: 201.6967263, dec: -47.4795835, motion: [3.563, 2.564], speed: 113 },
  { letter: 'B', ra: 201.6968888, dec: -47.4797138, motion: [2.167, 1.415], speed: 66.6 },
  { letter: 'C', ra: 201.6966378, dec: -47.4793672, motion: [1.117, 3.514], speed: 94.9 },
  { letter: 'D', ra: 201.6968346, dec: -47.4793233, motion: [2.559, -1.617], speed: 77.9 },
  { letter: 'E', ra: 201.697308, dec: -47.4797545, motion: [-2.149, 1.638], speed: 69.6 },
  { letter: 'F', ra: 201.6977125, dec: -47.4792625, motion: [0.436, -2.584], speed: 67.4 },
  { letter: 'G', ra: 201.696134, dec: -47.4790585, motion: [-1.317, 2.207], speed: 66.2 },
];

const RADIANS = Math.PI / 180;
const ARCSEC_PER_RADIAN = 206_264.806;

/** Light-years in an arcsecond at the cluster's distance. */
export const LY_PER_ARCSEC = (OMEGA_CENTAURI_AT.kpc * 1000 * 3.261_563_8) / ARCSEC_PER_RADIAN;

/** East and north of where the fast stars point, arcseconds. */
export function offsetOf({ ra, dec }: Pick<FastStar, 'ra' | 'dec'>): readonly [number, number] {
  const east = (ra - OMEGA_CENTAURI_AT.ra) * Math.cos(OMEGA_CENTAURI_AT.dec * RADIANS);
  return [east * 3600, (dec - OMEGA_CENTAURI_AT.dec) * 3600];
}

/** Newton's constant, parsecs × (km/s)² in a Sun's mass. */
const G = 4.300_917e-3;

/**
 * How far from a black hole of `suns` a star moving at `speed` km/s could be and still be held,
 * arcseconds: where the pull of both, the cluster's and its own, would just stop it leaving. The
 * paper's own limit (its Methods): v² = v_cluster² + 2GM/r. The speed towards us is not known, so
 * a star could have to be nearer still.
 */
export function holdsWithin(suns: number, speed: number): number {
  const parsecs = (2 * G * suns) / (speed ** 2 - ESCAPE_SPEED ** 2);
  return (parsecs / (OMEGA_CENTAURI_AT.kpc * 1000)) * ARCSEC_PER_RADIAN;
}
