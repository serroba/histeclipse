import * as v from 'valibot';
import { HEADER } from './header';

export const WatergapSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.48364/ISIMIP.230418.10'),
  model: v.literal('WaterGAP2-2e / GFDL-ESM4 / W5E5'),
  experiment: v.literal('histsoc / 2015soc-from-histsoc'),
  baseline: v.literal('1995–2014'),
  scenarios: v.strictTuple([v.literal('SSP1-2.6'), v.literal('SSP3-7.0'), v.literal('SSP5-8.5')]),
  starts: v.strictTuple([v.literal(2021), v.literal(2041), v.literal(2061), v.literal(2081)]),
  peakStarts: v.strictTuple([v.literal(2041), v.literal(2081)]),
  seasons: v.strictTuple([
    v.literal('Annual'),
    v.literal('Dec–Feb'),
    v.literal('Mar–May'),
    v.literal('Jun–Aug'),
    v.literal('Sep–Nov'),
  ]),
  metrics: v.strictTuple([
    v.literal('dis'),
    v.literal('qtot'),
    v.literal('soilmoist'),
    v.literal('qr'),
  ]),
  units: v.strictObject({
    dis: v.literal('m³/s'),
    qtot: v.literal('mm'),
    soilmoist: v.literal('mm'),
    qr: v.literal('mm'),
    peak: v.literal('m³/s'),
    count: v.literal('years'),
  }),
});
