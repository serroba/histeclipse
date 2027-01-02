import { expect, it } from 'vitest';
import { exposure, flight, separation, shadow, twist } from './moonPhysicsModels';

it('doubles light each stop until highlights saturate, with a threshold for faint stars', () => {
  expect(exposure(0, 0.001)).toBe(0);
  expect(exposure(4, 0.001)).toBeCloseTo(0.016);
  expect(exposure(4, 0.2)).toBe(1);
});

it('preserves true shadow length as the camera moves and shortens it uphill', () => {
  const left = shadow(-1, 0, 0);
  const right = shadow(1, 0, 0);
  expect(left.length).toBeCloseTo(2.145);
  expect(left.tip.x).toBeGreaterThan(left.foot.x);
  expect(right.tip.x).toBeLessThan(right.foot.x);
  const moved = shadow(1, 1.5, 0);
  expect(moved.length).toBe(left.length);
  expect(moved.tip.x).toBeGreaterThan(moved.foot.x);
  expect(shadow(1, 0, 10).length).toBeLessThan(left.length);
});

it('allows a damped oscillation only after the pole is disturbed', () => {
  expect(twist(0.25, 0)).toBe(0);
  expect(twist(0.25, 1)).toBeGreaterThan(0);
  expect(twist(0.75, 1)).toBeLessThan(0);
  expect(twist(1.25, 1) / twist(0.25, 1)).toBeCloseTo(Math.exp(-0.55));
});

it('stops the dust at impact and gives a longer jump in lunar gravity', () => {
  const moon = flight(1, 1.62, 1.62);
  expect(moon).toEqual({ duration: 2, height: 0.81, range: 1.5 });
  expect(flight(4, 1.62, 1.62)).toEqual({ duration: 2, height: 0, range: 3 });
  expect(flight(1, 1.62, 9.8).duration).toBeCloseTo(0.331);
});

it('compares the angular size of a 4.3 m object with a diffraction limit in radians', () => {
  const ten = separation(10, 384000);
  expect(ten.minimum).toBeCloseTo(25.7664);
  expect(ten.stage).toBeLessThan(ten.angle);
  const eighty = separation(80, 384000);
  expect(eighty.stage).toBeGreaterThan(eighty.angle);
  expect(eighty.stage).toBe(ten.stage);
});
