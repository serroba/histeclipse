/**
 * The lights people leave on at night (#2081), from Histeclipse Earth: a map for each year from
 * 1992 to 2024 ([Li et al. 2020](harmonizedNightLights), CC BY 4.0), written by the pipeline's
 * `night-lights` command. Fetched only when a reader turns the lights on: the list first, then
 * each year's picture as it is shown.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { loadImage } from '../util/loadImage';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));
const whole = v.pipe(v.number(), v.integer());
const latitude = v.pipe(v.number(), v.minValue(-90), v.maxValue(90));
const side = v.pipe(whole, v.minValue(1), v.maxValue(4096));

const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: text,
    /** The maps' edges, in degrees; they reach all round. */
    north: latitude,
    south: latitude,
    columns: side,
    rows: side,
    /** The last year the older satellites saw. */
    olderTo: whole,
    /** Each year: its picture's size and SHA-256, and how far north its lights reach. */
    years: v.pipe(
      v.array(
        v.strictTuple([
          whole,
          v.pipe(whole, v.minValue(24), v.maxValue(1024 * 1024)),
          v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
          latitude,
        ]),
      ),
      v.minLength(1),
    ),
  }),
  v.check(({ north, south }) => north > south, 'north above south'),
  v.check(
    ({ years }) => years.every(([year], i) => year === (years[0]?.[0] ?? 0) + i),
    'a map for each year',
  ),
);

type Index = v.InferOutput<typeof IndexSchema>;

export interface NightLights extends Pick<Index, 'north' | 'south'> {
  readonly first: number;
  readonly last: number;
  /** A year's picture, its bytes checked before they are drawn. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openNightLights(fetchJson: Fetch): Promise<NightLights> {
  const read = await openRelease(fetchJson, 'night-lights', providers.nightLights);
  const { north, south, columns, rows, years } = await read('night-lights', IndexSchema);
  const first = years[0]?.[0] ?? 0;
  return {
    north,
    south,
    first,
    last: first + years.length - 1,
    async picture(year) {
      const entry = years[year - first];
      if (entry === undefined) throw new Error(`no night lights for ${String(year)}`);
      const bytes = await read.image('webp', entry[2], entry[1]);
      // Blob URLs keep the canvas readable without allowing remote image hosts.
      const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
      try {
        const image = await loadImage(url);
        if (image.width !== columns || image.height !== rows)
          throw new Error('night lights have the wrong grid');
        return image;
      } finally {
        URL.revokeObjectURL(url);
      }
    },
  };
}
