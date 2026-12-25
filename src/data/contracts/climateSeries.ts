/**
 * Contracts of four climate series (#1320): snow cover, sea level over 2,000 years, the sea ice's
 * trend and Earth's energy imbalance. The site reads the sea level (`seaLevelYears.ts`), the
 * snow and the sea ice (`iceRecords.ts`); the energy imbalance it serves and does not read yet. `dataContracts.test.ts` holds the served files to these
 * schemas and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());

/** Columns of one length: a row is the same place in each. */
function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

/** Snow cover of the Northern Hemisphere: each year's twelve months and its annual mean. */
export const SnowCoverSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    units: v.strictObject({ extent: text }),
    coverage: text,
    note: text,
    years: v.array(integer),
    /** January to December for each year; null where the record has no value. */
    months: v.array(v.pipe(v.array(v.nullable(finite)), v.length(12))),
    /** The year's mean; null where a month is missing. */
    annual: v.array(v.nullable(finite)),
  }),
  v.check(
    (file) => sameLength([file.years, file.months, file.annual]),
    'every year should have its months and its mean',
  ),
);

/** Global sea level over the last 2,000 years, with its range. */
export const SeaLevel2000ySchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    url: link,
    model: text,
    units: v.literal('mm'),
    baseline: text,
    note: text,
    /** What `low` and `high` span. */
    range: text,
    years: v.array(integer),
    level: v.array(finite),
    low: v.array(finite),
    high: v.array(finite),
  }),
  v.check(
    (file) => sameLength([file.years, file.level, file.low, file.high]),
    'every column should be as long as the years',
  ),
);

/** Sea ice at each pole in its months of most and least ice, year by year. */
export const SeaIceTrendSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  units: v.strictObject({ extent: text, area: text }),
  note: text,
  series: v.array(
    v.pipe(
      v.strictObject({
        id: v.pipe(v.string(), v.regex(/^[a-z-]+$/)),
        label: text,
        month: v.pipe(integer, v.minValue(1), v.maxValue(12)),
        years: v.array(integer),
        extent: v.array(finite),
        area: v.array(finite),
      }),
      v.check(
        (series) => sameLength([series.years, series.extent, series.area]),
        'every column should be as long as the years',
      ),
    ),
  ),
});

/** Earth's energy imbalance at the top of the atmosphere, by month and by year. */
export const EnergyImbalanceSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    units: v.literal('W/m²'),
    label: text,
    url: link,
    note: text,
    /** The months covered, as `YYYY-MM/YYYY-MM`. */
    period: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}\/\d{4}-\d{2}$/)),
    anchorMean: finite,
    trendPerDecade: finite,
    /** Each month at its decimal year. */
    monthly: v.strictObject({ time: v.array(finite), values: v.array(finite) }),
    yearly: v.strictObject({ years: v.array(integer), values: v.array(finite) }),
  }),
  v.check(
    (file) =>
      sameLength([file.monthly.time, file.monthly.values]) &&
      sameLength([file.yearly.years, file.yearly.values]),
    'every series should have a value for each time',
  ),
);
