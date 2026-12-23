import * as v from 'valibot';
import { HEADER } from './header';

export const FishCatchSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://www.isimip.org/impactmodels/details/10/'),
  drivers: v.strictTuple([v.literal('GFDL-ESM4'), v.literal('IPSL-CM6A-LR')]),
  scenarios: v.strictTuple([v.literal('SSP1-2.6'), v.literal('SSP5-8.5')]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  baseline: v.literal('1995–2014'),
  fishing: v.literal('histsoc then 2015soc-from-histsoc'),
  units: v.literal('g m-2 as reported'),
});
