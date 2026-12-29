import { describe, expect, it } from 'vitest';

import { PRESENT_YEAR } from '../time/present';
import { parseViewState, serializeViewState } from './url';
import { layerTurned, type ViewState } from './viewState';
import { followCoast, futuresOpened, yearPath } from './yearsAhead';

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

  it('sets the path aside during a coast experiment unless a record still follows it', () => {
    const projection = at(
      't=2050-06-01T12:00Z&layers=futures&climate=2:temperature:agreement:coasts:SSP3-7.0:',
    );
    const fixed: ViewState = {
      ...projection,
      climate: { ...projection.climate, coast: { kind: 'height', cm: 50 } },
    };
    expect(yearPath(fixed, 2026)).toBeNull();
    expect(yearPath(layerTurned(fixed, 'sealevel', true), 2026)).toBe('SSP3-7.0');
    expect(followCoast(fixed)).toEqual(projection);
    expect(followCoast(projection)).toBe(projection);
  });

  it('leaves a future date plain without an active scenario (#2464)', () => {
    for (const layers of ['', 'eclipses', 'eclipses,empires', 'ways'])
      expect(yearPath(at(`t=2050-06-01T12:00Z&layers=${layers}`), 2026), layers).toBeNull();
    expect(yearPath({ ...fuel, mode: 'sky' }, 2026)).toBeNull();
    expect(yearPath({ ...fuel, focus: 'mars' }, 2026)).toBeNull();
  });

  it('keeps the eclipse clock and the map’s own path through a shared link and back (#2464)', () => {
    const eclipse = at(
      't=2027-08-02T10:07Z&sel=solar:2027-08-02&layers=eclipses&cam=25,33,3&climate=2:temperature:agreement:timeline:SSP3-7.0::SSP1-2.6',
    );
    expect(eclipse.selection?.kind).toBe('solar');
    expect(yearPath(eclipse, 2026)).toBeNull();
    const both = layerTurned(eclipse, 'temperature', true);
    const shared = at(serializeViewState(both));
    expect(shared.climate).toMatchObject({ scenario: 'SSP3-7.0', compare: 'SSP1-2.6' });
    expect(yearPath(shared, 2026)).toBeNull();
    const back = layerTurned(shared, 'temperature', false);
    expect(back).toEqual(eclipse);
    expect(layerTurned(back, 'temperature', true)).toEqual(both);
    // Closing the event brings the years' controls back, still on the same path.
    expect(yearPath({ ...shared, selection: null }, 2026)).toBe('SSP3-7.0');
  });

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
    for (const layer of ['futures', 'temperature', 'sealevel', 'air', 'warming'] as const) {
      const both = layerTurned(state, layer, true);
      expect(yearPath(both, 2026), layer).toBe('SSP1-2.6');
      expect(yearPath(layerTurned(both, layer, false), 2026), layer).toBeNull();
    }
  });
});
