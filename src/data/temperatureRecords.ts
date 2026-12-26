/**
 * Global surface temperature, record by record (#526), as `temperature-records/index.json` has
 * it: HadCRUT5, Berkeley Earth, NOAAGlobalTemp, GISTEMP, and the reanalyses ERA5 and JRA-3Q,
 * each on the 1850–1900 baseline (shifted as AR6 does where a record starts later), with its
 * 95% range where it gives one, and the spread between them year by year. None is picked: the
 * site shows where they agree and where they do not.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const year = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const value = v.nullable(v.number());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const RecordsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  units: v.literal('°C'),
  baseline: text,
  lastYear: year,
  credit: text,
  source: v.array(v.pipe(v.string(), v.url())),
  range: text,
  series: v.array(
    v.strictObject({
      id: text,
      name: text,
      kind: v.picklist(['station and ship record', 'reanalysis']),
      sourceId: text,
      credit: text,
      source: v.pipe(v.string(), v.url()),
      ownBaseline: text,
      baseline: text,
      shift: v.number(),
      note: text,
      points: v.array(
        v.tuple([
          column('year', year),
          column('value', v.number()),
          column('low', value),
          column('high', value),
        ]),
      ),
    }),
  ),
  /** Each year: the lowest and highest of the records, and how many have it. */
  spread: v.array(
    v.tuple([
      column('year', year),
      column('lowest', v.number()),
      column('highest', v.number()),
      column('records', v.pipe(v.number(), v.integer())),
    ]),
  ),
});

export type TemperatureRecords = v.InferOutput<typeof RecordsSchema>;
export type TemperatureRecord = TemperatureRecords['series'][number];

export async function loadTemperatureRecords(
  url: string,
  fetchJson: Fetch,
): Promise<TemperatureRecords> {
  return getJson(fetchJson, url, RecordsSchema);
}

/** What each record says of a year, in the file's order; a record without the year is left out. */
export function recordsIn(
  records: TemperatureRecords,
  at: number,
): {
  readonly record: TemperatureRecord;
  readonly anomaly: number;
  /** Its own 95% range that year, where it gives one. */
  readonly range: { readonly low: number; readonly high: number } | null;
}[] {
  return records.series.flatMap((record) => {
    const point = record.points.find(([each]) => each === at);
    if (point === undefined) return [];
    const [, anomaly, low, high] = point;
    return [{ record, anomaly, range: low === null || high === null ? null : { low, high } }];
  });
}

/**
 * Each year, how far the records' own 95% ranges reach together: the lowest low and the highest
 * high of those that give one (#537). A year no record gives a range for is left out.
 */
export function rangesOf(
  records: TemperatureRecords,
): readonly (readonly [year: number, low: number, high: number])[] {
  const reach = new Map<number, readonly [low: number, high: number]>();
  for (const { points } of records.series) {
    for (const [at, , low, high] of points) {
      if (low === null || high === null) continue;
      const [least, most] = reach.get(at) ?? [low, high];
      reach.set(at, [Math.min(least, low), Math.max(most, high)]);
    }
  }
  return [...reach].sort(([a], [b]) => a - b).map(([at, [low, high]]) => [at, low, high]);
}

const signed = (anomaly: number): string =>
  `${anomaly < 0 ? '−' : '+'}${Math.abs(anomaly).toFixed(2)}`;

/** The year in words: the records' values and how far apart they are. */
export function recordsText(records: TemperatureRecords, at: number): string {
  const said = recordsIn(records, at);
  const first = records.spread[0]?.[0] ?? records.lastYear;
  if (said.length === 0) {
    return `The records run from ${String(first)} to ${String(records.lastYear)}: none for ${String(at)}.`;
  }
  const values = said.map(({ anomaly }) => anomaly);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const each = said
    .map(({ record, anomaly, range }) => {
      const own = range === null ? '' : ` (${signed(range.low)} to ${signed(range.high)})`;
      return `${record.name} ${signed(anomaly)}${own}`;
    })
    .join('; ');
  const ranged = said.some(({ range }) => range !== null)
    ? ' In brackets, a record’s own 95% range, where it gives one.'
    : '';
  const apart = said.length === 1 ? '' : ` They are ${(high - low).toFixed(2)} °C apart.`;
  return `${String(at)}, °C above 1850–1900: ${each}.${apart}${ranged}`;
}

/**
 * The year in a few words, for the chart's panel: how far the records range, and how far their
 * own uncertainty reaches.
 */
export function recordsLine(records: TemperatureRecords, at: number): string {
  const values = recordsIn(records, at).map(({ anomaly }) => anomaly);
  if (values.length === 0) return `No record for ${String(at)}.`;
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = low === high ? signed(low) : `${signed(low)} to ${signed(high)}`;
  const reach = rangesOf(records).find(([year]) => year === at);
  const own =
    reach === undefined
      ? ''
      : ` Their own 95% ranges: ${signed(reach[1])} to ${signed(reach[2])} °C.`;
  return `${String(at)}: ${range} °C, ${String(values.length)} record${values.length === 1 ? '' : 's'}.${own}`;
}
