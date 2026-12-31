import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import data from '../../public/data/energy-metabolism.json';
import { EnergyMetabolismSchema, energyAt } from './energyMetabolism';

const first = {
  name: 'First',
  area: '012',
  tj: [315.36, 0, 316.224],
  population: [10_000, 10_000, 10_000],
  estimates: [1991],
  notes: { '1991': 'No deliveries' },
};
const second = {
  name: 'Second',
  area: '034',
  tj: [0, null, 0],
  population: [30_000, null, 30_000],
  estimates: [],
  notes: {},
};
const third = {
  ...second,
  name: 'Third',
  area: '056',
  tj: [12, 14, 16],
  population: [null, null, null],
  reason: 'Fiscal year',
};
const sample = {
  schemaVersion: 1,
  sources: ['unEnergyBalances', 'worldBankWdi'],
  credit: 'Synthetic example',
  licence: 'Synthetic example',
  accessed: '2026-12-30',
  changes: 'Synthetic example',
  units: { tj: 'TJ', population: 'people', count: 'reporting areas' },
  first: 1990,
  last: 1992,
  worldPopulation: [50000, 50000, 50000],
  countries: { AAA: first, BBB: second, CCC: third },
  covered: { tj: first.tj, population: [40_000, 10_000, 40_000], count: [2, 1, 2] },
};

const file = v.parse(EnergyMetabolismSchema, sample);
const accepts = (change: object) =>
  v.safeParse(EnergyMetabolismSchema, { ...sample, ...change }).success;

describe('final energy use since 1990', () => {
  it('keeps the UN reporting scope and the subset with matching populations distinct', () => {
    const actual = v.parse(EnergyMetabolismSchema, data);
    expect(actual.sources).toEqual(['unEnergyBalances', 'worldBankWdi']);
    expect(Object.keys(actual.countries)).toHaveLength(218);
    expect(energyAt(actual, 1990)?.count).toBe(150);
    expect(energyAt(actual, 2024)?.count).toBe(186);
    expect(energyAt(actual, 1990, 'RUS')).toBeNull();
    expect(energyAt(actual, 1990, 'ARG')?.estimated).toBe(true);
    expect(energyAt(actual, 2001, 'IDN')?.note).toContain('Timor-Leste');
    const australia = energyAt(actual, 2024, 'AUS');
    expect(australia?.wattsPerPerson).toBeNull();
    expect(australia?.reason).toContain('June');
    expect(australia?.approximate).toBe(true);
    expect(energyAt(actual, 1993, 'NZL')?.approximate).toBe(true);
    expect(energyAt(actual, 1994, 'NZL')?.approximate).toBe(false);
    expect(energyAt(actual, 2024, 'USA')?.approximate).toBe(false);
    expect(energyAt(actual, 2024, 'DNK')).toMatchObject({ tj: 516177.7, population: 5976992 });
  });

  it('uses the calendar year, with an extra day in 1992, and weights rates by population', () => {
    for (const year of [1990, 1992]) {
      expect(energyAt(file, year, 'AAA')?.gigawatts).toBeCloseTo(0.01, 8);
      expect(energyAt(file, year, 'AAA')?.wattsPerPerson).toBeCloseTo(1000);
      expect(energyAt(file, year)?.wattsPerPerson).toBeCloseTo(250);
      expect(energyAt(file, year)?.count).toBe(2);
    }
  });

  it('distinguishes zero, an absent observation and a total without a matching population', () => {
    expect(energyAt(file, 1991, 'AAA')).toMatchObject({
      tj: 0,
      wattsPerPerson: 0,
      estimated: true,
      note: 'No deliveries',
    });
    expect(energyAt(file, 1991, 'BBB')).toBeNull();
    expect(energyAt(file, 1991, 'CCC')).toMatchObject({
      tj: 14,
      population: null,
      wattsPerPerson: null,
      reason: 'Fiscal year',
    });
    expect(energyAt(file, 1991)).toEqual({
      gigawatts: 0,
      approximate: false,
      tj: 0,
      population: 10_000,
      wattsPerPerson: 0,
      count: 1,
    });
  });

  it('leaves gaps outside the file', () => {
    for (const year of [1989, 1990.5, 1993]) expect(energyAt(file, year)).toBeNull();
    for (const code of ['ZZZ', 'constructor']) expect(energyAt(file, 1990, code)).toBeNull();
  });

  it('rejects misaligned series, duplicate areas and misplaced estimates or notes', () => {
    for (const change of [
      { tj: [0] },
      { population: [30_000, 0, 30_000] },
      { population: [30_000] },
      { area: first.area },
      { estimates: [1991] },
      { estimates: [1990, 1990] },
      { notes: { '1993': 'After the series' } },
      { reason: 'Missing population' },
    ]) {
      expect(accepts({ countries: { ...sample.countries, BBB: { ...second, ...change } } })).toBe(
        false,
      );
    }
  });

  it('refuses totals and counts that include a different set of countries', () => {
    expect(accepts({ worldPopulation: [50000] })).toBe(false);
    expect(accepts({ worldPopulation: [1, 50000, 50000] })).toBe(false);
    for (const change of [
      { count: [2] },
      { count: [2, 2, 2] },
      { tj: [315.361, 0, 316.224] },
      { population: [40_000, 40_000, 40_000] },
    ]) {
      expect(accepts({ covered: { ...sample.covered, ...change } })).toBe(false);
    }
  });
});
