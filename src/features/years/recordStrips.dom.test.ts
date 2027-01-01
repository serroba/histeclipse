// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import temperatureJson from '../../../public/data/holocene-temperature.json';
import type { LoadOnce } from '../../state/loadOnce';
import type { Layer, ViewState } from '../../state/viewState';
import { carriesOn } from '../../state/yearsAhead';
import { recordStrips } from './recordStrips';

describe('the records under the years’ slider', () => {
  it('Given a layer on, Then only its record is fetched, and once loaded its strip shows', () => {
    const fetched: string[] = [];
    const loaded = new Map<string, unknown>();
    const once = <T>(what: string, fetch: () => Promise<T>): LoadOnce<T> =>
      ({
        want: () => {
          fetched.push(what);
          void fetch();
        },
        value: () => (loaded.get(what) ?? null) as T | null,
      }) as LoadOnce<T>;
    const fetchJson = vi.fn(() => new Promise<Response>(() => undefined));
    const onYear = vi.fn();
    const strips = recordStrips(
      { base: '/', fetchJson, why: () => document.createElement('button') },
      once,
      onYear,
      { onMeasured: vi.fn(), onLevel: vi.fn() },
    );
    const state = {
      layers: new Set<Layer>(['temperature']),
      mode: 'globe',
      ma: null,
      time: { date: { year: 1900 } },
      climate: { scenario: 'SSP2-4.5', compare: null },
      planStep: null,
    } as unknown as ViewState;
    const shown = { first: 1750, last: 2010 };
    strips.show(state, shown);
    expect(fetched).toEqual(['the temperature over the years']);
    expect(fetchJson).toHaveBeenCalledWith('/data/holocene-temperature.json');
    expect(strips.temperature.hidden).toBe(true);
    loaded.set('the temperature over the years', temperatureJson);
    strips.show(state, shown);
    expect(strips.temperature.hidden).toBe(false);
    expect(strips.co2.hidden).toBe(true);
    // Air on asks for the air's record too.
    strips.show({ ...state, layers: new Set<Layer>(['air']) }, shown);
    expect(fetched).toContain('the air’s carbon dioxide');
    expect(fetchJson).toHaveBeenCalledWith('/data/atmosphere.json');
    // Only years that reach the paths ask for them (#2180), each with its layer.
    expect(fetched).not.toContain('the paths’ warming');
    const ahead = { first: 1750, last: 2100 };
    strips.show(state, ahead);
    expect(fetched).toContain('the paths’ warming');
    // And for when each path passes each warming level (#2183).
    expect(fetched).toContain('the warming levels');
    expect(strips.levels.hidden).toBe(false);
    expect(fetchJson).toHaveBeenCalledWith('/data/warming-series.json');
    expect(fetched).not.toContain('the paths’ carbon dioxide');
    strips.show({ ...state, layers: new Set<Layer>(['air']) }, ahead);
    expect(fetched).toContain('the paths’ carbon dioxide');
    expect(fetchJson).toHaveBeenCalledWith('/data/ssp-pathways/index.json');
    // Sea level on asks for its two files of records, and the IPCC's projections (#528).
    expect(fetched).not.toContain('sea level over the years');
    strips.show({ ...state, layers: new Set<Layer>(['sealevel']) }, ahead);
    expect(fetchJson).toHaveBeenCalledWith('/data/sealevel-2000y/index.json');
    expect(fetchJson).toHaveBeenCalledWith('/data/sealevel-modern/index.json');
    expect(fetchJson).toHaveBeenCalledWith('/data/sealevel-projections/index.json');
    expect(strips.seaLevel.hidden).toBe(true);
    // Ancient mining asks for the lead in Greenland's ice, and nothing before it does (#2079).
    expect(fetched).not.toContain('the lead in Greenland’s ice');
    strips.show({ ...state, layers: new Set<Layer>(['ancientMining']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/ice-lead.json');
    expect(strips.lead.hidden).toBe(true);
    // Dams ask for the room behind them, from the site itself (#2081).
    expect(fetched).not.toContain('the room behind dams');
    strips.show({ ...state, layers: new Set<Layer>(['dams']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/dams-world.json');
    expect(strips.dams.hidden).toBe(true);
    expect(strips.fertiliser.hidden).toBe(true);
    expect(fetchJson).not.toHaveBeenCalledWith('/data/fishing.json');
    strips.show({ ...state, layers: new Set<Layer>(['fishing']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/fishing.json');
    expect(strips.fishing.hidden).toBe(true);
    strips.show({ ...state, layers: new Set<Layer>(['oceanAcidity']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/ocean-acidity/index.json');
    expect(strips.acidity.hidden).toBe(true);
    strips.show({ ...state, layers: new Set<Layer>(['landWater']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/land-water/index.json');
    expect(strips.landWater.hidden).toBe(true);
    strips.show({ ...state, layers: new Set<Layer>(['haze']) }, shown);
    expect(fetchJson).toHaveBeenCalledWith('/data/haze/index.json');
    expect(strips.haze.hidden).toBe(true);
    const radiocarbon = document.createElement('div');
    const [stops, mapStops, energy, years, trend, ...stacked] = strips.stack(radiocarbon).children;
    expect(trend?.getAttribute('aria-expanded')).toBe('false');
    (trend as HTMLButtonElement).click();
    expect(trend?.getAttribute('aria-expanded')).toBe('true');
    (trend as HTMLButtonElement).click();
    expect(trend?.getAttribute('aria-expanded')).toBe('false');
    // Scrubbing the measured curve into the future keeps the plot open for the next move.
    strips.show(state, ahead);
    const plot = strips.temperature.querySelector<HTMLElement>('.temperature-plot');
    if (!plot) throw new Error('missing temperature plot');
    plot.hasPointerCapture = () => true;
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 350, 56));
    plot.dispatchEvent(new PointerEvent('pointermove', { clientX: 320 }));
    expect(onYear).toHaveBeenLastCalledWith(2070);
    expect(trend?.getAttribute('aria-expanded')).toBe('true');
    // First of all London's plan's dates (#2397), hidden while no plan is followed.
    expect(stops?.className).toBe('plan-stops');
    expect((stops as HTMLElement).hidden).toBe(true);
    // Then the stops of Climate futures' map (#2403): the Coasts' years need no file.
    expect(mapStops?.className).toBe('map-stops');
    expect((mapStops as HTMLElement).hidden).toBe(true);
    expect(energy?.getAttribute('data-testid')).toBe('energy-stops');
    expect((energy as HTMLElement).hidden).toBe(true);
    const coasts = { ...state.climate, page: 'coasts' as const };
    const futures = { ...state, layers: new Set<Layer>(['futures']), climate: coasts };
    strips.show(futures, { first: 1750, last: 2100 });
    expect((mapStops as HTMLElement).hidden).toBe(false);
    mapStops?.querySelector<HTMLElement>('button')?.click();
    expect(onYear).toHaveBeenLastCalledWith(2050);
    // The year's page asks for the paths' crossings, and waits for them.
    const asked = () => fetched.filter((what) => what === 'the warming levels').length;
    const before = asked();
    const year = { ...coasts, page: 'timeline' as const };
    strips.show({ ...futures, climate: year }, { first: 1750, last: 2100 });
    expect(asked()).toBe(before + 1);
    expect((mapStops as HTMLElement).hidden).toBe(true);
    // Followed, they show over the years ahead, and a tap takes the bar to a stop's year.
    strips.show({ ...state, planStep: 1 }, { first: 2026, last: 2100 });
    expect((stops as HTMLElement).hidden).toBe(false);
    stops?.querySelector<HTMLElement>('[aria-current="step"]')?.click();
    expect(onYear).toHaveBeenLastCalledWith(2040);
    strips.show(state, shown);
    expect((stops as HTMLElement).hidden).toBe(true);
    expect(stacked).toEqual([
      strips.temperature,
      strips.levels,
      strips.seaLevel,
      radiocarbon,
      strips.co2,
      strips.lead,
      strips.dams,
      strips.fertiliser,
      strips.fishing,
      strips.builtUp,
      strips.acidity,
      strips.landWater,
      strips.haze,
      strips.farmland,
    ]);
    // First the years they run over, for a bar whose slider is not the years' (#2245).
    expect((years as HTMLElement).hidden).toBe(false);
    strips.show({ ...state, layers: new Set<Layer>(['eclipses']) }, { first: 1850, last: 2025 });
    expect((years as HTMLElement).hidden).toBe(true);
    expect(years?.textContent).toBe('1850 CE2025 CE');
  });

  it('Given the layers on, Then two paths can be compared where a record carries on as them', () => {
    expect(carriesOn(new Set<Layer>(['sealevel', 'eclipses']))).toBe(true);
    expect(carriesOn(new Set<Layer>(['eclipses']))).toBe(false);
  });
});
