import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/land-water/index.json' with { type: 'json' };
import { LandWaterWorldSchema } from '../../data/landWater';
import type { Layer, ViewState } from '../../state/viewState';
import { landWaterShown, landWaterText } from './landWaterStrip';

const world = v.parse(LandWaterWorldSchema, worldJson);

describe('the water on land under the years’ slider (#506)', () => {
  it('Given a year, Then the caption says how far from average, or why it cannot', () => {
    expect(landWaterText(world, 2025)).toBe('Water on land, 2025: about 3,700 km³ below average');
    expect(landWaterText(world, 2004)).toBe('Water on land, 2004: about 1,600 km³ above average');
    expect(landWaterText(world, 2026)).toBe(landWaterText(world, 2025));
    expect(landWaterText(world, 2017)).toBe('Water on land, 2017: too few months measured');
    expect(landWaterText(world, 1990)).toBe('Water on land: weighed here from 2003.');
  });

  it('Given Land water on over the years, Then it is drawn either side of nothing, and only then', () => {
    const state = {
      layers: new Set<Layer>(['landWater']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 2010 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 2003, last: 2026 };
    expect(landWaterShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(landWaterShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(landWaterShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = landWaterShown(state, record, shown);
    expect([view?.most, view?.least]).toEqual([1598, -3761]);
    // 2017 and 2018 have no figure, so no point.
    expect(view?.points.map(([year]) => year)).toEqual(
      Array.from({ length: 23 }, (_, i) => 2003 + i).filter((year) => year < 2017 || year > 2018),
    );
    expect(landWaterShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
