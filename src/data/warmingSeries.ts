/** Figure SPM.8a. A year labels a 20-year mean, including near the ends of the series. */
import * as v from 'valibot';
import { column } from '../util/column';
import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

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
