import { describe, expect, it } from 'vitest';
import { NEIGHBOURS } from './neighbours';
import {
  FOREGROUND,
  FOREGROUND_MPC,
  foregroundMly,
  groupFarMly,
  groupOnMapMly,
  ngc7319NearMly,
  stacked,
} from './quintetDistances';

describe('the published distances', () => {
  it('put NGC 7320 well in front of the group, but for four that have NGC 7319 beside it', () => {
    expect(groupFarMly).toHaveLength(12);
    expect(Math.max(...foregroundMly) * 3).toBeLessThan(Math.min(...groupFarMly));
    expect(ngc7319NearMly).toHaveLength(4);
    expect(Math.min(...ngc7319NearMly)).toBeGreaterThan(Math.min(...foregroundMly));
    expect(Math.max(...ngc7319NearMly)).toBeLessThan(Math.max(...foregroundMly));
  });

  it('spread either side of where the map has the group', () => {
    expect(groupOnMapMly()).toBeCloseTo(310, -1);
    expect(Math.min(...groupFarMly)).toBeLessThan(groupOnMapMly());
    expect(Math.max(...groupFarMly)).toBeGreaterThan(groupOnMapMly());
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
