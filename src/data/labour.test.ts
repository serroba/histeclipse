import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLabour } from './labour';
import { LABOUR } from './energyDownloads';

const read = (path: string) => readFileSync('public/' + path, 'utf8');
const csv = read(LABOUR.csv);

describe('ILO weekly hours, November 2025 edition', () => {
  it('keeps only historical estimates and the published rounded totals', () => {
    const { weekly, means } = parseLabour(csv);
    expect(weekly).toHaveLength(20);
    expect(weekly[0]).toBe(120061112540);
    expect(weekly[15]).toBe(130305445450);
    expect(weekly.at(-1)).toBe(145749098690);
    expect(means[0]).toBe(42.63);
    expect(means.at(-1)).toBe(40.91);
  });
  it('rejects missing values, mismatched years, bad units and sex totals', () => {
    for (const [before, after] of [
      ['year,', 'date,'],
      ['2005,', '2006,'],
      ['42.63', ''],
      ['42.63', '169'],
      ['120061112540', '120061112.54'],
      ['43536380300', '43536380330'],
    ] as const)
      expect(() => parseLabour(csv.replace(before, after))).toThrow();
    expect(() => parseLabour(csv.trimEnd().split('\n').slice(0, -1).join('\n'))).toThrow();
  });
  it('keeps local evidence separate and checks the examples against the downloads', () => {
    const { care, cycling, oxen, malmo, london } = LABOUR.examples;
    expect(read(oxen).trim().split('\n').slice(1)).toEqual([
      '1850-06-01,1700744',
      '1860-06-01,2254911',
      '1870-06-01,1319271',
      '1880-06-01,993841',
      '1890-06-01,1117494',
    ]);
    expect(read(care)).toContain('2024,Total,2.01,0.51');
    expect(read(malmo)).toContain('Unskilled,3,4.94');
    expect(read(malmo)).toContain('Unskilled,12,24.8');
    expect(read(london)).toContain('1748,1761,paid,all,3070');
    expect(read(london)).toContain('1829,1831,paid,exclude_close,2538');
    for (const row of read(cycling).trim().split('\n').slice(1)) {
      const cells = row.split(',').map(Number);
      const value = (i: number) => Number(cells[i]);
      expect(Math.abs((value(2) * value(3)) / 1000 - value(5))).toBeLessThan(1);
      expect(Math.abs((value(1) * value(4)) / 1000 - value(5))).toBeLessThan(1);
    }
    for (const file of [LABOUR.csv, ...Object.values(LABOUR.examples)])
      expect(read(LABOUR.notes)).toContain(file.split('/').at(-1));
  });
});
