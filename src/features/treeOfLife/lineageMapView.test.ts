import { it, expect } from 'vitest';
import { moveCrop, overview, windowOf } from './lineageMapView';
import { coordinates } from './lineageWorld';
import { shadeRow } from './lineageRelief';

it('keeps the focal site under a pinch and pans the terrain and sites together', () => {
  const crop = moveCrop(overview, 400, 200, 0, 0, 3, 100, 50);
  const site = { latitude: 45, longitude: -90 };
  const project = (c: typeof crop) =>
    coordinates(400, 200, { flat: 1, longitude: 0, crop: c })(site);
  expect(project(crop)?.[0]).toBeCloseTo(100);
  expect(project(crop)?.[1]).toBeCloseTo(50);
  const pan = project(moveCrop(crop, 400, 200, 24, 31, 1));
  expect(pan?.[0]).toBeCloseTo(124);
  expect(pan?.[1]).toBeCloseTo(81);
});
it('clamps the edges at 8× and keeps the expanded phone map proportional', () => {
  const crop = moveCrop(overview, 400, 400, 4000, -4000, 100);
  expect(crop.zoom).toBe(8);
  expect(windowOf(400, 400, crop)).toEqual({ left: 0, top: 0.875, w: 0.0625, h: 0.125 });
  expect(moveCrop(crop, 400, 200, 0, 0, 0.01)).toEqual(overview);
});
it('shades opposite mountain slopes differently without changing source heights or alpha', () => {
  const levels = new Uint8Array([128, 140, 147, 140, 128]);
  const rgba = new Uint8ClampedArray(20).fill(255);
  shadeRow(levels, rgba, 5, 0);
  expect(rgba[4]).toBeGreaterThan(rgba[12] ?? 0);
  expect(rgba[7]).toBe(255);
  expect(Array.from(levels)).toEqual([128, 140, 147, 140, 128]);
});
