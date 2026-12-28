import { describe, expect, it } from 'vitest';

import { discDepth, galaxyDust, LANE_INSIDE, laneDepth } from './galaxyDust';
import { ARMS, armRadius } from './milkyWay';

const dust = galaxyDust();
const lanes = dust.points.flatMap((point, i) =>
  point.arm === null ? [] : [{ ...point, arm: point.arm, depth: dust.depth[i] ?? 0 }],
);

describe('the Galaxy’s dust', () => {
  it('is the same every time: seeded', () => {
    expect(galaxyDust().points.slice(0, 20)).toEqual(dust.points.slice(0, 20));
    expect(galaxyDust(1).points[0]?.radius).not.toBe(dust.points[0]?.radius);
  });

  it('stops about a fifth of the green light straight through the plane at the Sun', () => {
    // κV ρ0 e^(−8/2.26) × 2 × 187 pc (Drimmel & Spergel 2001, Tables 1 and 2).
    expect(discDepth(8)).toBeCloseTo(0.215, 2);
  });

  it('has a hole at the centre, and thins outwards from its edge', () => {
    expect(discDepth(0.5)).toBeLessThan(discDepth(4) / 10);
    expect(discDepth(4)).toBeGreaterThan(discDepth(6));
    expect(laneDepth(10)).toBeLessThan(laneDepth(5));
  });

  it('gives its points all the dust of the disc between them', () => {
    let drawn = 0;
    dust.points.forEach(({ arm }, i) => (drawn += arm === null ? (dust.depth[i] ?? 0) : 0));
    let whole = 0;
    for (let r = 0.005; r < 15; r += 0.01) whole += discDepth(r) * 2 * Math.PI * r * 0.01;
    expect(drawn / whole).toBeCloseTo(1, 1);
  });

  it('lays a lane along the inside of every arm', () => {
    ARMS.forEach((arm, index) => {
      const inside = lanes
        .filter((point) => point.arm === index)
        .map(({ radius, azimuth }) => armRadius(arm, (azimuth * 180) / Math.PI) - radius);
      const mean = inside.reduce((a, b) => a + b, 0) / inside.length;
      expect(mean, arm.name).toBeGreaterThan(LANE_INSIDE - 0.05);
      expect(mean, arm.name).toBeLessThan(LANE_INSIDE + 0.05);
    });
  });
});
