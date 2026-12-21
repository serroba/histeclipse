import { describe, expect, it } from 'vitest';
import { LAST_SCATTERING_Z, ageAtScale, expansionAt } from '../astro/expansion';
import {
  CMB_TODAY_K,
  COSMIC_END,
  COSMIC_MARKS,
  COSMIC_START,
  cosmicAgeAt,
  cosmicAgeParam,
  cosmicFraction,
  blackbodyColour,
  closerWords,
  cmbGlow,
  cmbNote,
  cmbTemperature,
  cosmicCloser,
  cosmicMarkAt,
  formatCosmicAge,
  formedNote,
  galaxiesShown,
  lightConeMly,
  observedNote,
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
    expect(at('earliest-galaxy')).toBeCloseTo(0.283, 3);
    // Dark energy takes over a little under 4 billion years ago in this model.
    expect(at('dark-energy')).toBeGreaterThan(10);
    expect(at('dark-energy')).toBeLessThan(10.5);
    // The speed-up comes first, where dark energy's push equals matter's pull (#1986): PDG's
    // 7.70 ± 0.10 billion years and half reionization at 690 ± 90 million years.
    expect(at('speed-up')).toBeCloseTo(7.7, 0);
    expect(at('reionization')).toBeGreaterThan(0.6);
    expect(at('reionization')).toBeLessThan(0.78);
    expect(COSMIC_MARKS.map((m) => m.ageGyr)).toEqual(
      [...COSMIC_MARKS.map((m) => m.ageGyr)].sort((a, b) => a - b),
    );
    expect(at('sun-forms')).toBeCloseTo(COSMIC_END - 4.5673, 6);
  });

  it('finds the last mark reached', () => {
    expect(cosmicMarkAt(COSMIC_START).id).toBe('oldest-light');
    expect(cosmicMarkAt(0.1).id).toBe('oldest-light');
    expect(cosmicMarkAt(0.4).id).toBe('earliest-galaxy');
    expect(cosmicMarkAt(1).id).toBe('reionization');
    expect(cosmicMarkAt(8).id).toBe('speed-up');
    expect(cosmicMarkAt(COSMIC_END).id).toBe('today');
  });

  it('recognises each mark at the age saved by the clock', () => {
    for (const mark of COSMIC_MARKS) {
      expect(cosmicMarkAt(cosmicAgeParam(mark.ageGyr))).toBe(mark);
    }
    expect(cosmicMarkAt(0.2828).id).toBe('oldest-light');
    expect(cosmicMarkAt(0.2829).id).toBe('earliest-galaxy');
  });

  it('cites every mark but today', () => {
    for (const mark of COSMIC_MARKS.filter((m) => m.id !== 'today'))
      expect(mark.about).toMatch(/\]\([a-zA-Z0-9]+\)/);
  });

  it('says ages in words', () => {
    expect(formatCosmicAge(0.000372)).toBe('372,000 years');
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
  it('says, while they come in, that these are today’s galaxies, not their forming (#1986)', () => {
    expect(formedNote(0.2)).toBeNull();
    expect(formedNote(1)).toContain('not to show them forming');
    expect(formedNote(COSMIC_END)).toBeNull();
  });
});

describe('the young universe, drawn closer (#1951)', () => {
  it('comes about 130 times closer at the oldest light, and not at all from an eighth of its size', () => {
    expect(cosmicCloser(COSMIC_START)).toBeCloseTo(0.12 * (1 + LAST_SCATTERING_Z), -1);
    expect(cosmicCloser(ageAtScale(0.12))).toBeCloseTo(1, 3);
    expect(cosmicCloser(5)).toBe(1);
    expect(cosmicCloser(COSMIC_END)).toBe(1);
  });

  it('says how much closer, and nothing at its own size', () => {
    expect(closerWords(272.7)).toBe(
      'Seen 273 times closer, so the part of the young universe we can now see fills the view.',
    );
    expect(closerWords(1.5)).toBe(
      'Seen 1.5 times closer, so the part of the young universe we can now see fills the view.',
    );
    expect(closerWords(1)).toBeNull();
  });
});

describe('the oldest light’s glow (#1951)', () => {
  it('is about 3,000 kelvin as it is set free and 2.7255 today', () => {
    expect(cmbTemperature(COSMIC_START)).toBeCloseTo(CMB_TODAY_K * (1 + LAST_SCATTERING_Z), -1);
    expect(cmbTemperature(COSMIC_END)).toBeCloseTo(CMB_TODAY_K, 3);
  });

  it('glows whole as it is set free, fading out before the earliest galaxy seen', () => {
    expect(cmbGlow(COSMIC_START)).toBeCloseTo(1, 2);
    const darkAges = ageAtScale(CMB_TODAY_K / 798);
    expect(cmbGlow(darkAges * 0.99)).toBeGreaterThan(0);
    expect(cmbGlow(darkAges * 1.01)).toBe(0);
    expect(darkAges).toBeLessThan(0.29);
  });

  it('is orange at 3,000 kelvin, deep red at 1,000, white-blue when hotter than the Sun', () => {
    const [r3, g3, b3] = blackbodyColour(3000);
    expect(r3).toBe(1);
    expect(g3).toBeGreaterThan(0.6);
    expect(b3).toBeGreaterThan(0.2);
    expect(b3).toBeLessThan(g3);
    expect(blackbodyColour(1000)).toEqual([1, expect.any(Number), 0]);
    expect(blackbodyColour(1000)[1]).toBeLessThan(0.3);
    const [r9, , b9] = blackbodyColour(9000);
    expect(b9).toBe(1);
    expect(r9).toBeLessThan(1);
  });

  it('says what the sphere is: glowing, dark, or microwaves today, each with its sources', () => {
    expect(cmbNote(COSMIC_START)).toMatch(
      /whole universe, here too, is filled with this glow, at about 2,97\d kelvin/,
    );
    expect(cmbNote(0.1)).toMatch(/too far for the eye to see: the dark ages/);
    // The dark ages end with the first stars, not at the Sun's birth (#1986).
    expect(cmbNote(9)).not.toContain('dark ages');
    expect(cmbNote(9)).toContain('still fills all of space');
    expect(cmbNote(COSMIC_END)).toMatch(/microwaves at 2\.7255 kelvin/);
    for (const age of [COSMIC_START, 0.1, 9, COSMIC_END])
      expect(cmbNote(age)).toContain('](planck2018Components)');
    expect(cmbNote(COSMIC_END)).toContain('](fixsen2009Cmb)');
  });
});

describe('what we observe, the past light cone (#1953)', () => {
  it('sweeps its shell in from the oldest light to here today', () => {
    expect(lightConeMly(COSMIC_START)).toBeGreaterThan(45_000);
    expect(lightConeMly(COSMIC_END)).toBeLessThan(1);
    const ages = [0.5, 1, 3, 6, 10, 13];
    const shells = ages.map(lightConeMly);
    for (let i = 1; i < shells.length; i++) expect(shells[i]).toBeLessThan(shells[i - 1] ?? 0);
    // Light that left 7.7 billion years ago, from redshift 1, comes from 11 billion light-years.
    expect(lightConeMly(ageAtScale(0.5)) / 1000).toBeCloseTo(11.1, 0);
  });

  it('says how far the shell is, in billions or millions of light-years', () => {
    expect(observedNote(3)).toMatch(/a shell \d+\.\d billion light-years away today/);
    expect(observedNote(13.7)).toMatch(/a shell \d+ million light-years away today/);
  });
});
