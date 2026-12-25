import { describe, expect, it } from 'vitest';

import { defaultViewState, type ViewState } from '../../../state/viewState';
import { closeness, isClose, squaresSeen } from './closeUp';

const base = defaultViewState(new Date('2025-06-01T00:00:00Z'));
const over = (latitude: number, longitude: number, distance: number): ViewState => ({
  ...base,
  camera: { ...base.camera, target: { ...base.camera.target, latitude, longitude }, distance },
});

describe('the largest mines close up (#2078)', () => {
  it('come in as the camera nears, and are all there a little lower', () => {
    expect([1.5, 1.25, 1.1, 1.01].map(isClose)).toEqual([false, false, true, true]);
    expect([1.5, 1.25, 1.1, 1.01].map(closeness)).toEqual([0, 0, 1, 1]);
    expect(closeness(1.195)).toBeCloseTo(0.5);
  });

  it('are asked for only in the squares the camera is close over', () => {
    expect(squaresSeen(over(-30, -70, 1.01))).toEqual(['s40w080']);
    expect(squaresSeen(over(-30, -70, 1.3))).toEqual([]);
    expect(squaresSeen({ ...over(-30, -70, 1.01), focus: 'moon' })).toEqual([]);
    // By a corner, the four that meet there.
    expect(squaresSeen(over(0, 20, 1.01))).toEqual(['s20e000', 's20e020', 'n00e000', 'n00e020']);
  });

  it('are found across the date line and beside a pole', () => {
    expect(squaresSeen(over(50, 179.9, 1.01))).toEqual(['n40e160', 'n40w180']);
    expect(squaresSeen(over(50, -179.9, 1.01))).toEqual(['n40e160', 'n40w180']);
    const polar = squaresSeen(over(89.5, 0, 1.05));
    expect(new Set(polar)).toHaveLength(polar.length);
    expect(polar.every((name) => name.startsWith('n80'))).toBe(true);
    expect(squaresSeen(over(-89.5, 0, 1.05)).every((name) => name.startsWith('s'))).toBe(true);
  });
});
