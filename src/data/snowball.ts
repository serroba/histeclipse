/**
 * The snowball glaciations' places (`public/data/snowball.json`), by the plates pipeline's
 * `histeclipse-snowball-sites` command (#1547): where the Sturtian and the Marinoan are read in the
 * rocks, and the volcanic province argued to have set the Sturtian off, each with its place every
 * 5 million years back on Cao et al.'s (2024) plate model, the one the globe draws the continents
 * of before the maps reach.
 */

import * as v from 'valibot';

import type { GeoPoint } from '../core/geo';
import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import { HEADER } from './header';
import { pointThen } from './placesThen';

const integer = v.pipe(v.number(), v.integer());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const SnowballSitesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  stepMa: v.pipe(v.number(), v.gtValue(0)),
  /** What `then` is multiplied by: a place is latitude and longitude in degrees × scale. */
  scale: v.pipe(v.number(), v.gtValue(0)),
  sites: v.array(
    v.strictObject({
      id: v.pipe(v.string(), v.minLength(1)),
      /** The glaciations it records, by id. */
      glaciations: v.pipe(v.array(v.picklist(['sturtian', 'marinoan'])), v.minLength(1)),
      name: v.pipe(v.string(), v.minLength(1)),
      /** What is argued to have set a glaciation off; or where it is read in the rocks. */
      role: v.picklist(['cause', 'record']),
      /** Its place at each step back from today, latitude and longitude × scale; null on no plate. */
      then: v.pipe(
        v.array(v.nullable(v.tuple([column('latitude', integer), column('longitude', integer)]))),
        v.minLength(1),
      ),
    }),
  ),
});

export type SnowballSites = v.InferOutput<typeof SnowballSitesSchema>;
export type SnowballSite = SnowballSites['sites'][number];

export async function loadSnowballSites(url: string, fetchJson: Fetch): Promise<SnowballSites> {
  return getJson(fetchJson, url, SnowballSitesSchema);
}

/** Where a site lay `ma` million years ago, between the steps around it; null past its steps. */
export function snowballSiteThen(
  data: SnowballSites,
  site: SnowballSite,
  ma: number,
): GeoPoint | null {
  return pointThen(site.then, data, ma);
}
