import { expect, it } from 'vitest';
import { volume } from './cloud';
import { nebulae } from './catalogue';

it.each(nebulae)('builds a repeatable, spatially extended $name model', async ({ id }) => {
  const { xyz, rgb, sizes, landmarks } = await volume(id);
  expect(sizes.length).toBeGreaterThan(150000);
  expect(sizes.length).toBeLessThan(230000);
  expect(xyz.length).toBe(sizes.length * 3);
  expect(rgb.length).toBe(xyz.length);
  expect(sizes.every((v) => v > 0 && Number.isFinite(v))).toBe(true);
  expect(xyz.every(Number.isFinite)).toBe(true);
  expect(rgb.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  for (let k = 0; k < 3; k++) {
    let min = Infinity,
      max = -Infinity;
    for (let i = k; i < xyz.length; i += 3) {
      const value = Number(xyz[i]);
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    expect(max - min).toBeGreaterThan(0.68);
  }
  expect(landmarks.length).toBeGreaterThan(1);
  expect((await volume(id)).xyz.slice(0, 100)).toEqual(xyz.slice(0, 100));
});
it('keeps the four separate depth groups of the STScI print model', async () => {
  const { xyz, landmarks } = await volume('pillars');
  expect(xyz.length).toBe(192000 * 3);
  for (const {
    at: [x, y, z],
  } of landmarks) {
    expect(
      xyz.some(
        (a, i) =>
          i % 3 === 0 && Math.hypot(a - x, Number(xyz[i + 1]) - y, Number(xyz[i + 2]) - z) < 0.12,
      ),
    ).toBe(true);
  }
});
