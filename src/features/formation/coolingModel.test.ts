import { describe, expect, it } from 'vitest';

import { FREEZE_YEARS, MILD_YEARS, outgassing, RAIN_YEARS, surfaceAt } from './coolingModel';

function at(years: number, freeze?: number) {
  const surface = surfaceAt(years, freeze);
  if (surface === null) throw new Error(`no surface at ${String(years)}`);
  return surface;
}

describe('Earth’s surface cooling after the impact (#1730)', () => {
  it('is not drawn until the impact has struck', () => {
    expect(surfaceAt(-1)).toBeNull();
    expect(surfaceAt(0)).toBeNull();
    expect(surfaceAt(Number.NaN)).toBeNull();
  });

  it('is open melt under thickening steam at first, glowing at its hottest', () => {
    const early = at(10);
    expect(early).toMatchObject({ melt: 1, heat: 1, ocean: 0, warmth: 1, stage: 'magma' });
    expect(at(1e4).steam).toBe(1);
    expect(early.steam).toBeGreaterThan(at(0.5).steam);
  });

  it('crusts over in the last tenfold before the surface freezes, its cracks dimming', () => {
    expect(at(FREEZE_YEARS / 20).stage).toBe('magma');
    const crusting = at(FREEZE_YEARS / 3);
    expect(crusting.stage).toBe('crust');
    expect(crusting.melt).toBeGreaterThan(0);
    expect(crusting.melt).toBeLessThan(1);
    expect(at(FREEZE_YEARS)).toMatchObject({ melt: 0, ocean: 0, stage: 'crust' });
    expect(at(FREEZE_YEARS).heat).toBeLessThan(crusting.heat);
  });

  it('rains out into an ocean over a few thousand years once the surface has frozen', () => {
    const raining = at(FREEZE_YEARS + RAIN_YEARS / 2);
    expect(raining.stage).toBe('rain');
    expect(raining.ocean).toBeCloseTo(0.5);
    expect(raining.steam).toBeLessThan(1);
    const rained = at(FREEZE_YEARS + RAIN_YEARS);
    expect(rained).toMatchObject({ ocean: 1, heat: 0, stage: 'ocean' });
    expect(rained.warmth).toBeCloseTo(1);
    expect(rained.steam).toBeCloseTo(0.45);
  });

  it('cools to mild as the carbon dioxide is drawn down, the haze thinning', () => {
    const mild = at(MILD_YEARS);
    expect(mild.warmth).toBe(0);
    expect(mild.steam).toBeCloseTo(0.15);
    expect(at(MILD_YEARS / 10).warmth).toBeGreaterThan(0);
  });

  it('follows another model’s moment the surface freezes', () => {
    expect(at(2e4, 1e4).stage).toBe('ocean');
    expect(at(2e4).stage).toBe('magma');
  });
});

describe('Earth’s own water venting (#1732)', () => {
  it('vents strongest from the melt, less from the young crust, none once the ocean is down', () => {
    const at = (years: number) => {
      const surface = surfaceAt(years);
      if (surface === null) throw new Error('no surface');
      return outgassing(surface).outgas;
    };
    expect(surfaceAt(10)?.outgas).toBe(0);
    expect(at(10)).toBeCloseTo(1);
    expect(at(FREEZE_YEARS)).toBeGreaterThan(0);
    expect(at(FREEZE_YEARS)).toBeLessThan(at(10));
    expect(at(FREEZE_YEARS + RAIN_YEARS)).toBe(0);
  });
});
