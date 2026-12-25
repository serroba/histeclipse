import { describe, expect, it } from 'vitest';

import levels from '../../../public/data/warming-levels/index.json';
import temperature from '../../../public/data/holocene-temperature.json';
import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import { crossingText } from '../../data/warmingCrossings';
import type { WarmingLevels } from '../../data/warmingLevels';
import { defaultViewState, withLayer } from '../../state/viewState';
import {
  aheadLevelText,
  behindText,
  levelAhead,
  levelsAhead,
  levelsBehind,
  measuredYear,
  warmthNow,
} from './warmingMarks';

const data = temperature as unknown as HoloceneTemperature;
const index = levels as unknown as WarmingLevels;
const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const here = {
  ...base,
  layers: withLayer(base.layers, 'temperature', true),
  location: { latitude: -33.87, longitude: 151.21 },
};

/** A record of these annual means, all complete. */
function record(years: readonly (readonly [number, number])[]): HoloceneTemperature {
  const points = years.map(([year, celsius]) => [year, celsius, celsius, celsius] as const);
  return { series: [{ id: 'hadcrut5', points }] } as unknown as HoloceneTemperature;
}

describe('the warming levels behind us (#2183)', () => {
  it('tells the first year at a level from the years that have all stayed above it', () => {
    expect(levelsBehind(data)).toEqual([
      { level: 0.5, first: 1944, since: 1993 },
      { level: 1, first: 2010, since: 2014 },
    ]);
    const [half] = levelsBehind(data);
    expect(half && behindText(half)).toBe(
      '0.5°C is behind us. A single year first reached it in 1944; every year since 1993 has been above it. Measured, HadCRUT5. Show 1993 on the globe.',
    );
    const [once] = levelsBehind(
      record([
        [2000, 0.2],
        [2001, 0.6],
        [2002, 0.7],
      ]),
    );
    expect(once && behindText(once)).toContain('Every year since 2001 has been above it.');
  });

  it('leaves out a level the record has not stayed above', () => {
    expect(
      levelsBehind(
        record([
          [2000, 0.6],
          [2001, 0.4],
        ]),
      ),
    ).toEqual([]);
    expect(levelsBehind(record([[2000, 0.2]]))).toEqual([]);
    expect(warmthNow(record([]))).toBeNull();
  });

  it('is as warm now as the latest full year, not the year under way', () => {
    expect(warmthNow(data)).toEqual({ year: 2025, celsius: 1.41 });
  });
});

describe('the warming levels ahead (#2183)', () => {
  it('has the year each path passes each level, from the IPCC’s table', () => {
    const two = levelsAhead(index).find(({ level }) => level === 2);
    expect(two && [...two.years]).toEqual([
      ['SSP1-1.9', null],
      ['SSP1-2.6', null],
      ['SSP2-4.5', 2053],
      ['SSP3-7.0', 2047],
      ['SSP5-8.5', 2042],
    ]);
    expect(two && aheadLevelText(two, 'SSP2-4.5')).toBe(
      '2°C, as a 20-year average. Paths: Intermediate around 2053 (picked), Very low not by 2100, Low not by 2100, High around 2047, Very high around 2042. IPCC AR6, central estimates. See what it could mean here.',
    );
    expect(crossingText(index, 2)).toBe(
      'First passed around 2053 (Intermediate), 2047 (High), 2042 (Very high). Not by 2100: Very low, Low.',
    );
    expect(crossingText(index, 1.5)).not.toContain('Not by 2100');
  });
});

describe('a level tapped (#2183)', () => {
  it('opens its map where the path passes it, at the same place, with Temperature still on', () => {
    const at = levelAhead(here, 2, 2053);
    expect(at.time.date.year).toBe(2053);
    expect([...at.layers].sort()).toEqual(['futures', 'temperature']);
    expect(at.climate).toMatchObject({ level: 2, page: 'map', variable: 'temperature' });
    expect(at.location).toEqual(here.location);
    expect(at.camera).toEqual(here.camera);
  });

  it('opens a level the path does not pass all the same, in the years ahead', () => {
    const at = levelAhead(here, 4, null);
    expect(at.time.date.year).toBe(2050);
    expect(at.climate.level).toBe(4);
    // A year ahead already on the bar is kept.
    expect(levelAhead(at, 3, null).time).toEqual(at.time);
  });

  it('goes back to a measured year, with Temperature’s own map in place of the projection', () => {
    const back = measuredYear(levelAhead(here, 2, 2053), 1993);
    expect(back.time.date.year).toBe(1993);
    expect([...back.layers]).toEqual(['temperature']);
    expect(back.location).toEqual(here.location);
  });
});
