/**
 * How each planet turns (#239): its prime meridian at a moment, and its body-fixed axes, for
 * wrapping a map on it as it faced the viewer then. Poles are `planetLook.ts`'s.
 */

import type { AnyPlanet } from '../astro/planets';
import { poleVector } from './planetLook';

/**
 * How each planet turns: its prime meridian's angle W at J2000 and its rate, degrees and degrees
 * a day, from the same IAU report as the poles (Archinal et al. 2018). Jupiter's and Saturn's are
 * System III, the turning of their interiors: their clouds drift against it. Mercury's and
 * Mars's small periodic terms (well under a tenth of a degree) are left out.
 */
const ROTATION: Readonly<Record<AnyPlanet, { readonly w0: number; readonly rate: number }>> = {
  mercury: { w0: 329.5988, rate: 6.1385108 },
  venus: { w0: 160.2, rate: -1.4813688 },
  // With the same long-period term (0.58°) evaluated at J2000, as for the pole.
  mars: { w0: 176.631819, rate: 350.891982443297 },
  jupiter: { w0: 284.95, rate: 870.536 },
  saturn: { w0: 38.9, rate: 810.7939024 },
  // Both System III too, from Voyager 2's radio measurements; Neptune's with its swing at J2000.
  uranus: { w0: 203.81, rate: -501.1600928 },
  neptune: { w0: 249.996, rate: 541.1397757 },
};

/** Days light takes per km. */
export const LIGHT_DAYS_PER_KM = 1 / 299_792.458 / 86_400;

/**
 * The prime meridian's angle W, degrees [0, 360), at Julian Day `jdTT`, seen from `distanceKm`
 * away: the planet as it was when the light left it, which for Jupiter is half an hour and
 * some 20° of turning earlier.
 */
export function primeMeridian(planet: AnyPlanet, jdTT: number, distanceKm = 0): number {
  const { w0, rate } = ROTATION[planet];
  const days = jdTT - 2_451_545 - distanceKm * LIGHT_DAYS_PER_KM;
  return (((w0 + rate * days) % 360) + 360) % 360;
}

type Unit = readonly [number, number, number];

function cross([ax, ay, az]: Unit, [bx, by, bz]: Unit): [number, number, number] {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function normal(v: Unit): [number, number, number] {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
}

/**
 * The planet's body-fixed axes in J2000 equatorial coordinates: its north pole, the direction of
 * its prime meridian on its equator (W east of the equator's ascending node on the J2000
 * equator), and 90° east of it.
 */
export function bodyAxes(
  planet: AnyPlanet,
  jdTT: number,
  distanceKm = 0,
): { readonly pole: Unit; readonly prime: Unit; readonly east: Unit } {
  return axesFrom(poleVector(planet), primeMeridian(planet, jdTT, distanceKm));
}

/**
 * A body's axes in J2000 equatorial coordinates from its north pole and its prime meridian's
 * angle W (degrees east of the equator's ascending node on the J2000 equator): any body the IAU
 * gives rotation elements for, a planet's or a dwarf planet's.
 */
export function axesFrom(
  pole: Unit,
  wDegrees: number,
): { readonly pole: Unit; readonly prime: Unit; readonly east: Unit } {
  const node = normal(cross([0, 0, 1], pole));
  const toward = cross(pole, node);
  const w = (wDegrees * Math.PI) / 180;
  const prime: Unit = [
    Math.cos(w) * node[0] + Math.sin(w) * toward[0],
    Math.cos(w) * node[1] + Math.sin(w) * toward[1],
    Math.cos(w) * node[2] + Math.sin(w) * toward[2],
  ];
  return { pole, prime, east: cross(pole, prime) };
}
