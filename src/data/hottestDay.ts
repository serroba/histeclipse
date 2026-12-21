/** AR6 WGI Figure 11.11 panels a–c. Annual maximum of daily maximum temperature. */
import * as v from 'valibot';
import { HEADER } from './header';
import { RASTER } from './raster';

const count = v.pipe(v.number(), v.integer(), v.minValue(1));
const file = v.pipe(v.string(), v.regex(/^txx-(1\.5|2|4)(-agreement)?\.png$/));

export const HottestDaySchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.pipe(v.string(), v.url()),
  baseline: v.literal('1850–1900'),
  units: v.literal('°C'),
  columns: v.literal(144),
  rows: v.literal(72),
  /** Degrees of change per step, counting from byte one. */
  step: v.literal(0.04),
  levels: v.pipe(
    v.array(
      v.strictObject({
        level: v.picklist([1.5, 2, 4]),
        file,
        agreement: file,
        simulations: count,
        models: count,
      }),
    ),
    v.length(3),
  ),
  raster: RASTER,
});
