import * as v from 'valibot';
import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

/** Order is part of the tile format, including scenario order. */
export const FireWeatherSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.3929/ethz-b-000583391'),
  baseline: v.literal('1995–2014'),
  scenarios: v.strictTuple([
    v.literal(SCENARIOS[0]),
    v.literal(SCENARIOS[1]),
    v.literal(SCENARIOS[2]),
    v.literal(SCENARIOS[3]),
    v.literal(SCENARIOS[4]),
  ]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  metrics: v.strictTuple([v.literal('fwixd'), v.literal('fwils')]),
  statistics: v.strictTuple([v.literal('median'), v.literal('p10'), v.literal('p90')]),
  models: v.pipe(v.array(v.pipe(v.number(), v.integer(), v.minValue(2))), v.length(6)),
  units: v.literal('days'),
});
