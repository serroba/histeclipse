/**
 * How much water the land holds (#506), from [COST-G GravIS](costgTws): the site's own total for
 * the world and map of the trend (`public/data/land-water`), and a map for each year on
 * Histeclipse Earth, fetched only when a reader asks for them. Both are written by the
 * pipeline's `land-water`. 2017 and 2018 have none: no satellite flew for much of them.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer(), v.minValue(1900), v.maxValue(2100));
const percent = v.pipe(v.number(), v.minValue(0), v.maxValue(100));

/** How a picture is laid out: squares of one degree all round, the north first. */
const GRID = {
  north: v.literal(90),
  south: v.literal(-90),
  columns: v.literal(360),
  rows: v.literal(180),
  /** What the least and most bytes, 1 and 255, stand for. */
  scale: v.pipe(
    v.strictTuple([v.pipe(v.number(), v.title('least')), v.pipe(v.number(), v.title('most'))]),
    v.check(([least, most]) => least < most, 'the least below the most'),
  ),
};

const IndexSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  ...GRID,
  years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
});

/** The land's total's contract, published by `dataContracts.test.ts` (#1320). */
export const LandWaterWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ area: text, drying: text, wetting: text, total: text, trend: text }),
    ...GRID,
    first: year,
    last: year,
    area: v.pipe(v.number(), v.minValue(0)),
    drying: percent,
    wetting: percent,
    /** Each year's water; null where too few months were measured. */
    total: v.array(v.nullable(v.number())),
  }),
  v.check(({ first, last, total }) => total.length === last - first + 1, 'a place for each year'),
);

export type LandWaterWorld = v.InferOutput<typeof LandWaterWorldSchema>;
export type LandWaterScale = LandWaterWorld['scale'];

const folder = (base: string): string => `${base}data/land-water/`;

export function loadLandWaterWorld(base: string, fetchJson: Fetch): Promise<LandWaterWorld> {
  return getJson(fetchJson, `${folder(base)}index.json`, LandWaterWorldSchema);
}

/** The map of the trend, which is the site's own: it never waits for Earth. */
export const trendMap = (base: string): string => `${folder(base)}trend.webp`;

export interface LandWaterMaps {
  readonly scale: LandWaterScale;
  /** A year's picture, its bytes checked. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openLandWater(fetchJson: Fetch): Promise<LandWaterMaps> {
  const read = await openRelease(fetchJson, 'land-water', providers.landWater);
  const index = await read('land-water', IndexSchema);
  return {
    scale: index.scale,
    picture(at) {
      const entry = index.years.find(([each]) => each === at);
      return entry === undefined
        ? Promise.reject(new Error(`no map of the land’s water for ${String(at)}`))
        : releasePicture(read, entry, index, 'the maps of the land’s water');
    },
  };
}

/** What a byte from 1 to 255 stands for on its scale. */
export function valueOf(byte: number, [least, most]: LandWaterScale): number {
  return least + ((byte - 1) / 254) * (most - least);
}

/** The trend's picture has a second byte: this where the trend is clear, 1 where it is not. */
export const CLEAR = 255;

/** What a picture says of a place; null at sea, and in Greenland and Antarctica. */
export function waterAt(
  { width, height, data }: Packed,
  scale: LandWaterScale,
  place: { readonly latitude: number; readonly longitude: number },
): { readonly centimetres: number; readonly clear: boolean } | null {
  const row = Math.min(height - 1, Math.floor(((90 - place.latitude) / 180) * height));
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  const at = (row * width + column) * 4;
  const byte = data[at] ?? 0;
  return byte === 0 ? null : { centimetres: valueOf(byte, scale), clear: data[at + 1] === CLEAR };
}

/** "about 3,700", to the hundred, as the makers' own correction moves it by more than that. */
export function about(total: number): string {
  return `about ${(Math.round(Math.abs(total) / 100) * 100).toLocaleString('en')}`;
}
