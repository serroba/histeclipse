/**
 * Thirty metals and minerals the world digs or makes (#2072, #2075), written by the pipeline's
 * `minerals` command from the US Geological Survey's tables, public domain. The world's tonnes a
 * year (`extraction/minerals.json`), from each one's first recorded year, 1900 at the earliest, to
 * 2025, which is an early estimate; and the countries that dug them in the last two years
 * (`extraction/minerals-by-country.json`).
 *
 * What a tonne is a tonne of differs: copper's is the metal in the ore, bauxite's the ore itself.
 * Each material's `counts` says, and its `note` what to mind. A list that starts late starts where
 * the record does: more was dug before.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const tonnes = v.pipe(v.number(), v.finite(), v.minValue(0));
const code = v.pipe(v.string(), v.regex(/^[A-Z]{3}$/));
const slug = v.pipe(v.string(), v.regex(/^[a-z]+(-[a-z]+)*$/));

const FIRST = 1900;
const LAST = 2025;

const MaterialSchema = v.pipe(
  v.strictObject({
    /** The material's name in this site's files, the same in both. */
    code: slug,
    name: text,
    /** What its tonnes are tonnes of. */
    counts: text,
    /** The first year with a figure; the list starts there. */
    from: v.pipe(integer, v.minValue(FIRST)),
    /** The world's, one value a year to `last`; null where the source gives none. */
    tonnes: v.pipe(v.array(v.nullable(tonnes)), v.minLength(1)),
    /** The first year from the yearly summaries; the ones before are from the historical workbook. */
    summariesFrom: integer,
    /** The years from the summaries whose figure USGS marks as an estimate. */
    estimated: v.array(integer),
    /** The first year scaled, because the summaries count something else than the workbook. */
    scaledFrom: v.optional(integer),
    /** What to mind when reading it: what it leaves out, or counts otherwise, and when. */
    note: v.optional(text),
  }),
  v.check((each) => each.from + each.tonnes.length - 1 === LAST, 'a list runs to the last year'),
  v.check((each) => (each.tonnes[0] ?? 0) > 0, 'a list starts with a figure'),
);

/** The world's. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const MineralsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('t/yr'),
  /** How the two sources meet, and how far to trust the last years. */
  note: text,
  /** The first year any list may start, and the last of them all. */
  first: v.literal(FIRST),
  last: v.literal(LAST),
  materials: v.array(MaterialSchema),
});

const pair = v.tuple([
  column('the year before the last', v.nullable(tonnes)),
  column('the last year', v.nullable(tonnes)),
]);
const codes = v.pipe(v.array(code), v.minLength(1));

/** The countries'. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const MineralsByCountrySchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('t/yr'),
  /** Which countries are named, and how far to trust their figures. */
  note: text,
  /** The two years every pair is for. */
  years: v.tuple([
    column('the year before the last', v.literal(LAST - 1)),
    column('the last year', v.literal(LAST)),
  ]),
  materials: v.array(
    v.strictObject({
      /** The material's name in this site's files, the same in both. */
      code: slug,
      name: text,
      /** What its tonnes are tonnes of. */
      counts: text,
      /** The world's total as USGS rounds it. */
      world: pair,
      /** The countries USGS names, the most in the last year first. */
      countries: v.array(v.strictObject({ code, tonnes: pair })),
      /** All the other countries' together. */
      others: v.optional(pair),
      /** Countries that dig it and withhold how much. */
      withheld: v.optional(codes),
      /** Countries USGS names without a figure, because it has none. */
      unknown: v.optional(codes),
      /** What to mind when reading it: what it leaves out, or counts otherwise, and when. */
      note: v.optional(text),
    }),
  ),
  /** Every country named above, by code. */
  countries: v.array(
    v.strictObject({
      /** ISO 3166-1 alpha-3. */
      code,
      name: text,
      /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
      at: v.tuple([
        column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
        column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
      ]),
    }),
  ),
});

export type Mineral = v.InferOutput<typeof MaterialSchema>;

/** Tonnes dug since the record starts, to the end of each year; a year not known adds none. */
export function dugByYear({ tonnes: each }: Pick<Mineral, 'tonnes'>): number[] {
  let sum = 0;
  return each.map((dug) => (sum += dug ?? 0));
}

/** The share of all the recorded tonnes dug after `year`, 0 to 1. */
export function shareSince(material: Pick<Mineral, 'from' | 'tonnes'>, year: number): number {
  const sums = dugByYear(material);
  return 1 - (sums[year - material.from] ?? 0) / (sums.at(-1) ?? 1);
}

/** The year by whose end half of all the recorded tonnes had been dug. */
export function halfwayYear(material: Pick<Mineral, 'from' | 'tonnes'>): number {
  const sums = dugByYear(material);
  const half = (sums.at(-1) ?? 0) / 2;
  return material.from + sums.findIndex((sum) => sum >= half);
}
