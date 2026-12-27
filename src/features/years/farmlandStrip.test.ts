import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/farmland/index.json' with { type: 'json' };
import { FarmlandSchema } from '../../data/farmland';
import type { Layer, ViewState } from '../../state/viewState';
import { farmlandShown, farmlandText } from './farmlandStrip';

const world = v.parse(FarmlandSchema, worldJson);

describe('the world’s farmland under the years’ slider (#503)', () => {
  it('Given a year, Then the caption gives both totals, with the year they are of', () => {
    expect(farmlandText(world, 1704)).toEqual([
      'Cropland, 1700 CE: 3.3 million km²',
      'grazing land: 6.0 million km²',
    ]);
    expect(farmlandText(world, -4999)[0]).toMatch(/^Cropland, 5000 BCE: \d0,000 km²$/);
    expect(farmlandText(world, 2026)).toEqual(farmlandText(world, 2023));
    expect(farmlandText(world, -10500)[1]).toContain('both from 10000 BCE');
  });

  it('Given Farmland on over the years, Then both are drawn on one scale, and only then', () => {
    const state = {
      layers: new Set<Layer>(['farmland']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1700 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: -9999, last: 2026 };
    expect(farmlandShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(farmlandShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(farmlandShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = farmlandShown(state, record, shown);
    expect([view?.points.length, view?.beside?.points.length]).toEqual([126, 126]);
    expect(view?.most).toBe(Math.max(...world.grazing));
    expect(farmlandShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
