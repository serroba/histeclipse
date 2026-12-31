import { expect, it } from 'vitest';
import { earlierRates, hasEarlier } from './earlyEurope';
import { globeSeries } from './estimatedRates';
import { decade } from '../../data/societyRates';
import { EnergyMetabolismSchema } from '../../data/energyMetabolism';
import * as v from 'valibot';
import data from '../../../public/data/energy-metabolism.json';

it('fills only 19 empty UN slots without bridging balance sources or splitting Serbia', () => {
  const file = v.parse(EnergyMetabolismSchema, data);
  let count = 0;
  for (const code of Object.keys(file.countries)) {
    const before = globeSeries(file, code);
    const after = earlierRates(before, code);
    for (const [i, row] of after.entries()) {
      if (row.power === before[i]?.power) continue;
      expect(before[i]?.power).toBeNull();
      expect(row.year).toBeLessThan(1992);
      expect(row.proxy).toContain('Eurostat');
      expect(row.population).toBeNull();
      count++;
    }
  }
  expect(count).toBe(19);
  expect(hasEarlier('DEU', 1990)).toBe(true);
  expect(hasEarlier('DEU', 1991)).toBe(false);
  expect(hasEarlier('SRB', 1990)).toBe(false);
  const ukraine = earlierRates(globeSeries(file, 'UKR'), 'UKR');
  expect(ukraine[0]?.person).toBeCloseTo(6016449.244e12 / (52054092 * 365 * 86400));
  expect(ukraine[2]?.breakBefore).toBe(true);
  expect(ukraine.at(-1)?.person).toBeNull();
  expect(decade(ukraine, 2001, 'power')).toBeNull();
  expect(earlierRates(globeSeries(file, 'SRB'), 'SRB')[0]?.power).toBeNull();
  expect(earlierRates(ukraine, 'UKR')[0]?.power).toBe(ukraine[0]?.power);
});
