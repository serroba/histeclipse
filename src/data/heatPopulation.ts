import * as v from 'valibot';
import { HEADER } from './header';

export const HeatPopulationSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: v.literal('https://doi.org/10.48364/ISIMIP.261553'),
  scenarios: v.strictTuple([v.literal('SSP1-2.6'), v.literal('SSP3-7.0'), v.literal('SSP5-8.5')]),
  starts: v.strictTuple([v.literal(2020), v.literal(2040), v.literal(2060), v.literal(2080)]),
  reference: v.literal(2020),
  units: v.literal('residents'),
});
