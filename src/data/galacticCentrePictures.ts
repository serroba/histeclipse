/**
 * The evidence for the Milky Way's black hole, Sagittarius A*, in pictures, for its card: made by
 * the pipeline's `galactic-centre-pictures` command from ESO's image archive, which releases them
 * under CC BY 4.0. Each is served by the site itself, a small square and a larger copy to open.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { PictureSchema, PUBLISHER, shownPicture, type CraftPictureSet } from './telescopePictures';

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const GalacticCentrePicturesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  ...PUBLISHER,
  pictures: v.pipe(v.array(PictureSchema), v.minLength(1)),
});

export type GalacticCentrePictures = v.InferOutput<typeof GalacticCentrePicturesSchema>;

export async function loadGalacticCentrePictures(
  url: string,
  fetchJson: Fetch,
): Promise<GalacticCentrePictures> {
  return getJson(fetchJson, url, GalacticCentrePicturesSchema);
}

/** The pictures as Sagittarius A*'s card shows them, each file from the site's `base`. */
export function evidencePictures(all: GalacticCentrePictures, base: string): CraftPictureSet {
  return {
    heading: 'The evidence, in pictures',
    source: all.source,
    licence: all.licence,
    licenceUrl: all.licenceUrl,
    pictures: all.pictures.map((picture) => shownPicture(picture, base)),
  };
}
