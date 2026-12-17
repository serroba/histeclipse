import { describe, expect, it } from 'vitest';

import { chapterShown, chapterText, chipSpan, lengthText, underChip } from './chapterChip';

describe('how long a chapter lasted', () => {
  it('says millions of years for long ones, years for short ones', () => {
    expect(lengthText(251.902, 201.4)).toBe('50.5 Myr');
    expect(lengthText(4567, 4031)).toBe('536 Myr');
    expect(lengthText(0.0042, 0)).toBe('4,200 years');
    expect(lengthText(0.0117, 0.0082)).toBe('3,500 years');
  });
});

describe('the chapter chip’s words (#1742)', () => {
  it('names the chapter in full, with its length', () => {
    expect(chapterText('Mesoarchean', 3200, 2800, 0)).toBe('Mesoarchean · 400 Myr');
  });

  it('counts a chapter that runs to today up to the bar’s end, past 1950', () => {
    // The Great Acceleration, from 1950, on a bar ending in 2026: 76 years, not 0.
    expect(chapterText('Great Acceleration', 0, 0, (1950 - 2026) / 1e6)).toBe(
      'Great Acceleration · 76 years',
    );
    // Deep time's bar ends at the chart's present.
    expect(chapterText('Holocene', 0.0117, 0, 0)).toBe('Holocene · 11,700 years');
  });
});

describe('when the chapter chip shows (#1742)', () => {
  it('always while playing', () => {
    expect(chapterShown(true, 'Cambrian', 'Cambrian')).toBe(true);
  });

  it('at rest, only when the band shows a short form or nothing', () => {
    expect(chapterShown(false, 'Cambrian', 'Cambrian')).toBe(false);
    expect(chapterShown(false, 'Great Acceleration', 'GA')).toBe(true);
    expect(chapterShown(false, 'Mesoarchean', 'Me')).toBe(true);
    expect(chapterShown(false, 'Gelasian', '')).toBe(true);
  });
});

describe('what the chip covers on its row', () => {
  it('lies flush at the ends and centred in the middle', () => {
    expect(chipSpan(0, 300, 100)).toEqual({ from: 0, to: 100 });
    expect(chipSpan(1, 300, 100)).toEqual({ from: 200, to: 300 });
    expect(chipSpan(0.5, 300, 100)).toEqual({ from: 100, to: 200 });
  });

  it('covers a label it overlaps, or nearly does, and none when hidden', () => {
    const span = chipSpan(1, 300, 100);
    expect(underChip(span, 260, 300)).toBe(true);
    expect(underChip(span, 160, 198)).toBe(true);
    expect(underChip(span, 0, 40)).toBe(false);
    expect(underChip(null, 260, 300)).toBe(false);
  });
});
