/**
 * The planets' paths round the Sun, worked out a part a frame (#2245): summing the series for all
 * eight at once holds a phone up for a fifth of a second, just as the view goes out to them.
 */

import type { EquatorialVector } from '../../astro/moon';
import {
  orbitPath,
  orbitsDue,
  ORBITING,
  type Orbiting,
  type PlanetEphemeris,
} from '../../astro/planets';

type Paths = Readonly<Record<Orbiting, readonly EquatorialVector[]>>;

/** Points on a path, and how many of them are worked out a frame. */
const POINTS = 128;
const A_FRAME = 32;

interface Path {
  readonly jdTT: number;
  readonly points: readonly EquatorialVector[];
}

export interface OrbitPaths {
  /** Work out the next part of what is due at `jdTT`; whether a path was finished by it. */
  advance(theory: Pick<PlanetEphemeris, 'heliocentric'>, jdTT: number): boolean;
  /** Whether any is still to be worked out, or again, at `jdTT`. */
  due(jdTT: number): boolean;
  /** Every path as last worked out, once all have been; until then, null. The same until one is
   * worked out again. */
  all(): Paths | null;
}

export function createOrbitPaths(): OrbitPaths {
  // Each as last worked out, and the day it was centred on: again only once its line goes stale.
  const done = new Map<Orbiting, Path>();
  let whole: Paths | null = null;
  let part: (Path & { readonly body: Orbiting }) | null = null;
  const next = (jdTT: number): Orbiting | undefined =>
    orbitsDue(Object.fromEntries([...done].map(([body, path]) => [body, path.jdTT])), jdTT)[0];
  return {
    advance(theory, jdTT) {
      const body = part?.body ?? next(jdTT);
      if (body === undefined) return false;
      const { jdTT: centre, points } = part ?? { jdTT, points: [] };
      const from = points.length;
      const more = orbitPath(theory, body, centre, POINTS, [from, from + A_FRAME]);
      part = { body, jdTT: centre, points: [...points, ...more] };
      if (part.points.length < POINTS) return false;
      done.set(body, part);
      part = null;
      if (done.size === ORBITING.length) {
        whole = Object.fromEntries([...done].map(([id, path]) => [id, path.points])) as Paths;
      }
      return true;
    },
    due: (jdTT) => part !== null || next(jdTT) !== undefined,
    all: () => whole,
  };
}
