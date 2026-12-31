import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (file: string) => readFileSync('public/downloads/accounts/' + file, 'utf8');
const table = (file: string) =>
  read(file + '.csv')
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((line) => line.split(','));

it('keeps every credited table on the accounts page with the reviewed digest', () => {
  const html = readFileSync('public/accounts/index.html', 'utf8');
  const sums = read('SHA256SUMS').trimEnd().split('\n');
  expect(sums).toHaveLength(22);
  for (const item of sums) {
    const [sum, path] = item.split('  ');
    if (path === undefined || path === '') throw new Error('Missing path');
    expect(html).toContain('../downloads/accounts/' + path);
    expect(createHash('sha256').update(read(path)).digest('hex')).toBe(sum);
  }
});
it('keeps profiles separate and all chart inputs rectangular and unquoted', () => {
  for (const name of [
    'energy',
    'dietary',
    'materials',
    'wheat',
    'coal',
    'profiles',
    'records',
    'primary',
    'reconciliation',
    'trade',
    'borders',
    'timber',
  ]) {
    const raw = read(name + '.csv');
    expect(raw).not.toContain('"');
    const widths = new Set(
      raw
        .trimEnd()
        .split('\n')
        .map((line) => line.split(',').length),
    );
    expect(widths.size).toBe(1);
  }
  const profiles = table('profiles');
  const names = new Set(profiles.map((r) => r[0]));
  expect(names.size).toBe(6);
  for (const name of names) {
    const dims = profiles.filter((r) => r[0] === name).map((r) => r[1]);
    expect(dims).toHaveLength(8);
    expect(new Set(dims).size).toBe(8);
  }
});
it('checks energy stages and the signed wheat stock change independently', () => {
  const years = table('energy');
  expect(years).toHaveLength(77);
  for (const r of years) {
    expect(Number(r[5]) + Number(r[7])).toBeCloseTo(Number(r[8]), 5);
    expect(Number(r[6]) - Number(r[7])).toBeCloseTo(Number(r[9]), 5);
    expect(Number(r[4]) - Number(r[10])).toBeCloseTo(Number(r[11]), 7);
  }
  for (const name of ['wheat', 'wheat-legacy']) {
    for (const r of table(name)) {
      const [, production, , , variation, build, supply, , , , , , , , exportsNet, , gap] = r;
      expect(Number(variation) * (name === 'wheat' ? 1 : -1)).toBeCloseTo(Number(build));
      expect(Number(production) - Number(supply)).toBe(
        Number(exportsNet) + Number(build) + Number(gap),
      );
    }
  }
});

it('keeps source boundaries, missing amounts and limits in the historical records', () => {
  const profiles = table('profiles');
  const rows = table('records');
  expect(rows).toHaveLength(69);
  for (const [
    society,
    dimension,
    period,
    place,
    indicator,
    value,
    unit,
    kind,
    limit,
    source,
    locator,
  ] of rows) {
    expect([period, place, indicator, kind, limit, source, locator].every(Boolean)).toBe(true);
    expect(profiles.some((r) => r[0] === society && r[1] === dimension && r[4] !== 'Gap')).toBe(
      true,
    );
    expect(Boolean(unit)).toBe(Boolean(value));
    if (value !== '') expect(Number(value)).toBeGreaterThan(0);
    if (source === undefined) throw new Error('Missing record source');
    if (!source.startsWith('https://')) {
      expect(source).toMatch(
        /^(?:(?:wheat|renewal|federal|energy|coal)\.csv|\.\.\/(?:labour|energy-society)\/[a-z0-9/-]+\.(?:csv|zip))$/,
      );
      expect(readFileSync('public/downloads/accounts/' + source).length).toBeGreaterThan(0);
    }
  }
  const limits = rows.filter((r) => r[7] === 'At most');
  expect(limits.map((r) => [r[5], r[6]])).toEqual([
    ['15', 'days'],
    ['10', 'days'],
  ]);
  expect(
    rows.filter((r) => r[0] === 'Tikal' && r[1] === 'Maintenance').every((r) => r[5] === ''),
  ).toBe(true);
  const roll = rows.filter((r) => r[7] === 'Strength report').map((r) => Number(r[5]));
  expect(roll).toEqual([752, 752 - 456, 752 - 456 - 31]);
  for (const [society, topic, period, place, status, source, limit] of profiles) {
    expect([period, place, status, source, limit].every(Boolean)).toBe(true);
    expect(rows.some((r) => r[0] === society && r[1] === topic)).toBe(true);
  }
});

it('separates reported bounds, inferred work and physical measurements', () => {
  const rows = table('records');
  expect(
    rows.filter((r) => r[7] === 'More than' && r[1] === 'Outcomes').map((r) => r.slice(5, 7)),
  ).toEqual([
    ['97000', 'people'],
    ['3000', 'households'],
  ]);
  expect(rows.filter((r) => r[7] === 'Power source').map((r) => r.slice(5, 7))).toEqual([
    ['', ''],
    ['', ''],
  ]);
  const entry = (name: string, topic: string) => rows.find((r) => r[0] === name && r[1] === topic);
  expect(Number(entry('Rome', 'Materials')?.[5])).toBe(80.25 + 79 + 78);
  expect(Number(entry('Industrial Britain', 'Institutions')?.[5])).toBe(14 + 19);
  expect(entry('Industrial Britain', 'Maintenance')?.[7]).toBe('Statutory minimum');
  expect(entry('Tikal', 'Labour')?.slice(5, 7)).toEqual(['', '']);
  expect(entry('Tikal', 'Outcomes')?.slice(5, 8)).toEqual(['4.30', 'µg/g', 'Sediment assay']);
});

it('retains imputed trade, stock signs and calendar-year end use for the matched US period', () => {
  const pilot = table('trade');
  expect(pilot).toHaveLength(15);
  for (const [i, row] of pilot.entries()) {
    const [year, residents, gw, watts, imports, exports, net, build, supply, flag, harvest, share] =
      row;
    const energy = table('energy').find((r) => r[0] === year);
    const wheat = table('wheat')[i];
    expect(Number(year)).toBe(2010 + i);
    expect(residents).toBe(energy?.[1]);
    expect(Number(gw)).toBeCloseTo((Number(energy?.[8]) * 1e9) / (Number(energy?.[3]) * 86400), 4);
    expect(Number(watts)).toBeCloseTo((Number(gw) * 1e9) / Number(residents), 2);
    expect([harvest, imports, exports, build, supply, flag]).toEqual([
      wheat?.[1],
      wheat?.[2],
      wheat?.[3],
      wheat?.[5],
      wheat?.[6],
      wheat?.[18],
    ]);
    expect(Number(net)).toBe(Number(exports) - Number(imports));
    expect(Number(share)).toBeCloseTo(
      (100 * Number(imports)) / (Number(harvest) + Number(imports)),
      5,
    );
  }
});

it('matches timberland growth to removals in the same inventory and region', () => {
  const data = table('timber');
  expect(data).toHaveLength(20);
  for (const date of ['1976', '1996', '2006', '2016']) {
    const [total, ...regions] = data.filter((row) => row[0] === date);
    expect(total?.[1]).toBe('United States');
    expect(new Set(regions.map((row) => row[1])).size).toBe(4);
    for (const column of [2, 3]) {
      const sum = regions.reduce((n, row) => n + Number(row[column]), 0);
      expect(Math.abs(sum - Number(total?.[column]))).toBeLessThanOrEqual(2);
    }
  }
  for (const [, , growth, removals, margin] of data)
    expect(Number(margin)).toBe(Number(growth) - Number(removals));
});
