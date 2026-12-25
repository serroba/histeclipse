/**
 * Fossil carbon taken from the ground and burned (#2072, #2076): the world's CO₂ from each fuel
 * and each country's, year by year from 1750 (the Global Carbon Project's fossil CO₂ dataset),
 * each country at its label point (Natural Earth), and the mines Jasansky et al. (2023) give
 * production for. The file's shape, and what the lights and the halo draw from it.
 *
 * Pure.
 */

import * as v from 'valibot';

import { HEADER } from '../../data/header';
import { column } from '../../util/column';

/** The fuels a country's emissions are split into; `rest` is cement, flaring and the others. */
export const FUELS = ['coal', 'oil', 'gas', 'rest'] as const;
export type Fuel = (typeof FUELS)[number];

/** A colour, red, green and blue from 0 to 1. */
export type Tint = readonly [number, number, number];

/** Each fuel's colour, red, green and blue from 0 to 1: the lights' tint and the halo's band. */
export const FUEL_TINT: Readonly<Record<Fuel, Tint>> = {
  coal: [1, 0.42, 0.18],
  oil: [1, 0.76, 0.3],
  gas: [0.45, 0.72, 1],
  rest: [0.88, 0.88, 0.85],
};

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
/** Mt CO₂ in a year, one value a year. */
const series = v.array(v.pipe(v.number(), v.minValue(0)));
const at = v.tuple([
  column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
]);

const CountrySchema = v.strictObject({
  /** ISO 3166-1 alpha-3. */
  iso: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)),
  name: text,
  /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
  at,
  /** The first year it emitted; its lists start there. */
  from: integer,
  coal: series,
  oil: series,
  gas: series,
  /** Cement, flaring and the others. */
  rest: series,
});

const MineSchema = v.strictObject({
  name: text,
  at,
  /** Its main commodity, as the source names it. */
  what: text,
  /** The country it is in, as the source names it; null where it gives none. */
  country: v.nullable(text),
  /** The most ore (or coal) it reported in a year, tonnes. */
  tonnes: v.pipe(v.number(), v.gtValue(0)),
  /** The first year it reported. */
  from: integer,
});

export const ExtractionSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('Mt CO2/yr'),
  /** The first and last years of the world's lists. */
  first: integer,
  last: integer,
  /** The world's CO₂ from each fuel, from `first` to `last`. */
  world: v.strictObject({
    coal: series,
    oil: series,
    gas: series,
    cement: series,
    flaring: series,
    other: series,
  }),
  /** Countries, the most emitted over all the years first. */
  countries: v.array(CountrySchema),
  /** Mines, the most produced first. */
  mines: v.array(MineSchema),
});

export type Extraction = v.InferOutput<typeof ExtractionSchema>;
export type ExtractionCountry = v.InferOutput<typeof CountrySchema>;

/** A year held to a record's years. */
export function heldYear(
  record: { readonly first: number; readonly last: number },
  year: number,
): number {
  return Math.min(record.last, Math.max(record.first, Math.round(year)));
}

/** The world's CO₂ from each fuel, as the lights and the halo split it: `rest` summed. */
export function worldByFuel(extraction: Extraction): Readonly<Record<Fuel, readonly number[]>> {
  const { coal, oil, gas, cement, flaring, other } = extraction.world;
  return {
    coal,
    oil,
    gas,
    rest: cement.map((value, i) => value + valueAt(flaring, i) + valueAt(other, i)),
  };
}

/** A yearly list's value at index `i`; a list that ends sooner holds nothing there. */
export function valueAt(list: readonly number[], i: number): number {
  return list[i] ?? 0;
}

/** The world's CO₂ from every fuel, each year. */
export function worldTotals(extraction: Extraction): readonly number[] {
  const byFuel = worldByFuel(extraction);
  return byFuel.coal.map((_, i) => FUELS.reduce((sum, fuel) => sum + valueAt(byFuel[fuel], i), 0));
}

/** How much of everything emitted to the last year had been emitted by `year`, 0 to 1. */
export function shareBy(extraction: Extraction, year: number): number {
  const totals = worldTotals(extraction);
  const upTo = heldYear(extraction, year) - extraction.first;
  let all = 0;
  let before = 0;
  totals.forEach((value, i) => {
    all += value;
    if (i <= upTo) before += value;
  });
  return all === 0 ? 0 : before / all;
}

/** The first year by which half of everything to the last year had been emitted. */
export function halfwayYear(extraction: Extraction): number {
  const totals = worldTotals(extraction);
  const all = totals.reduce((sum, value) => sum + value, 0);
  let running = 0;
  const half = totals.findIndex((value) => {
    running += value;
    return running >= all / 2;
  });
  return half < 0 ? extraction.last : extraction.first + half;
}

/** A country's CO₂ from one fuel in `year` (0 before its record starts). */
function valueIn(country: ExtractionCountry, fuel: Fuel, year: number): number {
  return valueAt(country[fuel], year - country.from);
}

/** A country's CO₂ from every fuel in `year`. */
export function countryYear(country: ExtractionCountry, year: number): number {
  return FUELS.reduce((sum, fuel) => sum + valueIn(country, fuel, year), 0);
}

/** The fuel a country burned most of in `year`; coal when it burned none. */
export function mainFuel(country: ExtractionCountry, year: number): Fuel {
  let best: Fuel = 'coal';
  for (const fuel of FUELS)
    if (valueIn(country, fuel, year) > valueIn(country, best, year)) best = fuel;
  return best;
}

/** The most any country emitted in a year: the scale the lights share. */
export function brightestYear(extraction: Extraction): number {
  let most = 0;
  for (const country of extraction.countries) {
    for (let year = country.from; year <= extraction.last; year += 1)
      most = Math.max(most, countryYear(country, year));
  }
  return most;
}

/** Mt CO₂ in Gt, to one decimal place. */
function gt(mt: number): string {
  return (mt / 1000).toFixed(1);
}

/** The world's CO₂ in a year, for the list of curves. */
export function co2Short(extraction: Extraction, year: number): string {
  const held = heldYear(extraction, year);
  return `${gt(valueAt(worldTotals(extraction), held - extraction.first))} Gt a year`;
}

/** What the halo says at the year shown: that year's CO₂, and the share emitted by then. */
export function nowWords(extraction: Extraction, year: number): string {
  const held = heldYear(extraction, year);
  const thatYear = valueAt(worldTotals(extraction), held - extraction.first);
  const percent = Math.round(shareBy(extraction, held) * 100);
  return `${String(held)}: ${gt(thatYear)} Gt of CO₂ a year\n${String(percent)}% of all emitted to ${String(extraction.last)}`;
}

/** The feature's words for a year, for those who do not see the globe. */
export function saidWords(extraction: Extraction, year: number): string {
  const held = heldYear(extraction, year);
  const percent = Math.round(shareBy(extraction, held) * 100);
  const half = halfwayYear(extraction);
  return `By ${String(held)}, ${String(percent)}% of all the fossil CO₂ emitted to ${String(extraction.last)} had been emitted; half of it since ${String(half)}.`;
}
