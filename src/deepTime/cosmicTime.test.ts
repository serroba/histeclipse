import { describe, expect, it } from 'vitest';
import { expansionAt } from '../astro/expansion';
import {
  COSMIC_END,
  COSMIC_MARKS,
  COSMIC_START,
  cosmicAgeAt,
  cosmicAgeParam,
  cosmicFraction,
  cosmicMarkAt,
  formatCosmicAge,
  galaxiesShown,
} from './cosmicTime';

describe('the cosmic clock (#1950)', () => {
  it('runs from the oldest light to today, and back', () => {
    expect(cosmicFraction(COSMIC_START)).toBe(0);
    expect(cosmicFraction(COSMIC_END)).toBe(1);
    expect(cosmicAgeAt(0)).toBe(COSMIC_START);
    expect(cosmicAgeAt(1)).toBe(COSMIC_END);
    for (const age of [0.001, 0.29, 1, 9.2])
      expect(cosmicAgeAt(cosmicFraction(age))).toBeCloseTo(age, 10);
  });

  it('gives the first million years as much room as later spans many times longer', () => {
    // On a log axis each tenfold stretch of time takes the same length.
    const first = cosmicFraction(0.004) - cosmicFraction(0.0004);
    const later = cosmicFraction(4) - cosmicFraction(0.4);
    expect(first).toBeCloseTo(later, 10);
  });

  it('keeps out of range ages at its ends', () => {
    expect(cosmicFraction(0)).toBe(0);
    expect(cosmicFraction(20)).toBe(1);
    expect(cosmicAgeAt(-1)).toBe(COSMIC_START);
    expect(cosmicAgeAt(2)).toBe(COSMIC_END);
  });

  it('dates its marks in order, through the expansion model', () => {
    const ages = COSMIC_MARKS.map((mark) => mark.ageGyr);
    expect([...ages].sort((a, b) => a - b)).toEqual(ages);
    const at = (id: string) => COSMIC_MARKS.find((mark) => mark.id === id)?.ageGyr ?? NaN;
    // JADES-GS-z14-0's light left it about 290 million years after the Big Bang.
    expect(at('earliest-galaxy')).toBeCloseTo(0.29, 2);
    // Dark energy takes over a little under 4 billion years ago in this model.
    expect(at('dark-energy')).toBeGreaterThan(10);
    expect(at('dark-energy')).toBeLessThan(10.5);
    expect(at('sun-forms')).toBeCloseTo(COSMIC_END - 4.5673, 6);
  });

  it('finds the last mark reached', () => {
    expect(cosmicMarkAt(COSMIC_START).id).toBe('oldest-light');
    expect(cosmicMarkAt(0.1).id).toBe('oldest-light');
    expect(cosmicMarkAt(1).id).toBe('earliest-galaxy');
    expect(cosmicMarkAt(COSMIC_END).id).toBe('today');
  });

  it('cites every mark but today', () => {
    for (const mark of COSMIC_MARKS.filter((m) => m.id !== 'today'))
      expect(mark.about).toMatch(/\]\([a-zA-Z0-9]+\)/);
  });

  it('says ages in words', () => {
    expect(formatCosmicAge(0.000372)).toBe('370,000 years');
    expect(formatCosmicAge(0.29)).toBe('290 million years');
    expect(formatCosmicAge(9.2)).toBe('9.2 billion years');
    expect(formatCosmicAge(COSMIC_END)).toBe('13.8 billion years');
  });

  it('keeps the age in the address to four figures, inside its parse range', () => {
    expect(cosmicAgeParam(0.000371793928)).toBe(0.0003718);
    expect(cosmicAgeParam(COSMIC_END)).toBeLessThanOrEqual(13.8);
  });

  it('stretches space by the model: a thousandth of today’s size near the oldest light', () => {
    expect(expansionAt(COSMIC_START).scale).toBeLessThan(0.001);
    expect(expansionAt(COSMIC_END).scale).toBe(1);
  });
});

describe('galaxiesShown (#1950)', () => {
  it('draws none of today’s galaxies before the earliest seen, and all of them later', () => {
    expect(galaxiesShown(COSMIC_START)).toBe(0);
    expect(galaxiesShown(0.2)).toBe(0);
    expect(galaxiesShown(1)).toBeGreaterThan(0);
    expect(galaxiesShown(1)).toBeLessThan(1);
    expect(galaxiesShown(COSMIC_END)).toBe(1);
  });
});
