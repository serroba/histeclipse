import { describe, expect, it } from 'vitest';
import { EARLY_STAGES, EARLY_STAGE_IDS, earlyGlow, earlyStage } from './beforeLight';

describe('before the oldest light (#1954)', () => {
  it('has a stage for every id, in order, cooling as it goes', () => {
    expect(EARLY_STAGES.map((stage) => stage.id)).toEqual([...EARLY_STAGE_IDS]);
    const kelvins = EARLY_STAGES.flatMap((stage) => (stage.kelvin === null ? [] : [stage.kelvin]));
    expect(kelvins).toEqual([...kelvins].sort((a, b) => b - a));
  });

  it('takes its temperatures from the sources', () => {
    expect(earlyStage('electroweak')?.kelvin).toBeCloseTo(1.851e15, -12);
    expect(earlyStage('hadrons')?.kelvin).toBeCloseTo(1.816e12, -9);
    expect(earlyStage('nuclei')?.kelvin).toBeCloseTo(1.16e9, -7);
    expect(earlyStage('equality')?.kelvin).toBeCloseTo(9275, 0);
    expect(earlyStage('inflation')?.kelvin).toBeNull();
  });

  it('cites a source in every stage', () => {
    for (const stage of EARLY_STAGES) expect(stage.about).toMatch(/\]\([a-zA-Z0-9]+\)/);
  });

  it('glows white-hot, and near black where the model gives no temperature', () => {
    const hot = earlyGlow('nuclei').colour;
    expect(Math.min(...hot)).toBeGreaterThan(0.55);
    expect(earlyGlow('equality').colour[2]).toBe(1);
    expect(Math.max(...earlyGlow('inflation').colour)).toBeLessThan(0.2);
  });
});
