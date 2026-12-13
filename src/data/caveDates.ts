/**
 * The uranium–thorium measurements behind the caves' dates (`public/data/cave-dates.json`,
 * #1656), by the pipeline's `caves` command from SISALv3's dating table: for each speleothem, by
 * SISAL's entity id, its dates, the youngest first. Each date: its corrected age and uncertainty,
 * its uncorrected age, and its ²³⁰Th/²³⁸U and ²³⁴U/²³⁸U activity ratios with theirs, the ratios
 * only where they give the uncorrected age. Read when a cave's card asks for them.
 *
 * And the ²³⁰Th age equation the drawing follows, with the half-lives of [Cheng et al.](cheng2013) 2013.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import { HEADER } from './header';

const age = v.pipe(v.number(), v.integer());
const positive = v.nullable(v.pipe(v.number(), v.minValue(0)));

const DateSchema = v.tuple([
  column('corrected', age),
  column('uncertainty', positive),
  column('uncorrected', v.nullable(age)),
  column('th230U238', v.nullable(v.pipe(v.number(), v.minValue(0)))),
  column('th230U238Uncertainty', positive),
  column('u234U238', v.nullable(v.pipe(v.number(), v.gtValue(0)))),
  column('u234U238Uncertainty', positive),
]);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CaveDatesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal(
    'ages in years before 1950; ratios by activity, dimensionless; uncertainties as the database gives them',
  ),
  columns: v.array(v.string()),
  /** Each speleothem's uranium–thorium dates, by SISAL's entity id, the youngest first. */
  speleothems: v.record(v.pipe(v.string(), v.regex(/^\d+$/)), v.array(DateSchema)),
});

export type CaveDates = v.InferOutput<typeof CaveDatesSchema>;
export type CaveDate = CaveDates['speleothems'][string][number];

export async function loadCaveDates(url: string, fetchJson: Fetch): Promise<CaveDates> {
  return getJson(fetchJson, url, CaveDatesSchema);
}

/** ²³⁰Th's and ²³⁴U's decay constants, a year (half-lives 75,584 and 245,620 years: Cheng 2013). */
const LAMBDA_230 = Math.LN2 / 75_584;
const LAMBDA_234 = Math.LN2 / 245_620;

/**
 * The ²³⁰Th/²³⁸U activity grown in after `years`, from none, in calcite whose ²³⁴U/²³⁸U activity
 * is `u234` now: it rises towards 1, equilibrium, the faster the more uranium-234 there is to spare.
 */
export function ingrown(years: number, u234: number): number {
  const rate = LAMBDA_230 - LAMBDA_234;
  return (
    1 -
    Math.exp(-LAMBDA_230 * years) +
    (u234 - 1) * (LAMBDA_230 / rate) * (1 - Math.exp(-rate * years))
  );
}
