import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import burned from '../../public/data/extraction/fossil-co2.json';
import made from '../../public/data/extraction/human-made-mass.json';
import byCountry from '../../public/data/extraction/material-stocks-by-country.json';
import world from '../../public/data/extraction/material-stocks.json';
import {
  HumanMadeMassSchema,
  MaterialStocksByCountrySchema,
  MaterialStocksSchema,
} from './materialStocks';

const stocks = v.parse(MaterialStocksSchema, world);
const places = v.parse(MaterialStocksByCountrySchema, byCountry);
const mass = v.parse(HumanMadeMassSchema, made);

const at = (list: readonly number[], year: number): number => list[year - 1900] ?? Number.NaN;
const sumAt = (lists: Record<string, readonly number[]>, year: number): number =>
  Object.values(lists).reduce((sum, list) => sum + at(list, year), 0);
const country = (code: string) => {
  const found = places.countries.find((each) => each.code === code);
  if (found === undefined) throw new Error(`${code} is not in the file`);
  return found;
};

describe('what the world has built and still uses (#2080)', () => {
  it('gives the totals its paper gives for 2016', () => {
    // Wiedenhofer et al. 2024's abstract: 1093 Gt, 290 homes, 234 other buildings, 243 works, 313 roads.
    expect(at(stocks.total, 2016)).toBeCloseTo(1093, -1);
    expect(at(stocks.uses.homes, 2016)).toBe(290);
    expect(at(stocks.uses.otherBuildings, 2016)).toBe(234);
    expect(Math.abs(at(stocks.uses.otherWorks, 2016) - 243)).toBeLessThanOrEqual(1);
    expect(at(stocks.uses.roads, 2016)).toBe(313);
  });

  it('sums its uses and its materials to the total, every year', () => {
    stocks.total.forEach((total, i) => {
      const year = stocks.first + i;
      expect(Math.abs(sumAt(stocks.uses, year) / total - 1), String(year)).toBeLessThan(0.005);
      expect(Math.abs(sumAt(stocks.madeOf, year) / total - 1), String(year)).toBeLessThan(0.005);
    });
  });

  it('grows each year by what was added less what was retired', () => {
    for (let year = 1960; year <= stocks.last; year++) {
      const grown = at(stocks.total, year) - at(stocks.total, year - 1);
      const net = sumAt(stocks.added, year) - sumAt(stocks.retired, year);
      // The total is rounded to 1 Gt from 1000 on, so its steps are out by up to that.
      expect(Math.abs(grown - net), String(year)).toBeLessThan(1.1);
    }
  });

  it('holds more sand and gravel than anything else', () => {
    expect(sumAt(stocks.sand.stock, 2016) / at(stocks.total, 2016)).toBeCloseTo(0.78, 1);
    expect(sumAt(stocks.sand.stock, 2016)).toBeLessThan(at(stocks.madeOf.minerals, 2016));
  });

  it('says it leaves out what was dug, whose source states no terms', () => {
    expect(Object.keys(stocks.sand)).toEqual(['stock', 'added', 'retired']);
    expect(stocks.changes).toContain('states no terms');
  });
});

describe('the same, country by country (#2080)', () => {
  it('sums to the world, but for the few places left out', () => {
    for (const year of [1900, 1950, 2016]) {
      const sum = places.countries.reduce(
        (all, each) =>
          all +
          at(each.buildings, year) +
          at(each.infrastructure, year) +
          at(each.machinesAndGoods, year),
        0,
      );
      expect(sum / 1000 / at(stocks.total, year), String(year)).toBeGreaterThan(0.99);
      expect(sum / 1000 / at(stocks.total, year), String(year)).toBeLessThan(1.005);
    }
  });

  it('places every country where the fossil CO₂ lights are', () => {
    const lights = new Map(burned.countries.map(({ iso, at: place }) => [iso, place]));
    for (const { code, name, at: place } of places.countries)
      expect(place, name).toEqual(lights.get(code));
    expect(new Set(places.countries.map(({ code }) => code)).size).toBe(places.countries.length);
  });

  it('keeps the metal a part of the rest', () => {
    for (const each of places.countries)
      expect(at(each.metals, 2016), each.name).toBeLessThan(
        at(each.buildings, 2016) + at(each.infrastructure, 2016) + at(each.machinesAndGoods, 2016),
      );
  });

  it('has China pass the United States in this century', () => {
    const built = (code: string, year: number) =>
      at(country(code).buildings, year) + at(country(code).infrastructure, year);
    expect(built('CHN', 2000)).toBeLessThan(built('USA', 2000));
    expect(built('CHN', 2016)).toBeGreaterThan(2 * built('USA', 2016));
    // But not for each person.
    expect(country('CHN').eachPerson).toBeLessThan((country('USA').eachPerson ?? 0) / 1.9);
  });

  it('says how far to trust it, and that its borders are today’s', () => {
    expect(places.note).toMatch(/within a factor of two.*cement \d+%.*roads \d+%/);
    expect(places.note).toContain('Soviet Union');
    expect(places.countries.map(({ code }) => code)).not.toContain('SUN');
  });
});

describe('human-made mass against all living things (#2080)', () => {
  it('crosses the living around 2020, as its paper says', () => {
    expect(mass.crossings).toContainEqual({
      living: 'dry',
      withWaste: false,
      year: 2020,
      within: 6,
    });
    const alive = (year: number) => mass.living.dry.mass[mass.living.years.indexOf(year)] ?? 0;
    expect(at(mass.inUse, 2019)).toBeLessThan(alive(2019));
    expect(at(mass.inUse, 2020)).toBeGreaterThan(alive(2020));
  });

  it('crosses sooner with waste, and later against living things as they are, wet', () => {
    const year = (living: string, withWaste: boolean) =>
      mass.crossings.find((each) => each.living === living && each.withWaste === withWaste)?.year;
    expect([year('dry', true), year('dry', false)]).toEqual([2013, 2020]);
    expect([year('wet', true), year('wet', false)]).toEqual([2031, 2037]);
  });

  it('sums its materials to the whole', () => {
    mass.inUse.forEach((whole, i) => {
      const year = mass.first + i;
      expect(Math.abs(sumAt(mass.madeOf, year) / whole - 1), String(year)).toBeLessThan(0.005);
    });
  });

  it('gives a different figure from the other study, and both say so', () => {
    const [one, other] = [at(stocks.total, 2015), at(mass.inUse, 2015)];
    expect(one / other - 1).toBeCloseTo(0.1, 2);
    expect(mass.note).toBe(stocks.note);
    expect(mass.note).toContain(
      `${one.toLocaleString('en')} Gt and the second ${String(other)} Gt`,
    );
  });

  it('carries its licence with it', () => {
    expect(mass.notice).toMatch(/^MIT License\n\nCopyright \(c\) 2020/);
  });

  it('refuses a year without a mass, and a known year without its spread', () => {
    const living = (change: object) =>
      v.safeParse(HumanMadeMassSchema, { ...made, living: { ...made.living, ...change } }).success;
    expect(living({})).toBe(true);
    expect(living({ years: made.living.years.slice(1) })).toBe(false);
    expect(living({ projectedFrom: 2019 })).toBe(false);
    expect(living({ wet: { ...made.living.wet, mass: made.living.wet.mass.slice(1) } })).toBe(
      false,
    );
    expect(living({ wet: { ...made.living.wet, within: made.living.wet.within.slice(1) } })).toBe(
      false,
    );
  });
});
