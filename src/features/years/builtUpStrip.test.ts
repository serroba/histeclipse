import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/built-up-world.json' with { type: 'json' };
import { BuiltUpWorldSchema } from '../../data/builtUpWorld';
import type { Layer, ViewState } from '../../state/viewState';
import { builtUpShown, builtUpText } from './builtUpStrip';

const world = v.parse(BuiltUpWorldSchema, worldJson);

describe('the world’s built-up land under the years’ slider (#2349)', () => {
  it('Given a year, Then the caption says the last count made by then', () => {
    expect(builtUpText(world, 1985)).toMatch(
      /^Land built or paved over by 1985: 0\.5\d million km²$/,
    );
    expect(builtUpText(world, 2023)).toMatch(/by 2020: 1\.\d\d million km², 2\.\d times 1985’s$/);
    expect(builtUpText(world, 1960)).toBe('Land built or paved over: counted from 1985 on.');
  });

  it('Given the layer on over the years, Then a point every fifth year, and only then', () => {
    const state = {
      layers: new Set<Layer>(['builtUp']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 2007 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => world };
    const shown = { first: 1990, last: 2026 };
    expect(builtUpShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(builtUpShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(builtUpShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = builtUpShown(state, record, shown);
    expect(view?.points.map(([year]) => year)).toEqual([1990, 1995, 2000, 2005, 2010, 2015, 2020]);
    expect(view?.most).toBe(world.built.at(-1));
    expect(builtUpShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
