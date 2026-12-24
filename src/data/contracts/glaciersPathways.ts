/**
 * Contracts of two files the site serves and does not read yet (#1320): the glaciers' mass
 * change, region by region, and the SSP pathways of emissions, carbon dioxide and forcing.
 * These schemas are their first statement of shape: `dataContracts.test.ts` holds the served
 * files to them and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const id = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));

function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

/** Mass change by calendar year: gigatonnes and metres of water equivalent, with their errors. */
const CALENDAR = v.pipe(
  v.strictObject({
    years: v.array(integer),
    /** The glaciers' area in the first year, km². */
    area: v.pipe(finite, v.gtValue(0)),
    gt: v.array(finite),
    gtError: v.array(finite),
    mwe: v.array(finite),
    mweError: v.array(finite),
  }),
  v.check(
    (each) => sameLength([each.years, each.gt, each.gtError, each.mwe, each.mweError]),
    'every column should be as long as the years',
  ),
);

/** One method's estimate a hydrological year; null where the method has none. */
const METHOD = v.strictObject({
  gt: v.array(v.nullable(finite)),
  gtError: v.array(v.nullable(finite)),
});

/** The glaciers' mass change: the world's, and each region's by calendar year and by method. */
export const GlaciersSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  units: v.strictObject({ gt: text, mwe: text, area: text, dh: text }),
  /** How the two kinds of year are counted. */
  years: text,
  uncertainty: text,
  /** What each method's key means. */
  methods: v.strictObject({
    combined: text,
    altimetry: text,
    gravimetry: text,
    demdiff_and_glaciological: text,
  }),
  hugonnet: v.strictObject({ credit: text, url: link }),
  world: CALENDAR,
  regions: v.array(
    v.strictObject({
      id,
      /** Its number in the Randolph Glacier Inventory. */
      rgi: v.pipe(integer, v.minValue(1), v.maxValue(19)),
      label: text,
      calendar: CALENDAR,
      /** Each method's estimate for the hydrological years that begin at `start`. */
      methods: v.pipe(
        v.strictObject({
          /** When each hydrological year begins, as a decimal year. */
          start: v.array(finite),
          combined: METHOD,
          altimetry: v.optional(METHOD),
          gravimetry: v.optional(METHOD),
          demdiff_and_glaciological: METHOD,
        }),
        v.check(
          (methods) =>
            sameLength(
              [methods.combined, methods.altimetry, methods.gravimetry]
                .concat([methods.demdiff_and_glaciological])
                .flatMap((method) => (method === undefined ? [] : [method.gt, method.gtError]))
                .concat([methods.start]),
            ),
          'every method should have a value for each year',
        ),
      ),
      /** Hugonnet et al.'s change in surface elevation over each period, with its error. */
      hugonnet: v.pipe(
        v.strictObject({
          periods: v.array(v.tuple([column('from', finite), column('to', finite)])),
          dh: v.array(finite),
          dhError: v.array(finite),
        }),
        v.check(
          (each) => sameLength([each.periods, each.dh, each.dhError]),
          'every period should have its change and its error',
        ),
      ),
    }),
  ),
});

/** A year and its value. */
const point = v.tuple([column('year', integer), column('value', finite)]);
/** A year, the best estimate, and the 5th and 95th percentiles. */
const ranged = v.tuple([
  column('year', integer),
  column('best', finite),
  column('p5', finite),
  column('p95', finite),
]);

const SERIES = {
  co2Emissions: v.array(point),
  /** The fossil and industrial part of `co2Emissions`: land use left out (#2177). */
  co2Fossil: v.array(point),
  co2: v.array(point),
  forcing: v.array(ranged),
  forcingRcmip: v.array(point),
} as const;

/** The SSP pathways: each variable's history, and its course under each scenario. */
export const SspPathwaysSchema = v.strictObject({
  schemaVersion: v.literal(2),
  ...HEADER,
  source: link,
  /** The last year of `history`; the scenarios run on from the next. */
  historyEnd: integer,
  /** What each key of `history` and of a scenario is. */
  variables: v.array(
    v.strictObject({
      id: v.picklist(['co2Emissions', 'co2Fossil', 'co2', 'forcing', 'forcingRcmip']),
      name: text,
      unit: text,
      baseline: text,
      note: text,
      credit: text,
      source: link,
      licence: text,
      /** What a point's last two values span, where it has them. */
      range: v.optional(text),
    }),
  ),
  history: v.strictObject(SERIES),
  scenarios: v.array(
    v.strictObject({
      id: v.pipe(v.string(), v.regex(/^ssp\d{3}$/)),
      name: v.pipe(v.string(), v.regex(/^SSP\d-\d\.\d$/)),
      /** The integrated assessment model that made the scenario. */
      model: text,
      ...SERIES,
    }),
  ),
});
