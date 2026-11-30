/**
 * How the Moon is turned (#1465): its mean orientation by Cassini's laws, which carries its
 * optical libration, the slow nodding by which Earth wanders some 8° east and west and 7° north
 * and south in its sky over a month.
 *
 * The Moon spins once per orbit, at an even rate, about a pole tilted 1.54° from the ecliptic's,
 * its equator's ascending node on the ecliptic at its orbit's descending node; its prime meridian
 * faces Earth's mean direction (Cassini's laws; Meeus, *Astronomical Algorithms*, ch. 53). The
 * orbit is not circular nor in that plane, so Earth, as the theory places it, drifts about that
 * mean point: the libration is what is left, not something added. The physical libration (the
 * Moon's own small rocking, under 0.04°) is left out.
 *
 * The mean elements are ELP-2000/82's (Meeus, eqs. 47.1–47.7), with the mean longitude carried
 * by the same DE441 correction as the theory's (`moon.ts`), so the two keep step over millennia;
 * beyond ten thousand years of J2000 they part, and the Moon is simply turned to face Earth.
 */

import type { JulianDay } from '../time/julianDay';
import { type Matrix3, multiply, rotationZ, transpose } from './matrix';
import { centuriesSinceJ2000, DE441_CORRECTION } from './moon';
import { precessionMatrix } from './precession';

const DEGREE = Math.PI / 180;
const ARCSECOND = DEGREE / 3600;
/** The Moon's equator's tilt to the ecliptic (Meeus, ch. 53). */
const MOON_EQUATOR_TILT = 1.54242 * DEGREE;

/** Centuries from J2000 over which the elements and the theory keep step. */
const ORIENTED_CENTURIES = 100;

/** Rotation by `angle` radians about x (y toward z). */
function rotationX(angle: number): Matrix3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

/** The Moon's mean argument of latitude F and its node Ω, radians, at `t` centuries. */
export function meanElements(t: number): { readonly F: number; readonly node: number } {
  const [t2, t3, t4] = [t * t, t * t * t, t * t * t * t];
  const [c2, c3, c4] = DE441_CORRECTION;
  const correction = (c2 * t2 + c3 * t3 + c4 * t4) * ARCSECOND;
  const F =
    (93.272_095 + 483_202.017_523_3 * t - 0.003_653_9 * t2 - t3 / 3_526_000 + t4 / 863_310_000) *
      DEGREE +
    correction;
  const node =
    (125.044_547_9 - 1934.136_289_1 * t + 0.002_075_4 * t2 + t3 / 467_441 - t4 / 60_616_000) *
    DEGREE;
  return { F, node };
}

/** The mean obliquity of the ecliptic, radians (IAU 1976, as the precession; Meeus eq. 22.2). */
function meanObliquity(t: number): number {
  return (84_381.448 - 46.815 * t - 0.000_59 * t * t + 0.001_813 * t * t * t) * ARCSECOND;
}

/**
 * The matrix taking the Moon's own axes (x through its prime meridian, the middle of the near
 * side; z through its north pole; y through 90° east) to the J2000 equator, at `jdTT`; null
 * further than `ORIENTED_CENTURIES` from J2000.
 */
export function moonToJ2000(jdTT: JulianDay): Matrix3 | null {
  const t = centuriesSinceJ2000(jdTT);
  if (Math.abs(t) > ORIENTED_CENTURIES) return null;
  const { F, node } = meanElements(t);
  // In the ecliptic of date: from the orbit's node, tip the equator by I the other way, and
  // turn to the prime meridian, F + 180° along it (the orbit's mean place, looked back from).
  const inEcliptic = multiply(
    rotationZ(node),
    multiply(rotationX(-MOON_EQUATOR_TILT), rotationZ(F + Math.PI)),
  );
  // To the equator of date, then back to J2000.
  return multiply(
    transpose(precessionMatrix(jdTT)),
    multiply(rotationX(meanObliquity(t)), inEcliptic),
  );
}
