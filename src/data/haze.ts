/**
 * How much haze, smoke and dust hangs in the air (#507), from the
 * [CAMS global reanalysis](camsEac4Monthly): the site's own two curves, average map and map of the
 * change (`public/data/haze`), and a map for each year on Histeclipse Earth, fetched only when a
 * reader asks for them. Both are written by the pipeline's `haze`.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { SCALE, type Scale } from './degreeMaps';
import { HEADER } from './header';
import type { HazeView } from './hazeViews';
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
};

const IndexSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: text,
  ...GRID,
  /** What the least and most bytes, 1 and 255, stand for. */
  scale: SCALE,
  years: v.pipe(v.array(v.strictTuple([...PICTURE])), v.minLength(1)),
});

/** The curves' contract, published by `dataContracts.test.ts` (#1320). */
export const HazeWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({
      clearing: text,
      thickening: text,
      difference: text,
      southAsia: text,
      average: text,
      change: text,
    }),
    ...GRID,
    /** What the least and most bytes, 1 and 255, of each map stand for. */
    scales: v.strictObject({ average: SCALE, change: SCALE }),
    first: year,
    last: year,
    clearing: percent,
    thickening: percent,
    /** Each year's optical depth in the north, less the south's, both to 60 degrees. */
    difference: v.array(v.number()),
    /** Each year's over South Asia, as the Planetary Health Check bounds it. */
    southAsia: v.array(v.pipe(v.number(), v.minValue(0))),
  }),
  v.check(
    ({ first, last, difference, southAsia }) =>
      [difference, southAsia].every((curve) => curve.length === last - first + 1),
    'a figure for each year',
  ),
);

export type HazeWorld = v.InferOutput<typeof HazeWorldSchema>;

/** The planetary boundary for each curve, as `planetary-boundaries.json` has them; South Asia's is proposed. */
export const LIMITS = { difference: 0.1, southAsia: 0.25 } as const;

const folder = (base: string): string => `${base}data/haze/`;

export function loadHazeWorld(base: string, fetchJson: Fetch): Promise<HazeWorld> {
  return getJson(fetchJson, `${folder(base)}index.json`, HazeWorldSchema);
}

/** The maps that are the site's own: they never wait for Earth. */
export type OwnMap = Exclude<HazeView, 'years'>;
export const ownMap = (base: string, map: OwnMap): string => `${folder(base)}${map}.webp`;

export interface HazeMaps {
  readonly scale: Scale;
  /** A year's picture, its bytes checked. */
  picture(year: number): Promise<HTMLImageElement>;
}

export async function openHaze(fetchJson: Fetch): Promise<HazeMaps> {
  const read = await openRelease(fetchJson, 'haze', providers.haze);
  const index = await read('haze', IndexSchema);
  return {
    scale: index.scale,
    picture(at) {
      const entry = index.years.find(([each]) => each === at);
      return entry === undefined
        ? Promise.reject(new Error(`no map of the haze for ${String(at)}`))
        : releasePicture(read, entry, index, 'the maps of the haze');
    },
  };
}
