/** Final energy use and the population it can be matched to, by reporting area (#2567). */

import * as v from 'valibot';

import { isLeapYear } from '../time/julianDay';
import { astronomicalYear } from '../time/year';
import { elementAt } from '../util/arrays';
import { HEADER } from './header';

const FIRST = 1990;
const year = v.pipe(v.number(), v.integer(), v.minValue(FIRST));
const text = v.pipe(v.string(), v.minLength(1));
const amount = v.pipe(v.number(), v.finite(), v.minValue(0));
const positive = v.pipe(v.number(), v.integer(), v.minValue(1));

const Country = v.strictObject({
  /** The reporting area's name. */
  name: text,
  /** The UN balance's three-digit area code, including leading zeros. */
  area: v.pipe(v.string(), v.regex(/^\d{3}$/)),
  /** Final energy use in terajoules for each year from first to last. */
  tj: v.array(v.nullable(amount)),
  /** Matching population in people for each year from first to last. */
  population: v.array(v.nullable(positive)),
  /** Years the UN flags as estimates. */
  estimates: v.array(year),
  /** Source footnotes and changes in geographic coverage, by year. */
  notes: v.record(v.pipe(v.string(), v.regex(/^\d{4}$/)), text),
  /** Why this reporting area has no per-person figures. */
  reason: v.optional(text),
});

const FileSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({
    tj: v.literal('TJ'),
    population: v.literal('people'),
    count: v.literal('reporting areas'),
  }),
  /** First year in the annual lists. */
  first: v.literal(FIRST),
  /** Last year in the annual lists. */
  last: year,
  /** By three-letter country code. A null in either list means unavailable. */
  countries: v.record(v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)), Country),
  /** WDI midyear world population for coverage only. */
  worldPopulation: v.array(positive),
  /** Sums over areas with both numbers in a given year. Coverage changes over time. */
  covered: v.strictObject({
    tj: v.array(amount),
    population: v.array(positive),
    /** Number of reporting areas contributing to both sums each year. */
    count: v.array(positive),
  }),
});

export type EnergyFile = v.InferOutput<typeof FileSchema>;

function aligned({ countries, first, last, covered, worldPopulation }: EnergyFile): boolean {
  const years = last - first + 1;
  return (
    worldPopulation.length === years &&
    Object.values(covered).every((list) => list.length === years) &&
    Object.values(countries).every(
      ({ tj, population, estimates, notes, reason }) =>
        tj.length === years &&
        population.length === years &&
        (reason === undefined || population.every((n) => n === null)) &&
        new Set(estimates).size === estimates.length &&
        [...estimates, ...Object.keys(notes).map(Number)].every(
          (date) => typeof tj[date - first] === 'number',
        ),
    )
  );
}

/** Allow half the last decimal place in the pipeline's three-decimal TJ sums. */
function sumsMatch({ countries, covered, worldPopulation }: EnergyFile): boolean {
  const rows = Object.values(countries);
  if (new Set(rows.map((row) => row.area)).size !== rows.length) return false;
  return covered.tj.every((total, i) => {
    let energy = 0;
    let people = 0;
    let count = 0;
    for (const row of rows) {
      const tj = row.tj[i];
      const population = row.population[i];
      if (typeof tj !== 'number' || typeof population !== 'number') continue;
      energy += tj;
      people += population;
      count++;
    }
    return (
      Math.abs(total - energy) <= 0.00051 &&
      covered.population[i] === people &&
      people <= (worldPopulation[i] ?? 0) &&
      covered.count[i] === count
    );
  });
}

/** The file's contract, published as JSON Schema by dataContracts.test.ts. */
export const EnergyMetabolismSchema = v.pipe(
  FileSchema,
  v.check(aligned, 'One entry per year and annotations only on observed values'),
  v.check(sumsMatch, 'Covered totals count each area with energy and population once'),
);

// These balances include a fiscal year or carriers on different calendars.
// Use a mean Gregorian year instead of assuming which February the balance covers.
const mixedCalendars = new Set([
  'AFG',
  'AUS',
  'BGD',
  'BTN',
  'MMR',
  'IND',
  'IRN',
  'JPN',
  'NPL',
  'NZL',
  'PAK',
  'RWA',
  'SWZ',
  'TON',
  'EGY',
  'WSM',
]);

interface EnergyReading {
  readonly gigawatts: number;
  readonly approximate: boolean;
  readonly tj: number;
  readonly population: number | null;
  readonly wattsPerPerson: number | null;
  readonly count?: number;
  readonly estimated?: boolean;
  readonly note?: string | undefined;
  readonly reason?: string | undefined;
}

/** Omit the code for the covered subset. Unknown years, areas and absent observations return null. */
export function energyAt(file: EnergyFile, year: number, code?: string): EnergyReading | null {
  const i = year - file.first;
  if (!Number.isInteger(year) || i < 0 || year > file.last) return null;
  const row = code === undefined ? file.covered : file.countries[code];
  if (!row || !Object.hasOwn(row, 'tj')) return null;
  const tj = elementAt(row.tj, i);
  if (tj === null) return null;
  const population = elementAt(row.population, i);
  // In New Zealand, Rwanda and Samoa only the flagged years lack a matched calendar.
  const approximate = population === null && code !== undefined && mixedCalendars.has(code);
  const days = approximate ? 365.2425 : isLeapYear(astronomicalYear(year), 'gregorian') ? 366 : 365;
  const wattsPerPerson = population === null ? null : (tj * 1e12) / (days * 86_400) / population;
  return {
    tj,
    gigawatts: (tj * 1000) / (days * 86_400),
    approximate,
    population,
    wattsPerPerson,
    ...('count' in row
      ? { count: elementAt(row.count, i) }
      : { estimated: row.estimates.includes(year), note: row.notes[year], reason: row.reason }),
  };
}
