/**
 * How much people take from the land and the ground each year (#2080), written by the pipeline's
 * `materials-taken` command as `extraction/materials-taken.json`: the world's biomass, fossil
 * fuels, ores and other minerals, 1900 to 2015 ([Krausmann et al. 2018](krausmannFlows)). Their page
 * states no licence, so histeclipse can pass on no rights to them (`docs/data.md`).
 *
 * What is in use of it all is another study's file, `materialStocks.ts`.
 */

import * as v from 'valibot';

import { HEADER } from './header';

const weight = v.pipe(v.number(), v.finite(), v.minValue(0));

const FIRST = 1900;
const LAST = 2015;

/** One value a year, from 1900 to 2015. */
const yearly = v.pipe(v.array(weight), v.length(LAST - FIRST + 1));

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const MaterialsTakenSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  licence: v.literal('none stated'),
  units: v.strictObject({
    taken: v.literal('Gt/yr'),
    eachPerson: v.literal('t/yr'),
    within: v.literal('%'),
  }),
  /** What the figures count, and that no licence is stated for them. */
  note: v.pipe(v.string(), v.minLength(1)),
  /** The first and last years of every list. */
  first: v.literal(FIRST),
  last: v.literal(LAST),
  /** How far off the total may be either way, by its authors' reckoning, in those two years. */
  within: v.strictObject({ first: weight, last: weight }),
  /** All that was taken in the year. */
  total: yearly,
  /** The same, by what it is; the four sum to the total. */
  of: v.strictObject({
    /** Crops, what is left of them and used, wood, and what farm animals graze. */
    biomass: yearly,
    fossil: yearly,
    /** With the rock their metal is in. */
    ores: yearly,
    /** Sand, gravel, stone, clay, limestone and other minerals. */
    minerals: yearly,
  }),
  /** The total over the people alive, as its authors count them. */
  eachPerson: yearly,
});
