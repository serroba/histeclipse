import { describe, expect, it } from 'vitest';

import countries from '../../../../public/data/extraction/minerals-by-country.json';
import fossil from '../../../../public/data/extraction/fossil-co2.json';
import world from '../../../../public/data/extraction/minerals.json';
import { METALS } from '../../../data/metals';
import { haloMarks } from '../haloMarks';
import { BASE, haloFrame } from '../haloShape';
import {
  countriesYear,
  lightsAsIn,
  LOOKS,
  materialOf,
  metalCurve,
  metalGlints,
  metalGlows,
  metalNote,
  metalRows,
  metalSaid,
  mineReports,
  minesNote,
  minesSaid,
  productionDate,
  tonnesWords,
  topMines,
  topProducers,
  type Minerals,
  type MineralsByCountry,
  type Mines,
} from './model';
import { producerWords } from '../producers';

const minerals = world as unknown as Minerals;
const byCountry = countries as unknown as MineralsByCountry;
const mines = fossil.mines as unknown as Mines;

describe('a metal’s halo (#2075)', () => {
  it('says tonnes as a reader would, to two figures', () => {
    expect(tonnesWords(3300)).toBe('3,300 tonnes');
    expect(tonnesWords(310_000, 't')).toBe('310,000 t');
    expect(tonnesWords(6_740_000)).toBe('6.7 million tonnes');
    expect(tonnesWords(1_900_000_000)).toBe('1.9 billion tonnes');
    // Rounded before it is named: never 1,000 million.
    expect(tonnesWords(999_600_000)).toBe('1 billion tonnes');
  });

  it('draws one band round 1900 to 2025 from the record’s first year, with no paths ahead', () => {
    const copper = metalCurve('copper', minerals);
    expect(copper).toMatchObject({ first: 1900, last: 2025, opens: 1900, closes: 2025 });
    expect(copper.paths).toEqual([]);
    expect(copper.bands).toHaveLength(1);
    expect(copper.totals).toHaveLength(126);
    expect(copper.bands[0]?.outer(1)).toEqual(LOOKS.copper.tint);
    expect(copper.halfway).toBe(2002);
    expect(copper.halfWords?.(2002)).toBe('Half since 2002');
    const steel = metalCurve('steel', minerals);
    expect(steel).toMatchObject({ first: 1943, opens: 1900 });
  });

  it('names the metal, the year and how much of all of it had come by then', () => {
    const copper = metalCurve('copper', minerals);
    expect(copper.nowWords(1975)).toBe(
      'Copper in 1975\n6.7 million tonnes\n21% of all mined to 2025',
    );
    // At the end, and past it, all of it has: not said.
    expect(copper.nowWords(2025)).toBe('Copper in 2025\n23 million tonnes');
    expect(copper.nowWords(2026)).toBe(copper.nowWords(2025));
    const steel = metalCurve('steel', minerals);
    expect(steel.nowWords(1920)).toBe('Steel: known from 1943');
    expect(steel.nowWords(1950)).toMatch(/2% of all made to 2025$/);
  });

  it('stands its figure over the Earth on a tall screen, and clear of the scales on a wide one', () => {
    const copper = metalCurve('copper', minerals);
    const on = (tall: boolean) => haloMarks(copper, haloFrame(copper, tall, 0.5), 2025);
    const out = (at: readonly number[] = []) => Math.hypot(at[0] ?? 0, at[1] ?? 0);
    const [wide, half] = on(false);
    expect(wide).toMatchObject({ kind: 'is-now', clears: true });
    expect(out(wide?.at)).toBeGreaterThan(BASE + 0.5);
    expect(half).toMatchObject({ text: 'Half since 2002', kind: 'is-half', clears: true });
    const [tall] = on(true);
    expect(tall?.kind).toBe('is-now is-within');
    expect(out(tall?.at)).toBeLessThan(1);
    // The years round it: the record's own, and no path's.
    expect(
      on(false)
        .filter(({ kind }) => kind === 'is-tick')
        .map(({ text }) => text),
    ).toEqual(['1900', '1950', '2000']);
  });

  it('lists every metal with its tonnes in the year, a dash before its record', () => {
    const rows = metalRows(minerals, 1930);
    expect(rows.map(({ id }) => id)).toEqual([...METALS]);
    expect(rows[0]).toEqual({ id: 'steel', name: 'Steel', value: '–' });
    expect(metalRows(minerals, 2026).at(-1)).toEqual({
      id: 'gold',
      name: 'Gold',
      value: '3,300 t',
    });
  });

  it('says whose years the figures and the lights are', () => {
    expect(metalNote('copper', minerals, byCountry, 1975)).toBe(
      'Tonnes a year in 1975. The lights are copper by country in 2024.',
    );
    expect(metalNote('gold', minerals, byCountry, 2026)).toBe(
      'Tonnes a year in 2025. The lights are gold by country in 2025.',
    );
    expect(metalNote('gold', minerals, null, 1900)).toBe('Tonnes a year in 1900.');
    expect(metalNote('gold', minerals, null, 1800)).toBe('Records start in 1900.');
    expect(productionDate('steel', minerals, 1920)).toEqual({
      label: 'Steel record starts 1943',
      goTo: 1943,
    });
    expect(productionDate('cobalt', minerals, 2023)).toEqual({
      label: 'Cobalt 2023 est.',
      goTo: null,
    });
    expect(productionDate('gold', minerals, 2050)).toEqual({
      label: 'Gold record ends 2025',
      goTo: 2025,
    });
  });
});

describe('a metal’s lights (#2075)', () => {
  it('are of the nearest year the countries are known for, and the chip says so', () => {
    expect([1900, 2023, 2024, 2025, 2026].map((year) => countriesYear(byCountry, year))).toEqual([
      2024, 2024, 2024, 2025, 2025,
    ]);
    expect(lightsAsIn(byCountry, 2024)).toBeNull();
    expect(lightsAsIn(byCountry, 2025)).toBeNull();
    expect(lightsAsIn(byCountry, 1975)?.short).toBe('lights as in 2024');
    expect(lightsAsIn(byCountry, 1975)?.full).toContain('The halo follows the year shown.');
    expect(lightsAsIn(byCountry, 2026)?.full).toContain('The record ends in 2025');
  });

  it('light each country as wide as the root of its share of the most, dimmer in other years', () => {
    const glows = metalGlows(byCountry, 'cobalt', 2025);
    expect(glows).toHaveLength(byCountry.countries.length);
    const of = (code: string, from = glows) =>
      from[byCountry.countries.findIndex((country) => country.code === code)];
    expect(of('COD')?.size).toBeCloseTo(0.33);
    expect(of('COD')?.tint).toEqual(LOOKS.cobalt.tint);
    expect(of('IDN')?.size).toBeCloseTo(0.03 + 0.3 * Math.sqrt(44 / 230));
    expect(of('CHL')?.size).toBe(0);
    const before = metalGlows(byCountry, 'cobalt', 1975);
    expect(of('COD', before)?.tint[2]).toBeCloseTo(LOOKS.cobalt.tint[2] * 0.55);
    // After the record ends they stay as bright: the halo stands still with them.
    expect(metalGlows(byCountry, 'cobalt', 2026)).toEqual(glows);
  });

  it('glint the metal’s own mines, from the year each reports', () => {
    const shown = (id: (typeof METALS)[number], year: number) =>
      metalGlints(mines, id, year).filter(({ size }) => size > 0).length;
    expect(metalGlints(mines, 'copper', 2025)).toHaveLength(mines.length);
    expect(shown('copper', 1999)).toBe(0);
    expect(shown('copper', 2025)).toBe(96);
    // Iron mines stand with steel; none in the list reports cobalt.
    expect(shown('steel', 2025)).toBe(73);
    expect(shown('cobalt', 2025)).toBe(0);
    expect(mineReports(mines, 'cobalt')).toBe('No mine reports');
    expect(mineReports(mines, 'steel')).toBe('Iron mines from 2000');
    expect(mineReports(mines, 'nickel')).toBe('Mine reports from 2001');
    // What each metal's mines dig is a word the list uses.
    const dug = new Set(mines.map(({ what }) => what));
    for (const id of METALS) if (LOOKS[id].dug !== null) expect(dug).toContain(LOOKS[id].dug);
  });

  it('name the mines that reported the most ore, once each has reported (#2078)', () => {
    const named = (id: (typeof METALS)[number], year: number): string[] =>
      topMines(mines, id, year).map(({ name }) => name);
    expect(named('copper', 1999)).toEqual([]);
    expect(named('copper', 2000).slice(0, 2)).toEqual(['Morenci', 'Candelaria']);
    expect(named('copper', 2025).slice(0, 3)).toEqual(['Morenci', 'Buenavista', 'Collahuasi']);
    // Itabira is an iron mine, though its source lists it as gold.
    expect(named('gold', 2025)).not.toContain('Itabira');
    expect(mines.find(({ name }) => name === 'Itabira')?.what).toBe('Iron');
    for (const id of METALS) expect(named(id, 2025), id).toHaveLength(id === 'cobalt' ? 0 : 8);
    expect(minesNote(topMines(mines, 'copper', 2025))).toContain('reported the most ore');
    expect(minesSaid(topMines(mines, 'copper', 2025))).toMatch(
      /^Of the mines that report their ore, the most: Morenci, Buenavista, .*\.$/,
    );
    expect([minesNote([]), minesSaid([])]).toEqual(['', '']);
  });

  it('name the countries that produced the most, with their share of the world’s', () => {
    const named = topProducers(byCountry, 'copper', 2025);
    expect(named).toHaveLength(8);
    expect(named.slice(0, 3).map(producerWords)).toEqual(['Chile 23%', 'DR Congo 14%', 'Peru 12%']);
    expect(producerWords({ name: 'A', at: [0, 0], share: 0.001 })).toBe('A under 1%');
    // Every metal has its countries, and no share is over the whole.
    for (const id of METALS) {
      const shares = topProducers(byCountry, id, 2024).map(({ share }) => share);
      expect(shares.length, id).toBeGreaterThan(4);
      expect(
        shares.reduce((sum, share) => sum + share, 0),
        id,
      ).toBeLessThanOrEqual(1.05);
    }
  });

  it('say steel is made, and leave out a country with no place on the map or no tonnes', () => {
    expect(metalSaid('steel', minerals, null, 2025)).toMatch(
      /^In 2025 the world made 1\.9 billion/,
    );
    const placeless = { ...byCountry, countries: [] };
    expect(topProducers(placeless, 'copper', 2025)).toEqual([]);
  });

  it('are said in words with the halo', () => {
    expect(metalSaid('copper', minerals, byCountry, 1975)).toBe(
      'In 1975 the world mined 6.7 million tonnes of copper. 21% of all mined from 1900 to 2025 had been mined by then; half has been mined since 2002. Most in 2024: Chile 24%, DR Congo 13%, Peru 12%, China 8%, USA 5%.',
    );
    expect(metalSaid('steel', minerals, null, 1920)).toBe('The record of steel starts in 1943.');
    expect(() => materialOf({ materials: [] }, 'gold')).toThrow('no gold');
  });
});
