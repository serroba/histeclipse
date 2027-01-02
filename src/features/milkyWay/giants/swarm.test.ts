import { describe, expect, it } from 'vitest';
import { swarm, type SwarmOf } from './swarm';

const OF: SwarmOf = {
  look: 'light',
  count: 400,
  within: [3, 8],
  crowd: 1,
  lean: 30,
  sizes: [0.1, 0.5],
  tint: [0.9, 0.9, 0.9],
  bright: 1,
  shifts: 1,
  shows: [500, 90],
  gone: [3, 1],
};
const HORIZON = 0.02;
const EYE = [1000, 0, 0] as const;

const places = (at: Float32Array) =>
  Array.from({ length: at.length / 3 }, (_, k) => [...at.subarray(3 * k, 3 * k + 3)]);

describe('what goes round a giant', () => {
  it('is the same each time, between its nearest and its farthest, near its plane', () => {
    const [one, same, other] = [swarm(OF, 1), swarm(OF, 1), swarm(OF, 2)];
    for (const each of [one, same, other]) each.step(0, HORIZON, EYE);
    expect(one.at).toEqual(same.at);
    expect(one.at).not.toEqual(other.at);
    for (const [x = 0, y = 0, z = 0] of places(one.at)) {
      const away = Math.hypot(x, y, z);
      expect(away).toBeGreaterThan(2.99);
      expect(away).toBeLessThan(8.01);
      expect(Math.abs(y) / away).toBeLessThanOrEqual(Math.sin(Math.PI / 6) + 1e-6);
    }
    expect(Math.min(...one.size)).toBeGreaterThanOrEqual(0.1);
    expect(Math.max(...one.size)).toBeLessThanOrEqual(0.5);
  });

  it('goes round at the speed gravity gives it, and comes back after a lap', () => {
    const one = swarm({ ...OF, count: 1, within: [4, 4] }, 3);
    one.step(0, HORIZON, EYE);
    const start = [...one.at];
    const lap = (2 * Math.PI * 4 ** 1.5) / Math.sqrt(HORIZON / 2);
    one.step(lap / 2, HORIZON, EYE);
    start.forEach((value, k) => {
      expect(one.at[k]).toBeCloseTo(-value, 4);
    });
    one.step(lap / 2, HORIZON, EYE);
    start.forEach((value, k) => {
      expect(one.at[k]).toBeCloseTo(value, 4);
    });
  });

  it('is bluer coming towards us and redder going away, if it tells', () => {
    const one = swarm(OF, 1);
    one.step(0, HORIZON, EYE);
    const before = places(one.at);
    const colours = places(one.colour);
    one.step(0.5, HORIZON, EYE);
    places(one.at).forEach(([x = 0], k) => {
      const [red = 0, , blue = 0] = colours[k] ?? [];
      const nearer = x - (before[k]?.[0] ?? 0);
      if (Math.abs(nearer) > 1e-3) expect(blue > red).toBe(nearer > 0);
    });
    const plain = swarm({ ...OF, shifts: 0 }, 1);
    plain.step(0, HORIZON, EYE);
    expect(plain.colour.every((value) => Math.abs(value - 0.9) < 1e-6)).toBe(true);
  });
});
