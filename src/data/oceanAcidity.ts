/**
 * How acid the sea's surface is (#504), from [OceanSODA-ETHZ](oceanSodaEthz): a map for each year
 * from 1983 to 2024 on Histeclipse Earth, fetched only when a reader turns the layer on, and the
 * world's curve with the last map, which are the site's own (`public/data/ocean-acidity`) and
 * stand in when Earth cannot be reached. Both are written by the pipeline's `ocean-acidity`.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import type { AcidityMap } from './acidityMaps';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer(), v.minValue(1900), v.maxValue(2100));
/** What a channel's least and most bytes, 1 and 255, stand for. */
const scale = v.pipe(
  v.strictTuple([v.pipe(v.number(), v.title('least')), v.pipe(v.number(), v.title('most'))]),
  v.check(([least, most]) => least < most, 'the least below the most'),
);

/** How a picture is laid out: squares of one degree all round, the north first. */
const GRID = {
  north: v.literal(90),
  south: v.literal(-90),
  columns: v.literal(360),
  rows: v.literal(180),
  scales: v.strictObject({ aragonite: scale, ph: scale, change: scale }),
};

const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: text,
    ...GRID,
    years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
  }),
  v.check(
    ({ years }) => years.every(([each], i) => each === (years[0]?.[0] ?? 0) + i),
    'a map for each year',
  ),
);

const figures = v.array(v.number());

/** The world's curve's contract, published by `dataContracts.test.ts` (#1320). */
export const AcidityWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ aragonite: text, ph: text, change: text }),
    ...GRID,
    first: year,
    last: year,
    /** Each year's mean over the sea, by area. */
    aragonite: figures,
    ph: figures,
    change: figures,
  }),
  v.check(
    ({ first, last, aragonite, ph, change }) =>
      [aragonite, ph, change].every((each) => each.length === last - first + 1),
    'a figure for each year',
  ),
);

export type AcidityWorld = v.InferOutput<typeof AcidityWorldSchema>;
export type AcidityScales = AcidityWorld['scales'];

const folder = (base: string): string => `${base}data/ocean-acidity/`;

export function loadAcidityWorld(base: string, fetchJson: Fetch): Promise<AcidityWorld> {
  return getJson(fetchJson, `${folder(base)}index.json`, AcidityWorldSchema);
}

/** The one map the site keeps, its curve's last year, for when Earth cannot be reached. */
export function siteMap(base: string, { last }: Pick<AcidityWorld, 'last'>): string {
  return `${folder(base)}${String(last)}.webp`;
}

export interface AcidityMaps {
  readonly first: number;
  readonly last: number;
  readonly scales: AcidityScales;
  /** A year's picture, which holds all three maps: fetched once, its bytes checked. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openAcidity(fetchJson: Fetch): Promise<AcidityMaps> {
  const read = await openRelease(fetchJson, 'ocean-acidity', providers.oceanAcidity);
  const index = await read('ocean-acidity', IndexSchema);
  const { years, scales } = index;
  const first = years[0]?.[0] ?? 0;
  // A quarter of a megabyte each: all the years' are kept, so another map of one asks for nothing.
  const kept = new Map<number, Promise<HTMLImageElement>>();
  return {
    first,
    last: first + years.length - 1,
    scales,
    picture(at) {
      const held = kept.get(at);
      if (held !== undefined) return held;
      const entry = years[at - first];
      if (entry === undefined)
        return Promise.reject(new Error(`no map of the sea’s acidity for ${String(at)}`));
      const asked = releasePicture(read, entry, index, 'the maps of the sea’s acidity');
      kept.set(at, asked);
      // One that failed is asked for again.
      asked.catch(() => kept.delete(at));
      return asked;
    },
  };
}

/** Which of a pixel's bytes holds each map. */
export const CHANNEL: Readonly<Record<AcidityMap, number>> = { aragonite: 0, ph: 1, change: 2 };

/** What a byte from 1 to 255 stands for on its scale. */
export function valueOf(byte: number, [least, most]: readonly [number, number]): number {
  return least + ((byte - 1) / 254) * (most - least);
}

/** What a picture says of a place; null on land, or where the year has no whole twelve months. */
export function acidityAt(
  { width, height, data }: Packed,
  scales: AcidityScales,
  place: { readonly latitude: number; readonly longitude: number },
): Readonly<Record<AcidityMap, number>> | null {
  const row = Math.min(height - 1, Math.floor(((90 - place.latitude) / 180) * height));
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  const at = (row * width + column) * 4;
  const read = (map: AcidityMap): number => data[at + CHANNEL[map]] ?? 0;
  if (read('ph') === 0) return null;
  const value = (map: AcidityMap): number => valueOf(read(map), scales[map]);
  return { aragonite: value('aragonite'), ph: value('ph'), change: value('change') };
}
