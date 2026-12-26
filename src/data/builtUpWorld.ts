/**
 * How much of the world is built or paved over, by 1985 and by every fifth year to 2020 (#2349,
 * `public/data/built-up-world.json`), written by the pipeline's `built-up` command: the maps on
 * the globe (`builtUp.ts`) added up, so what is said of a year needs nothing from Histeclipse
 * Earth.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const whole = v.pipe(v.number(), v.integer());
/** The years from one count to the next. */
export const STEP = 5;

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const BuiltUpWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.pipe(v.string(), v.minLength(1)),
    /** The years counted, each five after the one before. */
    years: v.pipe(v.array(whole), v.minLength(2)),
    /** Thousands of square kilometres built or paved over by each year. */
    built: v.array(v.pipe(whole, v.minValue(1))),
  }),
  v.check(({ years, built }) => built.length === years.length, 'a figure for each year'),
  v.check(
    ({ years }) => years.every((year, at) => at === 0 || year - STEP === years[at - 1]),
    'a year in every five',
  ),
);

export type BuiltUpWorld = v.InferOutput<typeof BuiltUpWorldSchema>;

export function loadBuiltUpWorld(base: string, fetchJson: Fetch): Promise<BuiltUpWorld> {
  return getJson(fetchJson, `${base}data/built-up-world.json`, BuiltUpWorldSchema);
}

/** The year whose count holds in `year`: the last one made by then, none before the first. */
export function yearCounted(years: readonly number[], year: number): number | null {
  return years.findLast((each) => each <= year) ?? null;
}

/** "1.09 million km², 2.1 times 1985’s", of one of the years counted. */
export function builtText({ years, built }: BuiltUpWorld, year: number): string {
  const [now, then] = [built[years.indexOf(year)] ?? 0, built[0] ?? 1];
  const more = year === years[0] ? '' : `, ${(now / then).toFixed(1)} times ${String(years[0])}’s`;
  return `${(now / 1000).toFixed(2)} million km²${more}`;
}
