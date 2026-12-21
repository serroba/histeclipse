/** IPCC-WGI v4 region polygons in degrees. Some regions have parts on both sides of 180°. */
import * as v from 'valibot';
import { column } from '../util/column';
import { HEADER } from './header';

const coordinate = (limit: number) => v.pipe(v.number(), v.minValue(-limit), v.maxValue(limit));
const vertex = v.strictTuple([
  column('longitude', coordinate(180)),
  column('latitude', coordinate(90)),
]);
const area = v.strictObject({
  id: v.pipe(v.string(), v.regex(/^[A-Z]{2,4}$/)),
  name: v.pipe(v.string(), v.minLength(1)),
  rings: v.pipe(v.array(v.pipe(v.array(vertex), v.minLength(3))), v.minLength(1)),
});

export const ClimateRegionsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  regions: v.pipe(v.array(area), v.length(58)),
});

const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const value = v.pipe(v.number(), v.finite());
const spread = v.strictTuple([
  column('median', value),
  column('p10', value),
  column('p90', value),
  column('increasing', count),
  column('decreasing', count),
  column('models', v.pipe(v.number(), v.integer(), v.minValue(2))),
]);

export const RegionalSeriesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  region: area.entries.id,
  baseline: v.literal('1995–2014'),
  units: v.strictObject({ temperature: v.literal('°C'), precipitation: v.literal('mm') }),
  rows: v.pipe(
    v.array(
      v.strictObject({
        scenario: v.picklist(['SSP1-2.6', 'SSP2-4.5', 'SSP3-7.0', 'SSP5-8.5']),
        start: v.picklist([2021, 2041, 2081]),
        season: v.picklist(['Annual', 'Dec–Feb', 'Mar–May', 'Jun–Aug', 'Sep–Nov']),
        temperature: v.nullable(spread),
        precipitation: v.nullable(spread),
      }),
    ),
    v.length(60),
  ),
});
