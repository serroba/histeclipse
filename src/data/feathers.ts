/**
 * Where the feathered finds were made (`public/data/feathers.json`, #1575), by the pipeline's
 * `feathers` command: each find's locality, from its paper or the Paleobiology Database, and its
 * place every 5 million years back on the PALEOMAP reconstruction (the deep-time maps'), to the
 * step past its age. What each find is, and whose it is, is kept with the story's text
 * (`src/features/feathers/finds.ts`).
 */

import * as v from 'valibot';

import type { GeoPoint } from '../core/geo';
import { getJson, type Fetch } from '../util/fetchJson';
import { pointThen } from './placesThen';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const integer = v.pipe(v.number(), v.integer());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const FeatherSitesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  credit: v.pipe(v.string(), v.minLength(1)),
  source: v.pipe(v.string(), v.url()),
  accessed: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/)),
  stepMa: v.pipe(v.number(), v.gtValue(0)),
  /** How far past its age, Ma, a find's places reach. */
  aroundMa: v.pipe(v.number(), v.minValue(0)),
  /** What `then` is multiplied by: a place is latitude and longitude in degrees × scale. */
  scale: v.pipe(v.number(), v.gtValue(0)),
  sites: v.array(
    v.strictObject({
      /** The find's id, as the story's text names it. */
      id: v.pipe(v.string(), v.minLength(1)),
      name: v.pipe(v.string(), v.minLength(1)),
      /** When it lived, Ma: its paper's age, or the middle of its rocks'. */
      ma: v.pipe(v.number(), v.minValue(0), v.maxValue(300)),
      /** Its place at each step back from today, latitude and longitude × scale; null on no plate. */
      then: v.pipe(
        v.array(v.nullable(v.tuple([column('latitude', integer), column('longitude', integer)]))),
        v.minLength(1),
      ),
    }),
  ),
});

export type FeatherSites = v.InferOutput<typeof FeatherSitesSchema>;
export type FeatherSite = FeatherSites['sites'][number];

export async function loadFeatherSites(url: string, fetchJson: Fetch): Promise<FeatherSites> {
  return getJson(fetchJson, url, FeatherSitesSchema);
}

/** Where a find lay `ma` million years ago, between the steps around it; null past its steps. */
export function featherSiteThen(
  data: FeatherSites,
  site: FeatherSite,
  ma: number,
): GeoPoint | null {
  return pointThen(site.then, data, ma);
}
