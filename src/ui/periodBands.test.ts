import { describe, expect, it } from 'vitest';

import { bandsFor, YEARS_AHEAD } from '../deepTime/chart';
import { LAST_YEAR, PRESENT_YEAR } from '../time/present';
import { deepTicks, roundStep } from './axisMarks';
import { deepShort, readingAt } from './periodBands';

describe('what a point on a time slider reads', () => {
  const phanerozoic = bandsFor(540);

  it('gives the moment there and the chapter it falls in', () => {
    // Halfway along 540 million years: 270 million years ago, in the Permian.
    expect(readingAt(0.5, 540, 0, phanerozoic)).toBe('270 million years ago · Permian');
    // The span starts just before the Cambrian (538.8 Ma), in the Ediacaran's last sliver.
    expect(readingAt(0, 540, 0, phanerozoic)).toBe('540 million years ago · Ediacaran');
  });

  it('holds to the slider’s ends beyond them', () => {
    expect(readingAt(-0.2, 540, 0, phanerozoic)).toBe(readingAt(0, 540, 0, phanerozoic));
    expect(readingAt(1.3, 540, 0, phanerozoic)).toBe('Today · Quaternary');
  });

  it('changes chapter at a boundary', () => {
    // 251.902 Ma is the Triassic's base, as the chart has it: just after it, the Triassic.
    const triassic = phanerozoic.find(({ unit }) => unit.name === 'Triassic');
    if (triassic === undefined) throw new Error('no Triassic');
    const at = (ma: number): string => readingAt(1 - ma / 540, 540, 0, phanerozoic);
    expect(at(triassic.unit.base + 0.01)).toMatch(/· Permian$/);
    expect(at(triassic.unit.base - 0.01)).toMatch(/· Triassic$/);
  });

  it('says the years in their own words, past 1950 too, in the age that runs to today', () => {
    const holocene = bandsFor(0.0117);
    const year = (ma: number): string => String(Math.round(1950 - ma * 1e6));
    const today = (1950 - PRESENT_YEAR) / 1e6;
    expect(readingAt(1, 0.0117, today, holocene, year)).toBe(
      `${String(PRESENT_YEAR)} · Meghalayan`,
    );
    expect(readingAt(0, 0.0117, today, holocene, year)).toBe('-9750 · Greenlandian');
  });

  it('keeps the exact 2028 boundary on the future side after a slider round trip', () => {
    const oldest = 200 / 1e6;
    const youngest = -150 / 1e6;
    const unit = { ...YEARS_AHEAD, base: -78 / 1e6, top: youngest };
    const read = (year: number) =>
      readingAt(
        (year - 1750) / 350,
        oldest,
        youngest,
        [{ unit, left: 278 / 350, width: 72 / 350 }],
        () => String(year),
      );
    expect(read(2028)).toBe('2028 · Paths to 2100');
    expect(read(2027.999)).toBe('2027.999');
    expect(readingAt(1, 0.0117, -77 / 1e6, [], String)).toBe(String(-77 / 1e6));
  });

  it('Given the bar to 2100 (#2179), Then today is in the Great Acceleration and the years after on the paths, 2100 too', () => {
    const ma = (at: number): number => (1950 - at) / 1e6;
    const [oldest, youngest] = [ma(1750), ma(LAST_YEAR)];
    const bands = bandsFor(oldest, undefined, youngest);
    const year = (at: number): string => String(Math.round(1950 - at * 1e6));
    const at = (when: number): string =>
      readingAt((when - 1750) / (LAST_YEAR - 1750), oldest, youngest, bands, year);
    expect(at(PRESENT_YEAR)).toBe(`${String(PRESENT_YEAR)} · Great Acceleration`);
    expect(at(PRESENT_YEAR + 1)).toBe(`${String(PRESENT_YEAR + 1)} · Paths to 2100`);
    expect(at(LAST_YEAR)).toBe(`${String(LAST_YEAR)} · Paths to 2100`);
    // An age that runs to the present does not hold the years after it.
    const holocene = bandsFor(ma(-9699), undefined, youngest);
    expect(readingAt(1, ma(-9699), youngest, holocene, year)).toBe(String(LAST_YEAR));
  });
});

describe('the round marks between a slider’s ends', () => {
  it('steps by 1, 2 or 5 times a power of ten', () => {
    expect(roundStep(540, 5)).toBe(200);
    expect(roundStep(2.6, 5)).toBe(1);
    expect(roundStep(4568, 5)).toBe(1000);
    expect(roundStep(11_976, 5)).toBe(5000);
  });

  it('marks deep time in Ma, and in ka under a million years, clear of the ends', () => {
    expect(deepTicks(540, 0).map(({ label }) => label)).toEqual(['200 Ma', '400 Ma']);
    expect(deepTicks(4568, 0).map(({ label }) => label)).toEqual([
      '1,000 Ma',
      '2,000 Ma',
      '3,000 Ma',
    ]);
    expect(deepTicks(2.6, 0).map(({ label }) => label)).toEqual(['1 Ma', '2 Ma']);
    expect(deepTicks(0.6, 0).map(({ label }) => label)).toEqual(['200 ka', '400 ka']);
  });
});

describe('the ends, short enough for a phone', () => {
  it('names deep time in Ma, ka under a million years, and now', () => {
    expect(deepShort(540)).toBe('540 Ma');
    expect(deepShort(4568)).toBe('4,568 Ma');
    expect(deepShort(2.6)).toBe('2.6 Ma');
    expect(deepShort(0.021)).toBe('21 ka');
    expect(deepShort(0)).toBe('now');
  });
});
