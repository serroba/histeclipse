import * as v from 'valibot';
import { column } from '../util/column';
import { HEADER } from './header';

const value = v.pipe(v.number(), v.finite(), v.minValue(0));
const spread = v.nullable(
  v.strictTuple([column('median', value), column('p10', value), column('p90', value)]),
);
const row = v.strictTuple([
  column('eventsPerDecade', spread),
  column('monthsPerEvent', spread),
  column('mmPerEvent', spread),
]);

export const RainDeficitsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  baseline: v.literal('1995–2014'),
  scenarios: v.strictTuple([
    v.literal('SSP1-2.6'),
    v.literal('SSP2-4.5'),
    v.literal('SSP3-7.0'),
    v.literal('SSP5-8.5'),
  ]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  regions: v.record(v.string(), v.pipe(v.array(row), v.length(17))),
});
