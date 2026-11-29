/**
 * Comets by apparition (#1329): an orbit for each return, as JPL Horizons has them
 * (`public/data/comets.json`, written by the pipeline's `comets` command).
 *
 * A comet's orbit changes from one return to the next, pulled by the planets and pushed by the
 * gas it boils off near the Sun, so each return has its own: osculating elements at its
 * perihelion, held for half a lap either side (no further than halfway to the next return), or
 * ten years either side for a comet seen once. Outside every return's years the comet is not
 * drawn: where JPL has no solution (Encke's before 1786), its place is not known well enough.
 * Each return's worst error, against Horizons integrating its solution, is kept with it
 * (`offDegrees`); returns to come, to 2200, are marked `predicted`.
 *
 * The orbit may be an ellipse, a parabola, or a hyperbola (a comet passing once, never to come
 * back): each is solved as Kepler had it, by bisection, which cannot fail to settle.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { eclipticToEquatorial } from './moon';
import { HEADER_UNREAD } from './moonOrbits';

/** The Sun's GM, AU³/day², as Horizons' heliocentric elements assume. */
const GM_SUN = 2.9591220828411951e-4;
const KM_PER_AU = 149_597_870.7;
/** An orbit this near a parabola, in eccentricity, is solved as one. */
const PARABOLIC = 1e-9;

const JulianDay = v.pipe(v.number(), v.minValue(0));
const Angle = v.pipe(v.number(), v.minValue(0), v.maxValue(360));

/**
 * An osculating orbit about the Sun, held for some years: a comet's at a return, or a piece of a
 * near-Earth asteroid's (`nearEarth.ts`).
 */
export const HELD_ORBIT_ENTRIES = {
  /** The years its orbit is held for (TT Julian Days). */
  fromJdTT: JulianDay,
  toJdTT: JulianDay,
  /** Its perihelion, the moment nearest the Sun (TDB, within a minute of TT), Julian Day. */
  perihelionJdTT: JulianDay,
  /** How near the Sun it comes, AU. */
  qAu: v.pipe(v.number(), v.gtValue(0)),
  /** Under 1 an ellipse, 1 a parabola, over 1 a hyperbola. */
  eccentricity: v.pipe(v.number(), v.minValue(0), v.maxValue(2)),
  /** On the ecliptic and equinox of J2000, degrees: its tilt, node and argument of perihelion. */
  inclination: v.pipe(v.number(), v.minValue(0), v.maxValue(180)),
  node: Angle,
  pericentre: Angle,
};

/** A held orbit's worst error at the moments checked, seen from the Sun, degrees. */
export const OFF_DEGREES = v.pipe(v.number(), v.minValue(0));

/** Held orbits' years run forwards, in order, none overlapping. */
export const IN_ORDER = (all: readonly { fromJdTT: number; toJdTT: number }[]): boolean =>
  all.every((a, k) => a.fromJdTT < a.toJdTT && (all[k - 1]?.toJdTT ?? -Infinity) <= a.fromJdTT);

const ApparitionSchema = v.strictObject({
  ...HELD_ORBIT_ENTRIES,
  /** Horizons' record of the solution it is from. */
  record: v.pipe(v.string(), v.regex(/^\d+$/)),
  /** A return to come, from the newest solution integrated forward. */
  predicted: v.optional(v.literal(true)),
  /** Its worst error at the moments checked, seen from the Sun, degrees. */
  offDegrees: OFF_DEGREES,
});

const CometSchema = v.strictObject({
  name: v.pipe(v.string(), v.minLength(1)),
  designation: v.pipe(v.string(), v.minLength(1)),
  /** Whether it comes back within two centuries. */
  periodic: v.boolean(),
  apparitions: v.pipe(
    v.array(ApparitionSchema),
    v.minLength(1),
    v.check((all) => IN_ORDER(all), 'each return’s years run forwards, in order, none overlapping'),
  ),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CometsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_UNREAD,
  source: v.pipe(v.string(), v.url()),
  epochFrame: v.literal('J2000 ecliptic, heliocentric'),
  comets: v.record(v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)), CometSchema),
});

export type Apparition = v.InferOutput<typeof ApparitionSchema>;
/** An orbit held for some years: the fields every held orbit has. */
export type HeldOrbit = Pick<
  Apparition,
  | 'fromJdTT'
  | 'toJdTT'
  | 'perihelionJdTT'
  | 'qAu'
  | 'eccentricity'
  | 'inclination'
  | 'node'
  | 'pericentre'
  | 'offDegrees'
>;
export type Comet = v.InferOutput<typeof CometSchema> & { readonly key: string };

export async function loadComets(url: string, fetchJson: Fetch): Promise<readonly Comet[]> {
  const { comets } = await getJson(fetchJson, url, CometsSchema);
  return Object.entries(comets).map(([key, comet]) => ({ ...comet, key }));
}

/** The return a comet is on at `jdTT`, or null if none of its orbits is held then. */
export function apparitionAt(comet: Pick<Comet, 'apparitions'>, jdTT: number): Apparition | null {
  return heldAt(comet.apparitions, jdTT);
}

/** Of orbits held for some years, the one held at `jdTT`, or null. */
export function heldAt<T extends Pick<HeldOrbit, 'fromJdTT' | 'toJdTT'>>(
  orbits: readonly T[],
  jdTT: number,
): T | null {
  return orbits.find((a) => a.fromJdTT <= jdTT && jdTT < a.toJdTT) ?? null;
}

/** A return's lap, days, if its orbit is an ellipse. */
export function lapDays(apparition: Pick<Apparition, 'qAu' | 'eccentricity'>): number | null {
  const { qAu: q, eccentricity: e } = apparition;
  if (e >= 1) return null;
  return 2 * Math.PI * Math.sqrt((q / (1 - e)) ** 3 / GM_SUN);
}

/** Find where a rising function crosses 0 between `low` and `high`, by bisection. */
function solve(f: (x: number) => number, low: number, high: number): number {
  let lo = low;
  let hi = high;
  for (let step = 0; step < 200; step += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Bring an angle within half a turn of 0, radians. */
function wrapped(angle: number): number {
  const turn = 2 * Math.PI;
  return angle - turn * Math.round(angle / turn);
}

/** Distance from the Sun (AU) and true anomaly (radians), `days` after perihelion. */
function onOrbit(q: number, e: number, days: number): readonly [number, number] {
  if (Math.abs(e - 1) < PARABOLIC) {
    // Barker's equation: s³ + 3s = W, s the tangent of half the true anomaly.
    const w = 3 * Math.sqrt(GM_SUN / (2 * q ** 3)) * days;
    const y = Math.cbrt(w / 2 + Math.sqrt((w * w) / 4 + 1));
    const s = y - 1 / y;
    return [q * (1 + s * s), 2 * Math.atan(s)];
  }
  if (e < 1) {
    const a = q / (1 - e);
    const mean = wrapped(Math.sqrt(GM_SUN / a ** 3) * days);
    const anomaly = solve((x) => x - e * Math.sin(x) - mean, -Math.PI, Math.PI);
    const nu =
      2 *
      Math.atan2(
        Math.sqrt(1 + e) * Math.sin(anomaly / 2),
        Math.sqrt(1 - e) * Math.cos(anomaly / 2),
      );
    return [a * (1 - e * Math.cos(anomaly)), nu];
  }
  const a = q / (e - 1);
  const mean = Math.sqrt(GM_SUN / a ** 3) * days;
  const bound = Math.asinh(Math.abs(mean) / e) + 52 + Math.abs(Math.log1p(Math.abs(mean)));
  const anomaly = solve((x) => e * Math.sinh(x) - x - mean, -bound, bound);
  const nu = 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(anomaly / 2));
  return [a * (e * Math.cosh(anomaly) - 1), nu];
}

/** Where a return's orbit puts the comet at `jdTT`: km from the Sun's centre, ICRF axes. */
export function cometPosition(
  apparition: HeldOrbit,
  jdTT: number,
): readonly [number, number, number] {
  const [r, nu] = onOrbit(
    apparition.qAu,
    apparition.eccentricity,
    jdTT - apparition.perihelionJdTT,
  );
  const rad = Math.PI / 180;
  const node = apparition.node * rad;
  const i = apparition.inclination * rad;
  const u = apparition.pericentre * rad + nu;
  const km = r * KM_PER_AU;
  return eclipticToEquatorial(
    km * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(i)),
    km * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(i)),
    km * Math.sin(u) * Math.sin(i),
  );
}
