/** The single 1800 benchmark and the later energy supply series have different coverage. */
import * as v from 'valibot';
import { WORLD_YEARS } from './worldYears';
import { HEADER } from './header';

const numberOfYears = WORLD_YEARS.last - WORLD_YEARS.first + 1;
const amount = v.pipe(v.number(), v.finite(), v.minValue(0));
const series = v.pipe(v.array(amount), v.length(numberOfYears));
export const WorldEnergySchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('TWh'),
  first: v.literal(WORLD_YEARS.first),
  last: v.literal(WORLD_YEARS.last),
  /** A separate rounded estimate in EJ including traditional biomass. */
  benchmark: v.strictObject({ year: v.literal(1800), approximateEJ: v.literal(20) }),
  /** Published total energy supply, excluding traditional biomass. */
  supply: v.pipe(v.array(v.pipe(amount, v.gtValue(0))), v.length(numberOfYears)),
  /** Reported categories can sum to a slightly different number. */
  fuels: v.strictObject({
    Coal: series,
    Oil: series,
    Gas: series,
    Nuclear: series,
    Hydropower: series,
    Wind: series,
    Solar: series,
    Biofuels: series,
    'Other renewables': series,
  }),
});
export type WorldEnergy = v.InferOutput<typeof WorldEnergySchema>;

export const WorldPopulationSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('people'),
  first: v.literal(WORLD_YEARS.first),
  last: v.literal(WORLD_YEARS.last),
  worldPopulation: v.pipe(
    v.array(v.pipe(v.number(), v.safeInteger(), v.gtValue(0))),
    v.length(numberOfYears),
  ),
});
