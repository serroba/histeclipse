import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadMoonOrbits, moonPosition } from '../astro/moonOrbits';
import { DWARF_MAPS, DWARF_NAMES, DWARF_RADIUS_KM, dwarfAxes, dwarfRadius } from './dwarfLook';
import { EARTH_RADIUS_KM } from './spaceFrame';

const moons = await loadMoonOrbits('moon-orbits.json', () =>
  Promise.resolve(new Response(readFileSync('public/data/moon-orbits.json', 'utf8'))),
);

function apart(a: readonly number[], b: readonly number[]): number {
  const dot = a.reduce((sum, value, k) => sum + value * (b[k] ?? 0), 0);
  return (Math.acos(Math.min(1, dot / Math.hypot(...a) / Math.hypot(...b))) * 180) / Math.PI;
}

describe('Pluto as drawn (#1329)', () => {
  it('Given its size, Then it is New Horizons’, in Earth radii for the scene', () => {
    expect(DWARF_NAMES.pluto).toBe('Pluto');
    expect(DWARF_RADIUS_KM.pluto).toBe(1188.3);
    expect(dwarfRadius('pluto')).toBeCloseTo(1188.3 / EARTH_RADIUS_KM, 12);
  });

  it('Given how the IAU has it turn, Then its 0° of longitude is under Charon, years apart', () => {
    // The IAU defines Pluto's prime meridian as the one under Charon; the fitted orbit agrees to
    // within two degrees (the IAU's rate is from an older orbit of Charon's).
    for (const days of [0, 1.3, 5678.9, -40_000, 36_525]) {
      const { pole, prime } = dwarfAxes('pluto', 2451545 + days);
      const charon = moonPosition(moons.charon, 2451545 + days);
      expect(apart(prime, charon)).toBeLessThan(2);
      // Charon on its equator: 90° from its pole.
      expect(apart(pole, charon)).toBeCloseTo(90, 0);
    }
  });

  it('Given it seen from afar, Then it is turned as it was when the light left it', () => {
    // 32 AU: some 4.4 hours of light, 10.4° of its turning.
    const now = dwarfAxes('pluto', 2457218);
    const seen = dwarfAxes('pluto', 2457218, 32 * 149_597_870.7);
    expect(apart(now.prime, seen.prime)).toBeCloseTo(10.4, 0);
    expect(apart(now.pole, seen.pole)).toBeLessThan(1e-9);
  });

  it('Given its map, Then the sharpest is 8192 wide, 4096 for phones, 2048 at first', () => {
    expect(DWARF_MAPS.pluto.map).toBe('textures/dwarfs/pluto-2048.jpg');
    expect(DWARF_MAPS.pluto.sharp).toBe('textures/dwarfs/pluto-4096.jpg');
    expect(DWARF_MAPS.pluto.large).toBe('textures/dwarfs/pluto-8192.jpg');
    expect(DWARF_MAPS.pluto.caption).toContain('New Horizons');
  });
});
