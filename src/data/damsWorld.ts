/**
 * The room for water behind the world's dams each year since 1750 (#2081,
 * `public/data/dams-world.json`), written by the pipeline's `dams` command: the dams on the globe
 * (`dams.ts`) added up, so the strip under the years needs nothing from Histeclipse Earth.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const text = v.pipe(v.string(), v.minLength(1));

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const DamsWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ room: text, dams: text }),
    first: v.pipe(v.number(), v.integer()),
    last: v.pipe(v.number(), v.integer()),
    /** Cubic kilometres behind the dams known to stand at the end of each year. */
    room: v.array(count),
    /** How many they are. */
    dams: v.array(count),
    /** Those of no known year, which no year above counts. */
    undated: v.strictObject({ dams: count, room: count }),
  }),
  v.check(
    ({ first, last, room, dams }) =>
      room.length === last - first + 1 && dams.length === room.length,
    'a figure for each year',
  ),
);

export type DamsWorld = v.InferOutput<typeof DamsWorldSchema>;

export function loadDamsWorld(base: string, fetchJson: Fetch): Promise<DamsWorld> {
  return getJson(fetchJson, `${base}data/dams-world.json`, DamsWorldSchema);
}

/** The world's dams in a year; null outside the record's years. */
export function damsIn(
  { first, room, dams }: Pick<DamsWorld, 'first' | 'room' | 'dams'>,
  year: number,
): { readonly room: number; readonly dams: number } | null {
  const [held, many] = [room[year - first], dams[year - first]];
  return held === undefined || many === undefined ? null : { room: held, dams: many };
}

/** How much of the last year's room there was in `year`, in words; null in that year, or outside. */
export function shareOfLast(world: DamsWorld, year: number): string | null {
  const [now, last] = [damsIn(world, year), damsIn(world, world.last)];
  if (now === null || last === null || year === world.last) return null;
  const percent = Math.round((now.room / last.room) * 100);
  return percent < 1 ? 'under 1%' : `${String(percent)}%`;
}
