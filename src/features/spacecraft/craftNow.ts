/**
 * Where the craft beyond Earth orbit were at a moment (#350): each in flight then, from Earth's
 * centre (J2000 km), with a trail of where it had just been. Its path is JPL Horizons's where
 * Horizons has it, else its approximate path (`approximatePaths.ts`); a craft at a world (in
 * orbit, landed, passing) is at that world. A craft still about Earth after launch, or one no
 * path places at that moment, is left out. One that stays about Earth by name (#795, Hubble)
 * goes round its circle (`earthOrbit.ts`), its trail the lap it has just made.
 */

import { gcatJd, type Craft } from '../../data/spacecraft';
import { craftAt, type CraftPaths, type CraftWhere } from '../../data/spacecraftPaths';
import { approximatePath, type Geocentric } from './approximatePaths';
import { circling, lapMoments } from './earthOrbit';
import type { Eased } from './orbitEase';
import type { Vec3 } from '../../astro/transfer';
import { heldToSun } from './turningFrame';

export interface CraftNow {
  readonly id: string;
  readonly name: string;
  /** From Earth's centre, J2000 km. */
  readonly km: Vec3;
  /** Where it had been, newest first, from Earth's centre then (J2000 km). */
  readonly trail: readonly Vec3[];
  /** Drawn on its approximate path, not on a published trajectory. */
  readonly approximate: boolean;
  /** At a world (the Moon, a planet) rather than on its way. */
  readonly at: string | null;
  /** In orbit about Earth (#795): its trail is the lap it has just made, a ring. */
  readonly ring?: true;
}

/** A craft's whole route through a mission followed (#712). */
export interface CraftRoute {
  readonly id: string;
  /** Oldest first, from Earth's centre (J2000 km); null where its path does not place it,
   * breaking the line. */
  readonly points: readonly (Vec3 | null)[];
  readonly approximate: boolean;
}

/** How a mission followed is drawn (#712). */
export interface Followed {
  /** From leaving Earth to its last moment, TT (as near as a minute is to UT). */
  readonly from: number;
  readonly to: number;
  /** Never about the Sun: every point drawn about Earth as it was then, the Moon where it was
   * from Earth, rather than among the planets as seen from Earth now. */
  readonly aboutEarth: boolean;
  /** To a Sun–Earth L point (#995): every point held to the Sun as it is at the moment shown, so
   * the loops about the point show, not a ring about Earth. */
  readonly turning?: boolean;
}

/** Points along a followed craft's route. */
const ROUTE_POINTS = 240;

/** Points in a trail, and how far back it reaches, days: about the Sun, and near Earth. */
const TRAIL_POINTS = 24;
const TRAIL_DAYS_FAR = 60;
const TRAIL_DAYS_NEAR = 2;
/** Points round the lap of a craft in orbit about Earth: enough to look round close up. */
const RING_POINTS = 60;

/** The site's names for the worlds GCAT names, where it can place them. */
const WORLD_NAMES: Readonly<Record<string, string>> = {
  Luna: 'Moon',
  Mercury: 'Mercury',
  Venus: 'Venus',
  Mars: 'Mars',
  Jupiter: 'Jupiter',
  Saturn: 'Saturn',
  // Placed since #1357: Voyager 2's flybys are at the planets as drawn (#1361).
  Uranus: 'Uranus',
  Neptune: 'Neptune',
};

export interface CraftWheres {
  /** Where each craft is at a moment: Horizons's path, or its approximate one. */
  readonly where: (craft: Craft, jdTT: number) => CraftWhere | null;
  readonly approximate: (craft: Craft) => boolean;
}

/** Each craft's path, Horizons's where it has it, its approximate one worked out once if not. */
export function craftWheres(paths: CraftPaths, geocentric: Geocentric): CraftWheres {
  const approximate = new Map<string, ReturnType<typeof approximatePath>>();
  return {
    where(craft, jdTT) {
      const published = paths[craft.id];
      if (published !== undefined) return craftAt(published, jdTT);
      if (craft.orbit !== undefined) {
        return inFlight(craft, jdTT) ? { centre: 'Earth', km: circling(craft.orbit, jdTT) } : null;
      }
      let path = approximate.get(craft.id);
      if (path === undefined) {
        path = approximatePath(craft, geocentric);
        approximate.set(craft.id, path);
      }
      return path(jdTT);
    },
    approximate: (craft) => paths[craft.id] === undefined,
  };
}

/**
 * A path's position at `jdTT` from Earth's centre at `nowTT` (J2000 km): about Earth as it
 * is; about the Sun, or at a world, where it was among the planets, seen from where Earth is
 * now. So a trail stays where the craft went, not where Earth has since carried it.
 */
export function fromEarth(
  where: CraftWhere,
  jdTT: number,
  geocentric: Geocentric,
  nowTT = jdTT,
): Vec3 | null {
  if ('centre' in where && where.centre === 'Earth') return where.km;
  const sunThen = geocentric('Sun', jdTT);
  const sunNow = geocentric('Sun', nowTT);
  if (sunThen === null || sunNow === null) return null;
  let fromSun: Vec3;
  if ('at' in where) {
    const name = WORLD_NAMES[where.at];
    const world = name === undefined ? null : geocentric(name, jdTT);
    if (world === null) return null;
    fromSun = [world[0] - sunThen[0], world[1] - sunThen[1], world[2] - sunThen[2]];
  } else {
    fromSun = where.km;
  }
  return [fromSun[0] + sunNow[0], fromSun[1] + sunNow[1], fromSun[2] + sunNow[2]];
}

/**
 * A followed craft's point at `then`, as drawn at `jdTT`: about Earth as it was then, held to
 * the Sun as it is at `jdTT` for a mission to an L point (#995), else among the planets as seen
 * from Earth at `jdTT`.
 */
function followedPoint(
  where: CraftWhere,
  then: number,
  geocentric: Geocentric,
  jdTT: number,
  followed: Followed | null,
): Vec3 | null {
  const aboutEarth = followed?.aboutEarth === true;
  const point = fromEarth(where, then, geocentric, aboutEarth ? then : jdTT);
  if (point === null || followed?.turning !== true) return point;
  const sunThen = geocentric('Sun', then);
  const sunNow = geocentric('Sun', jdTT);
  return sunThen === null || sunNow === null ? point : heldToSun(point, sunThen, sunNow);
}

/** Whether a craft's record has it in flight at a moment: launched, and not yet ended. */
export function inFlight(craft: Craft, jdTT: number): boolean {
  const first = craft.phases[0];
  const last = craft.phases.at(-1);
  if (first === undefined || last === undefined || first[1] === null) return false;
  return gcatJd(first[1]) <= jdTT && (last[2] === null || jdTT < gcatJd(last[2]));
}

/** Most places kept by `remembered`: a few seconds' play of trails, at any pace. */
const MOST_REMEMBERED = 4096;

/**
 * Where the bodies are, each body at each moment worked out once and kept (#702): the craft's
 * trails reach back to the same moments, on a grid of days, so a hundred craft in flight, frame
 * after frame, ask for only a few new places. A place not yet known (the planets still loading)
 * is asked again; past the most kept, all are let go and kept anew.
 */
export function remembered(geocentric: Geocentric, most = MOST_REMEMBERED): Geocentric {
  const known = new Map<string, Vec3>();
  return (body, jdTT) => {
    const key = `${body} ${String(jdTT)}`;
    const kept = known.get(key);
    if (kept !== undefined) return kept;
    const where = geocentric(body, jdTT);
    if (where === null) return null;
    if (known.size >= most) known.clear();
    known.set(key, where);
    return where;
  };
}

/**
 * The moments a trail reaches back to from `jdTT`, newest first: on a grid of whole steps, so
 * they are the same moments frame after frame, and the bodies' places at them are kept.
 */
export function trailMoments(jdTT: number, step: number, points = TRAIL_POINTS): readonly number[] {
  const newest = Math.ceil(jdTT / step) - 1;
  return Array.from({ length: points }, (_, k) => (newest - k) * step);
}

/**
 * Each craft's whole route through a mission followed, seen at `jdTT`: at the same moments
 * every frame, so the bodies' places along it are kept. A craft in orbit about Earth has none
 * (#800): sampled over its years, its laps would be a jagged scrawl; its ring, the lap it has
 * just made, is its trail.
 */
export function craftRoutes(
  craft: readonly Craft[],
  wheres: CraftWheres,
  geocentric: Geocentric,
  jdTT: number,
  followed: Followed,
): readonly CraftRoute[] {
  const { from, to } = followed;
  return craft
    .filter((each) => each.orbit === undefined)
    .map((each) => ({
      id: each.id,
      approximate: wheres.approximate(each),
      points: Array.from({ length: ROUTE_POINTS + 1 }, (_, k) => {
        const then = from + ((to - from) * k) / ROUTE_POINTS;
        const where = wheres.where(each, then);
        if (where === null || ('at' in where && where.at === 'Earth')) return null;
        return followedPoint(where, then, geocentric, jdTT, followed);
      }),
    }));
}

/** Where a craft had just been, newest first, back along its path from where it is now; none
 * while it is at a world, and ending where it left one. */
function trailOf(
  craft: Craft,
  where: CraftWhere,
  wheres: CraftWheres,
  geocentric: Geocentric,
  jdTT: number,
  followed: Followed | null,
): Vec3[] {
  // At a world (in orbit, landed) it is there: a trail would be the world's own path, placed
  // among the planets as seen from Earth now, a stray line across space close up (#716).
  if ('at' in where) return [];
  const near = 'centre' in where && where.centre === 'Earth';
  // In orbit about Earth, the lap it has just made, closed: a ring where it goes round (#795).
  const points = TRAIL_POINTS;
  const step = (near ? TRAIL_DAYS_NEAR : TRAIL_DAYS_FAR) / TRAIL_POINTS;
  const trail: Vec3[] = [];
  const moments =
    craft.orbit === undefined
      ? trailMoments(jdTT, step, points)
      : lapMoments(craft.orbit, jdTT, RING_POINTS);
  for (const then of moments) {
    const before = wheres.where(craft, then);
    // Back into a stay at a world, it ends where it left: further back would trace the world's
    // own path, the stray line #716 left out, and cost the world's place at each point (#765).
    if (before === null || 'at' in before) break;
    const point = followedPoint(before, then, geocentric, jdTT, followed);
    if (point === null) break;
    trail.push(point);
  }
  return trail;
}

/** Where a craft's dot is drawn: a craft in orbit about Earth at its eased moment, which does not
 * strobe at fast play (`orbitEase`); the rest where they are. */
function dotWhere(
  craft: Craft,
  where: CraftWhere,
  wheres: CraftWheres,
  jdTT: number,
  shownAt: Eased,
): CraftWhere {
  return craft.orbit === undefined ? where : (wheres.where(craft, shownAt(craft, jdTT)) ?? where);
}

/**
 * The craft in flight at a moment, where each is, and where each had just been; following a
 * mission about Earth, each point about Earth as it was then. `now` places the bodies at the
 * moment itself, as they are drawn (#783): a craft at the Moon sits on the Moon shown.
 */
export function craftNow(
  craft: readonly Craft[],
  wheres: CraftWheres,
  geocentric: Geocentric,
  jdTT: number,
  followed: Followed | null = null,
  now: Geocentric = geocentric,
  shownAt: Eased = (_, moment) => moment,
): readonly CraftNow[] {
  const out: CraftNow[] = [];
  for (const each of craft) {
    if (!inFlight(each, jdTT)) continue;
    const where = wheres.where(each, jdTT);
    if (where === null || ('at' in where && where.at === 'Earth')) continue;
    const km = fromEarth(dotWhere(each, where, wheres, jdTT, shownAt), jdTT, now);
    if (km === null) continue;
    const trail = trailOf(each, where, wheres, geocentric, jdTT, followed);
    out.push({
      id: each.id,
      name: each.mission ?? each.name,
      km,
      trail,
      approximate: wheres.approximate(each),
      at: 'at' in where ? where.at : null,
      ...(each.orbit === undefined ? {} : { ring: true as const }),
    });
  }
  return out;
}
