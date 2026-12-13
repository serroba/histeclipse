/**
 * The stars seen going round Sagittarius A* (`public/data/s-stars.json`), written by the
 * pipeline's `s-stars` command from the table of Gillessen et al. (2017): the black hole's mass
 * and distance as they fitted them, and each of 40 stars' orbit, its elements and their errors.
 * S111's is open, a hyperbola: its semi-major axis is negative and it has no period.
 */

import * as v from 'valibot';

import type { StarOrbit } from '../astro/starOrbits';
import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';

const finite = v.pipe(v.number(), v.finite());
const positive = v.pipe(finite, v.gtValue(0));
const error = v.pipe(finite, v.minValue(0));
const degrees = v.pipe(finite, v.minValue(0), v.maxValue(360));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const SStarsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  massMillionSuns: positive,
  distanceKpc: positive,
  units: v.record(v.string(), v.string()),
  columns: v.tuple([
    v.literal('star'),
    v.literal('a'),
    v.literal('aError'),
    v.literal('e'),
    v.literal('eError'),
    v.literal('i'),
    v.literal('node'),
    v.literal('periapsis'),
    v.literal('tP'),
    v.literal('tPError'),
    v.literal('period'),
    v.literal('type'),
    v.literal('mK'),
  ]),
  /** A row per star, in the paper's order. */
  stars: v.array(
    v.tuple([
      column('star', v.pipe(v.string(), v.regex(/^[SR]\d{1,3}$/))),
      column('a', finite),
      column('aError', error),
      column('e', v.pipe(finite, v.minValue(0))),
      column('eError', error),
      column('i', v.pipe(finite, v.minValue(0), v.maxValue(180))),
      column('node', degrees),
      column('periapsis', degrees),
      column('tP', finite),
      column('tPError', error),
      column('period', v.nullable(positive)),
      column('type', v.nullable(v.picklist(['e', 'l']))),
      column('mK', finite),
    ]),
  ),
});

type SStarsFile = v.InferOutput<typeof SStarsSchema>;

/** A star and its orbit about the black hole, as the paper fits it. */
export interface SStar extends StarOrbit {
  readonly name: string;
  /** Early-type (young, hot and blue) or late-type (old, cool and red); null if not known. */
  readonly type: 'e' | 'l' | null;
}

/** The black hole and its stars. */
export interface SStars {
  readonly massMillionSuns: number;
  readonly distanceKpc: number;
  readonly stars: readonly SStar[];
}

/** The file's rows as stars. */
export function sStarsOf(file: SStarsFile): SStars {
  return {
    massMillionSuns: file.massMillionSuns,
    distanceKpc: file.distanceKpc,
    stars: file.stars.map(([name, a, , e, , i, node, periapsis, tP, , period, type]) => ({
      name,
      a,
      e,
      i,
      node,
      periapsis,
      tP,
      period,
      type,
    })),
  };
}

export async function loadSStars(url: string, fetchJson: Fetch): Promise<SStars> {
  return sStarsOf(await getJson(fetchJson, url, SStarsSchema));
}
