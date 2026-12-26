import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/fishing.json' with { type: 'json' };
import { loadFishing } from '../../data/fishing';
import type { Layer, ViewState } from '../../state/viewState';
import { fishingShown, fishingText } from './fishingStrip';

const fishing = await loadFishing('/', () => Promise.resolve(Response.json(file)));

describe('the world’s catch under the years’ slider (#2081)', () => {
  it('Given a year, Then the caption says its catch; past the record, the last year’s', () => {
    expect(fishingText(fishing, 1996)).toBe(
      'World’s catch from the sea, 1996: 86.4 million tonnes, 5.1 times 1950’s',
    );
    expect(fishingText(fishing, 2026)).toBe(fishingText(fishing, 2024));
    expect(fishingText(fishing, 1900)).toBe('World’s catch from the sea: counted here from 1950.');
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
    expect([view?.of, view?.most, view?.points.length]).toEqual(['fishing', 86.4, 75]);
    expect(fishingShown(state, { want: vi.fn(), value: () => null }, shown)).toBeNull();
  });
});
