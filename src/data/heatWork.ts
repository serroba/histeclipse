/**
 * The hours of heavy work that heat takes from a person in a year (#2060), from Histeclipse
 * Earth: a map for 2001–2020 and for a world 1, 2 and 3 °C warmer than that ([Parsons et al.
 * 2021](parsons2021), CC BY 4.0), written by the pipeline's `heat-work` command. All four are
 * read together, 224 KB, as a place is compared across them, and only when a reader asks.
 */

import * as v from 'valibot';

import type { Fetch } from '../util/fetchJson';
import { cellOffset, type Packed } from '../util/packedImage';
import { HEADER } from './header';
import { openRelease } from './releaseFile';
import { PICTURE, releasePicture } from './releasePicture';
import providers from './scientificProviders.json' with { type: 'json' };

const whole = v.pipe(v.number(), v.integer(), v.minValue(1));
const latitude = v.pipe(v.number(), v.minValue(-90), v.maxValue(90));
const side = v.pipe(whole, v.maxValue(4096));

const LevelSchema = v.pipe(
  v.strictObject({
    /** Degrees above 2001–2020. */
    warmer: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(3)),
    picture: v.strictTuple([...PICTURE]),
    /** The world's: billions of hours a year, and the percent of them won back. */
    lost: whole,
    wonBack: v.pipe(whole, v.maxValue(100)),
    /** Billions of 2017 international dollars a year. */
    money: whole,
  }),
  v.check(({ warmer, picture }) => picture[0] === warmer, 'its own picture'),
);

const IndexSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.record(v.string(), v.string()),
    /** The maps' edges, in degrees; they reach all round. */
    north: latitude,
    south: latitude,
    columns: side,
    rows: side,
    /** The hours of a year's work: twelve on each day. */
    hours: whole,
    /** The most hours a picture can say: lost, in red, and won back, in green. */
    most: whole,
    mostWon: whole,
    levels: v.pipe(v.array(LevelSchema), v.length(4)),
  }),
  v.check(({ levels }) => levels.every(({ warmer }, i) => warmer === i), 'a map for each level'),
  v.check(({ north, south }) => north > south, 'north above south'),
);

type Index = v.InferOutput<typeof IndexSchema>;

interface HeatWorkLevel extends Omit<Index['levels'][number], 'picture'> {
  readonly image: HTMLImageElement;
}

export interface HeatWork extends Pick<Index, 'north' | 'south' | 'most' | 'mostWon'> {
  readonly levels: readonly HeatWorkLevel[];
}

export async function loadHeatWork(fetchJson: Fetch): Promise<HeatWork> {
  const read = await openRelease(fetchJson, 'heat-work', providers.heatWork);
  const index = await read('heat-work', IndexSchema);
  const levels = await Promise.all(
    index.levels.map(async ({ picture, ...level }) => ({
      ...level,
      image: await releasePicture(read, picture, index, 'the maps of heat and work'),
    })),
  );
  const { north, south, most, mostWon } = index;
  return { north, south, most, mostWon, levels };
}

/** The hours a year one person loses at a place, and those of them moving three hours wins back. */
export interface HoursHere {
  readonly lost: number;
  readonly won: number;
}

/** What a level's picture says of a place; null at sea or off the map. */
export function hoursAt(
  packed: Packed,
  maps: Pick<HeatWork, 'north' | 'south' | 'most' | 'mostWon'>,
  place: { readonly latitude: number; readonly longitude: number },
): HoursHere | null {
  const at = cellOffset(packed, maps, place);
  const [red, green] = at === null ? [0, 0] : [packed.data[at] ?? 0, packed.data[at + 1] ?? 0];
  if (red === 0 || green === 0) return null;
  const hours = (byte: number, most: number) => ((byte - 1) / 254) ** 2 * most;
  return { lost: hours(red, maps.most), won: hours(green, maps.mostWon) };
}
