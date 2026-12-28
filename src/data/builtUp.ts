/**
 * The land built or paved over (#2349), from Histeclipse Earth: a map by 1985 and by every fifth
 * year to 2020 ([GISD30](gisd30), CC BY 4.0), written by the pipeline's `built-up` command.
 * Fetched only when a reader turns the layer on: the list first, then each map as it is shown.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const latitude = v.pipe(v.number(), v.minValue(-90), v.maxValue(90));
const side = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(4096));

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
    years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
  }),
  v.check(({ north, south }) => north > south, 'north above south'),
  v.check(
    ({ years }) =>
      years.every(([year], at) => years.slice(0, at).every(([before]) => before < year)),
    'the years in order',
  ),
);

type Index = v.InferOutput<typeof IndexSchema>;

export interface BuiltUpMaps extends Pick<Index, 'north' | 'south'> {
  /** The years with a map, oldest first. */
  readonly years: readonly number[];
  /** A year's picture, its bytes checked before they are drawn. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openBuiltUp(fetchJson: Fetch): Promise<BuiltUpMaps> {
  const read = await openRelease(fetchJson, 'built-up', providers.builtUp);
  const index = await read('built-up', IndexSchema);
  const { north, south, years } = index;
  return {
    north,
    south,
    years: years.map(([year]) => year),
    async picture(year) {
      const entry = years.find(([each]) => each === year);
      if (entry === undefined) throw new Error(`no map of built-up land for ${String(year)}`);
      return releasePicture(read, entry, index, 'the maps of built-up land');
    },
  };
}

/** The byte that stands for ground all built over; bytes follow the square root of the share. */
export const FULL = 252;

/** The share of the ground built over at a place, 0 to 1; null off the map. */
export function shareAt(
  { width, height, data }: Packed,
  { north, south }: Pick<BuiltUpMaps, 'north' | 'south'>,
  place: { readonly latitude: number; readonly longitude: number },
): number | null {
  const row = Math.floor(((north - place.latitude) / (north - south)) * height);
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  if (row < 0 || row >= height) return null;
  return ((data[(row * width + column) * 4] ?? 0) / FULL) ** 2;
}
