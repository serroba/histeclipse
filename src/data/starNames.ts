/**
 * The names the IAU has given the stars round the Sun (`public/data/star-names.json`), written by
 * the pipeline's `star-names` command from the IAU Catalog of Star Names: for each named star of
 * `nearby-stars.json`, its row there, its Hipparcos number, its approved name and its Bayer
 * designation. This is the one place the app takes a star's own name from.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';

const whole = v.pipe(v.number(), v.integer(), v.minValue(0));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const StarNamesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  /** How many stars `nearby-stars.json` held when the rows were numbered. */
  of: v.pipe(whole, v.minValue(1)),
  columns: v.tuple([v.literal('index'), v.literal('hip'), v.literal('name'), v.literal('bayer')]),
  /** A row per named star, in the order of `nearby-stars.json`: brightest first. */
  stars: v.array(
    v.tuple([
      column('index', whole),
      column('hip', v.pipe(whole, v.minValue(1))),
      column('name', v.pipe(v.string(), v.minLength(2))),
      column('bayer', v.nullable(v.pipe(v.string(), v.minLength(2)))),
    ]),
  ),
});

export type StarNames = v.InferOutput<typeof StarNamesSchema>;

export async function loadStarNames(url: string, fetchJson: Fetch): Promise<StarNames> {
  return getJson(fetchJson, url, StarNamesSchema);
}

/** A star with a name of its own. */
export interface NamedStar {
  /** Its row in `nearby-stars.json`. */
  readonly index: number;
  readonly hip: number;
  /** The name the IAU approved: "Rigil Kentaurus". */
  readonly name: string;
  /** Its Bayer designation, where it has one: "α Cen A". */
  readonly bayer: string | null;
  /** The name it goes by in space, or null where it is one point with a brighter star. */
  readonly shown: string | null;
}

/**
 * What a star reads in space where that is not its IAU name. Alpha Centauri is the name people
 * know the Sun's nearest neighbour by; the IAU's names are of its two stars, Rigil Kentaurus (A)
 * and Toliman (B), which are one point at any distance the stars are drawn from. So the point
 * reads "Alpha Centauri", and both IAU names stay with their stars for lists and cards.
 */
const SHOWN: Readonly<Record<number, string | null>> = { 71683: 'Alpha Centauri', 71681: null };

/**
 * The named stars, brightest first. None if the file was numbered against another
 * `nearby-stars.json` than the one loaded, of `count` stars: a wrong name is worse than none.
 */
export function namedStars(file: StarNames, count: number): readonly NamedStar[] {
  if (file.of !== count) return [];
  return file.stars.map(([index, hip, name, bayer]) => {
    const shown = SHOWN[hip];
    return { index, hip, name, bayer, shown: shown === undefined ? name : shown };
  });
}
