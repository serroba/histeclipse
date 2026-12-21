import { expect, it } from 'vitest';
import { CAMERA_DISTANCE_RANGE } from '../../state/viewState';
import { BOX_MLY, DIAMETER, TRAVEL, pullbackAt } from './pullback';

it.each([
  [1440, 900],
  [390, 820],
  [810, 390],
])('matches the last crop to the live camera at %i × %i', (w, h) => {
  const at = (seconds: number) => pullbackAt(seconds, w, h);
  expect(BOX_MLY).toBeCloseTo(482, 0);
  expect(DIAMETER).toBe('92.4 billion light-years');
  expect(at(0).boxWidth).toBeCloseTo(4);
  let previous = at(0);
  for (let step = 1; step <= TRAVEL * 30; step++) {
    const current = at(step / 30);
    // No jumps as the camera enters or leaves the constant-rate portion.
    expect(current.distance).toBeGreaterThan(previous.distance);
    expect(current.distance / previous.distance).toBeLessThan(1.05);
    expect(current.boxWidth * Math.max(w, h)).toBeCloseTo(current.scale * BOX_MLY, 8);
    previous = current;
  }
  expect(at(TRAVEL).distance).toBe(CAMERA_DISTANCE_RANGE.max);
  expect(at(TRAVEL)).toEqual(at(10));
  expect(at(8.8).distance / at(8.7).distance).toBeLessThan(1.005);
});
