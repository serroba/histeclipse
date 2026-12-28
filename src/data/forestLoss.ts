/**
 * Where forest has been lost since 2000 (#503), from [Global Forest Change](globalForestChange),
 * and what cleared it, from [Sims et al.](forestLossDrivers): two maps of the site's own
 * (`public/data/forest-loss`), and a map for each year on Histeclipse Earth, fetched only when a
 * reader asks for them. Both are written by the pipeline's `forest-loss`.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import type { Packed } from '../util/packedImage';
import { squareAt } from './degreeMaps';
import type { ForestView } from './forestLossViews';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const text = v.pipe(v.string(), v.minLength(1));
const year = v.pipe(v.number(), v.integer(), v.minValue(1900), v.maxValue(2100));

/** How a picture is laid out: squares of a quarter degree all round, the north first. */
const GRID = {
  north: v.literal(90),
  south: v.literal(-90),
  columns: v.literal(1440),
  rows: v.literal(720),
};

const IndexSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  ...GRID,
  years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
});

/** What the site's own maps are, published by `dataContracts.test.ts` (#1320). */
export const ForestLossSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ lost: text, cause: text }),
    ...GRID,
    /** The first and the last year whose loss is counted. */
    first: year,
    last: year,
  }),
  v.check(({ first, last }) => first < last, 'the first year before the last'),
);
export type ForestLoss = v.InferOutput<typeof ForestLossSchema>;

/** What cleared the forest, in the order the source numbers them from 1. */
export const CAUSES = [
  'farming',
  'mining',
  'shifting',
  'logging',
  'wildfire',
  'building',
  'other',
] as const;
export type Cause = (typeof CAUSES)[number];

/** A cause's number is packed this many times over, and how far it leads as steps up to this. */
const WORTH = 30;
const ALWAYS = 248;

/** The share of a square's forest that a byte stands for; null where it had too little. */
export function shareOf(byte: number): number | null {
  return byte === 0 ? null : ((byte - 1) / 252) ** 2;
}

/** The cause a byte stands for; null where none is known. */
export function causeOf(byte: number): Cause | null {
  return CAUSES[Math.round(byte / WORTH) - 1] ?? null;
}

/** In what share of a square's kilometres with loss its main cause leads. */
export const leadOf = (byte: number): number => byte / ALWAYS;

interface Place {
  readonly latitude: number;
  readonly longitude: number;
}

/** The first two bytes of the square a place is in. */
function bytesAt(picture: Packed, place: Place): readonly [number, number] {
  // Along a scale that gives each byte back as itself.
  const first = squareAt(picture, [1, 255], place)?.value ?? 0;
  const green = { ...picture, data: picture.data.subarray(1) };
  return [first, squareAt(green, [1, 255], place)?.value ?? 0];
}

/** The share of the forest of 2000 lost where a place is; null where there was too little. */
export const lossAt = (picture: Packed, place: Place): number | null =>
  shareOf(bytesAt(picture, place)[0]);

/** What cleared most of the forest lost where a place is, and how far it leads. */
export function causeAt(
  picture: Packed,
  place: Place,
): { readonly cause: Cause; readonly lead: number } | null {
  const [first, second] = bytesAt(picture, place);
  const cause = causeOf(first);
  return cause === null ? null : { cause, lead: leadOf(second) };
}

const folder = (base: string): string => `${base}data/forest-loss/`;

export function loadForestLoss(base: string, fetchJson: Fetch): Promise<ForestLoss> {
  return getJson(fetchJson, `${folder(base)}index.json`, ForestLossSchema);
}

/** The maps that are the site's own: they never wait for Earth. */
export type OwnForestMap = Exclude<ForestView, 'years'>;
export const forestMap = (base: string, map: OwnForestMap): string => `${folder(base)}${map}.webp`;

export interface ForestMaps {
  /** A year's picture, its bytes checked. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openForestMaps(fetchJson: Fetch): Promise<ForestMaps> {
  const read = await openRelease(fetchJson, 'forest-loss', providers.forestLoss);
  const index = await read('forest-loss', IndexSchema);
  return {
    picture(at) {
      const entry = index.years.find(([each]) => each === at);
      return entry === undefined
        ? Promise.reject(new Error(`no map of forest loss for ${String(at)}`))
        : releasePicture(read, entry, index, 'the maps of forest loss');
    },
  };
}
