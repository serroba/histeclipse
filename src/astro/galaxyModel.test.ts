import { describe, expect, it } from 'vitest';

import {
  angleTurned,
  armEnds,
  ARM_PATTERN_SPEED,
  BAR_PATTERN_SPEED,
  circularSpeed,
  galaxyModel,
  patternsShown,
  patternTurned,
  POPULATIONS,
  positionsAt,
  THETA0_KM_S,
} from './galaxyModel';
import { ARMS } from './milkyWay';

const model = galaxyModel();

/** The points of one population: radius, height and arm. */
function of(name: (typeof POPULATIONS)[number]) {
  return model.points
    .filter(({ population }) => population === name)
    .map(({ radius, height, arm }) => ({ r: radius, z: height, arm }));
}

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

describe('the Galaxy as a cloud of points', () => {
  it('is the same Galaxy every time: seeded', () => {
    const again = galaxyModel();
    expect(again.count).toBe(model.count);
    expect(again.points.slice(0, 50)).toEqual(model.points.slice(0, 50));
    expect(galaxyModel(1).points[0]?.radius).not.toBe(model.points[0]?.radius);
  });

  it('gives the discs, bulge and bar points in proportion to their stellar masses', () => {
    const counts = Object.fromEntries(POPULATIONS.map((name) => [name, of(name).length]));
    // 35 : 6 : 15 : 10 × 10⁹ Suns (Bland-Hawthorn & Gerhard 2016).
    expect((counts['thick'] ?? 0) / (counts['thin'] ?? 1)).toBeCloseTo(6 / 35, 2);
    expect((counts['bulge'] ?? 0) / (counts['thin'] ?? 1)).toBeCloseTo(15 / 35, 2);
    expect((counts['bar'] ?? 0) / (counts['thin'] ?? 1)).toBeCloseTo(10 / 35, 2);
    expect(counts['young']).toBeGreaterThan(17_900);
  });

  it('spreads each disc by its scale length and height: the thick disc thicker, the thin wider', () => {
    const thin = of('thin');
    const thick = of('thick');
    // An exponential in height has mean |z| equal to its scale height.
    expect(mean(thin.map(({ z }) => Math.abs(z)))).toBeCloseTo(0.3, 1);
    expect(mean(thick.map(({ z }) => Math.abs(z)))).toBeCloseTo(0.9, 1);
    // R e^(−R/h) has mean 2h.
    expect(mean(thin.map(({ r }) => r))).toBeCloseTo(2 * 2.6, 0);
    expect(mean(thick.map(({ r }) => r))).toBeCloseTo(2 * 2.0, 0);
    expect(Math.max(...thin.map(({ r }) => r))).toBeLessThanOrEqual(20);
  });

  it('keeps the bar within its length and the young stars thin, along the arms', () => {
    expect(Math.max(...of('bar').map(({ r }) => r))).toBeLessThan(5.0 + 2);
    const young = of('young');
    expect(mean(young.map(({ z }) => Math.abs(z)))).toBeCloseTo(0.019, 2);
    expect(new Set(young.map(({ arm }) => arm))).toEqual(new Set(ARMS.map((_, index) => index)));
    expect(of('thin').every(({ arm }) => arm === null)).toBe(true);
  });

  it('turns stars by a rotation curve flat at Θ0 from 5 kpc, straight to the centre inside', () => {
    expect(circularSpeed(8)).toBe(THETA0_KM_S);
    expect(circularSpeed(13)).toBe(THETA0_KM_S);
    expect(circularSpeed(2.5)).toBeCloseTo(THETA0_KM_S / 2);
    // A star at 8.15 kpc goes round once in about 2π × 8.15 / 236 × 977.8 Myr.
    const year = (2 * Math.PI * 8.15 * 977.8) / 236;
    expect(angleTurned(8.15, year)).toBeCloseTo(2 * Math.PI, 2);
    // Inside, every star turns at the same rate: the inner disc turns as a whole.
    expect(angleTurned(1, 10)).toBeCloseTo(angleTurned(4, 10));
    // Outside, the farther turns more slowly.
    expect(angleTurned(12, 10)).toBeLessThan(angleTurned(6, 10));
  });

  it('turns the arms and the bar as patterns, at their own speeds', () => {
    expect(patternTurned(ARM_PATTERN_SPEED, 100)).toBeCloseTo(28.2 * 1.0227e-3 * 100);
    expect(patternTurned(BAR_PATTERN_SPEED, 100)).toBeGreaterThan(
      patternTurned(ARM_PATTERN_SPEED, 100),
    );
  });

  it('shows the patterns within the 50 million years their speed is measured over, fading by 200', () => {
    expect(patternsShown(0)).toBe(1);
    expect(patternsShown(50)).toBe(1);
    expect(patternsShown(125)).toBeCloseTo(0.5);
    expect(patternsShown(200)).toBe(0);
    expect(patternsShown(4000)).toBe(0);
  });

  it('lays every point out today where it was made, and turns them back in time', () => {
    const today = positionsAt(model, 0);
    expect(today).toHaveLength(model.count * 3);
    model.points.forEach(({ radius, height }, i) => {
      if (i % 997 !== 0) return;
      expect(Math.hypot(today[i * 3] ?? 0, today[i * 3 + 1] ?? 0)).toBeCloseTo(radius, 3);
      expect(today[i * 3 + 2]).toBeCloseTo(height);
    });
    const then = positionsAt(model, 100, new Float32Array(model.count * 3));
    const first = model.points[0];
    // The same radius and height, another azimuth.
    expect(Math.hypot(then[0] ?? 0, then[1] ?? 0)).toBeCloseTo(first?.radius ?? NaN, 3);
    expect(then[0]).not.toBeCloseTo(today[0] ?? 0, 3);
  });
});

describe('the ends of an arm', () => {
  it('fade out at both ends of what is known, and are whole between', () => {
    const local = ARMS.findIndex(({ id }) => id === 'local');
    const at = (beta: number) => armEnds(local, (beta * Math.PI) / 180);
    const [from, to] = ARMS[local]?.beta ?? [0, 0];
    expect(at(from)).toBeCloseTo(0);
    expect(at(to)).toBeCloseTo(0);
    expect(at((from + to) / 2)).toBe(1);
    expect(armEnds(99, 0)).toBe(1);
  });
});
