import { expect, it } from 'vitest';
import { volume } from './cloud';
import { nebulae } from './catalogue';

it.each(nebulae)('builds a repeatable, spatially extended $name model', ({ id }) => {
  const { xyz, rgb, sizes, landmarks } = volume(id);
  expect(sizes.length).toBeGreaterThan(40000);
  expect(sizes.length).toBeLessThan(80000);
  expect(xyz.length).toBe(sizes.length * 3);
  expect(rgb.length).toBe(xyz.length);
  expect(xyz.every(Number.isFinite)).toBe(true);
  expect(rgb.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  for (let k = 0; k < 3; k++) {
    const axis = xyz.filter((_, i) => i % 3 === k);
    expect(Math.max(...axis) - Math.min(...axis)).toBeGreaterThan(0.68);
  }
  expect(landmarks.length).toBeGreaterThan(1);
  expect(volume(id).xyz.slice(0, 100)).toEqual(xyz.slice(0, 100));
});
it('keeps the four separate depth groups of the STScI print model', () => {
  const { xyz, landmarks } = volume('pillars');
  expect(xyz.length).toBe(64000 * 3);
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
