import { column } from '../util/column';
import * as v from 'valibot';
import { HEADER } from './header';

const factor = v.pipe(v.number(), v.minValue(0), v.maxValue(18262.5));
const projection = v.strictTuple([
  column('medianChangeMm', v.pipe(v.number(), v.integer())),
  column('p17', factor),
  column('median', factor),
  column('p83', factor),
]);
const gauge = v.strictTuple([
  column('name', v.pipe(v.string(), v.minLength(1))),
  column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
  column('snapshots', v.pipe(v.array(projection), v.length(6))),
]);
export const CoastGaugesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.5285/6b33327d0d0d4bcca872b431279086db'),
  baseline: v.literal('1995–2014'),
  scenarios: v.strictTuple([v.literal('SSP1-2.6'), v.literal('SSP2-4.5'), v.literal('SSP5-8.5')]),
  years: v.strictTuple([v.literal(2050), v.literal(2100)]),
  gauges: v.pipe(v.array(gauge), v.length(635)),
});
