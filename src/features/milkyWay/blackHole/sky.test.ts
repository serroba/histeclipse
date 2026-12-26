import { describe, expect, it } from 'vitest';

import { sunInModel } from '../galaxyPlacement';
import { skyFrom } from './sky';

const ROUND = 256;
const DOWN = 128;

describe('the sky from a place in the Galaxy', () => {
  const { glow, stars } = skyFrom(sunInModel(0));
  /** The glow towards an azimuth of the model's axes, turns, and down from its north pole. */
  const towards = (turn: number, down: number) =>
    glow[Math.floor(down * DOWN) * ROUND + Math.floor(turn * ROUND)] ?? NaN;

  it('is a band along the Galaxy’s plane, brightest towards its centre', () => {
    // From the Sun, at +y, the centre lies towards −y: three quarters of a turn.
    const centre = towards(0.75, 0.5);
    expect(centre).toBeGreaterThan(3 * towards(0.25, 0.5));
    expect(towards(0.25, 0.5)).toBeGreaterThan(3 * towards(0.25, 0.1));
  });

  it('does not pinch at the poles: all round one it is as bright', () => {
    const ring = Array.from({ length: ROUND }, (_, k) => glow[k] ?? NaN);
    expect(Math.max(...ring) - Math.min(...ring)).toBeLessThan(0.02);
  });

  it('strews stars all over, each a direction, the same every time', () => {
    expect(stars.length / 3).toBeGreaterThan(3000);
    for (let k = 0; k < stars.length; k += 3)
      expect(Math.hypot(stars[k] ?? 0, stars[k + 1] ?? 0, stars[k + 2] ?? 0)).toBeCloseTo(1, 5);
    expect(skyFrom(sunInModel(0)).stars).toEqual(stars);
  });
});
