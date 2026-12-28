import { describe, expect, it } from 'vitest';

import { PRESENT_YEAR } from '../time/present';
import { parseViewState } from './url';
import { layerTurned, type ViewState } from './viewState';
import { futuresOpened, yearPath } from './yearsAhead';

const at = (query: string): ViewState =>
  parseViewState(query, new Date(Date.UTC(PRESENT_YEAR, 5, 1))).state;
const year = (state: ViewState) => state.time.date.year;

describe('the way into the years ahead (#2286)', () => {
  it('Given a layer turned on, Then time stays, Climate futures too', () => {
    const past = at('t=1950-07-01T12:00Z&layers=');
    expect(year(layerTurned(past, 'futures', true))).toBe(1950);
  });

  it('Given Climate futures opened, Then it is at the bar’s year where the paths cover it, else at 2050', () => {
    for (const [query, to] of [
      ['t=1950-07-01T12:00Z', 2050],
      ['t=2070-07-01T12:00Z', 2070],
      ['t=2400-07-01T12:00Z', 2050],
      ['ma=66', 2050],
    ] as const) {
      const opened = futuresOpened(at(query));
      expect(year(opened), query).toBe(to);
      expect(opened.ma, query).toBeNull();
      expect(opened.layers.has('futures'), query).toBe(true);
    }
  });
});

describe('the path on the date line and year bar', () => {
  const metals = at('t=2050-06-01T12:00Z&layers=metals');
  const fuel = layerTurned(metals, 'extraction', true);

  it('keeps the chosen path for the curves that follow it', () => {
    expect(yearPath(metals, 2026)).toBeNull();
    expect(yearPath(fuel, 2026)).toBe(fuel.climate.scenario);
    expect(yearPath(fuel, 2050)).toBeNull();
    expect(yearPath({ ...fuel, ma: 66 }, 2026)).toBeNull();
    expect(yearPath({ ...fuel, halo: 'taken' }, 2026)).toBeNull();
    expect(yearPath({ ...fuel, halo: 'made' }, 2026)).toBeNull();
    expect(yearPath({ ...fuel, halo: 'forcing' }, 2026)).toBe(fuel.climate.scenario);
  });

  it('brings back the saved path for another layer even beside a gap', () => {
    const state = { ...metals, climate: { ...metals.climate, scenario: 'SSP1-2.6' as const } };
    for (const layer of ['futures', 'temperature', 'sealevel', 'air'] as const) {
      const both = layerTurned(state, layer, true);
      expect(yearPath(both, 2026), layer).toBe('SSP1-2.6');
      expect(yearPath(layerTurned(both, layer, false), 2026), layer).toBeNull();
    }
  });
});
