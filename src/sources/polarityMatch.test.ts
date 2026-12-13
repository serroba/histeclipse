import { describe, expect, it } from 'vitest';

import polarity from '../../public/data/polarity.json';
import { BARCODE, matchShare, polarityAt, SECTION, SLIDE_END, stretches } from './polarityMatch';

describe('matching a section of rock to the magnetic barcode (#1490)', () => {
  it('Given the served time scale, Then the barcode is its first reversals, unchanged', () => {
    expect(polarity.boundaries.slice(0, BARCODE.length)).toEqual(BARCODE);
  });

  it('reads the field: normal today, reversed in the Matuyama, normal in the Olduvai', () => {
    expect(polarityAt(0.5)).toBe('normal');
    expect(polarityAt(1.5)).toBe('reversed');
    expect(polarityAt(1.85)).toBe('normal');
    expect(polarityAt(2.0)).toBe('reversed');
    expect(polarityAt(3.0)).toBe('normal');
  });

  it('cuts the barcode into stretches, each with its polarity', () => {
    expect(stretches(0.6, 1.1)).toEqual([
      { young: 0.6, old: 0.773, polarity: 'normal' },
      { young: 0.773, old: 0.99, polarity: 'reversed' },
      { young: 0.99, old: 1.07, polarity: 'normal' },
      { young: 1.07, old: 1.1, polarity: 'reversed' },
    ]);
  });

  it('Given the section slid along the barcode, Then it fits in one place only: its own age', () => {
    expect(matchShare(SECTION.top)).toBe(1);
    for (let step = 0; step <= Math.round(SLIDE_END * 100); step += 1) {
      const top = step / 100;
      if (Math.abs(top - SECTION.top) > 0.055) expect(matchShare(top)).toBeLessThan(0.8);
    }
  });
});
