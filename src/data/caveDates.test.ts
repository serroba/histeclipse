import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { CaveDatesSchema, ingrown } from './caveDates';

describe('thorium-230 growing in from uranium (#1656)', () => {
  it('Given no uranium-234 to spare, Then half the way to equilibrium after one thorium-230 half-life', () => {
    expect(ingrown(0, 1)).toBe(0);
    expect(ingrown(75_584, 1)).toBeCloseTo(0.5, 6);
    expect(ingrown(2_000_000, 1)).toBeCloseTo(1, 6);
  });

  it('Given uranium-234 to spare, Then more thorium-230, sooner', () => {
    expect(ingrown(10_000, 1.5)).toBeGreaterThan(ingrown(10_000, 1));
  });
});

describe('the cave dates’ contract', () => {
  const file = {
    schemaVersion: 1,
    sources: ['sisal'],
    credit: 'SISALv3',
    licence: 'CC BY 4.0',
    accessed: '2026-12-13',
    changes: 'kept',
    units:
      'ages in years before 1950; ratios by activity, dimensionless; uncertainties as the database gives them',
    columns: ['corrected age'],
    speleothems: { '11': [[14800, 80, 15000, 0.13, 0.001, 1.1, 0.002]] },
  };

  it('takes a speleothem’s dates by its id, and refuses one by a name', () => {
    expect(v.safeParse(CaveDatesSchema, file).success).toBe(true);
    expect(v.safeParse(CaveDatesSchema, { ...file, speleothems: { BT1: [] } }).success).toBe(false);
  });
});
