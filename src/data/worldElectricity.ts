/** Independent production records, with no values between them. */
import * as v from 'valibot';
import { HEADER } from './header';

function period(first: number, last: number) {
  return v.strictObject({
    first: v.literal(first),
    last: v.literal(last),
    output: v.pipe(
      v.array(v.pipe(v.number(), v.finite(), v.gtValue(0))),
      v.length(last - first + 1),
    ),
  });
}
export const WorldElectricitySchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('TWh'),
  reconstructed: period(1900, 1959),
  gross: period(1985, 2025),
});
export type WorldElectricity = v.InferOutput<typeof WorldElectricitySchema>;
