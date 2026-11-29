/**
 * Contracts of two files the site serves and does not read yet (#1320): permafrost, as boreholes
 * measure it and satellites map it, and the heat the ocean and the rest of the Earth have taken
 * up. Each holds two sources kept apart, each with its own credit and licence. These schemas are
 * their first statement of shape: `dataContracts.test.ts` holds the served files to them and
 * publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const id = v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]+$/));
const count = v.pipe(integer, v.minValue(0));

function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

const zone = v.array(finite);
const bounds = v.tuple([column('from', integer), column('to', integer)]);

/** Permafrost: the ground's temperature in boreholes, and its extent year by year. */
export const PermafrostSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    boreholes: v.strictObject({
      label: text,
      source: text,
      url: link,
      paper: link,
      licence: text,
      units: v.literal('°C'),
      /** The years of each site's `magt`. */
      years: v.array(integer),
      /** What `magt`, `depth` and `zaa` are. */
      what: text,
      /** How each site's `trend` is fitted. */
      trend: text,
      /** The paper's own results, for comparison. */
      paperResults: v.array(v.strictObject({ label: text, change: finite, plusMinus: finite })),
      paperResultsNote: text,
      summary: v.strictObject({
        boreholes: count,
        withTrend: count,
        warming: count,
        cooling: count,
        medianTrend: finite,
      }),
      sites: v.array(
        v.strictObject({
          id,
          name: text,
          country: text,
          lat: v.pipe(finite, v.minValue(-90), v.maxValue(90)),
          lon: v.pipe(finite, v.minValue(-180), v.maxValue(180)),
          /** Metres above the sea. */
          elevation: finite,
          /** The depth it was measured at, and the depth of zero annual amplitude, m. */
          depth: finite,
          zaa: v.nullable(finite),
          /** The mean annual ground temperature in each of `years`; null where not measured. */
          magt: v.array(v.nullable(finite)),
          /** °C a decade; null where the site has too few years. */
          trend: v.nullable(finite),
        }),
      ),
    }),
    extent: v.strictObject({
      label: text,
      source: text,
      url: link,
      licence: text,
      region: text,
      units: text,
      /** Where the record's method changes. */
      seam: text,
      years: v.array(integer),
      /** The area underlain by permafrost in each year, and by each zone. */
      permafrost: v.array(finite),
      zones: v.strictObject({
        continuous: zone,
        discontinuous: zone,
        sporadic: zone,
        isolated: zone,
      }),
      /** Each zone's share of the ground with permafrost, percent: from and to. */
      zoneBounds: v.strictObject({
        continuous: bounds,
        discontinuous: bounds,
        sporadic: bounds,
        isolated: bounds,
      }),
      zoneNote: text,
      /** The share of the ground with permafrost in two periods, for the cells that have any. */
      map: v.strictObject({
        cellDegrees: v.pipe(finite, v.gtValue(0)),
        south: finite,
        west: finite,
        rows: v.pipe(integer, v.minValue(1)),
        columns: v.pipe(integer, v.minValue(1)),
        periods: v.tuple([column('first', text), column('second', text)]),
        units: text,
        /**
         * Each cell: its row, counted from `south`, and its column, counted from `west`; then
         * its value in each period, null where that period has none.
         */
        cells: v.array(
          v.tuple([
            column('row', count),
            column('column', count),
            column('first', v.nullable(count)),
            column('second', v.nullable(count)),
          ]),
        ),
      }),
    }),
  }),
  v.check(
    (file) =>
      file.boreholes.sites.every((site) => site.magt.length === file.boreholes.years.length) &&
      sameLength([file.extent.years, file.extent.permafrost, ...Object.values(file.extent.zones)]),
    'every series should have a value for each of its years',
  ),
);

/** A series with its range: a value a year, and the range's two ends where it has one. */
const SERIES = {
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  label: text,
  layer: text,
  note: text,
  /** Decimal years. */
  years: v.array(finite),
  values: v.array(finite),
} as const;

/** The heat the ocean has taken up, analysis by analysis, and the whole Earth's inventory. */
export const OceanHeatSeriesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  /** Zettajoules. */
  units: v.literal('ZJ'),
  /** Ocean heat content against `baseline`, as each analysis has it. */
  oceanHeat: v.strictObject({
    baseline: text,
    analyses: v.array(
      v.strictObject({
        id: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
        label: text,
        method: text,
        source: text,
        url: link,
        licence: text,
        /** The baseline the analysis itself is published against. */
        sourceBaseline: text,
        /** What `low` and `high` span. */
        range: text,
        series: v.array(
          v.pipe(
            v.strictObject({ ...SERIES, low: v.array(finite), high: v.array(finite) }),
            v.check(
              (series) => sameLength([series.years, series.values, series.low, series.high]),
              'every column should be as long as the years',
            ),
          ),
        ),
      }),
    ),
  }),
  /** Where the Earth's gained heat went: the ocean by depth, the land, the ice and the air. */
  inventory: v.strictObject({
    label: text,
    source: text,
    url: link,
    licence: text,
    baseline: text,
    range: text,
    series: v.array(
      v.pipe(
        v.strictObject({
          ...SERIES,
          low: v.optional(v.array(finite)),
          high: v.optional(v.array(finite)),
        }),
        v.check(
          (series) =>
            sameLength([
              series.years,
              series.values,
              series.low ?? series.values,
              series.high ?? series.values,
            ]),
          'every column should be as long as the years',
        ),
      ),
    ),
  }),
});
