import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { describe, expect, it } from 'vitest';

import { createMoonEphemeris } from './moon';
import { earthHeight, moonMonth, SYNODIC_MONTH } from './moonMonth';

const ephemeris = createMoonEphemeris(data, Moon);
/** TT less UT in January 2025, days (69 s). */
const DELTA_T = 69 / 86_400;
/** A UT moment in January 2025 as a TT Julian Day. */
const january = (day: number, hour: number, minute: number): number =>
  2_460_676.5 + (day - 1) + (hour + minute / 60) / 24 + DELTA_T;
const MINUTES = 1 / 1440;

/** Standing in Mare Smythii, as the Earthrise view does. */
const SMYTHII = { latitude: -1.5, longitude: 88, radiusKm: 1737.4 - 3.765 };

describe('the Moon’s month (#1465)', () => {
  // The phases of January 2025, as the US Naval Observatory gives them (UT).
  const month = moonMonth(ephemeris, january(15, 0, 0), null);

  it('runs from the new Moon before to the one after, the USNO’s to a few minutes', () => {
    // 30 December 2024, 22:27 UT.
    expect(Math.abs(month.start - january(-1, 22, 27))).toBeLessThan(5 * MINUTES);
    expect(Math.abs(month.end - january(29, 12, 36))).toBeLessThan(5 * MINUTES);
    expect(month.end - month.start).toBeGreaterThan(SYNODIC_MONTH - 0.6);
    expect(month.end - month.start).toBeLessThan(SYNODIC_MONTH + 0.6);
  });

  it('has its quarters in order, each the USNO’s to a few minutes', () => {
    expect(month.events.map(({ mark }) => mark)).toEqual(['new', 'first', 'full', 'last', 'new']);
    const [, first, full, last] = month.events;
    expect(Math.abs((first?.jdTT ?? 0) - january(6, 23, 56))).toBeLessThan(5 * MINUTES);
    expect(Math.abs((full?.jdTT ?? 0) - january(13, 22, 27))).toBeLessThan(5 * MINUTES);
    expect(Math.abs((last?.jdTT ?? 0) - january(21, 20, 31))).toBeLessThan(5 * MINUTES);
  });

  it('is the same month whatever moment in it is asked about, and the next from its end', () => {
    const early = moonMonth(ephemeris, month.start + 0.01, null);
    const late = moonMonth(ephemeris, month.end - 0.01, null);
    // Each search pins its moment to a minute.
    expect(Math.abs(early.start - month.start)).toBeLessThan(MINUTES);
    expect(Math.abs(late.end - month.end)).toBeLessThan(MINUTES);
    const next = moonMonth(ephemeris, month.end + 0.01, null);
    expect(Math.abs(next.start - month.end)).toBeLessThan(MINUTES);
  });

  it('standing in Mare Smythii, Earth rises once and sets once, as the Moon nods', () => {
    const standing = moonMonth(ephemeris, january(15, 0, 0), SMYTHII);
    const horizon = standing.events.filter(({ mark }) => mark === 'rises' || mark === 'sets');
    expect(horizon.map(({ mark }) => mark)).toEqual(['rises', 'sets']);
    const [rises, sets] = horizon;
    expect(rises?.jdTT).toBeGreaterThan(january(5, 0, 0));
    expect(rises?.jdTT).toBeLessThan(january(6, 6, 0));
    expect(sets?.jdTT).toBeGreaterThan(january(22, 0, 0));
    expect(sets?.jdTT).toBeLessThan(january(22, 12, 0));
    // At those moments Earth's centre is on the level, and in between it is up.
    expect(Math.abs(earthHeight(ephemeris, SMYTHII, rises?.jdTT ?? 0) ?? 1)).toBeLessThan(0.01);
    expect(earthHeight(ephemeris, SMYTHII, january(15, 0, 0))).toBeGreaterThan(6);
    // In order among the quarters.
    const times = standing.events.map(({ jdTT }) => jdTT);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('beyond the orientation’s reach, has no place to say Earth’s height at', () => {
    expect(earthHeight(ephemeris, SMYTHII, 2_451_545 + 150 * 36_525)).toBeNull();
  });
});
