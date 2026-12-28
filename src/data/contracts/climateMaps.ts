/**
 * Contracts of three sets of climate maps the site serves (#1320): warm
 * periods of the past, the world at each level of warming, and sea level's projections. These
 * schemas are their first statement of shape (`warmPast.ts` reads the first): `dataContracts.test.ts` holds the served files to
 * them and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { RASTER } from '../raster';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const cells = v.pipe(integer, v.minValue(2));
const id = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));
const image = v.pipe(v.string(), v.regex(/^[a-z0-9./-]+\.png$/));
const webp = v.pipe(v.string(), v.regex(/^[a-z0-9./-]+\.webp$/));
const scenario = v.pipe(v.string(), v.regex(/^SSP\d-\d\.\d$/));
/** A model run's years, as its files name them: `YYYYMM-YYYYMM`. */
const runYears = v.pipe(v.string(), v.regex(/^\d{6}-\d{6}$/));

/** Warm periods of the past, as climate models simulate them: one map a model, and the ensemble's. */
export const WarmPastSchema = v.strictObject({
  schemaVersion: v.literal(2),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  quantity: text,
  units: v.literal('°C'),
  baseline: text,
  seaLevelUnits: text,
  caption: text,
  columns: cells,
  rows: cells,
  /** The change in °C that bytes 0 and 255 of a map stand for. */
  coldest: finite,
  warmest: finite,
  periods: v.array(
    v.strictObject({
      id,
      name: text,
      yearsAgo: v.pipe(integer, v.minValue(1)),
      /** The CMIP6/PMIP4 experiment the maps are runs of. */
      experiment: text,
      maps: v.array(
        v.strictObject({
          id,
          label: text,
          file: webp,
          season: v.picklist(['annual', 'DJF', 'JJA']),
          /** The id, in the site's registry of sources, of where the map comes from. */
          source: text,
          /** How many models the map is the mean of. */
          models: v.pipe(integer, v.minValue(1)),
          /** The global mean change, °C. */
          mean: finite,
          /** The years of the run and of its control, where the map is one model's. */
          years: v.optional(runYears),
          controlYears: v.optional(runYears),
        }),
      ),
      /** How high the sea stood, as each source estimates it. */
      seaLevel: v.array(
        v.strictObject({
          source: text,
          low: v.optional(finite),
          high: v.optional(finite),
          best: v.optional(finite),
          note: text,
        }),
      ),
    }),
  ),
});

const years2 = v.nullable(v.tuple([column('first', integer), column('last', integer)]));

/** One variable's maps: a map and a robustness image for each level of warming. */
const VARIABLE = v.strictObject({
  units: text,
  /** The change that bytes 0 and 255 of a map stand for, in `units`. */
  low: finite,
  high: finite,
  levels: v.array(
    v.strictObject({
      /** The warming level, °C above the baseline. */
      level: v.pipe(finite, v.gtValue(0)),
      file: image,
      robustness: webp,
      mean: finite,
      models: v.pipe(integer, v.minValue(1)),
    }),
  ),
});

/** The world at each level of global warming: temperature, precipitation and when it is reached. */
export const WarmingLevelsSchema = v.strictObject({
  schemaVersion: v.literal(2),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  data: v.array(link),
  baseline: text,
  statistic: text,
  coverage: text,
  mean: text,
  columns: cells,
  rows: cells,
  /** The byte a robustness image gives each kind of cell. */
  robustness: v.strictObject({ robust: integer, notRobust: integer, conflicting: integer }),
  variables: v.strictObject({ temperature: VARIABLE, precipitation: VARIABLE }),
  /**
   * The 20 years in which each scenario's 20-year mean first passes each level: the central
   * estimate and the very likely range's two ends; null where it does not by 2100.
   */
  crossing: v.strictObject({
    note: text,
    levels: v.array(
      v.strictObject({
        level: v.pipe(finite, v.gtValue(0)),
        scenarios: v.array(
          v.strictObject({ scenario, central: years2, early: years2, late: years2 }),
        ),
      }),
    ),
  }),
});

const confidence = v.picklist(['low', 'medium']);

/** Sea level's projections: the global curve of each scenario, and maps of local change. */
export const SeaLevelProjectionsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  record: link,
  units: v.literal('m'),
  baseline: text,
  /** The quantiles each curve's rows of `values` are, in order. */
  quantiles: v.array(v.pipe(finite, v.minValue(0), v.maxValue(1))),
  curves: v.array(
    v.pipe(
      v.strictObject({
        id,
        scenario,
        confidence,
        years: v.array(integer),
        /** One row a quantile, each a value a year. */
        values: v.array(v.array(finite)),
      }),
      v.check(
        (curve) => curve.values.every((row) => row.length === curve.years.length),
        'every quantile should have a value for each year',
      ),
    ),
  ),
  columns: cells,
  rows: cells,
  /** The change in metres that bytes 0 and 255 of a map stand for. */
  lowest: finite,
  highest: finite,
  /** The quantiles a map's channels hold. */
  mapQuantiles: v.array(v.pipe(finite, v.minValue(0), v.maxValue(1))),
  maps: v.array(
    v.strictObject({ id, scenario, confidence, year: integer, file: image, mean: finite }),
  ),
});
