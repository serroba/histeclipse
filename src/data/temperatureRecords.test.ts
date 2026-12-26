import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  loadTemperatureRecords,
  rangesOf,
  recordsIn,
  recordsLine,
  recordsText,
} from './temperatureRecords';

const file = readFileSync(
  new URL('../../public/data/temperature-records/index.json', import.meta.url),
  'utf8',
);
const records = await loadTemperatureRecords('index.json', () =>
  Promise.resolve(new Response(file)),
);

describe('the temperature records', () => {
  it('Given the real file, Then six records on one baseline, the spread from 1850', () => {
    expect(records.series.map((record) => record.id)).toEqual([
      'hadcrut5',
      'berkeley',
      'noaaglobaltemp',
      'gistemp',
      'era5',
      'jra3q',
    ]);
    expect(records.baseline).toBe('1850–1900');
    expect(records.spread[0]?.[0]).toBe(1850);
  });

  it('Given a year, Then each record that has it, in order; years they lack leave them out', () => {
    expect(recordsIn(records, 2020).map(({ record }) => record.id)).toHaveLength(6);
    expect(recordsIn(records, 1860).map(({ record }) => record.id)).toEqual([
      'hadcrut5',
      'berkeley',
      'noaaglobaltemp',
    ]);
    expect(recordsIn(records, 1800)).toEqual([]);
  });

  it('Given a year, Then it reads each value and how far apart they are; outside, the reach', () => {
    expect(recordsText(records, 2020)).toMatch(
      /^2020, °C above 1850–1900: HadCRUT5 \(Met Office\) \+\d\.\d\d \(\+\d\.\d\d to \+\d\.\d\d\); .*ERA5[^;]* \+\d\.\d\d; .* They are \d\.\d\d °C apart\. In brackets, a record’s own 95% range, where it gives one\.$/,
    );
    expect(recordsText(records, 1800)).toBe('The records run from 1850 to 2025: none for 1800.');
    const one = { ...records, series: records.series.slice(0, 1) };
    expect(recordsText(one, 1850)).toBe(
      '1850, °C above 1850–1900: HadCRUT5 (Met Office) −0.07 (−0.24 to +0.10). In brackets, a record’s own 95% range, where it gives one.',
    );
  });

  it('Given a year, Then a short line for the panel: the range, how many records, or none', () => {
    expect(recordsLine(records, 2020)).toMatch(
      /^2020: \+\d\.\d\d to \+\d\.\d\d °C, 6 records\. Their own 95% ranges: \+\d\.\d\d to \+\d\.\d\d °C\.$/,
    );
    const one = { ...records, series: records.series.slice(0, 1) };
    expect(recordsLine(one, 1850)).toBe(
      '1850: −0.07 °C, 1 record. Their own 95% ranges: −0.24 to +0.10 °C.',
    );
    expect(recordsLine(records, 1800)).toBe('No record for 1800.');
  });

  it('Given records that give their own 95% range, Then each year’s reach together; the rest give none (#537)', () => {
    const ranges = rangesOf(records);
    expect(ranges.map(([year]) => year)).toEqual(
      Array.from({ length: 176 }, (_, index) => 1850 + index),
    );
    // HadCRUT5 and Berkeley Earth in 1850: the lower low and the higher high.
    expect(ranges[0]).toEqual([1850, -0.3, 0.1]);
    const none = records.series.filter(({ points }) => points.every(([, , low]) => low === null));
    expect(none.map(({ id }) => id)).toEqual(['noaaglobaltemp', 'era5', 'jra3q']);
    const bare = { ...records, series: none };
    expect(rangesOf(bare)).toEqual([]);
    expect(recordsLine(bare, 2000)).toMatch(/3 records\.$/);
    expect(recordsText(bare, 2000)).toMatch(/apart\.$/);
  });
});
