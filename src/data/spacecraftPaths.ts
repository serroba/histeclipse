/**
 * Where the craft beyond Earth orbit went, as JPL Horizons gives it (#350):
 * `public/data/spacecraft-paths.json`, written by the pipeline's `spacecraft-paths` command, for
 * the craft Horizons has (some 110 of the record's). Each path is pieces: positions about the
 * Sun or Earth (ICRF, km), thinned to as few as draw it within a set distance, or a long stay
 * at another world, during which the craft is at that world.
 */

import * as v from 'valibot';

import { elementAt } from '../util/arrays';
import { between } from './pathCurve';
import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import { HEADER_ADDED } from './header';

/** Days since JD 2400000 (TT), and km on each axis. */
const PointSchema = v.tuple([
  column('days', v.number()),
  column('x', v.number()),
  column('y', v.number()),
  column('z', v.number()),
]);

const PieceSchema = v.union([
  v.strictObject({
    centre: v.picklist(['Sun', 'Earth']),
    points: v.pipe(v.array(PointSchema), v.minLength(1)),
  }),
  v.strictObject({
    at: v.pipe(v.string(), v.minLength(1)),
    from: v.pipe(v.string(), v.isoDate()),
    to: v.nullable(v.pipe(v.string(), v.isoDate())),
  }),
]);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const PathsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  source: v.pipe(v.string(), v.url()),
  paths: v.record(v.string(), v.pipe(v.array(PieceSchema), v.minLength(1))),
});

export type PathPiece = v.InferOutput<typeof PieceSchema>;
export type CraftPaths = v.InferOutput<typeof PathsSchema>['paths'];

export async function loadSpacecraftPaths(url: string, fetchJson: Fetch): Promise<CraftPaths> {
  return (await getJson(fetchJson, url, PathsSchema)).paths;
}

const JD_BASE = 2_400_000;
/** Each path's dates read once (#767): a craft's place is asked for every frame. */
const ISO_JDS = new Map<string, number>();

/** JD (TT) of midnight starting an ISO date. */
function isoJd(iso: string): number {
  const known = ISO_JDS.get(iso);
  if (known !== undefined) return known;
  const jd = Date.parse(`${iso}T00:00:00Z`) / 86_400_000 + 2_440_587.5;
  ISO_JDS.set(iso, jd);
  return jd;
}

/** Where a craft is at a moment: about the Sun or Earth (ICRF, km), or at a world. */
export type CraftWhere =
  | { readonly centre: 'Sun' | 'Earth'; readonly km: readonly [number, number, number] }
  | { readonly at: string };

/**
 * Where a craft's path puts it at `jdTT`: between the two kept points about that moment, along
 * the curve through them (`pathCurve.ts`); at a world during a long stay; null outside its path.
 */
export function craftAt(pieces: readonly PathPiece[], jdTT: number): CraftWhere | null {
  const t = jdTT - JD_BASE;
  for (const piece of pieces) {
    if ('at' in piece) {
      const from = isoJd(piece.from) - JD_BASE;
      const to = piece.to === null ? Infinity : isoJd(piece.to) - JD_BASE;
      if (t >= from && t <= to) return { at: piece.at };
      continue;
    }
    const { points } = piece;
    if (t < elementAt(points, 0)[0] || t > elementAt(points, points.length - 1)[0]) continue;
    let low = 0;
    let high = points.length - 1;
    // The last point at or before the moment.
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (elementAt(points, middle)[0] <= t) low = middle;
      else high = middle;
    }
    // Through gentle turns as a curve, sharp ones as the straight lines kept (#996).
    return { centre: piece.centre, km: between(points, low, t) };
  }
  return null;
}
