/**
 * Contracts of five series (#1320): the Cenozoic's isotopes (CENOGRID), temperature by geological
 * stage (PhanDA), the Holocene's temperature stacks, the ice sheets' mass (IMBIE) and the sea's
 * level since 1900. The site reads the sea level (`seaLevelYears.ts`, and its map in `features/seaTrend`) and the ice sheets
 * (`iceRecords.ts`), PhanDA and CENOGRID (`deepTemperature.ts`), and serves the others, not read yet. `dataContracts.test.ts` holds the served files to these schemas and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { RASTER } from '../raster';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const id = v.pipe(v.string(), v.regex(/^[a-z0-9_-]+$/));
const cells = v.pipe(integer, v.minValue(2));

function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

const isotopeRow = v.tuple([
  column('ma', v.pipe(finite, v.minValue(0))),
  column('d18O', finite),
  column('d13C', finite),
]);

/** Benthic δ18O and δ13C over the Cenozoic, as positional rows named by `columns`. */
export const CenogridSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  paper: link,
  /** What a row's age is in. */
  age: text,
  units: v.strictObject({ d18O: text, d13C: text }),
  note: text,
  /** How `smooth` and `longTerm` were thinned from the source's curves. */
  thinning: text,
  /** The names of a row's values, in order. */
  columns: v.tuple([v.literal('ma'), v.literal('d18O'), v.literal('d13C')]),
  smooth: v.array(isotopeRow),
  longTerm: v.array(isotopeRow),
});

/** Global mean surface temperature for each geological stage, with the ensemble's spread. */
export const PhandaSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    repository: link,
    /** What a row's ages are in. */
    age: text,
    units: v.strictObject({ gmst: text }),
    note: text,
    /** The percentiles the last five values of a row are. */
    percentiles: v.tuple([
      v.literal(5),
      v.literal(16),
      v.literal(50),
      v.literal(84),
      v.literal(95),
    ]),
    /** The names of a row's values, in order: its middle age, its top and base, the percentiles. */
    columns: v.tuple([
      v.literal('ma'),
      v.literal('top'),
      v.literal('base'),
      v.literal('p5'),
      v.literal('p16'),
      v.literal('p50'),
      v.literal('p84'),
      v.literal('p95'),
    ]),
    /** For each row of `stages`: its period, epoch and stage. */
    names: v.array(v.tuple([column('period', text), column('epoch', text), column('stage', text)])),
    stages: v.array(
      v.tuple([
        column('ma', finite),
        column('top', finite),
        column('base', finite),
        column('p5', finite),
        column('p16', finite),
        column('p50', finite),
        column('p84', finite),
        column('p95', finite),
      ]),
    ),
  }),
  v.check((file) => file.names.length === file.stages.length, 'every stage should have its names'),
);

/** The Holocene's temperature, as several reconstructions stack it. */
export const HoloceneStacksSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  /** How a point's year is counted. */
  years: text,
  /** What a point's four values are, and their order. */
  point: text,
  units: v.literal('°C'),
  baseline: text,
  series: v.array(
    v.strictObject({
      id,
      name: text,
      /** The id of its source in the site's registry. */
      registry: text,
      scope: text,
      units: v.literal('°C'),
      baseline: text,
      /** What a point's low and high span. */
      spread: text,
      credit: text,
      licence: text,
      source: link,
      note: text,
      /** Year, median, low and high, oldest first. */
      points: v.array(
        v.tuple([
          column('year', integer),
          column('median', finite),
          column('low', finite),
          column('high', finite),
        ]),
      ),
    }),
  ),
});

const yearly = v.array(finite);

/** The ice sheets' mass, region by region: its rate of change and the sum since the record began. */
export const ImbieSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  units: v.strictObject({ rate: text, mass: text }),
  /** The gigatonnes of ice that raise the sea by a millimetre. */
  gtPerMm: v.pipe(finite, v.gtValue(0)),
  baseline: text,
  uncertainty: text,
  regions: v.array(
    v.pipe(
      v.strictObject({
        id,
        label: text,
        years: v.array(integer),
        /** The rate of change of the whole, of the surface's balance and of the ice's flow. */
        rate: yearly,
        rateError: yearly,
        surfaceRate: yearly,
        surfaceRateError: yearly,
        dynamicsRate: yearly,
        dynamicsRateError: yearly,
        /** The same three, summed from the record's first month. */
        mass: yearly,
        massError: yearly,
        surface: yearly,
        surfaceError: yearly,
        dynamics: yearly,
        dynamicsError: yearly,
      }),
      v.check(
        (region) => sameLength(Object.values(region).filter((value) => Array.isArray(value))),
        'every column should be as long as the years',
      ),
    ),
  ),
});

/** The sea's level since 1900, record by record, and the map of its trend. */
export const SeaLevelModernSchema = v.strictObject({
  schemaVersion: v.literal(1),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER,
  source: link,
  units: v.literal('mm'),
  baseline: text,
  series: v.array(
    v.pipe(
      v.strictObject({
        id,
        label: text,
        method: text,
        source: text,
        url: link,
        licence: text,
        /** Decimal years. */
        years: v.array(finite),
        level: v.array(finite),
        note: text,
        /** What `low` and `high` span, where the record gives a range. */
        range: v.optional(text),
        low: v.optional(v.array(finite)),
        high: v.optional(v.array(finite)),
      }),
      v.check(
        (series) =>
          sameLength([
            series.years,
            series.level,
            series.low ?? series.level,
            series.high ?? series.level,
          ]),
        'every column should be as long as the years',
      ),
    ),
  ),
  /** The map of the trend: the image's red channel is the trend as a byte from `lowest` to `highest`. */
  trends: v.strictObject({
    file: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.png$/)),
    period: text,
    units: text,
    source: link,
    licence: text,
    columns: cells,
    rows: cells,
    lowest: finite,
    highest: finite,
    mean: finite,
  }),
});
