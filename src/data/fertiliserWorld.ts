/**
 * The nitrogen and the phosphorus the world's farms use each year since 1961 (#2081,
 * `public/data/fertiliser-world.json`), written by the pipeline's `fertiliser` command from FAO's
 * own totals: what is said of a year, and the strip under the years, need nothing from
 * Histeclipse Earth.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';
import type { Nutrient } from './nutrients';

const whole = v.pipe(v.number(), v.integer());
/** Million tonnes in each year. */
const tonnes = v.array(v.pipe(v.number(), v.gtValue(0)));

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const FertiliserWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.pipe(v.string(), v.minLength(1)),
    first: whole,
    last: whole,
    nitrogen: tonnes,
    /** The phosphorus itself: FAO counts it as phosphate. */
    phosphorus: tonnes,
  }),
  v.check(
    ({ first, last, nitrogen, phosphorus }) =>
      [nitrogen, phosphorus].every((each) => each.length === last - first + 1),
    'a figure for each year',
  ),
);

export type FertiliserWorld = v.InferOutput<typeof FertiliserWorldSchema>;

export function loadFertiliserWorld(base: string, fetchJson: Fetch): Promise<FertiliserWorld> {
  return getJson(fetchJson, `${base}data/fertiliser-world.json`, FertiliserWorldSchema);
}

/** "115.2 million tonnes, 10 times 1961’s"; past the record's last year, that year's. */
export function usedText(world: FertiliserWorld, nutrient: Nutrient, year: number): string {
  const { first, last } = world;
  const values = world[nutrient];
  const at = Math.max(first, Math.min(year, last));
  const [now, then] = [values[at - first] ?? 0, values[0] ?? 1];
  const times = Number((now / then).toFixed(1));
  const more = at === first ? '' : `, ${String(times)} times ${String(first)}’s`;
  return `${String(now)} million tonnes${more}`;
}
