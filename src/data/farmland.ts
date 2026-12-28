/**
 * How much of the land was cropped and grazed from 10,000 BCE to 2023 (#503), from
 * [HYDE 3.3](hyde33): the world's totals and the last year's map are the site's own
 * (`public/data/farmland`), and the maps before it are Histeclipse Earth's, fetched only when a
 * reader goes back to them. All are written by the pipeline's `farmland`.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import { squareAt } from './degreeMaps';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));

/** Astronomical years, oldest first: 10,000 BCE is -9999. */
const YEARS = v.pipe(
  v.array(v.pipe(v.number(), v.integer(), v.minValue(-9999), v.maxValue(2100))),
  v.minLength(2),
  v.check((years) => years.every((year, at) => at === 0 || year > (years[at - 1] ?? year))),
);

/** A total, in millions of square kilometres. */
const AREA = v.pipe(v.number(), v.minValue(0), v.maxValue(150));

/** How a picture is laid out: squares of a quarter degree all round, the north first. */
const GRID = {
  north: v.literal(90),
  south: v.literal(-90),
  columns: v.literal(1440),
  rows: v.literal(720),
};
const PACKED = { red: text, green: text };

const IndexSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject(PACKED),
  ...GRID,
  years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
});

/** What the site's own file is, published by `dataContracts.test.ts` (#1320). */
export const FarmlandSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ ...PACKED, land: text, cropland: text, grazing: text }),
    ...GRID,
    /** All the land the source counts, which leaves out Antarctica. */
    land: AREA,
    /** The years with a map on Histeclipse Earth; the last year's is beside this file. */
    mapped: YEARS,
    /** The years of the totals. */
    years: YEARS,
    cropland: v.array(AREA),
    grazing: v.array(AREA),
  }),
  v.check(
    ({ years, cropland, grazing }) =>
      cropland.length === years.length && grazing.length === years.length,
    'a total of each for every year',
  ),
  v.check(
    ({ mapped, years }) => mapped.every((year) => years.includes(year) && year !== years.at(-1)),
    'maps of years with totals, all before the last',
  ),
);
export type Farmland = v.InferOutput<typeof FarmlandSchema>;

/** How a share is packed: this many steps along its square root, each worth so much in a byte. */
export const LEVELS = 63;
const STEP = 4;

/** The step a byte stands for, 0 to 63; null where there is no land. */
export const levelOf = (byte: number): number | null =>
  byte === 0 ? null : Math.min(LEVELS, Math.floor((byte - 1) / STEP));

/** The shares of a square's land cropped and grazed. */
export interface Used {
  readonly cropland: number;
  readonly grazing: number;
}

/** What a picture says of the land where a place is; null at sea. */
export function usedAt(
  picture: Packed,
  place: { readonly latitude: number; readonly longitude: number },
): Used | null {
  // Along a scale that gives each byte back as itself, from the red and then from the green.
  const byte = (from: number): number =>
    squareAt({ ...picture, data: picture.data.subarray(from) }, [1, 255], place)?.value ?? 0;
  const [cropland, grazing] = [levelOf(byte(0)), levelOf(byte(1))];
  if (cropland === null || grazing === null) return null;
  return { cropland: (cropland / LEVELS) ** 2, grazing: (grazing / LEVELS) ** 2 };
}

const folder = (base: string): string => `${base}data/farmland/`;

export function loadFarmland(base: string, fetchJson: Fetch): Promise<Farmland> {
  return getJson(fetchJson, `${folder(base)}index.json`, FarmlandSchema);
}

/** The last year's map, the site's own: it never waits for Earth. */
export const LAST_MAPPED = 2023;
export const lastFarmland = (base: string): string => `${folder(base)}${String(LAST_MAPPED)}.webp`;

export interface FarmlandMaps {
  /** A year's picture, its bytes checked. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openFarmlandMaps(fetchJson: Fetch): Promise<FarmlandMaps> {
  const read = await openRelease(fetchJson, 'farmland', providers.farmland);
  const index = await read('farmland', IndexSchema);
  return {
    picture(at) {
      const entry = index.years.find(([each]) => each === at);
      return entry === undefined
        ? Promise.reject(new Error(`no map of farmland for ${String(at)}`))
        : releasePicture(read, entry, index, 'the maps of farmland');
    },
  };
}
