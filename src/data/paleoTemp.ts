/**
 * Surface temperature since 540 Ma (`public/data/paleotemp/`), from Scotese's paleotemperature
 * maps (Scotese 2022, CC BY 4.0), packed into greyscale images by the pipeline's `paleotemp`
 * command: bytes 0–255 run linearly from `coldest` to `warmest` °C. The steps differ from the
 * elevation maps': every 5 million years to 450 Ma, every 10 before.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { RASTER } from './raster';

const celsius = v.pipe(v.number(), v.minValue(-100), v.maxValue(100));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(2),
    /** How its images hold their numbers (#1319). */
    raster: RASTER,
    ...HEADER_ADDED,
    credit: v.pipe(v.string(), v.minLength(1)),
    source: v.pipe(v.string(), v.url()),
    /** What the maps cover: the whole globe (the default), or ice-free land only. */
    coverage: v.optional(v.picklist(['global', 'land']), 'global'),
    columns: v.pipe(v.number(), v.integer(), v.minValue(2)),
    rows: v.pipe(v.number(), v.integer(), v.minValue(2)),
    coldest: celsius,
    warmest: celsius,
    frames: v.pipe(
      v.array(
        v.strictObject({
          // Whole millions of years for the deep-time models; thousands of years for Krapp's.
          ma: v.pipe(v.number(), v.minValue(0)),
          file: v.pipe(v.string(), v.regex(/^\d+\.(?:png|webp)$/)),
          /** Area-weighted global mean, °C. */
          mean: celsius,
          /** What the site says about a map that stands out. */
          note: v.optional(v.pipe(v.string(), v.minLength(1))),
        }),
      ),
      v.minLength(1),
      v.check(
        (frames) =>
          frames.every((frame, index) => index === 0 || frame.ma > (frames[index - 1]?.ma ?? 0)),
        'frames run from the present back in time',
      ),
    ),
  }),
  v.check(({ coldest, warmest }) => coldest < warmest, 'coldest is below warmest'),
);

export type PaleoTempIndex = v.InferOutput<typeof IndexSchema>;

export async function loadPaleoTempIndex(url: string, fetchJson: Fetch): Promise<PaleoTempIndex> {
  return getJson(fetchJson, url, IndexSchema);
}
