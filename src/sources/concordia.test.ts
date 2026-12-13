import { describe, expect, it } from 'vitest';

import { afterLeadLoss, clockAges, concordia, HALF_LIFE, leadLeadAge } from './concordia';

describe('uranium–lead’s two clocks in one crystal (#1489)', () => {
  it('Given one half-life of each uranium, Then as much lead has grown as uranium is left', () => {
    expect(concordia(HALF_LIFE.u238).pb206u238).toBeCloseTo(1, 10);
    expect(concordia(HALF_LIFE.u235).pb207u235).toBeCloseTo(1, 10);
  });

  it('Given a crystal that kept its lead, Then both clocks read its age: it sits on the concordia', () => {
    const ages = clockAges(concordia(4.404e9));
    expect(ages.u238 / 1e6).toBeCloseTo(4404, 6);
    expect(ages.u235 / 1e6).toBeCloseTo(4404, 6);
  });

  it('Given a crystal that lost lead, Then both clocks read younger, by different amounts', () => {
    const ages = clockAges(afterLeadLoss(4.404e9, 0.4));
    expect(ages.u238).toBeLessThan(4.404e9);
    expect(ages.u235).toBeLessThan(4.404e9);
    expect(ages.u238).toBeLessThan(ages.u235);
    expect(Math.round(ages.u238 / 1e6)).toBe(2982);
  });

  it('Given lead lost alike, Then the point stays on the line to the true age, and the two leads’ ratio still gives it', () => {
    const truth = concordia(4.404e9);
    for (const lost of [0, 0.1, 0.5, 0.9]) {
      const now = afterLeadLoss(4.404e9, lost);
      expect(now.pb206u238 / now.pb207u235).toBeCloseTo(truth.pb206u238 / truth.pb207u235, 12);
      expect(leadLeadAge(now) / 1e6).toBeCloseTo(4404, 3);
    }
  });
});
