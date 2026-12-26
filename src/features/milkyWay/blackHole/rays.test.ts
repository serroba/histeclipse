import { describe, expect, it } from 'vitest';

import { CAPTURE } from '../lensing';
import {
  criticalAngle,
  PATH_REACH,
  pathAim,
  PATHS,
  pathTable,
  rayAngle,
  ROUND,
  STEPS,
  turned,
  TURNS,
  turnTable,
} from './rays';

const FAR = 1e6;
/** The angle a ray leaves `r0` at to pass `b` from the hole if it ran straight. */
const leaving = (r0: number, b: number) => Math.asin((b * Math.sqrt(1 - 1 / r0)) / r0);

describe('light past a black hole', () => {
  it('bends by 2/b far from it, as Einstein worked out', () => {
    expect(turned(FAR, leaving(FAR, 1000))).toBeCloseTo(2 / 1000, 5);
  });

  it('bends by one amount either side of where the weak formula takes over', () => {
    const near = turned(FAR, leaving(FAR, 199.9));
    const past = turned(FAR, leaving(FAR, 200.1));
    expect(past / near).toBeCloseTo(1, 2);
  });

  it('bends more the nearer it passes, without end at the edge of the dark disc', () => {
    const table = turnTable(26);
    for (let k = 1; k < TURNS; k += 1) {
      expect(table[k] ?? 0).toBeLessThanOrEqual((table[k - 1] ?? 0) + 1e-6);
    }
    expect(table[1]).toBeGreaterThan(Math.PI);
    expect(table[TURNS - 1]).toBeCloseTo(0, 5);
  });

  it('is exact between its rays to less than a pixel of the sky behind', () => {
    // 1,536 pixels to a quarter turn, at the finest (`scene.ts`).
    const pixel = Math.PI / 2 / 1536;
    for (const r0 of [3, 26, 3000, 1e8]) {
      const table = turnTable(r0);
      for (let k = 0; k < TURNS - 1; k += 1) {
        const between = ((table[k] ?? 0) + (table[k + 1] ?? 0)) / 2;
        expect(Math.abs(between - turned(r0, rayAngle(r0, k + 0.5)))).toBeLessThan(pixel);
      }
    }
  });

  it('spans every ray that gets away', () => {
    expect(rayAngle(26, 0) / criticalAngle(26)).toBeCloseTo(1, 3);
    expect(rayAngle(26, TURNS - 1)).toBeCloseTo(Math.PI, 9);
  });

  it('makes the dark disc √27/2 horizon radii wide from afar', () => {
    expect(criticalAngle(FAR) * FAR).toBeCloseTo(Math.sqrt(27) / 2, 4);
  });
});

describe('the paths light takes round it', () => {
  const table = pathTable(30);
  const row = (ray: number) => table.subarray(ray * STEPS, (ray + 1) * STEPS);

  it('starts every ray at the camera', () => {
    for (let ray = 0; ray < PATHS; ray += 1) expect(row(ray)[0]).toBeCloseTo(1 / 30, 6);
  });

  it('lets rays aimed inside the dark disc fall in, and those outside go', () => {
    for (let ray = 0; ray < PATHS; ray += 1) {
      const aim = pathAim(ray);
      // Those that all but graze it are still winding round where the table ends.
      if (Math.abs(aim - CAPTURE) < 0.05 || aim < 0.05) continue;
      const path = row(ray);
      if (aim < CAPTURE) {
        expect(path[STEPS - 1]).toBe(2);
        continue;
      }
      // Once gone it never comes back.
      const gone = path.findIndex((u) => u <= 0);
      expect(gone).toBeGreaterThan(0);
      expect(path.subarray(gone).every((u) => u <= 0)).toBe(true);
    }
    expect(pathAim(PATHS - 1)).toBeCloseTo(PATH_REACH, 9);
  });

  it('is nearest at the distance its aim gives: b² = r³ / (r − 1)', () => {
    const ray = PATHS - 40;
    const nearest = 1 / Math.max(...row(ray));
    expect(Math.sqrt(nearest ** 3 / (nearest - 1)) / pathAim(ray)).toBeCloseTo(1, 2);
    expect(ROUND).toBeGreaterThan(2 * Math.PI);
  });
});
