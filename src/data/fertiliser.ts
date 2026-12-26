/**
 * The nitrogen and the phosphorus spread on the world's cropland (#2081), from Histeclipse Earth:
 * a map of each for each year from 1961 to 2013 ([Lu & Tian 2017](luTian2017), CC BY 3.0),
 * written by the pipeline's `fertiliser` command. Fetched only when a reader turns the layer on:
 * the list first, then each year's picture as it is shown.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import { HEADER } from './header';
import type { Nutrient } from './nutrients';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const latitude = v.pipe(v.number(), v.minValue(-90), v.maxValue(90));
const side = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096));

const NutrientSchema = v.pipe(
  v.strictObject({
    /** The most a picture can say, in kilograms a year for each hectare of cropland. */
    most: v.pipe(v.number(), v.integer(), v.minValue(1)),
    years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
  }),
  v.check(
    ({ years }) => years.every(([year], i) => year === (years[0]?.[0] ?? 0) + i),
    'a map for each year',
  ),
);

const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.pipe(v.string(), v.minLength(1)),
    /** The maps' edges, in degrees; they reach all round. */
    north: latitude,
    south: latitude,
    columns: side,
    rows: side,
    nutrients: v.strictObject({ nitrogen: NutrientSchema, phosphorus: NutrientSchema }),
  }),
  v.check(({ north, south }) => north > south, 'north above south'),
);

type Index = v.InferOutput<typeof IndexSchema>;

export interface FertiliserMaps extends Pick<Index, 'north' | 'south'> {
  readonly first: number;
  readonly last: number;
  /** The most a nutrient's pictures can say, in kilograms a year for each hectare of cropland. */
  most(nutrient: Nutrient): number;
  /** A nutrient's picture for a year, its bytes checked before they are drawn. */
  picture(nutrient: Nutrient, year: number): Promise<HTMLImageElement>;
}

export async function openFertiliser(fetchJson: Fetch): Promise<FertiliserMaps> {
  const read = await openRelease(fetchJson, 'fertiliser', providers.fertiliser);
  const index = await read('fertiliser', IndexSchema);
  const { north, south, nutrients } = index;
  const { years } = nutrients.nitrogen;
  const first = years[0]?.[0] ?? 0;
  return {
    north,
    south,
    first,
    last: first + years.length - 1,
    most: (nutrient) => nutrients[nutrient].most,
    async picture(nutrient, year) {
      const entry = nutrients[nutrient].years.find(([each]) => each === year);
      if (entry === undefined) throw new Error(`no map of ${nutrient} for ${String(year)}`);
      return releasePicture(read, entry, index, `the maps of ${nutrient}`);
    },
  };
}

/** Which byte of a picture stands for `rate` kilograms on each hectare. */
export function byteOf(rate: number, most: number): number {
  return 1 + Math.sqrt(rate / most) * 254;
}

/** What a picture says of a place; null at sea, off the map, or where the source has nothing. */
export function rateAt(
  { width, height, data }: Packed,
  { north, south }: Pick<FertiliserMaps, 'north' | 'south'>,
  most: number,
  place: { readonly latitude: number; readonly longitude: number },
): number | null {
  const row = Math.floor(((north - place.latitude) / (north - south)) * height);
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  const byte = row < 0 || row >= height ? 0 : (data[(row * width + column) * 4] ?? 0);
  return byte === 0 ? null : ((byte - 1) / 254) ** 2 * most;
}
