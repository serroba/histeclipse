/**
 * Photos of the stories' fossils from the museums that hold them
 * (`public/data/life-stories/museums.json`), by the pipeline's `life_museums`: for a genus by
 * name, up to three fossil specimens its holders publish to GBIF with a photo under an open
 * licence, each with its holder, catalogue number, author, licence and GBIF record. The photos
 * are shown through GBIF's image cache, from where they live (#1664).
 */

import * as v from 'valibot';

import { HEADER } from '../../data/header';
import { getJson, type Fetch } from '../../util/fetchJson';

const https = v.pipe(v.string(), v.url(), v.startsWith('https://'));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const MuseumsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  /** Each holder's city, country (ISO 3166 two-letter code) and home page, as GBIF knows them. */
  museums: v.optional(
    v.record(
      v.string(),
      v.strictObject({
        city: v.nullable(v.pipe(v.string(), v.minLength(1))),
        country: v.nullable(v.pipe(v.string(), v.regex(/^[A-Z]{2}$/))),
        homepage: v.nullable(https),
      }),
    ),
  ),
  names: v.record(
    v.string(),
    v.pipe(
      v.array(
        v.strictObject({
          photo: v.pipe(https, v.startsWith('https://api.gbif.org/v1/image/cache/')),
          /** The species it is filed as, or the genus where it is not filed to one. */
          of: v.pipe(v.string(), v.minLength(1)),
          /** The organisation that publishes it: the museum or collection holding it. */
          holder: v.pipe(v.string(), v.minLength(1)),
          catalogue: v.nullable(v.pipe(v.string(), v.minLength(1))),
          by: v.pipe(v.string(), v.minLength(1)),
          licence: v.pipe(v.string(), v.minLength(1)),
          licenceUrl: v.pipe(https, v.startsWith('https://creativecommons.org/')),
          record: v.pipe(https, v.startsWith('https://www.gbif.org/occurrence/')),
          /** The specimen's own page at its museum, where GBIF passes one on. */
          source: v.optional(https),
          /** Present-day find locality from the occurrence, independent of the holder. */
          foundRegion: v.optional(v.pipe(v.string(), v.minLength(1))),
          foundCountry: v.optional(v.pipe(v.string(), v.regex(/^[A-Z]{2}$/))),
        }),
      ),
      v.minLength(1),
      v.maxLength(3),
    ),
  ),
});

export type LifeMuseums = v.InferOutput<typeof MuseumsSchema>;
export type MuseumSpecimen = LifeMuseums['names'][string][number];
export type MuseumPlace = NonNullable<LifeMuseums['museums']>[string];

export async function loadLifeMuseums(url: string, fetchJson: Fetch): Promise<LifeMuseums> {
  return getJson(fetchJson, url, MuseumsSchema);
}
