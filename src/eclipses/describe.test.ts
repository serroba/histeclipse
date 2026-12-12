import { describe, expect, it } from 'vitest';

import type { LunarEclipse } from '../data/lunarCatalog';
import { calendarDateOf, julianDayNumber } from '../time/julianDay';
import { astronomicalYear } from '../time/year';
import {
  describeLunarEclipse,
  describeSolarEclipse,
  eclipseMoment,
  eclipseMomentAt,
  fromGreatest,
  eclipseSelection,
  findSelected,
  isSolar,
} from './describe';
import type { SolarEclipse } from '../data/solarCatalog';
import century from '../../public/data/solar/2000.json';

const day = (year: number, month: number, date: number, calendar: 'julian' | 'gregorian') =>
  calendarDateOf(astronomicalYear(year), month, date, calendar);

function eclipse(overrides: Partial<LunarEclipse>): LunarEclipse {
  return {
    jdTT: julianDayNumber(2_460_748.79161),
    kind: 'total',
    umbralMagnitude: 1.1795,
    penumbralMagnitude: 2.2616,
    gamma: 0.3479,
    deltaT: 69,
    sublunar: [2.68, -102.25],
    ...overrides,
  };
}

// 2025 March 14: NASA gives greatest eclipse at 06:59:56 TD, i.e. 06:58:47 UT.
const MARCH_2025 = eclipse({});
// 621 BCE April 22 (Julian), ΔT 18,776 s.
const APRIL_621_BCE = eclipse({ jdTT: julianDayNumber(1_494_714.805964), deltaT: 18_776 });

describe('eclipseMoment', () => {
  it('gives greatest eclipse in UT, to the minute', () => {
    expect(eclipseMoment(MARCH_2025)).toEqual({
      date: day(2025, 3, 14, 'gregorian'),
      minuteOfDay: 6 * 60 + 59,
    });
  });

  it('uses the Julian calendar before 1582 and subtracts the large ancient ΔT', () => {
    // 07:20:35 TT minus 5 h 12 min 56 s.
    expect(eclipseMoment(APRIL_621_BCE)).toEqual({
      date: day(-620, 4, 22, 'julian'),
      minuteOfDay: 2 * 60 + 8,
    });
  });

  it('rolls over to the next day when rounding reaches midnight', () => {
    // 2000 January 1, 23:59:40 UT (ΔT 0 to keep the arithmetic visible).
    const lateNight = eclipse({ jdTT: julianDayNumber(2_451_545.49977), deltaT: 0 });
    expect(eclipseMoment(lateNight)).toEqual({
      date: day(2000, 1, 2, 'gregorian'),
      minuteOfDay: 0,
    });
  });
});

describe('selection', () => {
  it('selects an eclipse by its UT day', () => {
    expect(eclipseSelection(APRIL_621_BCE)).toEqual({
      kind: 'lunar',
      date: day(-620, 4, 22, 'julian'),
    });
  });

  it('finds the selected eclipse, whatever calendar the date is written in', () => {
    const eclipses = [MARCH_2025, APRIL_621_BCE];
    expect(findSelected(eclipses, { kind: 'lunar', date: day(-620, 4, 22, 'julian') })).toBe(
      APRIL_621_BCE,
    );
    // The same day in the proleptic Gregorian calendar.
    expect(findSelected(eclipses, { kind: 'lunar', date: day(-620, 4, 15, 'gregorian') })).toBe(
      APRIL_621_BCE,
    );
  });

  it('finds nothing for other days, solar selections, or no selection', () => {
    const eclipses = [MARCH_2025];
    expect(
      findSelected(eclipses, { kind: 'lunar', date: day(2025, 3, 15, 'gregorian') }),
    ).toBeUndefined();
    expect(
      findSelected(eclipses, { kind: 'solar', date: day(2025, 3, 14, 'gregorian') }),
    ).toBeUndefined();
    expect(findSelected(eclipses, null)).toBeUndefined();
  });
});

describe('describeLunarEclipse', () => {
  it.each([
    [MARCH_2025, 'Total lunar eclipse', 'umbral magnitude 1.18'],
    [
      eclipse({ kind: 'partial', umbralMagnitude: 0.1491 }),
      'Partial lunar eclipse',
      'umbral magnitude 0.15',
    ],
    [
      eclipse({ kind: 'penumbral', umbralMagnitude: -0.95, penumbralMagnitude: 0.0139 }),
      'Penumbral lunar eclipse',
      'penumbral magnitude 0.01',
    ],
  ])('describes %#', (input, title, depth) => {
    expect(describeLunarEclipse(input)).toMatchObject({ title, depth });
  });
});

describe('solar eclipses', () => {
  const total: SolarEclipse = {
    jdTT: julianDayNumber(2_460_409.262_84),
    kind: 'total',
    gamma: 0.3431,
    magnitude: 1.0565,
    deltaT: 69,
    greatest: [25.29, -104.15],
    elements: {
      t0: julianDayNumber(2_460_409.25),
      x: [-0.318249],
      y: [0.219764],
      d: [7.5862],
      mu: [89.591217],
      l1: [0.535814],
      l2: [-0.010272],
      tanF1: 0.0046683,
      tanF2: 0.004645,
    },
  };

  it('describes kind and magnitude', () => {
    expect(describeSolarEclipse(total)).toMatchObject({
      title: 'Total solar eclipse',
      depth: 'magnitude 1.056 at greatest eclipse',
    });
  });

  it('says what the kind and its magnitude mean, in everyday words (#1571)', () => {
    const words = describeSolarEclipse(total);
    expect(words.meaning).toMatch(/covers the whole Sun/);
    expect(words.depthMeaning).toMatch(/1 or more means all of it/);
  });

  it('is told apart from lunar eclipses and selected as solar', () => {
    expect(isSolar(total)).toBe(true);
    expect(isSolar(MARCH_2025)).toBe(false);
    expect(eclipseSelection(total)).toEqual({ kind: 'solar', date: day(2024, 4, 8, 'gregorian') });
    expect(
      findSelected([MARCH_2025, total], { kind: 'solar', date: day(2024, 4, 8, 'gregorian') }),
    ).toBe(total);
  });
});

describe('eclipseMomentAt', () => {
  const april2024 = (century as unknown as SolarEclipse[]).find(
    (record) =>
      eclipseSelection(record).date.year === 2024 && eclipseSelection(record).date.month === 4,
  );
  if (april2024 === undefined) throw new Error('2024 April 8 is missing from the catalog');
  const minuteOf = (hours: number, minutes: number) => hours * 60 + minutes;

  it('moves to the moment the eclipse is deepest at the place', () => {
    // NASA: totality in Dallas 18:40:43–18:44:35 UT.
    const dallas = eclipseMomentAt(april2024, { latitude: 32.7767, longitude: -96.797 });
    expect(dallas.date).toEqual(day(2024, 4, 8, 'gregorian'));
    expect(dallas.minuteOfDay).toBeGreaterThanOrEqual(minuteOf(18, 42));
    expect(dallas.minuteOfDay).toBeLessThanOrEqual(minuteOf(18, 43));
  });

  it('keeps greatest eclipse with no place, where the shadow misses, and for the Moon', () => {
    expect(eclipseMomentAt(april2024, null)).toEqual(eclipseMoment(april2024));
    expect(eclipseMomentAt(april2024, { latitude: -33.87, longitude: 151.21 })).toEqual(
      eclipseMoment(april2024),
    );
    expect(eclipseMomentAt(MARCH_2025, { latitude: 0, longitude: 0 })).toEqual(
      eclipseMoment(MARCH_2025),
    );
  });
});

describe('fromGreatest (#954)', () => {
  it('says the moment against greatest eclipse in words', () => {
    expect(fromGreatest(-83)).toBe('83 min before greatest');
    expect(fromGreatest(0)).toBe('at greatest eclipse');
    expect(fromGreatest(95)).toBe('95 min after greatest');
  });
});
