import { describe, expect, it } from 'vitest';
import { NEIGHBOURS } from './neighbours';
import {
  FOREGROUND,
  FOREGROUND_MPC,
  foregroundMly,
  groupMly,
  groupOnMapMly,
  stacked,
} from './quintetDistances';

describe('the published distances', () => {
  it('put NGC 7320 well in front of the group, whichever you take', () => {
    expect(Math.max(...foregroundMly) * 3).toBeLessThan(Math.min(...groupMly));
    expect(groupOnMapMly()).toBeCloseTo(310, -1);
  });

  it('place NGC 7320 on the map at their median, give or take their spread', () => {
    const sorted = [...FOREGROUND_MPC].sort((a, b) => a - b);
    expect(sorted).toHaveLength(19);
    const median = sorted[9] ?? NaN;
    const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
    const spread = Math.sqrt(
      sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (sorted.length - 1),
    );
    const placed = NEIGHBOURS.find(({ id }) => id === FOREGROUND);
    expect(placed?.distanceMly).toBeCloseTo(median * 3.26156, 1);
    expect(placed?.uncertaintyMly).toBeCloseTo(spread * 3.26156, 0);
  });
});

describe('stacking dots', () => {
  it('keeps each at its value, and lifts only those that would overlap', () => {
    expect(stacked([10, 0, 1, 1.5, 4], 2)).toEqual([
      { at: 0, level: 0 },
      { at: 1, level: 1 },
      { at: 1.5, level: 2 },
      { at: 4, level: 0 },
      { at: 10, level: 0 },
    ]);
  });
});
