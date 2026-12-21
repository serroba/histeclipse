import { describe, expect, it } from 'vitest';

import {
  angleOf,
  BASE,
  haloBands,
  haloLines,
  haloMarks,
  haloTurn,
  LEAST_REACH,
  MOST_REACH,
  polar,
  reachToFit,
} from './haloShape';
import { testExtraction } from './testExtraction';

const record = testExtraction();
const wide = haloTurn(false);
const tall = haloTurn(true);

/** A point's distance from the Earth's centre, and its angle, in the halo's plane. */
function radial(x = 0, y = 0): { radius: number; angle: number } {
  return { radius: Math.hypot(x, y), angle: Math.atan2(y, x) };
}

describe('the halo’s shape (#2076)', () => {
  it('runs anticlockwise round all but a sixth of the circle, ending where the screen is open', () => {
    expect(angleOf(wide, record, 1750)).toBeCloseTo(Math.PI / 2);
    expect(angleOf(wide, record, 1754) % (2 * Math.PI)).toBeCloseTo(Math.PI / 6);
    expect(angleOf(tall, record, 1754) % (2 * Math.PI)).toBeCloseTo((3 * Math.PI) / 2);
    expect(angleOf(tall, record, 1754) - angleOf(tall, record, 1750)).toBeCloseTo(
      (5 * Math.PI) / 3,
    );
    const [x, y, z] = polar(2, Math.PI / 2);
    expect([x, y, z].map((value) => Math.round(value * 1e9) / 1e9)).toEqual([0, 2, 0]);
  });

  it('reaches as far as the screen leaves room for, within its least and most', () => {
    expect(reachToFit({ width: 1600, height: 900, perRadius: 150 })).toBe(MOST_REACH);
    // Wide: the height sets the room here, (908 / 2 - 24) / 290 - 1.12.
    expect(reachToFit({ width: 1211, height: 908, perRadius: 290 })).toBeCloseTo(0.3628, 3);
    // Tall: the width sets it, (375 / 2 - 12) / 100 - 1.12; closer in, no less than the least.
    expect(reachToFit({ width: 375, height: 812, perRadius: 100 })).toBeCloseTo(0.635, 3);
    expect(reachToFit({ width: 375, height: 812, perRadius: 150 })).toBe(LEAST_REACH);
    expect(reachToFit({ width: 375, height: 812, perRadius: 0 })).toBe(MOST_REACH);
  });

  it('draws each year’s bands, coal nearest, up to the year shown and no further', () => {
    const none = haloBands(record, wide, 1750, 1);
    expect(none.positions).toEqual([]);
    const all = haloBands(record, wide, 1754, 1);
    // Four years, four fuels, two triangles each.
    expect(all.positions).toHaveLength(4 * 4 * 6 * 3);
    expect(all.colours).toHaveLength(all.positions.length);
    // The last year's outer edge: all its CO₂, the most of any year, reaches the whole way.
    const outer = all.positions.slice(-3 * 4, -3 * 3);
    expect(radial(outer[0], outer[1]).radius).toBeCloseTo(BASE + 1);
    // The first band starts on the circle, at 1750.
    const start = radial(all.positions[0], all.positions[1]);
    expect(start.radius).toBeCloseTo(BASE);
    expect(start.angle).toBeCloseTo(Math.PI / 2);
  });

  it('draws the circle, the path ahead, and the halfway line once that year has come', () => {
    const early = haloLines(record, wide, 1751, 0.5);
    expect(early.circle).toHaveLength(5 * 3);
    expect(early.ahead).toHaveLength(4 * 3);
    expect(early.halfway).toEqual([]);
    const late = haloLines(record, wide, 1753, 0.5);
    expect(late.halfway).toHaveLength(6);
    const across = radial(late.halfway[3], late.halfway[4]);
    expect(across.radius).toBeCloseTo(BASE + 0.52);
  });

  it('names the year’s CO₂ first, then the fuels thick enough, then halfway, then the years', () => {
    const marks = haloMarks(record, wide, 1754, 0.9);
    expect(marks.map((mark) => mark.text)).toEqual([
      '1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754',
      'Coal',
      'Half of it all since 1753',
      '1750',
    ]);
    expect(marks.map((mark) => mark.kind)).toEqual(['is-now', 'is-fuel', 'is-half', 'is-tick']);
    expect(haloMarks(record, tall, 1752, 0.9).map((mark) => mark.kind)).toEqual([
      'is-now',
      'is-fuel',
      'is-tick',
    ]);
  });
});
