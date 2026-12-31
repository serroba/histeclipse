import { expect, it } from 'vitest';
import { decade } from '../../data/societyRates';
import { annualEnergy, taiwanSeries } from './taiwan';
import { amount } from './estimatedRates';
import { statusOf } from './coverageKey';

it('keeps Taiwan outside the matched sample and converts final energy using calendar days', () => {
  const rows = taiwanSeries();
  expect(rows.map((row) => row.year)).toEqual(Array.from({ length: 35 }, (_, i) => 1990 + i));
  for (const row of rows) {
    expect(row.population).toBeNull();
    expect(statusOf(row, 'person')).toBe('Estimated');
    expect(statusOf(row, 'power')).toBe('Reported');
    expect(row.proxy?.includes('projection')).toBe(row.year === 2024);
  }
  expect(annualEnergy(1990)).toContain('report_code=09&type=pdf');
  expect(annualEnergy(2004)).toContain('report_code=23&type=pdf');
  expect(annualEnergy(2005)).toContain('/11158');
  expect(decade(rows, 2014, 'person')).toBeNull();
  expect(decade(rows, 2015, 'person')).not.toBeNull();
  expect(rows[0]?.power).toBeCloseTo((25413056 * 41.868) / (365 * 86400), 4);
  expect(rows[15]?.power).toBeCloseTo(1981246.395e3 / (365 * 86400), 6);
  const last = rows.at(-1);
  expect(last?.power).toBeCloseTo(((63355.223629 - 15567.321194) * 41.868e3) / (366 * 86400), 6);
  expect(last?.person).toBeCloseTo(2725.562, 3);
  expect(amount(last, 'person')).toBe('≈2,730');
});
