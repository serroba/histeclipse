import { describe, expect, it } from 'vitest';

import commonJson from '../../public/data/sealevel-2000y/index.json';
import modernJson from '../../public/data/sealevel-modern/index.json';
import pathsJson from '../../public/data/sealevel-projections/index.json';
import { loadSeaPaths, loadSeaRecords, seaPaths, seaRecords } from './seaLevelYears';

type Common = Parameters<typeof seaRecords>[0];
type Modern = Parameters<typeof seaRecords>[1];
type Projections = Parameters<typeof seaPaths>[0];
const common = commonJson as unknown as Common;
const modern = modernJson as unknown as Modern;
const projections = pathsJson as unknown as Projections;

const files: Readonly<Record<string, unknown>> = {
  '/data/sealevel-2000y/index.json': commonJson,
  '/data/sealevel-modern/index.json': modernJson,
  '/data/sealevel-projections/index.json': pathsJson,
};
const fetchJson = (url: string): Promise<Response> =>
  Promise.resolve(new Response(JSON.stringify(files[url])));

describe('sea level over the years (#528)', () => {
  it('Given the served files, Then four records, in cm against 1995–2014, that agree in 1900', async () => {
    const records = await loadSeaRecords('/', fetchJson);
    expect(records.map(({ id }) => id)).toEqual([
      'kopp2016',
      'ar6-tide-gauge',
      'ar6-altimeter',
      'noaa-lsa',
    ]);
    const [kopp, gauges] = records.map(({ years }) => years.find(({ year }) => year === 1900));
    expect(gauges?.level).toBeCloseTo(-15.8);
    expect(gauges?.low).toBeCloseTo(-18.51);
    // Moved from the model's own zero to the baseline: within the gauges' one-sigma range.
    expect(kopp?.level).toBeGreaterThan(gauges?.low ?? 0);
    expect(kopp?.level).toBeLessThan(gauges?.high ?? 0);
  });

  it('Given NOAA’s ten-day levels, Then only full years are averaged, with no range', () => {
    const noaa = seaRecords(common, modern).find(({ id }) => id === 'noaa-lsa');
    expect(noaa?.years[0]?.year).toBe(1993);
    expect(noaa?.years.at(-1)?.year).toBe(2024);
    expect(noaa?.years.every(({ low, high }) => low === null && high === null)).toBe(true);
    const baseline = noaa?.years.filter(({ year }) => year >= 1995 && year <= 2014) ?? [];
    expect(baseline).toHaveLength(20);
    expect(baseline.reduce((sum, { level }) => sum + level, 0) / 20).toBeCloseTo(0, 0);
  });

  it('Given the projections, Then each path has every year from 2020, its decades as published', async () => {
    const paths = await loadSeaPaths('/', fetchJson);
    expect(paths.size).toBe(5);
    const middle = paths.get('SSP2-4.5') ?? [];
    expect(middle[0]?.[0]).toBe(2020);
    const [, median, low, high] = middle.find(([year]) => year === 2100) ?? [];
    expect([median, low, high].map((cm) => Math.round((cm ?? 0) * 10) / 10)).toEqual([
      55.6, 43.5, 76.1,
    ]);
    expect(middle.find(([year]) => year === 2095)?.[1]).toBeCloseTo((47.7 + 55.6) / 2);
  });

  it('Given files that do not say what is expected, Then they are refused', () => {
    expect(() => seaRecords(common, { ...modern, baseline: '1986–2005' })).toThrow('baseline');
    expect(() => seaRecords(common, { ...modern, series: [] })).toThrow('No sea-level record');
    expect(() => seaRecords({ ...common, years: [] }, modern)).toThrow('No sea level for');
    expect(() => seaPaths({ ...projections, baseline: '1986–2005' })).toThrow('baseline');
    expect(() => seaPaths({ ...projections, quantiles: [] })).toThrow('quantile');
    expect(() => seaPaths({ ...projections, curves: [] })).toThrow('No sea-level path');
  });
});
