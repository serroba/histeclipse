import { describe, expect, it } from 'vitest';

import { astronomicalYear } from '../time/year';
import { moveToYear } from '../time/yearInput';
import { showingFutures, showingYearsWarming } from './warmingShown';
import { defaultViewState, withLayer, type Layer, type ViewState } from './viewState';

const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const inYear = (state: ViewState, year: number): ViewState => ({
  ...state,
  time: moveToYear(state.time, astronomicalYear(year)),
});
const withLayers = (...layers: Layer[]): ViewState =>
  layers.reduce(
    (state, layer) => ({ ...state, layers: withLayer(state.layers, layer, true) }),
    base,
  );
const warm = withLayers('temperature');

describe('what has the globe over the years (#2181)', () => {
  it('is Temperature from 1850, past today too', () => {
    expect(showingYearsWarming(base)).toBe(false);
    expect(showingYearsWarming(inYear(warm, 1849))).toBe(false);
    expect(showingYearsWarming(inYear(warm, 1850))).toBe(true);
    expect(showingYearsWarming(inYear(warm, 2100))).toBe(true);
  });

  it('is Climate futures where both are on, so one paints it', () => {
    const both = withLayers('temperature', 'futures');
    expect(showingFutures(both)).toBe(true);
    expect(showingYearsWarming(both)).toBe(false);
  });

  it('is neither away from the plain Earth', () => {
    for (const away of [{ ma: 0 }, { mode: 'sky' }, { focus: 'moon' }] as const) {
      expect(showingYearsWarming({ ...warm, ...away })).toBe(false);
    }
  });
});
