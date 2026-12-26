/**
 * Too warm, then back: warming, the sea and CO₂ every five years to 2300 on a path that goes well
 * past 2 °C and cools again, and on one that stays lower (`public/data/overshoot.json`, #2061),
 * written by the pipeline's `overshoot` command. All of it is modelled, the years behind us too.
 */

import * as v from 'valibot';

import { HEADER, UNITS } from './header';

const text = v.pipe(v.string(), v.minLength(1));
const number = v.pipe(v.number(), v.finite());
const count = v.pipe(v.number(), v.integer(), v.minValue(1));
const list = v.array(number);

const RangeSchema = v.pipe(
  v.strictObject({ low: list, best: list, high: list }),
  v.check(
    ({ low, best, high }) =>
      best.every((value, i) => (low[i] ?? value) <= value && value <= (high[i] ?? value)),
    'the middle is within its range, year by year',
  ),
);

const PathSchema = v.strictObject({
  /** The scenario's name. */
  id: text,
  /** The median and the 5–95% range over the runs. */
  warming: RangeSchema,
  /** The mean of the models' medians, from their lowest 17th to their highest 83rd percentile. */
  sea: RangeSchema,
  co2: list,
});

/** The smallest and the largest any model makes it. */
const GapSchema = v.strictObject({ low: list, high: list });

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const OvershootSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: UNITS,
    first: v.literal(2010),
    last: v.literal(2300),
    step: v.literal(5),
    /** How many runs the warming rests on, and how many models the sea does. */
    runs: count,
    models: count,
    paths: v.strictObject({ far: PathSchema, lower: PathSchema }),
    /** How much higher the sea is on the far path, in metres. */
    gap: v.strictObject({
      /** Every model driven by the same temperatures, the ones in this file. */
      shared: GapSchema,
      /** Each model driven by those of its own climate model. */
      own: GapSchema,
    }),
  }),
  v.check(
    ({ first, last, step, paths: { far, lower }, gap: { shared, own } }) =>
      [
        ...[far, lower].flatMap(({ warming, sea, co2 }) => [
          ...Object.values(warming),
          ...Object.values(sea),
          co2,
        ]),
        ...Object.values(shared),
        ...Object.values(own),
      ].every(({ length }) => length === (last - first) / step + 1),
    'a value for every step',
  ),
);

export type Overshoot = v.InferOutput<typeof OvershootSchema>;
