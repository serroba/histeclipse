import { describe, expect, it } from 'vitest';

import { byMonth, defaultLevel, niceSpeed, speedAt, speedLabel, speedsFor } from './playSpeeds';

describe('the Years bar’s speeds (#915)', () => {
  it('Given a speed, Then rounded to read easily: months under a year, else 1, 2 or 5 × 10ⁿ', () => {
    expect([0.04, 0.1, 0.2, 0.3, 0.5, 0.9].map((each) => niceSpeed(each) * 12)).toEqual([
      1, 1, 2, 3, 6, 6,
    ]);
    expect([1.43, 2.6, 5.7, 17, 98, 391, 1172, 8000].map(niceSpeed)).toEqual([
      1, 2, 5, 20, 100, 500, 1000, 10000,
    ]);
  });

  it('Given speeds, Then in words', () => {
    expect([1 / 12, 0.5, 1, 1000].map(speedLabel)).toEqual([
      '1 month/s',
      '6 months/s',
      '1 yr/s',
      '1,000 yr/s',
    ]);
  });

  it('Given a window, Then slow, medium and fast in about a quarter-hour, two minutes and twenty seconds', () => {
    expect(speedsFor(172).map(({ label }) => label)).toEqual(['2 months/s', '1 yr/s', '10 yr/s']);
    expect(speedsFor(11725).map(({ label }) => label)).toEqual(['10 yr/s', '100 yr/s', '500 yr/s']);
    expect(speedsFor(100).map(({ label }) => label)).toEqual(['1 month/s', '6 months/s', '5 yr/s']);
  });

  it('Given levels that fall together, Then one speed, and a level gone takes the slower', () => {
    // Ten years: slow and medium both round to a month a second.
    expect(speedsFor(10).map(({ level }) => level)).toEqual(['slow', 'fast']);
    expect(speedAt(10, 'medium').level).toBe('slow');
    expect(speedAt(10, 'fast').yearsPerSecond).toBeCloseTo(0.5);
    expect(speedAt(0, 'slow').label).toBe('1 month/s');
  });

  it('Given a speed, Then month by month up to a year a second', () => {
    expect([1 / 12, 0.5, 1, 2, 20].map(byMonth)).toEqual([true, true, true, false, false]);
  });
});

describe('the level play starts at (#984)', () => {
  it('Given the Holocene, Then medium: a hundred years a second, the whole of it in two minutes', () => {
    expect(defaultLevel(11_725)).toBe('medium');
    expect(speedAt(11_725, defaultLevel(11_725)).label).toBe('100 yr/s');
    expect(defaultLevel(1000)).toBe('medium');
  });

  it('Given the industrial era (#1440), Then medium: two years a second, 1750 to today in two minutes', () => {
    expect(defaultLevel(276)).toBe('medium');
    expect(speedAt(276, defaultLevel(276)).label).toBe('2 yr/s');
  });

  it('Given El Niño’s years or a century, Then slow, so the months do not rush by (#919)', () => {
    expect(defaultLevel(172)).toBe('slow');
    expect(speedAt(172, defaultLevel(172)).label).toBe('2 months/s');
    expect(defaultLevel(210)).toBe('slow');
    expect(defaultLevel(249)).toBe('slow');
  });
});
