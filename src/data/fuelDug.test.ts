import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import older from '../../public/data/extraction/fuel-dug-before-1980.json';
import recent from '../../public/data/extraction/fuel-dug.json';
import burned from '../../public/data/extraction/fossil-co2.json';
import { FuelDugBefore1980Schema, FuelDugSchema } from './fuelDug';

const since = v.parse(FuelDugSchema, recent);
const before = v.parse(FuelDugBefore1980Schema, older);
const FUELS = ['coal', 'oil', 'gas'] as const;

const refuses = (schema: typeof FuelDugSchema | typeof FuelDugBefore1980Schema, file: unknown) =>
  !v.safeParse(schema, file).success;
const at = (list: readonly (number | null)[], i: number): number => list[i] ?? 0;

/** The share of the world's fossil energy a country dug in `year`, 0 to 1. */
function shareSince(code: string, year: number): number {
  const country = since.countries.find((each) => each.code === code);
  const world = FUELS.reduce((sum, fuel) => sum + at(since.world[fuel].energy, year - 1980), 0);
  const own = FUELS.reduce((sum, fuel) => {
    const dug = country?.[fuel];
    return dug === undefined ? sum : sum + at(dug.energy, year - dug.from);
  }, 0);
  return own / world;
}

describe('coal, oil and gas dug, by country (#2074)', () => {
  it('gives the world a value for every fuel and year, in both files', () => {
    for (const fuel of FUELS) {
      const { amount, energy } = since.world[fuel];
      for (const list of [amount, energy]) {
        expect(list, fuel).toHaveLength(since.last - since.first + 1);
        expect(list.includes(null), fuel).toBe(false);
      }
      expect(before.world[fuel], fuel).toHaveLength(80);
      expect(before.world[fuel].includes(null), fuel).toBe(false);
    }
  });

  it('sums the countries to within 2% of the world, every year of both files', () => {
    for (const fuel of FUELS) {
      since.world[fuel].amount.forEach((world, i) => {
        const sum = since.countries.reduce((total, country) => {
          const dug = country[fuel];
          return dug === undefined ? total : total + at(dug.amount, 1980 + i - dug.from);
        }, 0);
        expect(Math.abs(sum / (world ?? 0) - 1), `${fuel} ${String(1980 + i)}`).toBeLessThan(0.02);
      });
      before.world[fuel].forEach((world, i) => {
        const sum = before.countries.reduce((total, country) => {
          const dug = country[fuel];
          return dug === undefined ? total : total + at(dug.energy, 1900 + i - dug.from);
        }, 0);
        expect(Math.abs(sum / (world ?? 0) - 1), `${fuel} ${String(1900 + i)}`).toBeLessThan(0.02);
      });
    }
  });

  it('keeps every list within its file’s years', () => {
    for (const country of since.countries)
      for (const fuel of FUELS) {
        const dug = country[fuel];
        if (dug === undefined) continue;
        expect(dug.from, country.name).toBeGreaterThanOrEqual(since.first);
        expect(dug.from + dug.amount.length - 1, country.name).toBeLessThanOrEqual(since.last);
      }
    for (const country of before.countries)
      for (const fuel of FUELS) {
        const dug = country[fuel];
        if (dug === undefined) continue;
        expect(dug.from, country.name).toBeGreaterThanOrEqual(before.first);
        expect(dug.from + dug.energy.length - 1, country.name).toBeLessThanOrEqual(before.last);
      }
  });

  it('says who dug it, which is not who burned it', () => {
    // Norway digs far more than it burns; Japan burns what others dug.
    expect(shareSince('NOR', 2024)).toBeGreaterThan(0.015);
    expect(shareSince('JPN', 2024)).toBeLessThan(0.001);
    expect(shareSince('CHN', 2024)).toBeGreaterThan(shareSince('USA', 2024));
  });

  it('places every country where the fossil CO₂ lights are, and a former state at its heir’s', () => {
    const lights = new Map(burned.countries.map((country) => [country.iso, country.at]));
    for (const { code, name, at: place, placedAt } of [...since.countries, ...before.countries])
      expect(place, name).toEqual(lights.get(placedAt ?? code));
    const former = since.countries.filter(({ placedAt }) => placedAt !== undefined);
    expect(former.map(({ code }) => code).toSorted()).toEqual(['CSK', 'SCG', 'SUN', 'YUG']);
  });

  it('gives no value, not nought, where the older table may not know', () => {
    const coal = before.countries.find(({ code }) => code === 'YUG')?.coal;
    expect(coal?.energy[1916 - coal.from]).toBeNull();
    expect(coal?.energy[1943 - coal.from]).toBeNull();
    for (const country of before.countries)
      for (const fuel of FUELS) expect(country[fuel]?.energy ?? [], country.name).not.toContain(0);
  });

  it('keeps the share-alike years in a file of their own', () => {
    expect(before.licence).toBe('CC BY-SA 3.0');
    expect(before.sources).toContain('shiftDataPortal');
    expect(since.sources).not.toContain('shiftDataPortal');
    expect(before.note.startsWith(since.note)).toBe(true);
  });

  it('says that Bohemia’s coal is in two lists to 1916, and which years may be slips', () => {
    const coal = (of: string, year: number) => {
      const dug = before.countries.find(({ code }) => code === of)?.coal;
      return dug?.energy[year - dug.from] ?? Number.NaN;
    };
    // Austria loses nearly all its coal in a year; Czechoslovakia, listed beside it, gains none.
    expect(coal('AUT', 1917)).toBeLessThan(coal('AUT', 1916) / 10);
    expect(coal('CSK', 1917)).toBeLessThan(coal('CSK', 1916));
    expect(before.note).toContain('twice in the world');
    expect(before.note).toContain('POL coal 1919');
  });

  it('refuses lists of unequal length, an end with none, and a country that dug nothing', () => {
    const named = { code: 'GBR', name: 'United Kingdom', at: [54, -2] };
    const with1980 = (coal: object) => ({ ...recent, countries: [{ ...named, coal }] });
    expect(refuses(FuelDugSchema, with1980({ from: 1980, amount: [1, 2], energy: [1, 2] }))).toBe(
      false,
    );
    expect(refuses(FuelDugSchema, with1980({ from: 1980, amount: [1, 2], energy: [1] }))).toBe(
      true,
    );
    expect(refuses(FuelDugSchema, with1980({ from: 1980, amount: [1, 0], energy: [1, 0] }))).toBe(
      true,
    );
    expect(refuses(FuelDugSchema, { ...recent, countries: [named] })).toBe(true);
    const older1900 = (energy: (number | null)[]) => ({
      ...older,
      countries: [{ ...named, coal: { from: 1900, energy } }],
    });
    expect(refuses(FuelDugBefore1980Schema, older1900([5, null, 6]))).toBe(false);
    expect(refuses(FuelDugBefore1980Schema, older1900([null, 6]))).toBe(true);
    expect(refuses(FuelDugBefore1980Schema, { ...older, licence: 'CC BY 4.0' })).toBe(true);
  });
});
