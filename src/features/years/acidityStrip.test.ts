import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/ocean-acidity/index.json' with { type: 'json' };
import { AcidityWorldSchema } from '../../data/oceanAcidity';
import type { Layer, ViewState } from '../../state/viewState';
import { acidityShown, acidityText } from './acidityStrip';

const world = v.parse(AcidityWorldSchema, worldJson);

describe('the sea’s acidity under the years’ slider (#504)', () => {
  it('Given a year, Then the caption says the change, and past the record its last year’s', () => {
    expect(acidityText(world, 2024)).toBe('Sea’s acidity, 2024: +17.3% on the mid 1980s');
    expect(acidityText(world, 1983)).toBe('Sea’s acidity, 1983: −0.7% on the mid 1980s');
    expect(acidityText(world, 2026)).toBe(acidityText(world, 2024));
    expect(acidityText(world, 1900)).toBe('Sea’s acidity: mapped here from 1983.');
  });

  it('Given Ocean acidity on over the years, Then the change is drawn, and only then', () => {
    const state = {
      layers: new Set<Layer>(['oceanAcidity']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 2000 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 1983, last: 2026 };
    expect(acidityShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(acidityShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(acidityShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = acidityShown(state, record, shown);
    expect([view?.of, view?.most, view?.points.length]).toEqual(['acidity', 17.3, 42]);
    expect(view?.points[0]).toEqual([1983, 0]);
    expect(acidityShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
