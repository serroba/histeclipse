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
