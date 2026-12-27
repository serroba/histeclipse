import { expect, it } from 'vitest';
import { gaiaColours, gaiaDrawn, gaiaStrength, gaiaWanted, temperatureFromBpRp } from './gaiaLight';

const ALL = 249_775;

it('asks for the stars on the way out to the Galaxy, never near the Sun or far beyond', () => {
  expect([1, 1000, 3000].map(gaiaWanted)).toEqual([false, false, false]);
  expect([3500, 30_000, 243_000].map(gaiaWanted)).toEqual([true, true, true]);
  expect(gaiaWanted(500_000)).toBe(false);
});

it('draws fewer as they draw together on screen, and all where there is room', () => {
  expect(gaiaDrawn(ALL, 1000)).toBe(ALL);
  const phone = gaiaDrawn(ALL, 36);
  expect(phone).toBeGreaterThan(500);
  expect(phone).toBeLessThan(5000);
  expect(gaiaDrawn(ALL, 72)).toBeGreaterThan(phone);
});

it('takes over from the Hipparcos stars, goes with the Galaxy, and never blots', () => {
  expect(gaiaStrength(ALL, 800, 4600)).toBe(0);
  expect(gaiaStrength(ALL, 800, 12_000)).toBeGreaterThan(0);
  expect(gaiaStrength(ALL, 14, 405_000)).toBe(0);
  expect(gaiaStrength(0, 800, 12_000)).toBe(0);
  for (const radius of [23, 36, 187, 366, 700]) {
    const each = gaiaStrength(ALL, radius, 20_000);
    const light = (each * gaiaDrawn(ALL, radius) * 2.5) / (Math.PI * radius ** 2);
    expect(light).toBeGreaterThan(0.15);
    expect(light).toBeLessThan(0.3);
    expect(gaiaStrength(ALL, radius, 20_000, true)).toBeGreaterThan(each);
  }
});

it('gives a temperature from a colour: the Sun’s, a red giant’s, and stars’ alone', () => {
  // The Sun's BP−RP is about 0.82; the formula is for giants, a little off for it.
  expect(temperatureFromBpRp(0.82)).toBeGreaterThan(5400);
  expect(temperatureFromBpRp(0.82)).toBeLessThan(5900);
  expect(temperatureFromBpRp(1.5)).toBeCloseTo(4285, -2);
  expect(temperatureFromBpRp(-1)).toBe(30_000);
  expect(temperatureFromBpRp(5)).toBeGreaterThanOrEqual(2500);
});

it('colours each star, white where its colour was not measured, stronger the more light it gives', () => {
  const bytes = gaiaColours({
    count: 3,
    reach: 10_000,
    positions: new Float32Array(9),
    absolute: new Float32Array([3, 0, -8]),
    colour: new Float32Array([Number.NaN, 0, 2]),
    hipparcos: [],
  });
  const [none, blue, red] = [0, 4, 8].map((at) => [...bytes.slice(at, at + 4)]);
  expect(none).toEqual([255, 255, 255, 89]);
  expect(blue?.[2]).toBeGreaterThan(blue?.[0] ?? 255);
  expect(red?.[0]).toBeGreaterThan(red?.[2] ?? 255);
  expect(blue?.[3]).toBeGreaterThan(89);
  expect(red?.[3]).toBe(255);
});
