import { expect, it } from 'vitest';
import type { ClusterStars } from '../../../data/clusterStars';
import {
  clusterColours,
  deeperFor,
  exposure,
  fastShown,
  temperatureFromFilters,
} from './clusterLight';

it('takes the redder star for the cooler one, within what stars are', () => {
  expect(temperatureFromFilters(0)).toBeCloseTo(10_000, 0);
  expect(temperatureFromFilters(1.5)).toBeLessThan(temperatureFromFilters(0.7));
  expect(temperatureFromFilters(5)).toBe(2500);
  expect(temperatureFromFilters(-1.1)).toBe(30_000);
});

it('gives each star its colour, and white to one whose colour was not measured', () => {
  const colour = new Float32Array([1.6, Number.NaN, 1.6, 0]);
  const rgb = clusterColours({ count: 4, colour } as ClusterStars);
  expect([...rgb.slice(3, 6)]).toEqual([255, 255, 255]);
  expect([...rgb.slice(0, 3)]).toEqual([...rgb.slice(6, 9)]);
  const [red = 0, , blue = 0] = rgb;
  expect(red).toBeGreaterThan(blue);
});

it('draws less of each star’s light the more of them lie over one another', () => {
  expect(exposure(55_000, 20)).toBeLessThan(0.01);
  expect(exposure(55_000, 20)).toBeLessThan(exposure(55_000, 100));
  expect(exposure(55_000, 4000)).toBe(1);
});

it('brings up faint stars and then the fast ones on the way in', () => {
  expect(deeperFor(62)).toBe(0);
  expect(deeperFor(5)).toBeGreaterThan(1);
  expect(deeperFor(0.3)).toBe(4);
  expect(fastShown(5)).toBe(0);
  expect(fastShown(2.4)).toBeGreaterThan(0.1);
  expect(fastShown(0.66)).toBe(1);
});
