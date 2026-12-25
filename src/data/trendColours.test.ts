import { describe, expect, it } from 'vitest';

import {
  NOT_SIGNIFICANT,
  SHADE,
  shadedTrendColours,
  trendColours,
  WATER_SCALE,
} from './trendColours';

describe('the colours of a map of trends', () => {
  it('Given a wetter, a drier and an unknown place, Then green, brown and nothing, the unclear faded', () => {
    const out = trendColours(
      new Uint8ClampedArray([255, 128, 255, 255, 0, 128, 0, 255, 200, 128, 255, 0]),
      6,
      WATER_SCALE,
    );
    expect([...out.slice(0, 3)]).toEqual([...WATER_SCALE.rising]);
    expect([...out.slice(4, 7)]).toEqual([...WATER_SCALE.falling]);
    expect((out[7] ?? 0) / (out[3] ?? 1)).toBeCloseTo(NOT_SIGNIFICANT, 1);
    expect([...out.slice(8)]).toEqual([0, 0, 0, 0]);
  });

  it('Given a dark ground, Then the scale’s own colour where clear, near the ground’s where not', () => {
    const out = shadedTrendColours(
      new Uint8ClampedArray([255, 128, 255, 255, 255, 128, 0, 255, 255, 128, 255, 0]),
      6,
      WATER_SCALE,
    );
    expect([...out.slice(0, 3)]).toEqual([...WATER_SCALE.rising]);
    const [, green] = SHADE;
    expect(out[5]).toBeGreaterThan(green);
    expect(out[5]).toBeLessThan((WATER_SCALE.rising[1] + green) / 2);
    expect(out[7]).toBe(out[3]);
    expect(out[11]).toBe(0);
  });
});
