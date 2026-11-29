/**
 * Carbon dioxide and methane over the last 800,000 years (`public/data/atmosphere.json`), from
 * Antarctic ice cores via NOAA's World Data Center for Paleoclimatology, by the pipeline's
 * `atmosphere` command: each measurement's gas age (thousands of years before 1950), value and
 * 1σ, with each gas's pre-industrial level (1750, IPCC AR6) to compare against; and carbon dioxide
 * measured in the air since 1959, Mauna Loa's annual means (NOAA GML and Scripps, #1445).
 */

import * as v from 'valibot';

import { elementAt } from '../util/arrays';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const GasSchema = v.strictObject({
  id: v.picklist(['co2', 'ch4']),
  name: v.pipe(v.string(), v.minLength(1)),
  unit: v.picklist(['ppm', 'ppb']),
  credit: v.pipe(v.string(), v.minLength(1)),
  doi: v.pipe(v.string(), v.regex(/^10\.\d{4,9}\/\S+$/)),
  preindustrial: v.pipe(v.number(), v.gtValue(0)),
  /** Each: thousands of years ago, value, 1σ; youngest first. */
  points: v.pipe(
    v.array(
      v.tuple([
        column('ka', v.number()),
        column('value', v.pipe(v.number(), v.gtValue(0))),
        column('sigma', v.pipe(v.number(), v.minValue(0))),
      ]),
    ),
    v.minLength(2),
    v.check(
      (points) =>
        points.every((point, index) => index === 0 || point[0] >= (points[index - 1]?.[0] ?? 0)),
      'points run from the present back in time',
    ),
  ),
});

/** Carbon dioxide measured in the air, year by year: Mauna Loa's annual means (#1445). */
const MeasuredSchema = v.strictObject({
  credit: v.pipe(v.string(), v.minLength(1)),
  url: v.pipe(v.string(), v.url()),
  /** Each: the year, its mean in ppm and that mean's uncertainty; oldest first. */
  points: v.pipe(
    v.array(
      v.tuple([
        column('year', v.pipe(v.number(), v.integer())),
        column('value', v.pipe(v.number(), v.gtValue(0))),
        column('sigma', v.pipe(v.number(), v.minValue(0))),
      ]),
    ),
    v.minLength(2),
    v.check(
      (points) =>
        points.every((point, index) => index === 0 || point[0] > elementAt(points, index - 1)[0]),
      'years run forward, one row each',
    ),
  ),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const AtmosphereSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  source: v.pipe(v.string(), v.url()),
  gases: v.array(GasSchema),
  co2Measured: MeasuredSchema,
});

export type Atmosphere = v.InferOutput<typeof AtmosphereSchema>;
export type Gas = v.InferOutput<typeof GasSchema>;

export async function loadAtmosphere(url: string, fetchJson: Fetch): Promise<Atmosphere> {
  return getJson(fetchJson, url, AtmosphereSchema);
}

/** The oldest moment a gas's record reaches, thousands of years ago. */
export function oldestKa(gas: Gas): number {
  return elementAt(gas.points, gas.points.length - 1)[0];
}

/**
 * A gas `ka` thousand years ago, between the measurements either side, with the larger of
 * their 1σ; null beyond its record.
 */
export function gasAt(
  gas: Gas,
  ka: number,
): { readonly value: number; readonly sigma: number } | null {
  const { points } = gas;
  const after = points.findIndex((point) => point[0] >= ka);
  if (after <= 0)
    return after === 0 ? { value: elementAt(points, 0)[1], sigma: elementAt(points, 0)[2] } : null;
  const [olderKa, olderValue, olderSigma] = elementAt(points, after);
  const [youngerKa, youngerValue, youngerSigma] = elementAt(points, after - 1);
  const share = (ka - youngerKa) / (olderKa - youngerKa);
  return {
    value: youngerValue + share * (olderValue - youngerValue),
    sigma: Math.max(youngerSigma, olderSigma),
  };
}

/** What the bar says of a gas at a moment: its level and how it compares with 1750. */
export function gasText(gas: Gas, ka: number): string {
  const at = gasAt(gas, ka);
  const name = `${gas.name} (${gas.unit === 'ppm' ? 'CO₂' : 'CH₄'})`;
  if (at === null) {
    return `${name}: the ice cores reach ${Math.round(oldestKa(gas) * 1000).toLocaleString('en')} years back, not this far.`;
  }
  const share = Math.round((at.value / gas.preindustrial) * 100);
  return `${name}: ${String(Math.round(at.value))} ${gas.unit} (±${String(Math.max(1, Math.round(at.sigma)))}), ${String(share)}% of the 1750 level (${String(gas.preindustrial)} ${gas.unit}).`;
}

/** Carbon dioxide in a year: from the ice, or measured in the air (#1445). */
export interface Co2Year {
  readonly value: number;
  readonly sigma: number;
  /** The year it is for: a measured year past the record's last reads that last year's. */
  readonly year: number;
  readonly measured: boolean;
}

/** The years the measurements cover, first and last. */
function measuredYears(atmosphere: Atmosphere): readonly [number, number] {
  const { points } = atmosphere.co2Measured;
  return [elementAt(points, 0)[0], elementAt(points, points.length - 1)[0]];
}

/**
 * Carbon dioxide in an astronomical `year`: Mauna Loa's mean from 1959, its last for the years
 * after; before, the ice cores between their measurements. Null without the gas, or beyond the
 * cores.
 */
export function co2InYear(atmosphere: Atmosphere, year: number): Co2Year | null {
  const [first, last] = measuredYears(atmosphere);
  if (year >= first) {
    const row = atmosphere.co2Measured.points.find(([each]) => each === Math.min(year, last));
    if (row !== undefined) return { year: row[0], value: row[1], sigma: row[2], measured: true };
  }
  const gas = atmosphere.gases.find(({ id }) => id === 'co2');
  const at = gas === undefined ? null : gasAt(gas, (1950 - year) / 1000);
  return at === null ? null : { ...at, year, measured: false };
}

/** What the years' strip says of carbon dioxide in `year`, against 1750, short enough for a phone. */
export function co2Text(atmosphere: Atmosphere, year: number): string {
  const gas = atmosphere.gases.find(({ id }) => id === 'co2');
  const at = co2InYear(atmosphere, year);
  if (gas === undefined || at === null) return 'CO₂: not recorded this far back.';
  const share = Math.round((at.value / gas.preindustrial) * 100);
  const where = at.measured
    ? `Mauna Loa’s ${String(at.year)} mean, ±${at.sigma.toFixed(1)}`
    : `in the Antarctic ice, ±${String(Math.max(1, Math.round(at.sigma)))}`;
  return `CO₂: ${String(Math.round(at.value))} ppm, ${where} · ${String(share)}% of 1750 (${String(gas.preindustrial)} ppm)`;
}

/**
 * The line for years `first` to `last`: the ice cores' points before the measurements begin, then
 * the measured years; each [year, ppm], oldest first.
 */
export function co2Series(
  atmosphere: Atmosphere,
  first: number,
  last: number,
): readonly (readonly [year: number, ppm: number])[] {
  const [measuredFrom] = measuredYears(atmosphere);
  const gas = atmosphere.gases.find(({ id }) => id === 'co2');
  const ice = (gas?.points ?? [])
    .map(([ka, value]) => [Math.round(1950 - ka * 1000), value] as const)
    .filter(([year]) => year >= first && year <= last && year < measuredFrom)
    .reverse();
  const measured = atmosphere.co2Measured.points
    .filter(([year]) => year >= first && year <= last)
    .map(([year, value]) => [year, value] as const);
  return [...ice, ...measured];
}
