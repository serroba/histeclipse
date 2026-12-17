import { describe, expect, it } from 'vitest';

import { surfaceAt } from './coolingModel';
import { BOILINGS, boiled, boilingStrike } from './oceanBoiling';

const ocean = surfaceAt(3e8);

describe('an impact boiling the ocean, and its rain back (#1732)', () => {
  it('draws two, dated within the Hadean after the ocean, the later until about 4,000 million years ago', () => {
    expect(BOILINGS).toHaveLength(2);
    for (const boiling of BOILINGS) {
      expect(boiling.ma).toBeLessThan(4300);
      expect(boiling.ma).toBeGreaterThan(4031);
    }
  });

  it('boils the ocean to steam, bares the hot rock, then rains it back to where it was', () => {
    if (ocean === null) throw new Error('no surface');
    expect(ocean.ocean).toBe(1);
    const boiling = boiled(ocean, 0.07);
    expect(boiling.stage).toBe('boiled');
    expect(boiling.ocean).toBeGreaterThan(0);
    expect(boiling.ocean).toBeLessThan(1);
    expect(boiled(ocean, 0.2)).toMatchObject({ ocean: 0, steam: 1, stage: 'boiled' });
    expect(boiled(ocean, 0.2).heat).toBeGreaterThan(0.4);
    const raining = boiled(ocean, 0.7);
    expect(raining.stage).toBe('rain');
    expect(raining.ocean).toBeGreaterThan(0);
    expect(raining.ocean).toBeLessThan(1);
    const back = boiled(ocean, 0.9999);
    expect(back.ocean).toBeCloseTo(1, 3);
    expect(back.steam).toBeCloseTo(ocean.steam, 3);
    expect(back.heat).toBeCloseTo(ocean.heat, 3);
  });

  it('strikes fiery, its veil round the whole globe', () => {
    const [first] = BOILINGS;
    if (first === undefined) throw new Error('none');
    expect(boilingStrike(first)).toMatchObject({ worldwide: 1, place: first.place });
    expect(boilingStrike(first)).not.toHaveProperty('icy');
  });
});
