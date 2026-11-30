/**
 * The Moon's month (#1465), for the bottom bar in the Earthrise view: from one new Moon to the
 * next, with its quarters; and standing at a place on the Moon, when Earth rises over the level
 * horizon there and sets, as the Moon nods (its libration, `moonOrientation.ts`).
 *
 * Found by search on the same theories that place the Moon and the Sun. Pure.
 */

import { eclipticLongitude } from './bodyFacts';
import { apply, transpose, type Vector3 } from './matrix';
import type { MoonEphemeris } from './moon';
import { moonToJ2000 } from './moonOrientation';
import { sunPositionJ2000 } from './precession';
import { julianDayNumber } from '../time/julianDay';

export type MonthMark = 'new' | 'first' | 'full' | 'last' | 'rises' | 'sets';

interface MonthEvent {
  readonly mark: MonthMark;
  /** TT Julian Day. */
  readonly jdTT: number;
}

export interface MoonMonth {
  /** TT Julian Days the month runs between, new Moon to new Moon: the moment is in [start, end). */
  readonly start: number;
  readonly end: number;
  /** In order, from the new Moon at the start to the one at the end. */
  readonly events: readonly MonthEvent[];
}

/** A place on the Moon to watch Earth from: degrees, and its distance from the centre in km. */
export interface MoonPlace {
  readonly latitude: number;
  readonly longitude: number;
  readonly radiusKm: number;
}

/** The mean synodic month, days: the guesses the searches start from. */
export const SYNODIC_MONTH = 29.530_589;
/** How closely the searches pin a moment down, days: about a minute. */
const PRECISION = 1 / 1440;
/** How often the horizon is checked for Earth crossing it, days. */
const HORIZON_STEP = 0.25;

const QUARTERS = ['new', 'first', 'full', 'last'] as const;

/** An angle, degrees, brought into (−180, 180]. */
function wrapped(degrees: number): number {
  return 180 - ((((180 - degrees) % 360) + 360) % 360);
}

/** Where `f` (rising through zero somewhere in [from, to]) crosses zero, by halving. */
function crossing(f: (jd: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  const rising = f(high) > f(low);
  while (high - low > PRECISION) {
    const middle = (low + high) / 2;
    if (f(middle) > 0 === rising) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** How Earth stands over a place's level horizon on the Moon, degrees; null out of reach. */
export function earthHeight(moon: MoonEphemeris, place: MoonPlace, jdTT: number): number | null {
  const turn = moonToJ2000(julianDayNumber(jdTT));
  if (turn === null) return null;
  const [x, y, z] = moon.position(julianDayNumber(jdTT));
  const earth = apply(transpose(turn), [-x, -y, -z]);
  const latitude = (place.latitude * Math.PI) / 180;
  const longitude = (place.longitude * Math.PI) / 180;
  const up: Vector3 = [
    Math.cos(latitude) * Math.cos(longitude),
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
  ];
  const seen = earth.map((value, index) => value - (up[index] ?? 0) * place.radiusKm);
  const along = seen.reduce((sum, value, index) => sum + value * (up[index] ?? 0), 0);
  return (Math.asin(along / Math.hypot(...seen)) * 180) / Math.PI;
}

/** When Earth rises over the level and sets below it at `place`, in [start, end). */
function horizonEvents(
  moon: MoonEphemeris,
  place: MoonPlace,
  start: number,
  end: number,
): MonthEvent[] {
  const height = (jd: number): number => earthHeight(moon, place, jd) ?? Number.NaN;
  const events: MonthEvent[] = [];
  let [before, was] = [start, height(start)];
  for (let jd = start + HORIZON_STEP; jd < end + HORIZON_STEP; jd += HORIZON_STEP) {
    const at = Math.min(jd, end);
    const now = height(at);
    if (was <= 0 !== now <= 0) {
      const when = crossing(height, before, at);
      if (when < end) events.push({ mark: now > 0 ? 'rises' : 'sets', jdTT: when });
    }
    [before, was] = [at, now];
  }
  return events;
}

/** The month round `jdTT`, its quarters, and Earth's rising and setting at `place` if given. */
export function moonMonth(moon: MoonEphemeris, jdTT: number, place: MoonPlace | null): MoonMonth {
  // How far the Moon is round from the Sun, degrees east, less a quarter turn per `quarter`.
  const phase =
    (quarter: number) =>
    (jd: number): number =>
      wrapped(
        eclipticLongitude(moon.position(julianDayNumber(jd))) -
          eclipticLongitude(sunPositionJ2000(julianDayNumber(jd))) -
          quarter * 90,
      );
  const near = (quarter: number, guess: number): number =>
    crossing(phase(quarter), guess - 3, guess + 3);
  const round = ((phase(0)(jdTT) + 360) % 360) / 360;
  let start = near(0, jdTT - round * SYNODIC_MONTH);
  if (start > jdTT) start = near(0, start - SYNODIC_MONTH);
  let end = near(0, start + SYNODIC_MONTH);
  if (end <= jdTT) [start, end] = [end, near(0, end + SYNODIC_MONTH)];
  const quarters = QUARTERS.slice(1).map((mark, index) => ({
    mark,
    jdTT: near(index + 1, start + ((index + 1) * (end - start)) / 4),
  }));
  const horizon = place === null ? [] : horizonEvents(moon, place, start, end);
  const between = [...quarters, ...horizon].sort((a, b) => a.jdTT - b.jdTT);
  return {
    start,
    end,
    events: [{ mark: 'new', jdTT: start }, ...between, { mark: 'new', jdTT: end }],
  };
}
