import { describe, expect, it } from 'vitest';
import {
  fitGaussians,
  nonNegative,
  nth,
  scaled,
  seenFlattening,
  sersicGaussians,
  skyLight,
  spaceLight,
  widths,
  type Gaussian,
  type Sample,
} from './gaussians';

const DEG = Math.PI / 180;

describe('a flattened Gaussian', () => {
  it('looks round face on and as flat as it is edge on', () => {
    expect(seenFlattening(0.3, 0)).toBeCloseTo(1);
    expect(seenFlattening(0.3, 90 * DEG)).toBeCloseTo(0.3);
    expect(seenFlattening(0.3, 60 * DEG)).toBeCloseTo(Math.sqrt(0.25 + 0.75 * 0.09));
  });

  it('holds the same light in space as on the sky, at any tilt', () => {
    const body: Gaussian[] = [{ light: [1, 2, 3], sigma: 1.5, q: 0.4 }];
    const step = 0.1;
    for (const tilt of [0, 50 * DEG, 85 * DEG]) {
      let sky = 0;
      for (let along = -8; along <= 8; along += step)
        for (let across = -8; across <= 8; across += step)
          sky += skyLight(body, tilt, along, across, 2) * step * step;
      expect(sky).toBeCloseTo(3, 2);
    }
    let space = 0;
    for (let radius = step / 2; radius < 8; radius += step)
      for (let height = -4; height <= 4; height += step / 4)
        space += spaceLight(body, radius, height, 0) * 2 * Math.PI * radius * step * (step / 4);
    expect(space).toBeCloseTo(1, 2);
  });

  it('projects from space to the sky as the sky formula says', () => {
    const body: Gaussian[] = [{ light: [1, 1, 1], sigma: 2, q: 0.5 }];
    // Edge on, straight down the line of sight through (along 1, across 0.3).
    const tilt = 90 * DEG;
    const ds = 0.02;
    let column = 0;
    for (let depth = -12; depth <= 12; depth += ds)
      column += spaceLight(body, Math.hypot(1, depth), 0.3) * ds;
    expect(column).toBeCloseTo(skyLight(body, tilt, 1, 0.3), 4);
  });
});

describe('fitting light', () => {
  it('solves without going below zero', () => {
    // x + y = 1 and x − y = 3: the free solution has y = −1.
    // AᵀA and Aᵀb for A = [[1, 1], [1, −1]], b = [1, 3].
    const normal = new Float64Array([2, 0, 0, 2]);
    const right = new Float64Array([4, -2]);
    const x = nonNegative(normal, right);
    expect(x[1]).toBe(0);
    expect(x[0]).toBeCloseTo(2);
  });

  it('leaves out an unknown that nothing depends on', () => {
    const x = nonNegative(new Float64Array([0, 0, 0, 4]), new Float64Array([0, 8]));
    expect(x[0]).toBe(0);
    expect(x[1]).toBeCloseTo(2);
  });

  it('reads nothing past the end of a list', () => {
    expect(nth([1, 2], 1)).toBe(2);
    expect(nth([1, 2], 2)).toBe(0);
  });

  it('spaces widths evenly in their logarithm', () => {
    const steps = widths(0.1, 10, 3);
    expect(steps[0]).toBeCloseTo(0.1);
    expect(steps[1]).toBeCloseTo(1);
    expect(steps[2]).toBeCloseTo(10);
  });

  it('finds a tilted body again from its light on the sky', () => {
    const tilt = 84 * DEG;
    // Widths from the fit's own set, so that the body can be found exactly.
    const sigmas = widths(0.2, 6, 10);
    const truth: Gaussian[] = [
      { light: [4, 3, 2], sigma: sigmas[4] ?? 0, q: 0.6 },
      { light: [1, 1, 1], sigma: sigmas[7] ?? 0, q: 0.15 },
    ];
    const samples: Sample[] = [];
    for (let along = -9; along <= 9; along += 0.5)
      for (let across = -6; across <= 6; across += 0.25) {
        const light = [0, 1, 2].map((c) => skyLight(truth, tilt, along, across, c));
        samples.push({
          along,
          across,
          light: light as never,
          weight: 1 / ((light[1] ?? 0) + 1e-4),
        });
      }
    const fitted = fitGaussians(samples, sigmas, [0.15, 0.3, 0.6, 1], tilt);
    for (const [along, across] of [
      [0, 0],
      [2, 0.3],
      [5, 0],
      [0, 1.5],
    ] as const) {
      const want = skyLight(truth, tilt, along, across);
      expect(skyLight(fitted, tilt, along, across) / want).toBeCloseTo(1, 2);
    }
    // Its light in space, above the plane, follows too: the depth comes with the width.
    expect(spaceLight(fitted, 0.5, 0.3) / spaceLight(truth, 0.5, 0.3)).toBeCloseTo(1, 1);
  });
});

describe('a Sérsic profile as Gaussians', () => {
  it('matches the profile within 2% from a fiftieth of its radius to six times it', () => {
    for (const n of [1, 2.58, 4]) {
      const re = 0.6;
      const b = 2 * n - 1 / 3 + 4 / (405 * n) + 46 / (25515 * n * n);
      const gaussians = sersicGaussians(n, re, 0.8);
      for (const radius of widths(re / 50, 6 * re, 25)) {
        const want = Math.exp(-b * ((radius / re) ** (1 / n) - 1));
        expect(Math.abs(skyLight(gaussians, 0, radius, 0) / want - 1)).toBeLessThan(0.02);
      }
      expect(gaussians.every((g) => g.q === 0.8)).toBe(true);
    }
  });

  it('scales its light by channel', () => {
    const [one] = scaled([{ light: [1, 1, 1], sigma: 1, q: 1 }], [2, 3, 4]);
    expect(one?.light).toEqual([2, 3, 4]);
  });
});
