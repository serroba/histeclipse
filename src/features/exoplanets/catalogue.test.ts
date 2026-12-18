import { describe, it, expect } from 'vitest';
import nearby from '../../../public/data/nearby-stars.json';
import { axis, matching, paths, position, references, systems } from './catalogue';

describe('planetary systems matched to nearby stars', () => {
  it('retains host identities, observation flags and working reference keys', () => {
    expect(systems).toHaveLength(759);
    expect(new Set(systems.map((s) => s.index)).size).toBe(759);
    const planets = systems.flatMap((s) => s.planets);
    expect(references).toHaveLength(633);
    expect(
      new Set(
        planets.flatMap((p) => [p.discovery, p.stellar, p.solution]).filter((i) => i !== null),
      ).size,
    ).toBe(references.length);
    expect(new Set(planets.map((p) => p.name)).size).toBe(1116);
    expect(planets.filter((p) => p.disputed)).toHaveLength(29);
    expect(planets.filter((p) => p.period === null)).toHaveLength(20);
    for (const s of systems) expect(nearby.stars[s.index]?.[2]).toBe(s.parallax);
    for (const p of planets) {
      for (const key of [p.discovery, p.solution, p.stellar]) {
        if (key === null) continue;
        expect(references[key]?.[0]).toBeTruthy();
        expect(references[key]?.[1]).toMatch(/^https:\/\//);
      }
    }
  });
  it('returns to the same point after a period and leaves undated orbits fixed', () => {
    for (const system of systems) {
      for (const path of paths(system, false)) {
        const p = path.planet;
        const begin = p.epoch ?? 2451545;
        const start = position(path, begin);
        const end = position(path, begin + (p.period ?? 1000));
        expect(start.every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...start)).toBeGreaterThan(0);
        expect(Math.hypot(...start.map((v, i) => v - (end[i] ?? 0)))).toBeLessThan(1e-7);
        if (p.epoch !== null)
          expect(Math.hypot(...start)).toBeCloseTo(path.size * (1 - (p.ecc ?? 0)), 7);
      }
    }
  });
  it('finds the same systems by alias, HIP number and planet name', () => {
    expect(matching('Gaia-7').some((s) => s.hip === 19793)).toBe(true);
    expect(matching('HIP 7599').some((s) => s.name === 'HD 10180')).toBe(true);
    expect(matching('55 cnce').some((s) => s.hip === 43587)).toBe(true);
    const binaries = matching('Gaia-14').flatMap((s) => s.planets);
    expect(binaries.map(axis)).toEqual([null]);
    expect(
      matching('TOI-262 b')
        .flatMap((s) => s.planets)
        .map(axis),
    ).toEqual([null]);
  });
});
