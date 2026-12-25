/**
 * Six of the Great Acceleration's curves on each of the five emissions paths, 2015 to 2100
 * (`public/data/great-acceleration-paths.json`, #2184), written by the pipeline's `curve-paths`
 * command, in the units of the measured curves they carry on (`greatAcceleration.ts`). A line
 * names the paths it stands for: the two lowest share one society, so they share people, GDP and
 * city dwellers. None of it is measured: each curve's `note` says how it meets the record.
 */

import * as v from 'valibot';

import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

/** The curves with an open projection on every path. */
export const PATH_CURVES = ['population', 'gdp', 'urban', 'ch4', 'n2o', 'acidification'] as const;

const FIRST = 2015;
const LAST = 2100;

const text = v.pipe(v.string(), v.minLength(1));
const values = v.array(v.pipe(v.number(), v.finite()));
const year = v.pipe(v.number(), v.integer(), v.minValue(FIRST), v.maxValue(LAST));

const LineSchema = v.pipe(
  v.strictObject({
    /** The paths this line stands for, by scenario. */
    paths: v.pipe(v.array(v.picklist(SCENARIOS)), v.minLength(1)),
    /** One value each step, from the curve's first year to its last. */
    values,
    /** The ends of the source's range, where it gives one. */
    low: v.optional(values),
    high: v.optional(values),
  }),
  v.check(
    ({ low, high }) => (low === undefined) === (high === undefined),
    'a range has both its ends',
  ),
  v.check(
    ({ values: middle, low = middle, high = middle }) =>
      low.length === middle.length &&
      high.length === middle.length &&
      middle.every((value, i) => (low[i] ?? value) <= value && value <= (high[i] ?? value)),
    'a line stays within its range, year by year',
  ),
);

const CurveSchema = v.pipe(
  v.strictObject({
    /** The measured curve it carries on, in `great-acceleration.json`. */
    id: v.picklist(PATH_CURVES),
    /** The measured curve's own unit. */
    unit: text,
    first: year,
    last: year,
    /** Years between values. */
    step: v.pipe(v.number(), v.integer(), v.minValue(1)),
    /** Registry ids (`src/sources/sources.json`) of the sources it comes from. */
    sources: v.pipe(v.array(text), v.minLength(1)),
    /** How it was worked out and how it meets the measured curve. */
    note: text,
    lines: v.pipe(v.array(LineSchema), v.minLength(1)),
  }),
  v.check(
    ({ first, last, step, lines }) =>
      lines.every((line) => line.values.length === (last - first) / step + 1),
    'a line has a value at every step from the first year to the last',
  ),
  v.check(({ lines }) => {
    const paths = lines.flatMap((line) => line.paths);
    return paths.length === SCENARIOS.length && new Set(paths).size === SCENARIOS.length;
  }, 'each of the five paths is on one line'),
);

/** A curve on each of the five paths. */
export type CurvePath = v.InferOutput<typeof CurveSchema>;

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CurvePathsSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    curves: v.array(CurveSchema),
  }),
  v.check(
    ({ curves }) =>
      curves.length === PATH_CURVES.length &&
      new Set(curves.map(({ id }) => id)).size === PATH_CURVES.length,
    'each curve is there once',
  ),
);
