import { describe, expect, it } from 'vitest';
import { bend, CAPTURE, sweepTable, tableTop } from './lensing';

/** The angle from the way to the black hole at which a ray from `r0` has impact parameter `b`. */
const psiFor = (r0: number, b: number): number => Math.asin((b * Math.sqrt(1 - 1 / r0)) / r0);

describe('light bent by the black hole', () => {
  it('bends light passing far off by 2 r_s / b, as Einstein found, and a little more nearer', () => {
    const r0 = 1e5;
    for (const b of [200, 500, 1000]) {
      const psi = psiFor(r0, b);
      const sweep = bend(r0, psi);
      // Straight on, a ray sweeps π − ψ round the hole; bent, more by the deflection.
      expect(sweep).not.toBeNull();
      const deflection = (sweep ?? 0) - (Math.PI - psi);
      // Einstein's 2 r_s / b, and the next term out, 15π/16 (r_s / b)².
      expect(deflection).toBeCloseTo(2 / b + (15 * Math.PI) / 16 / b ** 2, 4);
    }
  });

  it('lets light out just outside √27/2 r_s and takes it in just inside: the shadow', () => {
    const r0 = 1000;
    expect(bend(r0, psiFor(r0, CAPTURE * 1.01))).not.toBeNull();
    expect(bend(r0, psiFor(r0, CAPTURE * 0.99))).toBeNull();
    // Light grazing the photon sphere winds round it: more than a full turn round the hole.
    expect(bend(r0, psiFor(r0, CAPTURE * 1.0001))).toBeGreaterThan(2 * Math.PI);
  });

  it('sends a ray going straight out straight out, and one going straight in, in', () => {
    expect(bend(30, Math.PI)).toBeCloseTo(0, 6);
    expect(bend(30, 1e-6)).toBeNull();
  });

  it('tables the rays from where the camera is, going in and going out, for the shader', () => {
    const r0 = 28;
    const top = tableTop(r0, 150);
    // From 28 r_s no ray passes further than r0 / √(1 − 1/r0) from the hole.
    expect(top).toBeCloseTo(28 / Math.sqrt(1 - 1 / 28), 9);
    expect(tableTop(1e5, 150)).toBe(150);
    const table = sweepTable(r0, top);
    expect(table).toHaveLength(4096);
    // Straight at the hole: in. Straight away from it: out the way it went.
    expect(table[0]).toBe(-1);
    expect(table[2048]).toBeCloseTo(0, 6);
    // Inside the shadow's edge every ray going in falls in; past it, none does.
    const k = (b: number) => Math.round((b / top) * 2047);
    expect(table[k(CAPTURE * 0.95)]).toBe(-1);
    expect(table[k(CAPTURE * 1.1)]).toBeGreaterThan(0);
  });
});
