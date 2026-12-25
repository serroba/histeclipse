import * as v from 'valibot';
import { HEADER } from './header';

export const CropYieldsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.48364/ISIMIP.723340'),
  experiment: v.literal('pDSSAT GFDL-ESM4 W5E5 2015soc default'),
  crops: v.strictTuple([
    v.literal('mai'),
    v.literal('ri1'),
    v.literal('soy'),
    v.literal('swh'),
    v.literal('wwh'),
  ]),
  water: v.strictTuple([v.literal('noirr'), v.literal('firr')]),
  scenarios: v.strictTuple([v.literal('SSP1-2.6'), v.literal('SSP5-8.5')]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  baseline: v.literal('1995–2014'),
  units: v.literal('t dry matter/ha'),
});
