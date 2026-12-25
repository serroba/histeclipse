import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { RAIN_MAPS } from '../../data/rainMaps';
import { mapWords, placeWords, rainChart, trendPerDecade } from './rainModel';
import { loadRainRecord, type RainRecord } from './records';
import type { Packed } from '../../util/packedImage';

const fetchServed = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));

const records = await Promise.all(RAIN_MAPS.map((id) => loadRainRecord(id, '/', fetchServed)));
const recordOf = (id: RainRecord['id']): RainRecord => {
  const found = records.find((record) => record.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('what each map says', () => {
  it('Given the maps, Then where, when, how much on average and how much of it is clear', () => {
    expect(mapWords(recordOf('gpcc-1951'))).toBe(
      'Land, 1951–2024: on average 1.0 mm a year wetter each decade. The trend is clear on 29% of it; the rest is faded.',
    );
    expect(mapWords(recordOf('wettest'))).toMatch(
      /^Land with enough stations, 1951–2018: on average 0\.7 mm more rain each decade\./,
    );
    expect(mapWords(recordOf('hottest'))).toContain('on average 0.16 °C hotter each decade');
    expect(mapWords(recordOf('drought'))).toMatch(
      /^Land, 1951–2023: on average 0\.0[78] index points drier each decade\. The trend is clear on 44%/,
    );
  });

  it('Given either map since 1980, Then both records on the same land, which differ in sign', () => {
    const both =
      'The two records differ: on the same land, GPCC 6.8 mm a year wetter, GPCP 0.8 mm a year drier.';
    expect(mapWords(recordOf('gpcc-1980'))).toContain(both);
    expect(mapWords(recordOf('gpcp-1980'))).toContain(both);
    expect(mapWords(recordOf('gpcp-1980'))).toMatch(/^Land and sea, 1980–2024/);
  });

  it('Given a straight line, Then its slope a decade, over the period alone', () => {
    const line = { id: 'gpcc', name: '', years: [1990, 2000, 2010, 2020], values: [99, 1, 3, 5] };
    expect(trendPerDecade(line as RainRecord['lines'][number], [2000, 2020])).toBeCloseTo(2);
  });
});

describe('the trend at a place', () => {
  // Three columns by three rows: 180°W, 0° and 180°E; 90°N, 0° and 90°S.
  const data = new Uint8ClampedArray(36);
  data.set([255, 128, 255, 255], 0);
  data.set([64, 128, 0, 255], 16);
  const packed: Packed = { width: 3, height: 3, data };
  const at = (latitude: number, longitude: number): string =>
    placeWords(recordOf('gpcc-1951'), packed, { latitude, longitude });

  it('Given a place, Then its nearest point’s trend, and whether it is clear', () => {
    expect(at(10, -20)).toBe(
      'At the place picked: 59.8 mm a year drier each decade, not a clear trend.',
    );
  });

  it('Given a trend at the end of the colours, Then at least that; with no data, so said', () => {
    expect(at(90, -180)).toBe(
      'At the place picked: at least 120.0 mm a year wetter each decade, a clear trend.',
    );
    expect(at(-90, 180)).toBe('At the place picked: no data.');
  });
});

describe('the chart', () => {
  it('Given rain in 2024, Then both records from 1891, the period shaded, each value signed', () => {
    const chart = rainChart(recordOf('gpcc-1980'), 2024);
    expect([chart.first, chart.last]).toEqual([1891, 2025]);
    expect(chart.lines.map(({ id }) => id)).toEqual(['gpcc', 'gpcp']);
    expect(chart.band[0]).toBeGreaterThan(600);
    expect(chart.cursorX).toBeGreaterThan(990);
    expect(chart.key.map(({ value }) => value)).toEqual(['+19.5 mm', '+11.1 mm']);
  });

  it('Given 1950, Then the record not begun has a dash; past the end, the last with its year', () => {
    const early = rainChart(recordOf('gpcc-1951'), 1950);
    expect(early.key.map(({ value }) => value)).toEqual(['+25.9 mm', '–']);
    const late = rainChart(recordOf('hottest'), 2024);
    expect(late.key[0]?.value).toBe('+0.87 °C (2018)');
    expect(late.cursorX).toBeNull();
    expect(rainChart(recordOf('wettest'), 1952).key[0]?.value).toBe('−2.9 mm');
  });

  it('Given drought, Then the share of the land, with no sign, on a chart from zero', () => {
    const chart = rainChart(recordOf('drought'), 2023);
    expect(chart.key[0]?.value).toBe('31%');
    expect(chart.zeroY).toBe(200);
    expect(rainChart(recordOf('drought'), 1800).cursorX).toBeNull();
  });
});

describe('the files', () => {
  it('Given a file without the map asked for, Then it says which', async () => {
    const empty = async (url: string): Promise<Response> => {
      const file = (await (await fetchServed(url)).json()) as object;
      return new Response(JSON.stringify({ ...file, curves: [] }));
    };
    await expect(loadRainRecord('drought', '/', empty)).rejects.toThrow('no spei12');
  });
});
