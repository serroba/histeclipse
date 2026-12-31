import { expect, it } from 'vitest';
import * as v from 'valibot';
import data from '../../../public/data/energy-metabolism.json';
import { EnergyMetabolismSchema, energyAt } from '../../data/energyMetabolism';
import { decade } from '../../data/societyRates';
import { amount, globeSeries } from './estimatedRates';
import days from './proxyDays.json';

const file = v.parse(EnergyMetabolismSchema, data);
it('applies reviewed person-days only to unmatched observations, preserving the original totals', () => {
  let count = 0;
  for (const code of Object.keys(days)) {
    for (const point of globeSeries(file, code)) {
      const strict = energyAt(file, point.year, code);
      expect(point.power).toBe(strict?.gigawatts ?? null);
      if (point.proxy !== undefined) {
        expect(strict?.wattsPerPerson).toBeNull();
        expect(point.population).toBeNull();
        expect(point.person).toBeGreaterThan(0);
        count++;
      } else expect(point.person).toBe(strict?.wattsPerPerson ?? null);
    }
  }
  expect(count).toBe(1044);
  expect(energyAt(file, 2024)?.count).toBe(186);
});
it('uses the June ending year in Australia and April starting year in India and Japan', () => {
  const au = globeSeries(file, 'AUS')[23];
  expect(au?.year).toBe(2013);
  expect(au?.person).toBeCloseTo(4349.36, 2);
  expect(amount(au, 'person')).toBe('≈4,350');
  expect(amount(au, 'power')).toBe('99.67');
  expect(globeSeries(file, 'IND').at(-1)?.person).toBeCloseTo(643.11, 2);
  expect(globeSeries(file, 'JPN').at(-1)?.person).toBeCloseTo(2414.75, 2);
});
it('preserves scope breaks and explains why an estimate is approximate', () => {
  expect(globeSeries(file, 'USA').at(-1)?.proxy).toContain('Puerto Rico');
  expect(globeSeries(file, 'MMR')[0]?.proxy).toContain('ambiguous');
  expect(globeSeries(file, 'WSM').at(-2)?.proxy).toContain('by fuel');
  expect(globeSeries(file, 'WSM').at(-1)?.proxy).toBeUndefined();
  expect(decade(globeSeries(file, 'FRA'), 2015, 'person')).toBeNull();
  expect(decade(globeSeries(file, 'NZL'), 2000, 'person')).toBeNull();
  expect(globeSeries(file, 'GEO')[20]?.proxy).toContain('Abkhazia');
  expect(globeSeries(file, 'GEO')[23]?.proxy).toBeUndefined();
  expect(globeSeries(file, 'MDA')[2]?.proxy).toContain('growth');
  expect(decade(globeSeries(file, 'GEO'), 2010, 'person')).toBeNull();
  expect(decade(globeSeries(file, 'MDA'), 2024, 'person')).toBeNull();
  expect(globeSeries(file, 'MDA').at(-1)?.person).toBeCloseTo(1340.79, 2);
  expect(globeSeries(file, 'UKR').at(-1)?.person).toBeNull();
  expect(globeSeries(file, 'COK')[0]?.proxy).toContain('midyear estimate');
  expect(globeSeries(file, 'COK').at(-1)?.person).toBeCloseTo(893.563e12 / (13729 * 366 * 86400));
  expect(globeSeries(file, 'COK').at(-1)?.proxy).toContain('projection');
  expect(globeSeries(file, 'SHN')[32]?.proxy).not.toContain('projected');
  expect(globeSeries(file, 'SHN')[33]?.proxy).toContain('projected');
  expect(globeSeries(file, 'BES')[21]?.person).toBeNull();
});
