import { expect, it } from 'vitest';
import { diameterKm, fromLight } from './stellarSize';

it('reproduces solar values near the Sun and scales diameter with the square root of light', () => {
  expect(diameterKm(1, 6)).toBe('1,391,400');
  const sun = fromLight(4.83, 0.65);
  expect(sun?.mass).toBeCloseTo(1, 1);
  expect(sun?.radius).toBeCloseTo(1, 1);
  const bright = fromLight(-0.17, 0.65);
  expect(bright?.radius).toBeCloseTo(10 * (sun?.radius ?? 0));
  expect(bright?.mass).toBeNull();
});

it('withholds mass for giants, compact stars and stars outside the model', () => {
  expect(fromLight(-1, 1.2)?.mass).toBeNull();
  expect(fromLight(10, 0)?.mass).toBeNull();
  expect(fromLight(0, -0.35)).toBeNull();
  expect(fromLight(0, 2)).toBeNull();
  expect(fromLight(0, Number.NaN)).toBeNull();
  expect(fromLight(Number.NaN, 1)).toBeNull();
});
