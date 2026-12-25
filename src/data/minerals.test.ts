import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import byCountry from '../../public/data/extraction/minerals-by-country.json';
import world from '../../public/data/extraction/minerals.json';
import burned from '../../public/data/extraction/fossil-co2.json';
import {
  dugByYear,
  halfwayYear,
  MineralsByCountrySchema,
  MineralsSchema,
  shareSince,
  type Mineral,
} from './minerals';

const { materials, note } = v.parse(MineralsSchema, world);
const dug = v.parse(MineralsByCountrySchema, byCountry);

const find = (code: string): Mineral => {
  const found = materials.find((each) => each.code === code);
  if (found === undefined) throw new Error(`no ${code}`);
  return found;
};
const inYear = (code: string, year: number): number | null | undefined => {
  const { from, tonnes } = find(code);
  return tonnes[year - from];
};
const fits = (change: Partial<Mineral>): boolean =>
  v.safeParse(MineralsSchema, { ...world, materials: [{ ...find('copper'), ...change }] }).success;

describe('metals and minerals dug (#2075)', () => {
  it('matches the epic’s halfway table (#2072)', () => {
    const table = [
      ['gold', 1992, 80],
      ['phosphate-rock', 1999, 96],
      ['copper', 2002, 92],
      ['nickel', 2007, 97],
      ['bauxite', 2010, 99],
      ['cobalt', 2012, 98],
      ['rare-earths', 2013, 99],
    ] as const;
    for (const [code, year, percent] of table) {
      expect(halfwayYear(find(code)), code).toBe(year);
      expect(Math.round(100 * shareSince(find(code), 1950)), code).toBe(percent);
    }
    expect(inYear('copper', 1900)).toBe(495_000);
    expect(inYear('copper', 2025)).toBe(23_000_000);
  });

  it('adds up what was dug, a year not known adding none', () => {
    const some = { from: 2000, tonnes: [1, null, 2, 5] };
    expect(dugByYear(some)).toEqual([1, 1, 3, 8]);
    expect(halfwayYear(some)).toBe(2003);
    expect(shareSince(some, 2001)).toBe(1 - 1 / 8);
    expect(shareSince(some, 1950)).toBe(1);
  });

  it('starts each list where its record does, not with noughts', () => {
    expect(materials).toHaveLength(30);
    for (const { name, tonnes } of materials) expect(tonnes, name).not.toContain(0);
    expect(find('steel').from).toBe(1943);
    expect(find('lithium').from).toBe(2000);
    expect(inYear('lead', 1942)).toBeNull();
    expect(inYear('vanadium', 1950)).toBeNull();
  });

  it('marks the last year as an estimate, and only years from the summaries', () => {
    for (const { name, estimated, summariesFrom } of materials) {
      expect(estimated.at(-1), name).toBe(2025);
      expect(Math.min(...estimated), name).toBeGreaterThanOrEqual(summariesFrom);
    }
    expect(note).toContain('early estimate');
  });

  it('carries chromium on as metal and says so, though the summaries give the ore', () => {
    const { scaledFrom, note: why } = find('chromium');
    expect(scaledFrom).toBe(2023);
    expect(why).toContain('31%');
    expect((inYear('chromium', 2023) ?? 0) / (inYear('chromium', 2022) ?? 1)).toBeCloseTo(1.08, 2);
    const ore = dug.materials.find(({ code }) => code === 'chromium');
    expect(ore?.counts).toContain('ore');
    const scaled = materials.filter((each) => each.scaledFrom !== undefined);
    expect(scaled.map(({ code }) => code)).toEqual(['platinum-metals', 'chromium']);
  });

  it('lists the same materials by country, summing to within 5% of the world', () => {
    expect(dug.materials.map(({ code }) => code)).toEqual(materials.map(({ code }) => code));
    for (const { name, countries, others, world: total } of dug.materials)
      for (const i of [0, 1] as const) {
        const sum = countries.reduce((all, { tonnes }) => all + (tonnes[i] ?? 0), others?.[i] ?? 0);
        expect(Math.abs(sum / (total[i] ?? 0) - 1), name).toBeLessThan(0.05);
      }
  });

  it('agrees with the world’s file, but for what that scales', () => {
    for (const { code, world: total } of dug.materials)
      if (find(code).scaledFrom === undefined)
        expect(total, code).toEqual([inYear(code, 2024), inYear(code, 2025)]);
  });

  it('places every country named, once, where the fossil CO₂ lights are', () => {
    const lights = new Map(burned.countries.map(({ iso, at }) => [iso, at]));
    for (const { code, at } of dug.countries) expect(at, code).toEqual(lights.get(code));
    const named = dug.materials.flatMap(({ countries, withheld = [], unknown = [] }) => [
      ...countries.map(({ code }) => code),
      ...withheld,
      ...unknown,
    ]);
    expect(dug.countries.map(({ code }) => code)).toEqual([...new Set(named)].toSorted());
  });

  it('says who withholds a figure instead of showing none', () => {
    const lithium = dug.materials.find(({ code }) => code === 'lithium');
    expect(lithium?.withheld).toEqual(['USA']);
    expect(lithium?.countries[0]?.code).toBe('AUS');
  });

  it('refuses a list that stops early or starts with none', () => {
    expect(fits({})).toBe(true);
    expect(fits({ from: 1901 })).toBe(false);
    expect(fits({ tonnes: [null, ...find('copper').tonnes.slice(1)] })).toBe(false);
  });
});
