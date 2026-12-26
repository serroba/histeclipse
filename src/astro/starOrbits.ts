/**
 * Where a star round Sagittarius A* is at a moment, from its orbit's elements (`data/sStars.ts`),
 * by Kepler's laws about one point mass: the paper's own model. A visual binary's elements: the
 * orbit is placed on the sky by its inclination i to the plane of the sky, the position angle Ω of
 * its ascending node (from north, through east) and the angle ω from that node to pericentre. On
 * the sky x is north and y east, and z runs along the line of sight away from Earth, the sense of
 * a positive radial velocity:
 *
 *   x = r (cos(ω+ν) cos Ω − sin(ω+ν) sin Ω cos i)
 *   y = r (cos(ω+ν) sin Ω + sin(ω+ν) cos Ω cos i)
 *   z = r sin(ω+ν) sin i
 *
 * Lengths are in astronomical units: an arcsecond seen from `distanceKpc` is that many thousand
 * AU (an AU subtends an arcsecond from a parsec). Relativity is left out: S2's ellipse turns 12′ a
 * time round (GRAVITY 2020), too little to see here.
 *
 * Pure: numbers only.
 */

import { eccentricAnomaly } from './moonOrbits';

type Triple = readonly [number, number, number];

/** An orbit about the black hole, as fitted: its elements. */
export interface StarOrbit {
  /** Semi-major axis, arcseconds as seen from Earth; negative for an open orbit. */
  readonly a: number;
  readonly e: number;
  /** Inclination, longitude of the ascending node and argument of pericentre, degrees. */
  readonly i: number;
  readonly node: number;
  readonly periapsis: number;
  /** When it was last nearest, a year and its fraction. */
  readonly tP: number;
  /** Years once round; null for an open orbit. */
  readonly period: number | null;
}

const RADIANS = Math.PI / 180;
/** The Sun's GM in AU³ per year²: 4π², by Kepler's third law for Earth's orbit. */
const GM_SUN = 4 * Math.PI * Math.PI;

/** The orbit's size in AU, from arcseconds at the black hole's distance. */
export function auOf(arcseconds: number, distanceKpc: number): number {
  return arcseconds * distanceKpc * 1000;
}

/** Hyperbolic Kepler's equation e sinh H − H = M solved for H, by Newton's steps. */
export function hyperbolicAnomaly(mean: number, e: number): number {
  let anomaly = Math.asinh(mean / e);
  for (let pass = 0; pass < 50; pass += 1) {
    const step = (e * Math.sinh(anomaly) - anomaly - mean) / (e * Math.cosh(anomaly) - 1);
    anomaly -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return anomaly;
}

/** A point on the orbit `r` AU from the black hole at true anomaly `nu`, on the sky's axes. */
export function onSky(star: StarOrbit, r: number, nu: number): Triple {
  const [i, node, w] = [star.i * RADIANS, star.node * RADIANS, star.periapsis * RADIANS];
  const u = w + nu;
  return [
    r * (Math.cos(u) * Math.cos(node) - Math.sin(u) * Math.sin(node) * Math.cos(i)),
    r * (Math.cos(u) * Math.sin(node) + Math.sin(u) * Math.cos(node) * Math.cos(i)),
    r * Math.sin(u) * Math.sin(i),
  ];
}

/** The star's distance and true anomaly at eccentric (or hyperbolic) anomaly `anomaly`. */
function polar(star: StarOrbit, a: number, anomaly: number): [number, number] {
  const { e } = star;
  if (e < 1) {
    const nu =
      2 *
      Math.atan2(
        Math.sqrt(1 + e) * Math.sin(anomaly / 2),
        Math.sqrt(1 - e) * Math.cos(anomaly / 2),
      );
    return [a * (1 - e * Math.cos(anomaly)), nu];
  }
  const nu = 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(anomaly / 2));
  return [Math.abs(a) * (e * Math.cosh(anomaly) - 1), nu];
}

/**
 * Where `star` is in `year` (a year and its fraction), AU from the black hole on the sky's axes.
 * A closed orbit goes round once a period, as fitted; an open one at the speed the black hole's
 * mass gives.
 */
export function starAt(
  star: StarOrbit,
  year: number,
  distanceKpc: number,
  massMillionSuns: number,
): Triple {
  const a = auOf(star.a, distanceKpc);
  if (star.period !== null && star.e < 1) {
    const mean = ((2 * Math.PI) / star.period) * (year - star.tP);
    const [r, nu] = polar(star, a, eccentricAnomaly(mean, star.e));
    return onSky(star, r, nu);
  }
  const motion = Math.sqrt((GM_SUN * massMillionSuns * 1e6) / Math.abs(a) ** 3);
  const [r, nu] = polar(star, a, hyperbolicAnomaly(motion * (year - star.tP), star.e));
  return onSky(star, r, nu);
}

/**
 * The orbit's path, `steps` points round, AU on the sky's axes: a closed ellipse by its eccentric
 * anomaly, which crowds the points round pericentre where it bends most; an open one over
 * hyperbolic anomalies ±`reach`, out to a few times its nearest.
 */
export function orbitPath(
  star: StarOrbit,
  distanceKpc: number,
  steps: number,
  reach = 3,
): Triple[] {
  const a = auOf(star.a, distanceKpc);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const share = index / steps;
    const anomaly = star.e < 1 ? share * 2 * Math.PI : (share * 2 - 1) * reach;
    const [r, nu] = polar(star, a, anomaly);
    return onSky(star, r, nu);
  });
}

/** Sagittarius A*'s direction from Earth, J2000 degrees (Reid & Brunthaler 2004). */
const SGR_A = { ra: 266.416_837, dec: -29.007_811 } as const;

/**
 * The sky's axes towards `ra`, `dec` (J2000, degrees): north, east, and away from Earth, unit
 * vectors; the columns that carry a point on the sky's axes to J2000. Sagittarius A*'s if not
 * given.
 */
export function skyAxes({
  ra,
  dec,
}: {
  readonly ra: number;
  readonly dec: number;
} = SGR_A): readonly [Triple, Triple, Triple] {
  const [alpha, delta] = [ra * RADIANS, dec * RADIANS];
  const away: Triple = [
    Math.cos(delta) * Math.cos(alpha),
    Math.cos(delta) * Math.sin(alpha),
    Math.sin(delta),
  ];
  const north: Triple = [
    -Math.sin(delta) * Math.cos(alpha),
    -Math.sin(delta) * Math.sin(alpha),
    Math.cos(delta),
  ];
  const east: Triple = [-Math.sin(alpha), Math.cos(alpha), 0];
  return [north, east, away];
}

/** Kilometres in an AU. */
export const KM_PER_AU = 149_597_870.7;

/** The black hole's horizon radius, AU: 2GM/c², 2.953 km a Sun's mass. */
export function horizonAu(massMillionSuns: number): number {
  return (2.953_25 * massMillionSuns * 1e6) / KM_PER_AU;
}

/** The year, and its fraction, of a Julian day (TT): Julian years from J2000. */
export function yearOf(julianDay: number): number {
  return 2000 + (julianDay - 2_451_545) / 365.25;
}
