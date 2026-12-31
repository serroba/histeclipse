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
  expect(sums).toHaveLength(16);
  for (const item of sums) {
    const [sum, path] = item.split('  ');
    if (path === undefined || path === '') throw new Error('Missing path');
    expect(html).toContain('../downloads/accounts/' + path);
    expect(createHash('sha256').update(read(path)).digest('hex')).toBe(sum);
  }
});
it('keeps profiles separate and all chart inputs rectangular and unquoted', () => {
  for (const name of ['energy', 'dietary', 'materials', 'wheat', 'coal', 'profiles']) {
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
