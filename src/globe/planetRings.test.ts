import { describe, expect, it } from 'vitest';

import { FAR_RINGS, lineOpacity, SHEET_OPACITY } from './planetRings';
import { planetRadius } from './planetLook';
import { EARTH_RADIUS_KM } from './spaceFrame';

describe('the rings of Uranus and Neptune (#1329)', () => {
  it('Given Uranus, Then its ten narrow rings, 6 innermost and ε outermost at twice its radius', () => {
    const { narrow, sheets } = FAR_RINGS.uranus;
    expect(narrow.map((ring) => ring.name).join(' ')).toBe('6 5 4 α β η γ δ λ ε');
    expect(sheets).toEqual([]);
    const radii = narrow.map((ring) => ring.radiusKm);
    expect(radii).toEqual([...radii].sort((a, b) => a - b));
    const uranusKm = planetRadius('uranus') * EARTH_RADIUS_KM;
    expect((narrow.at(-1)?.radiusKm ?? 0) / uranusKm).toBeCloseTo(2.001, 3);
    expect((narrow[0]?.radiusKm ?? 0) / uranusKm).toBeCloseTo(1.637, 3);
  });

  it('Given Neptune, Then Le Verrier, Arago and Adams as lines, Galle and Lassell as sheets', () => {
    const { narrow, sheets } = FAR_RINGS.neptune;
    expect(narrow.map((ring) => ring.name)).toEqual(['Le Verrier', 'Arago', 'Adams']);
    expect(sheets.map((sheet) => sheet.name)).toEqual(['Galle', 'Lassell']);
    // Lassell fills the gap from Le Verrier out to Arago; Galle lies within them all.
    expect(sheets[1]).toMatchObject({ innerKm: 53_200, outerKm: 57_200 });
    expect(sheets[0]?.outerKm).toBeLessThan(53_200);
    for (const sheet of sheets) expect(sheet.outerKm).toBeGreaterThan(sheet.innerKm);
    // All of them outside the planet.
    const neptuneKm = planetRadius('neptune') * EARTH_RADIUS_KM;
    expect(sheets[0]?.innerKm).toBeGreaterThan(neptuneKm);
  });

  it('draws a line the stronger the more light the ring stops, the faintest still showing', () => {
    expect(lineOpacity(0)).toBe(0.25);
    expect(lineOpacity(0.01)).toBeCloseTo(0.256, 3);
    expect(lineOpacity(1.4)).toBeCloseTo(0.702, 3);
    const strongest = (planet: 'uranus' | 'neptune') =>
      Math.max(...FAR_RINGS[planet].narrow.map((ring) => lineOpacity(ring.opticalDepth)));
    expect(strongest('uranus')).toBeGreaterThan(2 * strongest('neptune'));
    expect(lineOpacity(100)).toBeLessThan(1);
    expect(SHEET_OPACITY).toBeLessThan(lineOpacity(0));
  });
});
