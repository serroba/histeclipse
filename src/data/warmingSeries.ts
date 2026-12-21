/** Figure SPM.8a. A year labels a 20-year mean, including near the ends of the series. */
import * as v from 'valibot';
import { column } from '../util/column';
import { HEADER } from './header';
import { getJson, type Fetch } from '../util/fetchJson';
import { SCENARIOS, type ScenarioId } from './warmingTypes';

const degrees = v.pipe(v.number(), v.finite());
const point = v.strictTuple([
  column('year', v.pipe(v.number(), v.integer())),
  column('mean', degrees),
  column('p05', degrees),
  column('p95', degrees),
]);
const series = v.strictObject({
  name: v.picklist(SCENARIOS),
  points: v.pipe(v.array(point), v.length(85)),
});

export const WarmingSeriesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  baseline: v.literal('1850–1900'),
  units: v.literal('°C'),
  averagingYears: v.literal(20),
  scenarios: v.pipe(v.array(series), v.length(SCENARIOS.length)),
});

export type WarmingPoint = v.InferOutput<typeof point>;
export type WarmingSeries = ReadonlyMap<ScenarioId, readonly WarmingPoint[]>;

export async function loadWarmingSeries(base: string, fetchJson: Fetch): Promise<WarmingSeries> {
  const data = await getJson(fetchJson, base + 'data/warming-series.json', WarmingSeriesSchema);
  const paths = new Map<ScenarioId, WarmingPoint[]>();
  for (const { name, points } of data.scenarios) {
    if (
      paths.has(name) ||
      !points.every(
        ([year, mean, low, high], i) => year === 2015 + i && low <= mean && mean <= high,
      )
    )
      throw new Error('Invalid warming series for ' + name);
    paths.set(name, points);
  }
  return paths;
}
