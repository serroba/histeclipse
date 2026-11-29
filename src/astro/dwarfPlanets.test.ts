import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { DWARF_PLANETS, dwarfPosition, isDwarfPlanet, loadDwarfPlanets } from './dwarfPlanets';

const file = readFileSync('public/data/dwarf-planets.json', 'utf8');
const serve = (text: string) => () => Promise.resolve(new Response(text));
const orbits = await loadDwarfPlanets('dwarf-planets.json', serve(file));
const reference = JSON.parse(readFileSync('test-vectors/dwarf-planets.json', 'utf8')) as {
  dwarfPlanets: Record<string, { jdTT: number; x: number; y: number; z: number }[]>;
};
const asteroids = JSON.parse(readFileSync('public/data/asteroids.json', 'utf8')) as {
  asteroids: Record<string, Record<string, unknown>>;
};

/** The angle between two directions, degrees. */
function apart(a: readonly number[], b: readonly number[]): number {
  const dot = a.reduce((sum, value, k) => sum + value * (b[k] ?? 0), 0);
  return (Math.acos(Math.min(1, dot / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
}

describe('the dwarf planets drawn as bodies (#1329)', () => {
  it('Given Pluto’s orbit, Then it is within a tenth of a degree of JPL’s place, seen from the Sun', () => {
    for (const { jdTT, x, y, z } of reference.dwarfPlanets['pluto'] ?? []) {
      expect(apart(dwarfPosition(orbits.pluto, jdTT), [x, y, z])).toBeLessThan(0.1);
    }
    expect(reference.dwarfPlanets['pluto']).toHaveLength(24);
  });

  it('Given Pluto, Then its orbit is the asteroids’ file’s, so it sits on its dot there', () => {
    const dot = asteroids.asteroids[orbits.pluto.number];
    expect(dot?.['name']).toBe('Pluto');
    for (const key of [
      'axisKm',
      'eccentricity',
      'longitude',
      'pericentre',
      'node',
      'pole',
    ] as const) {
      expect(orbits.pluto[key]).toEqual(dot?.[key]);
    }
    // A lap in 248 years.
    expect(360 / orbits.pluto.longitude[1] / 365.25).toBeCloseTo(248, 0);
  });

  it('Given a body, Then only the dwarf planets drawn count as one', () => {
    expect(DWARF_PLANETS).toEqual(['pluto']);
    expect(isDwarfPlanet('pluto')).toBe(true);
    expect(isDwarfPlanet('charon')).toBe(false);
    expect(isDwarfPlanet('ceres')).toBe(false);
  });

  it('Given a file missing Pluto, Then it is refused', async () => {
    const bad = JSON.parse(file) as { dwarfPlanets: Record<string, unknown> };
    delete bad.dwarfPlanets['pluto'];
    await expect(loadDwarfPlanets('x.json', serve(JSON.stringify(bad)))).rejects.toThrow(
      'every dwarf planet',
    );
  });
});
