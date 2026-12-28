import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/fertiliser-world.json' with { type: 'json' };
import { FertiliserWorldSchema } from '../../data/fertiliserWorld';
import type { Layer, ViewState } from '../../state/viewState';
import { fertiliserShown, fertiliserText } from './fertiliserStrip';

const world = v.parse(FertiliserWorldSchema, worldJson);

describe('the world’s fertiliser under the years’ slider (#2081)', () => {
  it('Given a year, Then the caption says its total, and how many times the first year’s', () => {
    expect(fertiliserText(world, 'nitrogen', 2024)).toBe(
      'World’s nitrogen fertiliser, 2024: 115.2 million tonnes, 10 times 1961’s',
    );
    expect(fertiliserText(world, 'phosphorus', 1961)).toBe(
      'World’s phosphorus fertiliser, 1961: 4.8 million tonnes',
    );
    // Past the record, its last year's; before it, where it starts.
    expect(fertiliserText(world, 'nitrogen', 2026)).toBe(fertiliserText(world, 'nitrogen', 2024));
    expect(fertiliserText(world, 'nitrogen', 1900)).toBe(
      'World’s nitrogen fertiliser: added up here from 1961.',
    );
  });

  it('Given Fertiliser on over the years, Then the nutrient picked is drawn, and only then', () => {
    const state = {
      layers: new Set<Layer>(['fertiliser']),
      mode: 'globe',
      ma: null,
      nutrient: 'nitrogen',
      time: { date: { year: 1990 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 1961, last: 2026 };
    expect(fertiliserShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(fertiliserShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(fertiliserShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    expect(fertiliserShown(state, record, shown)).toMatchObject({ of: 'nitrogen', most: 115.2 });
    const other = fertiliserShown({ ...state, nutrient: 'phosphorus' }, record, shown);
    expect([other?.of, other?.points.length]).toEqual(['phosphorus', 64]);
    expect(fertiliserShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
