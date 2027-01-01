import { describe, expect, it } from 'vitest';

import { beyond } from './beyond';

const AU = 149_597_870.7;
const SUN_RADIUS_KM = 695_700;

/** How far from the line to the Sun a thing at `km` is seen from `beyond` it, degrees. */
function apart(km: readonly [number, number, number], least = 0): number {
  const { target, distance } = beyond(km, least);
  const [lat, lon] = [target.latitude, target.longitude].map((each) => (each * Math.PI) / 180) as [
    number,
    number,
  ];
  const d = distance * SUN_RADIUS_KM;
  const eye = [
    d * Math.cos(lat) * Math.cos(lon),
    d * Math.cos(lat) * Math.sin(lon),
    d * Math.sin(lat),
  ] as const;
  const to = km.map((each, k) => each - (eye[k] ?? 0));
  const dot = to.reduce((sum, each, k) => sum - each * (eye[k] ?? 0), 0);
  return (Math.acos(dot / (Math.hypot(...to) * d)) * 180) / Math.PI;
}

describe('the camera beyond a thing among the planets', () => {
  it('Given one far out, Then it is half as far again, the thing a little below the Sun', () => {
    for (const km of [
      [30 * AU, 0, 0],
      [-10 * AU, 20 * AU, 8 * AU],
      [0, -2 * AU, -1 * AU],
    ] as const) {
      expect(beyond(km).distance * SUN_RADIUS_KM).toBeCloseTo(Math.hypot(...km) * 1.5, -3);
      expect(apart(km)).toBeGreaterThan(7);
      expect(apart(km)).toBeLessThan(11);
    }
  });

  it('Given one near the Sun, Then the camera keeps its distance', () => {
    const camera = beyond([0.1 * AU, 0, 0], AU / 2);
    expect(camera.distance * SUN_RADIUS_KM).toBeCloseTo(AU / 2, -3);
    expect(camera.target.longitude).toBe(0);
    // Raised no more than 30°, however near the Sun it is.
    expect(camera.target.latitude).toBeLessThanOrEqual(30.001);
  });

  it('Given one over the Sun’s pole, Then the camera stays short of the pole', () => {
    expect(beyond([0, 0, 5 * AU]).target.latitude).toBe(80);
  });
});
