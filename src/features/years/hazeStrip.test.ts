import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/haze/index.json' with { type: 'json' };
import { HazeWorldSchema } from '../../data/haze';
import type { Layer, ViewState } from '../../state/viewState';
import { hazeShown, hazeText } from './hazeStrip';

const world = v.parse(HazeWorldSchema, worldJson);

describe('the haze under the years’ slider (#507)', () => {
  it('Given a year, Then the caption gives both figures and their limits', () => {
    expect(hazeText(world, 2018)).toEqual([
      'Haze over South Asia, 2018: 0.35 (proposed limit 0.25)',
      'north–south difference: 0.08 (limit 0.1)',
    ]);
    expect(hazeText(world, 2026)).toEqual(hazeText(world, 2025));
    expect(hazeText(world, 1990)[1]).toContain('both mapped from 2003');
  });

  it('Given Haze and dust on over the years, Then both are drawn on one scale, and only then', () => {
    const state = {
      layers: new Set<Layer>(['haze']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 2010 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 2003, last: 2026 };
    expect(hazeShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(hazeShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(hazeShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = hazeShown(state, record, shown);
    expect([view?.most, view?.least]).toEqual([0.351, 0]);
    expect(view?.limits).toEqual({ own: 0.25, beside: 0.1 });
    expect([view?.points.length, view?.beside?.points.length]).toEqual([23, 23]);
    expect(hazeShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
