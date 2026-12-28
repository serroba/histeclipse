import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/fishing.json' with { type: 'json' };
import { loadFishing } from '../../data/fishing';
import type { Layer, ViewState } from '../../state/viewState';
import { fishingShown, fishingText } from './fishingStrip';

const fishing = await loadFishing('/', () => Promise.resolve(Response.json(file)));

describe('the world’s wild catch and its farms under the years’ slider (#2081, #2349)', () => {
  it('Given a year, Then the caption says both; past the record, the last year’s', () => {
    expect(fishingText(fishing, 2024)).toEqual([
      'Caught wild, sea and inland, 2024: 91.9 million tonnes',
      'farmed: 102.7 million',
    ]);
    expect(fishingText(fishing, 2026)).toEqual(fishingText(fishing, 2024));
    expect(fishingText(fishing, 1900)).toEqual([
      'Caught wild, sea and inland',
      'farmed: both counted from 1950',
    ]);
  });

  it('Given Fishing on over the years, Then its curve is drawn, and only then', () => {
    const state = {
      layers: new Set<Layer>(['fishing']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1990 } },
    } as unknown as ViewState;
    const record = { want: vi.fn(), value: () => fishing };
    const shown = { first: 1950, last: 2026 };
    expect(fishingShown({ ...state, layers: new Set() }, record, shown)).toBeNull();
    expect(fishingShown({ ...state, ma: 20 }, record, shown)).toBeNull();
    expect(fishingShown({ ...state, mode: 'sky' }, record, shown)).toBeNull();
    expect(record.want).not.toHaveBeenCalled();
    const view = fishingShown(state, record, shown);
    // The scale's top is the farms' last year, the larger of the two.
    expect([view?.of, view?.most, view?.points.length]).toEqual(['fishing', 102.7, 75]);
    expect(view?.beside?.points.at(-1)).toEqual([2024, 102.7]);
    expect(view?.beside?.text).toMatch(/^farmed: /);
    expect(fishingShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
