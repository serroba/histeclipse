import { parse } from 'valibot';
import { describe, expect, it } from 'vitest';

import countriesFile from '../../../public/data/extraction/material-stocks-by-country.json';
import worldFile from '../../../public/data/extraction/material-stocks.json';
import { MaterialStocksByCountrySchema, MaterialStocksSchema } from '../../data/materialStocks';
import {
  builtBrief,
  builtGlow,
  builtNote,
  builtSaid,
  builtYear,
  eachPerson,
  mostBuilt,
  topBuilt,
  type Stocks,
} from './built';
import { producerWords } from './producers';

const stocks: Stocks = {
  world: parse(MaterialStocksSchema, worldFile),
  byCountry: parse(MaterialStocksByCountrySchema, countriesFile),
};
const { countries } = stocks.byCountry;
const words = (year: number) => topBuilt(stocks, year).map(producerWords);
const only = (...keep: typeof countries): Stocks => ({
  ...stocks,
  byCountry: { ...stocks.byCountry, countries: keep },
});

describe('where what people have made stands (#2080)', () => {
  it('names the countries with the most, with their shares of the world’s', () => {
    expect(words(2016).slice(0, 2)).toEqual(['China 29%', 'USA 13%']);
    expect(words(1950)[0]).toBe('USA 29%');
  });

  it('lights each country by its share of the most any had, metal counted once', () => {
    const most = mostBuilt(stocks);
    const lit = builtGlow(stocks, 2016, most);
    expect(lit).toHaveLength(countries.length);
    const china = countries.findIndex(({ name }) => name === 'China');
    expect(Math.max(...lit.map(({ size }) => size))).toBe(lit[china]?.size);
    expect(builtGlow(stocks, 1900, most)[china]?.size).toBeLessThan((lit[china]?.size ?? 0) / 2);
    // The countries add up to the study's own world, near enough.
    const all = topBuiltSum(2016);
    expect(all / ((stocks.world.total.at(-1) ?? 0) * 1000)).toBeCloseTo(1, 1);
  });

  it('starts in 1900 and holds its last year after it, and says so', () => {
    expect([1899, 1900, 2016, 2026].map((year) => builtYear(stocks, year))).toEqual([
      null,
      1900,
      2016,
      2016,
    ]);
    expect(builtBrief(stocks, 1850)?.short).toBe('from 1900');
    expect(builtBrief(stocks, 1950)).toBeNull();
    expect(builtBrief(stocks, 2026)?.short).toBe('lights as in 2016');
    expect(builtNote(stocks, 1850)).toBe('');
    expect(builtNote(stocks, 1950)).toBe('White line and lights: another study.');
    expect(builtSaid(stocks, 1850)).toBe('');
    expect(builtSaid(stocks, 2026)).toMatch(
      /^The lights show where it stands\. The most in 2016: China/,
    );
  });

  it('says how unevenly it is shared, where there are two countries to tell apart', () => {
    expect(eachPerson(stocks)).toBe(
      'Among the 8 countries with the most in 2016, it comes to between 48 t a person in India and 549 t a person in Russia.',
    );
    const [first] = countries;
    if (first === undefined) throw new Error('no countries');
    expect(eachPerson(only(first))).toBe('');
    expect(eachPerson(only())).toBe('');
  });
});

/** All countries' together in a year, Mt. */
function topBuiltSum(year: number): number {
  const i = year - stocks.byCountry.first;
  return countries.reduce(
    (sum, { buildings, infrastructure, machinesAndGoods }) =>
      sum + (buildings[i] ?? 0) + (infrastructure[i] ?? 0) + (machinesAndGoods[i] ?? 0),
    0,
  );
}
