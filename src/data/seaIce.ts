/**
 * Sea ice (`public/data/seaice/`), from the pipeline's `seaice` command: today's from NSIDC
 * (1981–2010) and the Last Glacial Maximum's from three PMIP4 climate models. Each source has two
 * maps: the most ice in the year and the ice that lasts all year, a byte per 0.4% of cover.
 *
 * Between today and the glacial maximum the ice is blended by sea level: how far the sea had
 * fallen towards its glacial low. That is a stand-in, not a reconstruction; the bar says so.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { RASTER } from './raster';
import { HEADER_ADDED } from './header';

export const SEA_ICE_MODELS = ['mpi-esm1-2-lr', 'miroc-es2l', 'awi-esm-1-1-lr'] as const;
export type SeaIceModel = (typeof SEA_ICE_MODELS)[number];
export const DEFAULT_SEA_ICE_MODEL: SeaIceModel = 'mpi-esm1-2-lr';

const SourceSchema = v.strictObject({
  id: v.pipe(v.string(), v.minLength(1)),
  label: v.pipe(v.string(), v.minLength(1)),
  era: v.picklist(['today', 'lgm']),
  credit: v.pipe(v.string(), v.minLength(1)),
  most: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.webp$/)),
  yearRound: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.webp$/)),
  /** Share of Earth's surface with at least 15% cover at some time of year. */
  extent: v.pipe(v.number(), v.minValue(0), v.maxValue(1)),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(3),
    ...HEADER_ADDED,
    /** How its images hold their numbers (#1319). */
    raster: RASTER,
    columns: v.pipe(v.number(), v.integer(), v.minValue(2)),
    rows: v.pipe(v.number(), v.integer(), v.minValue(2)),
    stepsPerPercent: v.pipe(v.number(), v.gtValue(0)),
    /** Each source's maps; version 1 called these `sources` (#1318). */
    maps: v.array(SourceSchema),
  }),
  v.check(
    (index) => index.maps.filter(({ era }) => era === 'today').length === 1,
    'exactly one source of today’s sea ice',
  ),
);

export type SeaIceIndex = v.InferOutput<typeof IndexSchema>;
export type SeaIceSource = SeaIceIndex['maps'][number];

export async function loadSeaIce(url: string, fetchJson: Fetch): Promise<SeaIceIndex> {
  return getJson(fetchJson, url, IndexSchema);
}

/** Today's source and an ice-age model's, or null if the index lacks either. */
export function seaIcePair(
  index: SeaIceIndex,
  model: SeaIceModel,
): { readonly today: SeaIceSource; readonly past: SeaIceSource } | null {
  const today = index.maps.find(({ era }) => era === 'today');
  const past = index.maps.find(({ id, era }) => id === model && era === 'lgm');
  return today === undefined || past === undefined ? null : { today, past };
}

/** The four maps of today's and a model's sea ice, as paths under `folder`, with their grid. */
export interface SeaIceMaps {
  readonly todayMost: string;
  readonly todayYearRound: string;
  readonly pastMost: string;
  readonly pastYearRound: string;
  readonly columns: number;
  readonly rows: number;
}

export function seaIceMaps(
  index: SeaIceIndex,
  model: SeaIceModel,
  folder: string,
): SeaIceMaps | null {
  const pair = seaIcePair(index, model);
  if (pair === null) return null;
  return {
    todayMost: folder + pair.today.most,
    todayYearRound: folder + pair.today.yearRound,
    pastMost: folder + pair.past.most,
    pastYearRound: folder + pair.past.yearRound,
    columns: index.columns,
    rows: index.rows,
  };
}

/**
 * How far from today's sea ice towards the glacial maximum's, 0 to 1: the share of the sea's fall
 * from today's level to its glacial low, by the same source. Above today's level, 0.
 */
export function seaIceMix(level: number, glacialLevel: number): number {
  if (glacialLevel >= 0) return 0;
  return Math.min(1, Math.max(0, level / glacialLevel));
}

/** The middle of March 2000, the mean of the March map (12:00 UT on the 16th), as a Julian day. */
const MID_MARCH_2000 = 2_451_620;
/** The mean tropical year, in days: the seasons keep to it, not to any calendar's year. */
const TROPICAL_YEAR = 365.242_19;

/**
 * The time of year for the sea ice, 0 to 1: 1 in the middle of March, when the north has its
 * March ice, and 0 in the middle of September. Counted in tropical years from March 2000, so a
 * Julian date that has drifted from the seasons still gets its own season.
 */
export function seaIceSeason(jd: number): number {
  return 0.5 + 0.5 * Math.cos((2 * Math.PI * (jd - MID_MARCH_2000)) / TROPICAL_YEAR);
}
