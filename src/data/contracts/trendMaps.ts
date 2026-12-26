/**
 * Contracts of four sets of trend maps the site serves (#1320): drought, climate extremes and
 * precipitation, which Rain, drought and heat draws (#530), and the ocean's oxygen, which Ocean
 * oxygen draws (#531). Each index gives the grid, how an image's channels
 * hold a trend and its significance (`encoding`), the maps with their bounds, and the curves or
 * inventories beside them. These schemas are their first statement of shape:
 * `dataContracts.test.ts` holds the served files to them and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { RASTER } from '../raster';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const share = v.pipe(finite, v.minValue(0), v.maxValue(1));
const cells = v.pipe(integer, v.minValue(2));
const id = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));

/** What every trend map says of itself. */
const MAP = {
  id,
  /** The image, beside the index. */
  file: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.png$/)),
  /** The first and last year the trend is fitted over. */
  period: v.tuple([column('first', integer), column('last', integer)]),
  /** The trend the image's red channel reaches at 0 and at 255: minus and plus this. */
  bound: v.pipe(finite, v.gtValue(0)),
  /** The mean trend over the cells with data. */
  mean: finite,
  /** The share of those cells whose trend is significant. */
  significantShare: share,
} as const;

/** What every index of trend maps says of its grid and its images. */
const GRID = {
  /** The p-value below which a cell's trend counts as significant. */
  significance: share,
  /** What each channel of an image holds. */
  encoding: text,
  columns: cells,
  rows: cells,
} as const;

function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

/** Drought: the trend of the SPEI, and the share of land that was dry each year. */
export const DroughtSchema = v.strictObject({
  schemaVersion: v.literal(1),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  /** The index mapped, in words. */
  index: text,
  /** The index value at or below which a cell counts as dry. */
  dry: finite,
  coverage: text,
  ...GRID,
  maps: v.array(v.strictObject({ ...MAP, units: text })),
  curves: v.array(
    v.pipe(
      v.strictObject({
        id,
        years: v.array(integer),
        values: v.array(finite),
        /** The share of the land that was dry in each year. */
        dryShare: v.array(share),
      }),
      v.check(
        (curve) => sameLength([curve.years, curve.values, curve.dryShare]),
        'every column should be as long as the years',
      ),
    ),
  ),
});

/** Climate extremes: the trend of each index, and its mean over land year by year. */
export const ExtremesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  version: text,
  baseline: text,
  coverage: text,
  ...GRID,
  maps: v.array(v.strictObject({ ...MAP, index: text, meaning: text, units: text })),
  curves: v.array(
    v.pipe(
      v.strictObject({
        id,
        index: text,
        units: text,
        years: v.array(integer),
        values: v.array(finite),
      }),
      v.check((curve) => sameLength([curve.years, curve.values]), 'every year should have a value'),
    ),
  ),
});

/** The ocean's oxygen: its inventory by depth range year by year, and the trend's map. */
export const OceanOxygenSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    /** How its images hold their numbers (#1319). */
    raster: RASTER,
    ...HEADER,
    source: link,
    version: text,
    units: v.strictObject({ inventory: text, concentration: text, trend: text }),
    domain: text,
    uncertaintyNote: text,
    caveat: text,
    years: v.array(integer),
    /** The oxygen held between two depths (m), a value a year. */
    inventory: v.array(
      v.strictObject({
        id: v.pipe(v.string(), v.regex(/^\d+-\d+$/)),
        top: v.pipe(finite, v.minValue(0)),
        bottom: v.pipe(finite, v.gtValue(0)),
        values: v.array(finite),
        uncertainty: v.array(v.pipe(finite, v.minValue(0))),
        trendPerDecade: finite,
        trendPercentPerDecade: finite,
        significant: v.boolean(),
      }),
    ),
    /** The mean concentration, a value a year. */
    concentration: v.strictObject({
      values: v.array(finite),
      uncertainty: v.array(v.pipe(finite, v.minValue(0))),
      trendPerDecade: finite,
      significant: v.boolean(),
    }),
    ...GRID,
    maps: v.array(v.strictObject({ ...MAP, units: text })),
  }),
  v.check(
    (file) =>
      sameLength([
        file.years,
        file.concentration.values,
        file.concentration.uncertainty,
        ...file.inventory.flatMap((range) => [range.values, range.uncertainty]),
      ]),
    'every series should have a value for each year',
  ),
);

const provider = v.picklist(['GPCC', 'GPCP']);
const terms = v.strictObject({ credit: text, source: link, licence: text });

/**
 * Precipitation: the trend of the yearly total in two records, and its mean year by year.
 * Version 2: the two records' own credits moved from `sources` to `providers`, and `sources`
 * became the header's list of ids in the site's registry.
 */
export const PrecipitationSchema = v.strictObject({
  schemaVersion: v.literal(2),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  /** Each record's own credit, link and licence, by the name its maps and curves give. */
  providers: v.strictObject({ GPCC: terms, GPCP: terms }),
  units: v.strictObject({ trend: text, curve: text }),
  baseline: text,
  ...GRID,
  maps: v.array(v.strictObject({ ...MAP, source: provider, coverage: text })),
  curves: v.array(
    v.pipe(
      v.strictObject({
        id,
        source: provider,
        years: v.array(integer),
        values: v.array(finite),
        /** The share of the land's cells with a gauge in each year, where the record has gauges. */
        gauged: v.optional(v.array(share)),
      }),
      v.check(
        (curve) => sameLength([curve.years, curve.values, curve.gauged ?? curve.values]),
        'every column should be as long as the years',
      ),
    ),
  ),
});
