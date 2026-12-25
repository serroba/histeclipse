/**
 * Global sea level over the years (#528), in centimetres against its 1995–2014 mean: Kopp et
 * al.'s (2016) model of proxies and tide gauges since 1000 BCE, the tide gauges and the satellites
 * as IPCC AR6 assessed them, NOAA's satellites to the last full year, and AR6's projections. The
 * records are kept side by side, never joined into one.
 */

import type * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { SeaLevelProjectionsSchema } from './contracts/climateMaps';
import { SeaLevel2000ySchema } from './contracts/climateSeries';
import { SeaLevelModernSchema } from './contracts/deepSeries';
import { SCENARIOS, type ScenarioId } from './warmingTypes';

export type SeaRecordId = 'kopp2016' | 'ar6-tide-gauge' | 'ar6-altimeter' | 'noaa-lsa';

/** A year's level, cm against 1995–2014, and its one-sigma range where the record gives one. */
export interface SeaYear {
  readonly year: number;
  readonly level: number;
  readonly low: number | null;
  readonly high: number | null;
}

export interface SeaRecord {
  readonly id: SeaRecordId;
  /** Oldest first. */
  readonly years: readonly SeaYear[];
}

/** A path's year: its median and likely range (17th to 83rd percentile), cm. */
type SeaPathRow = readonly [year: number, median: number, low: number, high: number];
export type SeaPaths = ReadonlyMap<ScenarioId, readonly SeaPathRow[]>;

type Common = v.InferOutput<typeof SeaLevel2000ySchema>;
type Modern = v.InferOutput<typeof SeaLevelModernSchema>;
type Projections = v.InferOutput<typeof SeaLevelProjectionsSchema>;

const BASELINE = '1995–2014';
/** The middle of the years 1995 to 2014. */
const BASELINE_MIDDLE = 2004.5;
/** NOAA gives a level every ten days: fewer than this in a year is a year cut short. */
const FULL_YEAR = 30;

/** `values` at `at`, between its two nearest `years`. */
function between(years: readonly number[], values: readonly number[], at: number): number {
  const after = years.findIndex((year) => year >= at);
  const [to, value] = [years[after], values[after]];
  if (to === undefined || value === undefined) throw new Error(`No sea level for ${String(at)}`);
  const [from = to, before = value] = [years[after - 1], values[after - 1]];
  return to === from ? value : before + ((value - before) * (at - from)) / (to - from);
}

/** Kopp et al.'s curve moved from the model's own zero to its level in the baseline's middle. */
function commonEra({ years, level, low, high }: Common): SeaRecord {
  const zero = between(years, level, BASELINE_MIDDLE);
  const cm = (mm: number | undefined): number => ((mm ?? 0) - zero) / 10;
  return {
    id: 'kopp2016',
    years: years.map((year, index) => ({
      year,
      level: cm(level[index]),
      low: cm(low[index]),
      high: cm(high[index]),
    })),
  };
}

/** A modern record by calendar year: its yearly value, or the mean of a full year's values. */
function byYear(id: SeaRecordId, series: Modern['series'][number]): SeaRecord {
  const rows = new Map<number, number[]>();
  for (const [index, at] of series.years.entries()) {
    const year = Math.floor(at);
    rows.set(year, [...(rows.get(year) ?? []), index]);
  }
  const mean = (values: readonly number[] | undefined, at: readonly number[]): number | null =>
    values === undefined
      ? null
      : at.reduce((sum, index) => sum + (values[index] ?? 0), 0) / at.length / 10;
  const least = series.years.length > rows.size ? FULL_YEAR : 1;
  return {
    id,
    years: [...rows].flatMap(([year, at]) => {
      const level = mean(series.level, at);
      if (at.length < least || level === null) return [];
      return [{ year, level, low: mean(series.low, at), high: mean(series.high, at) }];
    }),
  };
}

/** The records, oldest first. */
export function seaRecords(common: Common, modern: Modern): readonly SeaRecord[] {
  if (modern.baseline !== BASELINE) throw new Error('Unexpected sea-level baseline');
  const ids = ['ar6-tide-gauge', 'ar6-altimeter', 'noaa-lsa'] as const;
  return [
    commonEra(common),
    ...ids.map((id) => {
      const series = modern.series.find((each) => each.id === id);
      if (series === undefined) throw new Error(`No sea-level record ${id}`);
      return byYear(id, series);
    }),
  ];
}

/**
 * Each path's sea level by year, AR6's medium-confidence projections: given every ten years, and
 * a straight line drawn between.
 */
export function seaPaths(index: Projections): SeaPaths {
  if (index.baseline !== BASELINE) throw new Error('Unexpected sea-level baseline');
  const quantile = (share: number): number => {
    const at = index.quantiles.indexOf(share);
    if (at < 0) throw new Error(`No sea-level quantile ${String(share)}`);
    return at;
  };
  const [median, low, high] = [quantile(0.5), quantile(0.17), quantile(0.83)];
  return new Map(
    SCENARIOS.map((id) => {
      const curve = index.curves.find(
        ({ scenario, confidence }) => scenario === id && confidence === 'medium',
      );
      const [first, last] = [curve?.years[0], curve?.years.at(-1)];
      if (curve === undefined || first === undefined || last === undefined) {
        throw new Error(`No sea-level path for ${id}`);
      }
      const cm = (row: number, year: number): number =>
        between(curve.years, curve.values[row] ?? [], year) * 100;
      const rows = Array.from({ length: last - first + 1 }, (_, step): SeaPathRow => {
        const year = first + step;
        return [year, cm(median, year), cm(low, year), cm(high, year)];
      });
      return [id, rows] as const;
    }),
  );
}

export async function loadSeaRecords(
  base: string,
  fetchJson: Fetch,
): Promise<readonly SeaRecord[]> {
  const [common, modern] = await Promise.all([
    getJson(fetchJson, `${base}data/sealevel-2000y/index.json`, SeaLevel2000ySchema),
    getJson(fetchJson, `${base}data/sealevel-modern/index.json`, SeaLevelModernSchema),
  ]);
  return seaRecords(common, modern);
}

export async function loadSeaPaths(base: string, fetchJson: Fetch): Promise<SeaPaths> {
  return seaPaths(
    await getJson(
      fetchJson,
      `${base}data/sealevel-projections/index.json`,
      SeaLevelProjectionsSchema,
    ),
  );
}
