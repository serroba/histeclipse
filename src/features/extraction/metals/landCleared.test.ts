import { describe, expect, it } from 'vitest';

import { producerWords } from '../producers';
import {
  areaWords,
  greenAgain,
  landBrief,
  landKey,
  landLight,
  landNote,
  landSaid,
  mostCleared,
  mostLand,
  outlinesNote,
  stepsBy,
} from './landCleared';
import { testLand } from './testLand';

const land = testLand();

describe('the land cleared for mines (#2078)', () => {
  it('shows the steps over by a year, and every one from the record’s last', () => {
    expect(
      [1984, 1989, 1990, 2004, 2005, 2021, 2022, 2060].map((year) => stepsBy(land, year)),
    ).toEqual([0, 0, 1, 3, 4, 7, 8, 8]);
  });

  it('lights each place as the cube root of its land, on one scale for every year', () => {
    const most = mostLand(land);
    expect(most).toBe(8000);
    expect([...landLight(land, 1, most).cleared]).toEqual([0.25, 0]);
    expect([...landLight(land, 7, most).cleared]).toEqual([1, 0]);
  });

  it('is green, and as bright, once half of what was cleared was seen green again (#2268)', () => {
    expect([...landLight(land, 7, 8000).regrown]).toEqual([0, 0]);
    const last = landLight(land, 8, 8000);
    expect([[...last.regrown], [...last.cleared]]).toEqual([
      [1, 0],
      [0, 0],
    ]);
    expect([greenAgain(2, 1), greenAgain(2, 0.9), greenAgain(0, 5)]).toEqual([true, false, false]);
  });

  it('says close up what the outlines are, and from afar that they are there (#2078)', () => {
    expect(outlinesNote(land, 1980, true)).toBe('');
    expect(outlinesNote(land, 2005, false)).toBe(' Zoom in for the largest mines’ outlines.');
    expect(outlinesNote(land, 2005, true)).toMatch(/as they were by about 2020, fuller the more/);
  });

  it('never gives land with no known year one: it shows only once every step does', () => {
    expect(landLight(land, 7, 8000).unknown).toBeNull();
    // Then each patch is in the colour of what it has most of, never of both.
    const { regrown, unknown } = landLight(land, 8, 8000);
    expect([...regrown]).toEqual([1, 0]);
    expect(unknown?.[0]).toBe(0);
    expect(unknown?.[1]).toBeCloseTo(0.63);
    expect(landKey(land, 1987)).toEqual([]);
    expect(landKey(land, 2021)).toHaveLength(2);
    expect(landKey(land, 2022).map(({ name }) => name)).toEqual([
      'cleared since 1985',
      'and half or more seen green again',
      'mostly of unknown year',
    ]);
  });

  it('names the countries with the most of the land lit, bare desert’s only once it is', () => {
    expect(mostCleared(land, 0)).toEqual([]);
    expect(mostCleared(land, 7).map(producerWords)).toEqual(['China 100%']);
    expect(mostCleared(land, 8).map(producerWords)).toEqual(['China 82%', 'Chile 18%']);
  });

  it('gives areas no more exactly than the maps do', () => {
    expect([125, 107_152, 4_059_616].map(areaWords)).toEqual([
      '1.25 km²',
      '1,070 km²',
      '40,600 km²',
    ]);
  });

  it('says when the record starts, and how much had been cleared by a year', () => {
    expect(landNote(land, 1987)).toBe(
      'The record of land cleared for mines starts in 1985: its first lights are in 1990.',
    );
    expect(landNote(land, 2008)).toBe(
      'Lights: 80 km² cleared for mines of every kind, 1985 to 2005.',
    );
  });

  it('says on the chip what the lights hold to: steps of years, or the last one', () => {
    expect(landBrief(land, 1950)?.short).toBe('mined land from 1985');
    expect(landBrief(land, 2008)?.short).toBe('land every five years');
    expect(landBrief(land, 2022)).toBeNull();
    expect(landBrief(land, 2025)?.short).toBe('land as in 2022');
  });

  it('says in words who has the most, and how much has no known year', () => {
    expect(landSaid(land, 1950)).toBe(landNote(land, 1950));
    expect(landSaid(land, 2008)).toBe(
      `${landNote(land, 2008)} Most of it: China 100%. Seen green again at some time by then: 1 km².`,
    );
    expect(landSaid(land, 2022)).toBe(
      'Lights: 80 km² cleared for mines of every kind, 1985 to 2022. Another 30 km² of mines’ land has no known year. Most of it: China 82%, Chile 18%. Seen green again at some time by then: 51 km².',
    );
  });
});
