import { describe, expect, it } from 'vitest';

import { standFor, VIEW_ANGLE } from './stand';

/** Pixels the cube's side takes on a screen this high, from this far back. */
const side = (height: number, back: number) =>
  height / (2 * Math.tan((VIEW_ANGLE * Math.PI) / 360) * back);

describe('where the camera stands before a cube (#2075)', () => {
  it('fits the cube in the room the panels leave, in the middle of it', () => {
    const desk = { width: 1280, height: 800, top: 0, bottom: 166, left: 600 };
    const { back, right, down } = standFor(desk);
    expect(side(800, back) * 1.7).toBeLessThanOrEqual(634.001);
    expect(side(800, back) * 1.75).toBeLessThanOrEqual(680.001);
    expect(right).toBe(300);
    expect(down).toBe(-83);
  });

  it('steps back for a phone’s width, and for its panels', () => {
    const phone = { width: 375, height: 812, top: 235, bottom: 270, left: 0 };
    const { back, right, down } = standFor(phone);
    expect(side(812, back) * 1.75).toBeLessThanOrEqual(375.001);
    expect(side(812, back) * 1.7).toBeLessThanOrEqual(307.001);
    expect(right).toBe(0);
    expect(down).toBeCloseTo(235 + 307 / 2 - 406);
  });

  it('stands somewhere even where the panels leave nothing', () => {
    const { back } = standFor({ width: 300, height: 300, top: 200, bottom: 200, left: 400 });
    expect(back).toBeGreaterThan(0);
    expect(Number.isFinite(back)).toBe(true);
  });
});
