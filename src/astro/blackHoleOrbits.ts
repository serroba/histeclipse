/**
 * What follows from a black hole's mass and its star's orbit, by Newton's and Kepler's laws and,
 * for the black hole itself, Schwarzschild's: how large its horizon and its shadow are, how far
 * apart the two are, how fast the star goes, and where on its orbit it is on a day.
 *
 * Lengths are in astronomical units (AU) or kilometres, masses in Suns, times in days.
 *
 * Pure: numbers only.
 */

import { eccentricAnomaly } from './moonOrbits';
import { KM_PER_AU, onSky } from './starOrbits';

type Triple = readonly [number, number, number];

/** Radius of the horizon of a Sun's mass, 2GM/c², km. */
const HORIZON_KM = 2.953_25;
/** The Sun's radius, km (IAU 2015 nominal). */
export const SUN_RADIUS_KM = 695_700;
const DAYS_PER_YEAR = 365.25;
const KM_S_PER_AU_DAY = KM_PER_AU / 86_400;

/** Radius of the horizon, from inside which nothing leaves, km. */
export const horizonKm = (suns: number): number => HORIZON_KM * suns;

/** How wide the dark disc looks from far off, km: √27 horizon radii, as light passing nearer
 * than half that falls in. */
export const shadowKm = (suns: number): number => Math.sqrt(27) * horizonKm(suns);

/** Half the long axis of the orbit of the two round each other, AU, by Kepler's third law. */
export const separationAu = (sunsTogether: number, periodDays: number): number =>
  Math.cbrt(sunsTogether * (periodDays / DAYS_PER_YEAR) ** 2);

/** How fast the two pass each other when nearest, km/s. */
export function nearestSpeed(a: number, periodDays: number, eccentricity: number): number {
  const mean = (2 * Math.PI * a) / periodDays;
  return mean * Math.sqrt((1 + eccentricity) / (1 - eccentricity)) * KM_S_PER_AU_DAY;
}

/**
 * How large a star can be before the black hole pulls gas off it, as a share of the distance
 * between them (Eggleton 1983), `ratio` the star's mass over the black hole's.
 */
export function rocheLobe(ratio: number): number {
  const two = ratio ** (2 / 3);
  return (0.49 * two) / (0.6 * two + Math.log(1 + Math.cbrt(ratio)));
}

/** An orbit placed in space: angles in degrees, `a` in AU. */
export interface PlacedOrbit {
  readonly a: number;
  readonly periodDays: number;
  readonly eccentricity: number;
  readonly tilt: number;
  readonly node: number;
  readonly periapsis: number;
  readonly nearestJd: number;
}

/** The orbit's elements as `starOrbits` has them; the size and dates it keeps are not used. */
const elements = ({ eccentricity, tilt, node, periapsis }: PlacedOrbit) => ({
  a: 0,
  e: eccentricity,
  i: tilt,
  node,
  periapsis,
  tP: 0,
  period: null,
});

/** The star at eccentric anomaly `anomaly`, AU from the black hole: north, east, away from us. */
export function orbitPoint(orbit: PlacedOrbit, anomaly: number): Triple {
  const { a, eccentricity: e } = orbit;
  const nu =
    2 *
    Math.atan2(Math.sqrt(1 + e) * Math.sin(anomaly / 2), Math.sqrt(1 - e) * Math.cos(anomaly / 2));
  return onSky(elements(orbit), a * (1 - e * Math.cos(anomaly)), nu);
}

/** The star on Julian day `jd`, AU from the black hole: north, east, away from us. */
export function orbitAt(orbit: PlacedOrbit, jd: number): Triple {
  const turns = (jd - orbit.nearestJd) / orbit.periodDays;
  const mean = 2 * Math.PI * (turns - Math.floor(turns));
  return orbitPoint(orbit, eccentricAnomaly(mean, orbit.eccentricity));
}
