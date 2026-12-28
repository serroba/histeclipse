/**
 * "What is here?" (#2334): the search a tap on the Galaxy asks for. The dots are a few pixels
 * wide and lie on one another, so a finger cannot pick one. A tap searches a small patch round
 * itself instead, as maps do, and says what it found, kind by kind: how many of each, and the
 * best known or the nearest of them first.
 *
 * It knows nothing of the Galaxy: each thing comes with where it falls on screen.
 *
 * Pure.
 */

/** How far round a tap is searched, CSS px: about the pad of a finger. */
export const HERE_RADIUS = 24;

/** A place on screen, CSS px. */
export type ScreenPoint = readonly [number, number];

/** One thing the view marks. */
export interface HereThing<Kind extends string, What> {
  readonly kind: Kind;
  /** Its own among its kind. The same key again is the same thing at another place: an arm. */
  readonly key: string;
  /** Where it falls on screen; null out of view. */
  readonly at: ScreenPoint | null;
  /** The best known lead their kind, the lowest first; the rest follow, the nearest first. */
  readonly known?: number;
  /** A stretch, not a point: found like any other, but never the one thing under the finger. */
  readonly spread?: boolean;
  /** What it is, for whoever shows it. */
  readonly what: What;
}

/** Those of one kind in the patch. */
interface HereGroup<Kind extends string, What> {
  readonly kind: Kind;
  /** How many: its members, and those counted without being listed. */
  readonly count: number;
  /** The best known first, then the nearest the tap. */
  readonly members: readonly What[];
}

/** What a tap found. */
export interface HereFound<Kind extends string, What> {
  readonly at: ScreenPoint;
  readonly radius: number;
  /** In the order the kinds were given, those with none left out. */
  readonly groups: readonly HereGroup<Kind, What>[];
  /** How many in all. */
  readonly total: number;
  /** The one thing under the finger, where there is exactly one and it is a point. */
  readonly only: What | null;
}

interface Hit<What> {
  readonly away: number;
  readonly known: number;
  readonly spread: boolean;
  readonly what: What;
}

/** Each thing within reach once, at its nearest place. */
function hits<Kind extends string, What>(
  things: readonly HereThing<Kind, What>[],
  [x, y]: ScreenPoint,
  radius: number,
): Map<Kind, Map<string, Hit<What>>> {
  const found = new Map<Kind, Map<string, Hit<What>>>();
  for (const { kind, key, at, known, spread, what } of things) {
    if (at === null) continue;
    const away = Math.hypot(at[0] - x, at[1] - y);
    if (away > radius) continue;
    const group = found.get(kind) ?? new Map<string, Hit<What>>();
    found.set(kind, group);
    if (away >= (group.get(key)?.away ?? Infinity)) continue;
    group.set(key, { away, known: known ?? Infinity, spread: spread === true, what });
  }
  return found;
}

/**
 * What lies within `radius` of `tap`, by kind, in the order of `kinds`. `uncounted` adds to a
 * kind's count those too many to list: the stars measured one by one.
 */
export function hereAt<Kind extends string, What>(
  things: readonly HereThing<Kind, What>[],
  tap: ScreenPoint,
  kinds: readonly Kind[],
  { radius = HERE_RADIUS, uncounted }: HereOptions<Kind> = {},
): HereFound<Kind, What> {
  const found = hits(things, tap, radius);
  const groups: HereGroup<Kind, What>[] = [];
  let lone: Hit<What> | null = null;
  for (const kind of kinds) {
    const members = [...(found.get(kind)?.values() ?? [])].sort(
      (a, b) => (a.known === b.known ? 0 : a.known - b.known) || a.away - b.away,
    );
    const count = members.length + (uncounted?.[kind] ?? 0);
    if (count === 0) continue;
    lone = members[0] ?? null;
    groups.push({ kind, count, members: members.map(({ what }) => what) });
  }
  const total = groups.reduce((sum, { count }) => sum + count, 0);
  const only = total === 1 && lone !== null && !lone.spread ? lone.what : null;
  return { at: tap, radius, groups, total, only };
}

export interface HereOptions<Kind extends string> {
  readonly radius?: number;
  readonly uncounted?: Readonly<Partial<Record<Kind, number>>>;
}

const numberAt = (list: ArrayLike<number>, index: number): number => list[index] ?? 0;

/**
 * How many of `positions` (x, y, z in turn) fall within `radius` of `tap`, once `clip` has taken
 * each to the camera's clip space: a Matrix4's sixteen numbers, column by column. Those behind
 * the camera are not counted. For the stars, too many to make a thing of each.
 */
export function countWithin(
  positions: ArrayLike<number>,
  clip: ArrayLike<number>,
  [width, height]: ScreenPoint,
  [x, y]: ScreenPoint,
  radius = HERE_RADIUS,
): number {
  const m = (index: number): number => numberAt(clip, index);
  let count = 0;
  for (let k = 0; k + 2 < positions.length; k += 3) {
    const px = numberAt(positions, k);
    const py = numberAt(positions, k + 1);
    const pz = numberAt(positions, k + 2);
    const w = m(3) * px + m(7) * py + m(11) * pz + m(15);
    if (w <= 0) continue;
    const sx = ((m(0) * px + m(4) * py + m(8) * pz + m(12)) / w + 1) * (width / 2);
    const sy = (1 - (m(1) * px + m(5) * py + m(9) * pz + m(13)) / w) * (height / 2);
    if (Math.hypot(sx - x, sy - y) <= radius) count += 1;
  }
  return count;
}
