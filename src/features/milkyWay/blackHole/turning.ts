/**
 * How gas turns in a disc, and the clock that lets the eye follow it. Gas beside the black hole
 * goes round ten million times faster than the pair does, so no one speed shows both: the clock
 * slows as the camera goes in, by what the gas at the edge of the view needs.
 *
 * Lengths are in radii of the horizon, times in seconds. Pure: numbers only.
 */

import type { HoleSpace } from './space';
import { ACROSS } from './views';

const DAY = 86_400;
/** Seconds watched that one orbit of the pair takes, seen whole. */
const ORBIT_PLAYS = 30;
/** Seconds watched that gas at the edge of the view takes to go round, once inside the disc. */
const EDGE_PLAYS = 13;
/** The clock goes no slower than gas this near the hole needs. */
const SLOWEST_AT = 6;
/** Near enough to real time to be shown in it: a pace the reader knows beats a rounder turn. */
const LIFELIKE = 1.33;

/** Seconds gas `r` from the black hole takes to go round it, by Kepler's third law. Around one
 * that does not spin it holds right down to the disc's inner edge, by a clock far away. */
export function lapSeconds({ orbit, stream, wind, outburst }: HoleSpace, r: number): number {
  const binary = stream ?? wind ?? outburst;
  if (orbit === null || binary === null) return Infinity;
  return (orbit.periodDays * DAY * (r / orbit.a) ** 1.5) / Math.sqrt(1 - binary.fraction);
}

/** Seconds of the pair's time that pass in one watched, from `away`. */
export function clockSpeed(space: HoleSpace, away: number): number {
  const whole = ((space.orbit?.periodDays ?? 0) * DAY) / ORBIT_PLAYS;
  const edge = Math.max(SLOWEST_AT, Math.tan(ACROSS / 2) * away);
  const speed = Math.min(whole, lapSeconds(space, edge) / EDGE_PLAYS);
  return speed > 1 / LIFELIKE && speed < LIFELIKE ? 1 : speed;
}

/** The table of rings: this many for each e-fold of the radius, from this many e-folds inside
 * the disc's rim to a little past it. */
export const RINGS_EACH = 128;
export const DEEPEST = 11.25;
export const RINGS = 1472;

/** How far off the clock runs as time really does, radii of the horizon. */
export function realTimeAt(space: HoleSpace): number {
  const rim = space.disc?.outer ?? 0;
  // Laps grow as the distance to the power 3/2 (Kepler's third law).
  return (rim * (EDGE_PLAYS / lapSeconds(space, rim)) ** (2 / 3)) / Math.tan(ACROSS / 2);
}

/** Each ring starts this much further round than the one inside it, radians an e-fold. */
const TWIST = 2.8;

/**
 * How each ring lies in the frame that turns with the pair, four numbers a ring: the cosine and
 * sine of the turn that brings it back to where it began, how many times as fast as the pair it
 * goes, and nothing. The pair itself has turned `phase`; the rim turns `pace` times as fast.
 * Worked out here because the inner rings turn millions of times an orbit, and a shader's numbers
 * are too coarse to hold that.
 */
export function ringTurns(pace: number, phase: number, into: Float32Array): Float32Array {
  for (let k = 0; k < RINGS; k += 1) {
    const radial = k / RINGS_EACH - DEEPEST;
    const rate = pace * Math.exp(-1.5 * radial) - 1;
    const back = radial * TWIST - ((rate * phase) % (2 * Math.PI));
    into.set([Math.cos(back), Math.sin(back), rate], 4 * k);
  }
  return into;
}
