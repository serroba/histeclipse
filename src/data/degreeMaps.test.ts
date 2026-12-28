import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { SCALE, squareAt, valueOf } from './degreeMaps';

describe('a packed map of one-degree squares', () => {
  // Two by two squares: unknown, then the least, the middle and the most; only the last is clear.
  const packed = {
    width: 2,
    height: 2,
    data: new Uint8ClampedArray(
      [
        [0, 0],
        [1, 1],
        [128, 1],
        [255, 255],
      ].flatMap(([red = 0, green = 0]) => [red, green, 0, 255]),
    ),
  };
  const at = (latitude: number, longitude: number) =>
    squareAt(packed, [-15, 5], { latitude, longitude });

  it('gives the value of a place and whether it is clear, and nothing where unknown', () => {
    expect(at(45, -90)).toBeNull();
    expect(at(45, 90)).toEqual({ value: -15, clear: false });
    expect(at(-90, 90)).toEqual({ value: 5, clear: true });
    // The far side of 180 degrees east is the first column again.
    expect(at(-45, 180)).toEqual(at(-45, -90));
    expect(valueOf(128, [-15, 5])).toBe(-5);
  });

  it('refuses a scale that runs backwards', () => {
    expect(v.safeParse(SCALE, [0, 2]).success).toBe(true);
    expect(v.safeParse(SCALE, [2, 0]).success).toBe(false);
  });
});
