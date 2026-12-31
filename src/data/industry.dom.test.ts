// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { industrial } from './industrialRates';
import { num, parseTable } from './energyTables';
import { peak, decade } from './societyRates';
import { elementAt } from '../util/arrays';

const rows = readFileSync('public/downloads/comparison/industry.csv', 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((r) => r.split(','));
it('checks annual historical inputs and distinguishes zero, missing and a reporting change', () => {
  expect(rows).toHaveLength(285);
  const england = industrial(rows, 'EW', 'all');
  const sweden = industrial(rows, 'SE', 'all');
  expect(elementAt(england, 0).person).toBeCloseTo(1645.68, 2);
  expect(elementAt(sweden, 0).person).toBeCloseTo(1500.4, 2);
  expect(elementAt(england, 50).note).toContain('0%');
  expect(elementAt(england, 51).note).toContain('unreported');
  expect(decade(england, 1860, 'person')).toBeNull();
  expect(decade(england, 1861, 'person')).toBeNull();
  expect(decade(england, 1866, 'person')).not.toBeNull();
  expect(decade(sweden, 1900, 'person')).toBeNull();
  expect(decade(sweden, 1969, 'person')).not.toBeNull();
  expect(decade(industrial(rows, 'EW', 'coal'), 1860, 'person')).not.toBeNull();
  expect(elementAt(industrial(rows, 'EW', 'fuels'), 0).power).toBeCloseTo(
    (402.104012 * 1e6) / 31536000,
  );
  expect(() => industrial(rows.slice(1), 'EW', 'coal')).toThrow();
  for (const code of ['EW', 'SE']) {
    const coal = industrial(rows, code, 'coal');
    const without = industrial(rows, code, 'fuels');
    for (const [i, point] of industrial(rows, code, 'all').entries()) {
      expect(point.year).toBe(1800 + i);
      expect(point.power).toBeGreaterThan(elementAt(without, i).power ?? Infinity);
      expect(elementAt(without, i).power).toBeGreaterThanOrEqual(
        (elementAt(coal, i).power ?? Infinity) - 0.000001,
      );
    }
  }
});
it('rejects shifted columns, missing numbers and incomplete annual tables', () => {
  for (const invalid of ['a,b\n1', 'a,b\n1,"2"', 'a,b\n1,2,3'])
    expect(() => parseTable(invalid, 'invalid')).toThrow('invalid');
  for (const cells of [[], [''], ['NaN']]) expect(() => num(cells, 0)).toThrow('Missing quantity');
  expect(() => industrial(rows.slice(0, 114), 'EW', 'all')).toThrow('Unexpected time span');
  const start = industrial(rows, 'SE', 'coal').slice(0, 1);
  expect(decade(start, 1800, 'person')).toBeNull();
  expect(
    peak(
      start.map((p) => ({ ...p, person: 0 })),
      'person',
    ),
  ).toBeNull();
});
