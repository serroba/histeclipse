import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as v from 'valibot';

import data from '../../public/data/great-acceleration.json';
import { CURVES, GreatAccelerationSchema } from './greatAcceleration';

const parsed = v.parse(GreatAccelerationSchema, data);
const fails = (changed: unknown): boolean => !v.safeParse(GreatAccelerationSchema, changed).success;

describe('the Great Acceleration file', () => {
  it('accounts for each of the 24 curves once, each in its group', () => {
    const ids = [...parsed.curves, ...parsed.elsewhere, ...parsed.missing].map((each) => each.id);
    expect(ids.toSorted()).toEqual(Object.keys(CURVES).toSorted());
    expect(fails({ ...data, missing: data.missing.slice(1) })).toBe(true);
    expect(fails({ ...data, missing: [...data.missing, data.missing[0]] })).toBe(true);
    const moved = { ...data.missing[0], group: 'earth-system' };
    expect(fails({ ...data, missing: [moved, ...data.missing.slice(1)] })).toBe(true);
  });

  it('carries every curve it rebuilds to 2022 or later', () => {
    for (const curve of parsed.curves) expect(curve.last, curve.id).toBeGreaterThanOrEqual(2022);
    const co2 = parsed.curves.find((curve) => curve.id === 'co2');
    expect([co2?.first, co2?.last]).toEqual([1750, 2025]);
  });

  it('points only at files the site serves', () => {
    for (const each of parsed.elsewhere) expect(existsSync('public/data/' + each.file)).toBe(true);
  });

  it("holds each curve's years, parts and flow together", () => {
    const [first, ...rest] = data.curves;
    if (!first) throw new Error('no curves');
    const swap = (curve: object) => ({ ...data, curves: [curve, ...rest] });
    expect(fails(swap({ ...first, values: first.values.slice(1) }))).toBe(true);
    expect(fails(swap({ ...first, parts: first.parts.slice(1) }))).toBe(true);
    const fish = data.curves.find((curve) => curve.id === 'fish');
    if (!fish?.flow) throw new Error('no fish flow');
    const others = data.curves.filter((curve) => curve !== fish);
    const flow = (changed: object) => ({
      ...data,
      curves: [...others, { ...fish, flow: changed }],
    });
    expect(fails(flow({ ...fish.flow, share: fish.flow.share.slice(1) }))).toBe(true);
    expect(fails(flow({ ...fish.flow, halfBy: 1900 }))).toBe(true);
    expect(fails(flow({ ...fish.flow, share: fish.flow.share.toReversed() }))).toBe(true);
  });

  it('takes people, cities and farmland back to 1750 with HYDE', () => {
    for (const id of ['population', 'urban', 'land']) {
      const curve = parsed.curves.find((each) => each.id === id);
      expect([id, curve?.first, curve?.parts[0]?.sources[0]]).toEqual([id, 1750, 'hyde35']);
      expect(curve?.note).toContain('HYDE 3.5');
    }
  });

  it('says how each curve worked out here was made', () => {
    const derived = parsed.curves.filter((curve) =>
      curve.parts.some((part) => part.how === 'derived'),
    );
    expect(derived.map((curve) => curve.id).toSorted()).toEqual([
      'acidification',
      'dams',
      'forest',
      'land',
      'nitrogen',
    ]);
    const dams = data.curves.find((curve) => curve.id === 'dams');
    if (!dams) throw new Error('no dams');
    const others = data.curves.filter((curve) => curve !== dams);
    expect(fails({ ...data, curves: [...others, { ...dams, note: undefined }] })).toBe(true);
  });
});
