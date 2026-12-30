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

describe('Separate historical comparisons', () => {
  it('rejects gaps and invalid quantities and checks both annual series', async () => {
    const { loadHistory } = await import('./labourHistory');
    const fetchCsv = (text: string) => () => Promise.resolve(new Response(text));
    const farm = read(LABOUR.examples.farm);
    const sample = read(LABOUR.examples.sample);
    const work = await loadHistory(fetchCsv(farm), '', 'farm');
    expect(work.rows.findIndex((r) => r.primary > 50) + work.first).toBe(1968);
    expect(work.rows.at(-1)).toEqual({ primary: 85.2, second: 9.4, third: 5.4 });
    const time = await loadHistory(fetchCsv(sample), '', 'sample');
    expect(time.rows.at(-1)?.primary).toBe(1734.6);
    for (const invalid of [
      farm.replace('year,', 'period,'),
      farm.trim().split('\n').slice(0, -1).join('\n'),
      farm.replace('1925,', '1926,'),
      farm.replace('2.9,', '-2.9,'),
      farm.replace('2.9,', '2.9,0,'),
      farm.replace('2.9,', '34,'),
    ])
      await expect(loadHistory(fetchCsv(invalid), '', 'farm')).rejects.toThrow();
    await expect(
      loadHistory(fetchCsv(sample.replace('586.764', '586764')), '', 'sample'),
    ).rejects.toThrow();
  });
  it('keeps monthly payroll entries apart from sparse weekly factory estimates', () => {
    const { washington, earlyWeeks } = LABOUR.examples;
    const rows = read(washington).trim().split('\n');
    expect(rows.slice(1)).toEqual(['1795-02,carpenters_and_joiners,17,308.5,18.15,7.5,23,7']);
    const weeks = read(earlyWeeks).trim().split('\n').slice(1);
    const labels = ['Germany', 'Ireland', 'United Kingdom', 'United States'];
    expect(weeks.map((row) => row.split(',').slice(0, 2).join(','))).toEqual(
      labels.flatMap((name) => ['1840', '1845', '1850', '1860'].map((year) => name + ',' + year)),
    );
    expect(weeks).toContain('United States,1840,68.4');
    expect(weeks).toContain('United Kingdom,1860,60.2625');
  });
  it('sums the work of the team across six passes without multiplying by the number of horses', () => {
    const rows = read(LABOUR.examples.traction).trim().split('\n').slice(1);
    expect(rows).toHaveLength(6);
    let seconds = 0;
    let yards = 0;
    let work = 0;
    rows.forEach((row, i) => {
      const [pass, elapsed, distance, pull, estimated] = row.split(',');
      expect(Number(pass)).toBe(103 + i);
      const kj = (Number(distance) * 0.9144 * Number(pull) * 4.448222) / 1000;
      expect(Number(estimated)).toBeCloseTo(kj, 2);
      seconds += Number(elapsed);
      yards += Number(distance);
      work += kj;
    });
    expect(seconds).toBe(387);
    expect(yards).toBe(436);
    expect(work).toBeCloseTo(976.807, 3);
    expect(work / seconds).toBeCloseTo(2.52, 2);
  });
  it('preserves each sample and its units', () => {
    const { horses, manufacturing, payroll } = LABOUR.examples;
    expect(read(horses).trim().split('\n').slice(1)).toEqual([
      'Illinois,1912,1914,10,18,154,1053',
      'Ohio,1909,1912,7,16,72,866',
      'New York,1911,1914,10,18,90,1020',
    ]);
    expect(read(LABOUR.notes)).toContain('867 hours');
    const hay = read(LABOUR.examples.hay)
      .trim()
      .split('\n')
      .slice(1)
      .map((row) => row.split(','));
    expect(hay).toHaveLength(4);
    for (const row of hay) expect(Number(row[4])).toBe(Number(row[3]) * Number(row[5]));
    expect(hay.reduce((hours, row) => hours + Number(row[5]), 0)).toBe(78.5);
    const weeks = read(manufacturing).trim().split('\n').slice(1);
    expect(weeks).toHaveLength(32);
    expect(weeks).toContain('United States,1870,63');
    expect(weeks).toContain('United States,1950,40.5');
    const months = read(payroll).trim().split('\n').slice(1);
    expect(months).toHaveLength(144);
    months.forEach((row, i) => {
      const [month, jobs, paid, estimate] = row.split(',');
      expect(month).toBe(new Date(Date.UTC(1939, i)).toISOString().slice(0, 7));
      expect((Number(jobs) * Number(paid)) / 1000).toBeCloseTo(Number(estimate), 4);
    });
  });
});
