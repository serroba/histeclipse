import * as v from 'valibot';
import { HEADER } from './header';
import { SCENARIOS } from './warmingTypes';

/** Order is part of the tile format, including scenario order. */
export const HeatExposureSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.57966/b54h-7s87'),
  baseline: v.literal('1995–2014'),
  scenarios: v.strictTuple([
    v.literal(SCENARIOS[0]),
    v.literal(SCENARIOS[1]),
    v.literal(SCENARIOS[2]),
    v.literal(SCENARIOS[3]),
    v.literal(SCENARIOS[4]),
  ]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  metrics: v.strictTuple([
    v.literal('hd35'),
    v.literal('hd40'),
    v.literal('tr'),
    v.literal('hi35'),
    v.literal('hwnum'),
    v.literal('hwlenavg'),
  ]),
  statistics: v.strictTuple([v.literal('median'), v.literal('p10'), v.literal('p90')]),
  units: v.strictTuple([
    v.literal('days'),
    v.literal('days'),
    v.literal('nights'),
    v.literal('days'),
    v.literal('events'),
    v.literal('days'),
  ]),
});
