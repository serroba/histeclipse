import { describe, expect, it } from 'vitest';

import { isAhead, LAST_YEAR, PRESENT_YEAR } from './present';

describe('today and the years ahead (#2179)', () => {
  it('Given this year, Then the bar reaches 2100 at least, and never stops short of today', () => {
    expect(PRESENT_YEAR).toBe(new Date().getUTCFullYear());
    expect(LAST_YEAR).toBeGreaterThanOrEqual(2100);
    expect(LAST_YEAR).toBeGreaterThanOrEqual(PRESENT_YEAR);
  });

  it('Given a year, Then it is ahead only past today: this year is still the record’s', () => {
    expect(isAhead(PRESENT_YEAR)).toBe(false);
    expect(isAhead(PRESENT_YEAR + 1)).toBe(true);
    expect(isAhead(1750)).toBe(false);
    expect(isAhead(2050, 2026)).toBe(true);
    expect(isAhead(2026, 2026)).toBe(false);
  });
});
