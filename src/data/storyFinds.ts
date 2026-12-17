/**
 * Where a deep-time story's finds were made, by the pipeline: the feathered animals'
 * (`public/data/feathers.json`, #1575) and the flowering plants' (`public/data/flowers.json`,
 * #1599), each written by its own command to one contract. Each find's locality, from its paper
 * or the Paleobiology Database, and its place every 5 million years back on the PALEOMAP
 * reconstruction (the deep-time maps'), to the step past its age. What each find is, and whose it
 * is, is kept with its story's text (`src/features/<story>/finds.ts`).
 *
 * The helpers below are pure: which finds are near a moment and where the plates had them.
 */

import * as v from 'valibot';

import type { GeoPoint } from '../core/geo';
import { getJson, type Fetch } from '../util/fetchJson';
import { pointThen } from './placesThen';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const integer = v.pipe(v.number(), v.integer());

/** A story's file of finds, its finds no older than `oldestMa`. */
function storyFindsSchema(oldestMa: number) {
  return v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER_ADDED,
    credit: v.pipe(v.string(), v.minLength(1)),
    source: v.pipe(v.string(), v.url()),
    accessed: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/)),
    stepMa: v.pipe(v.number(), v.gtValue(0)),
    /** How far past its age, Ma, a find's places reach. */
    aroundMa: v.pipe(v.number(), v.minValue(0)),
    /** What `then` is multiplied by: a place is latitude and longitude in degrees × scale. */
    scale: v.pipe(v.number(), v.gtValue(0)),
    sites: v.array(
      v.strictObject({
        /** The find's id, as the story's text names it. */
        id: v.pipe(v.string(), v.minLength(1)),
        name: v.pipe(v.string(), v.minLength(1)),
        /** When it lived, Ma: its paper's age, or the middle of its rocks'. */
        ma: v.pipe(v.number(), v.minValue(0), v.maxValue(oldestMa)),
        /** Its place at each step back from today, latitude and longitude × scale; null on no plate. */
        then: v.pipe(
          v.array(v.nullable(v.tuple([column('latitude', integer), column('longitude', integer)]))),
          v.minLength(1),
        ),
      }),
    ),
  });
}

/**
 * The files' contract, published as JSON Schema by `dataContracts.test.ts` (#1320): the
 * feathered animals' and the flowers', finds of the last 300 million years.
 */
export const StoryFindsSchema = storyFindsSchema(300);

/**
 * The stories whose finds reach into the Palaeozoic, past 300 Ma: the trees' (#1602), from the
 * first forests, and the four-limbed animals' (#1728), from the first fishes on their line. Finds
 * of the last 541 million years; the published contracts are the same as when it was the trees'.
 */
export const PalaeozoicFindsSchema = storyFindsSchema(541);

/**
 * The first animals' (#1757), from the Ediacaran on: finds back to the period's start, 635 Ma,
 * the Weng'an embryo-like fossils (about 609 Ma) the oldest. The same contract as the others',
 * reaching further back; theirs are unchanged.
 */
export const EdiacaranFindsSchema = storyFindsSchema(635);

/**
 * First life's (#1765), the earliest traces of life: finds back to about 4,400 Ma, the oldest
 * zircons', the Jack Hills graphite (about 4,100 Ma) the oldest. No plate model reaches so far,
 * so each place is today's at every step. The same contract as the others', reaching further
 * back; theirs are unchanged.
 */
export const FirstLifeFindsSchema = storyFindsSchema(4400);

export type StoryFinds = v.InferOutput<typeof StoryFindsSchema>;
export type StoryFindSite = StoryFinds['sites'][number];

export async function loadStoryFinds(
  url: string,
  fetchJson: Fetch,
  schema: typeof StoryFindsSchema = StoryFindsSchema,
): Promise<StoryFinds> {
  return getJson(fetchJson, url, schema);
}

/** A find marked at a moment: what the story says of it, its site, and where it lay then. */
export interface FindMark<Find> {
  readonly find: Find;
  readonly site: StoryFindSite;
  readonly point: GeoPoint;
}

/**
 * The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived,
 * where the plates had them. None where the plate model has no place for one then (the amber).
 */
export function findMarks<Find>(
  data: StoryFinds,
  finds: ReadonlyMap<string, Find>,
  ma: number,
): FindMark<Find>[] {
  return data.sites.flatMap((site) => {
    const find = finds.get(site.id);
    if (find === undefined || Math.abs(site.ma - ma) > data.aroundMa) return [];
    const point = pointThen(site.then, data, ma);
    return point === null ? [] : [{ find, site, point }];
  });
}

/** When the finds lived, Ma, each once, oldest first: play eases near each. */
export function findMoments(data: StoryFinds): number[] {
  return [...new Set(data.sites.map((site) => site.ma))].sort((a, b) => b - a);
}

/** When each find lived, Ma, by its id: a figure's tree puts each at its age. */
export function findAges(data: StoryFinds): ReadonlyMap<string, number> {
  return new Map(data.sites.map((site) => [site.id, site.ma]));
}

/** A find's site by its id; with `ma`, only if it lived within `aroundMa` of it. */
export function siteOf(data: StoryFinds, id: string, ma?: number): StoryFindSite | undefined {
  const site = data.sites.find((candidate) => candidate.id === id);
  if (site === undefined || ma === undefined) return site;
  return Math.abs(site.ma - ma) > data.aroundMa ? undefined : site;
}

/** Where the plates had a find at the file's step nearest its age, degrees; null on no plate. */
export function placeAtAge(data: StoryFinds, site: StoryFindSite): [number, number] | null {
  const step = site.then[Math.round(site.ma / data.stepMa)];
  return step === null || step === undefined ? null : [step[0] / data.scale, step[1] / data.scale];
}
