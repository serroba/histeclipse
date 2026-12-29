// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import levels from '../../../public/data/warming-levels/index.json';
import type { WarmingLevels } from '../../data/warmingLevels';
import { defaultViewState, type Layer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import {
  createMapStops,
  LONGEST,
  mapStopsShown,
  named,
  reaches,
  type MapStopsView,
} from './mapStops';

const index = levels as unknown as WarmingLevels;
const base = defaultViewState(new Date('2026-06-01T12:00:00Z'));
const ERA = { first: 1750, last: 2100 };

/** Climate futures open in `year`, on a page and a path. */
function open(
  year: number,
  page: ViewState['climate']['page'] = 'timeline',
  scenario: ViewState['climate']['scenario'] = 'SSP2-4.5',
): ViewState {
  return {
    ...base,
    layers: new Set<Layer>(['futures']),
    time: moveToYear(base.time, astronomicalYear(year)),
    climate: { ...base.climate, page, scenario },
  };
}

const loaded = { want: vi.fn(), value: () => index };
const shown = (state: ViewState, years = ERA) => mapStopsShown(state, years, loaded);
const brief = (view: MapStopsView | null) =>
  view?.stops.map(({ year, name, current }) => `${name} ${String(year)}${current ? ' *' : ''}`);

describe('the stops of the map on the globe, on the years’ track (#2403)', () => {
  it('shows them with Climate futures open over years that run past today, on a bar short enough', () => {
    expect(shown(open(2050))).not.toBeNull();
    expect(shown({ ...open(2050), layers: new Set<Layer>() })).toBeNull();
    expect(shown({ ...open(2050), mode: 'sky' })).toBeNull();
    expect(shown({ ...open(2050), ma: 66 })).toBeNull();
    // London's plan has the row while it is followed.
    expect(shown({ ...open(2050), planStep: 2 })).toBeNull();
    // Years that stop by today have nothing ahead to mark.
    expect(shown(open(2000), { first: 1750, last: 2020 })).toBeNull();
    // On the Holocene's bar the years ahead are a few pixels: the ages' bands stay.
    expect(LONGEST).toBe(400);
    expect(shown(open(2050), { first: -9700, last: 2100 })).toBeNull();
    expect(shown(open(2050), { first: 1700, last: 2100 })).not.toBeNull();
  });

  it('marks where the path picked passes each warming level, the level passed as the globe’s map', () => {
    const view = shown(open(2050));
    expect(view).toMatchObject({
      label: 'When the Intermediate path passes each warming level',
      ...ERA,
    });
    // AR6's central 20 years, by their middle: 2021–2040 and 2043–2062.
    expect(brief(view)).toEqual(['1.5°C 2031 *', '2°C 2053']);
    expect(view?.stops[0]?.says).toBe(
      '1.5°C, as a 20-year average: the Intermediate path passes it around 2031, the middle of 2021–2040 (IPCC AR6, central estimate). Show 2031.',
    );
    expect(brief(shown(open(2060)))).toEqual(['1.5°C 2031', '2°C 2053 *']);
    // Before the first crossing no map is a stop's yet.
    expect(brief(shown(open(2028)))).toEqual(['1.5°C 2031', '2°C 2053']);
    // A path passes the levels it passes: four on the highest, one on the lowest.
    expect(brief(shown(open(2050, 'timeline', 'SSP5-8.5')))).toEqual([
      '1.5°C 2028',
      '2°C 2042 *',
      '3°C 2065',
      '4°C 2085',
    ]);
    expect(brief(shown(open(2050, 'timeline', 'SSP1-1.9')))).toEqual(['1.5°C 2035 *']);
    // Only the stops the years shown reach.
    expect(brief(shown(open(2050), { first: 2040, last: 2100 }))).toEqual(['2°C 2053']);
    expect(shown(open(2050), { first: 2060, last: 2100 })).toBeNull();
  });

  it('keeps the crossings as destinations but clears the current map past 2100 (#2463)', () => {
    expect(brief(shown(open(2100)))).toEqual(['1.5°C 2031', '2°C 2053 *']);
    for (const year of [2101, 2150])
      expect(brief(shown(open(year)))).toEqual(['1.5°C 2031', '2°C 2053']);
  });

  it('asks for the crossings, and waits for them', () => {
    const want = vi.fn();
    expect(mapStopsShown(open(2050), ERA, { want, value: () => null })).toBeNull();
    expect(want).toHaveBeenCalledOnce();
    // A page with other stops, or none, does not ask.
    mapStopsShown(open(2050, 'coasts'), ERA, { want, value: () => null });
    mapStopsShown(open(2050, 'amoc'), ERA, { want, value: () => null });
    expect(want).toHaveBeenCalledOnce();
  });

  it('marks the Coasts’ two mapped years, and nothing for a map picked in the panel or a page with none', () => {
    const fixed = open(2050, 'coasts');
    expect(
      shown({ ...fixed, climate: { ...fixed.climate, coast: { kind: 'height', cm: 50 } } }),
    ).toBeNull();
    const view = shown(open(2100, 'coasts'));
    expect(view?.label).toBe('Years with a regional map of the sea’s rise');
    expect(brief(view)).toEqual(['2050 2050', '2100 2100 *']);
    expect(view?.stops[0]?.says).toBe(
      '2050: a year with a regional map of the sea’s rise. Show 2050.',
    );
    expect(brief(shown(open(2070, 'coasts')))).toEqual(['2050 2050', '2100 2100']);
    expect(brief(shown(open(2050, 'coasts'), { first: 2026, last: 2080 }))).toEqual([
      '2050 2050 *',
    ]);
    // The Levels' map is the level picked in the panel, whatever the year; AMOC draws none.
    expect(shown(open(2050, 'map'))).toBeNull();
    expect(shown(open(2050, 'amoc'))).toBeNull();
  });

  it('names every stop where there is room, and on a short track the globe’s own first', () => {
    const spot = (at: number, wide: number, current = false, end = false) => ({
      at,
      wide,
      current,
      end,
    });
    // A laptop's track: 37 px between the Intermediate path's two.
    expect(named([spot(481, 29, true), spot(518, 19)])).toEqual([true, true]);
    // A phone's: 12 px. The level passed is named, the other keeps its dot.
    expect(named([spot(159, 29, true), spot(171, 19)])).toEqual([true, false]);
    expect(named([spot(159, 29), spot(171, 19, true)])).toEqual([false, true]);
    // With none passed yet, the first that fits.
    expect(named([spot(159, 29), spot(171, 19)])).toEqual([true, false]);
    // Four stops: the globe's own, then each with room beside those named.
    expect(named([spot(462, 29), spot(485, 19, true), spot(523, 19), spot(556, 19)])).toEqual([
      false,
      true,
      true,
      true,
    ]);
    // A name at the track's end ends with its dot: 2100 beside 2050 on a phone, 28 px apart.
    expect(named([spot(170, 24, true), spot(198, 24, false, true)])).toEqual([true, false]);
    expect(named([spot(170, 24), spot(210, 24, false, true)])).toEqual([true, true]);
  });

  it('gives each stop as much of the row as its neighbours leave it, and never more than a finger’s 24 px', () => {
    const spot = (at: number, end = false) => ({ at, end });
    expect(reaches([spot(100)])).toEqual([24]);
    expect(reaches([spot(481), spot(518)])).toEqual([24, 24]);
    // A phone's two crossings, 12 px apart: each has its own 12 px, side by side.
    expect(reaches([spot(159), spot(171)])).toEqual([12, 12]);
    // Never less than its dot.
    expect(reaches([spot(159), spot(163)])).toEqual([9, 9]);
    // Each by its nearer neighbour.
    expect(reaches([spot(151), spot(159), spot(172), spot(183)])).toEqual([9, 9, 11, 11]);
    // The stop at the end lies to the left of its dot: it stops where the one before it ends.
    expect(reaches([spot(170), spot(198, true)])).toEqual([24, 20.5]);
    expect(reaches([spot(100), spot(198, true)])).toEqual([24, 24]);
    expect(reaches([spot(198, true)])).toEqual([24]);
  });

  it('puts each stop at its year, marks the globe’s own, and takes the bar to a stop’s year on a tap', () => {
    const onYear = vi.fn();
    const stops = createMapStops(onYear, () => 0);
    const track = document.createElement('div');
    track.className = 'history-track';
    track.append(stops.root);
    expect(stops.root.hidden).toBe(true);
    stops.render(shown(open(2050)));
    expect(stops.root.hidden).toBe(false);
    expect(stops.root.getAttribute('aria-label')).toBe(
      'When the Intermediate path passes each warming level',
    );
    // The track is told, so the ages' bands rest while the stops show.
    expect(track.hasAttribute('data-stops')).toBe(true);
    const buttons = () => [...stops.root.querySelectorAll<HTMLButtonElement>('button')];
    expect(buttons().map((button) => button.textContent)).toEqual(['1.5°C', '2°C']);
    // Each at its share of the years shown: 281 and 303 of 350.
    expect(buttons().map((button) => Math.round(Number.parseFloat(button.style.left)))).toEqual([
      80, 87,
    ]);
    expect(buttons().map((button) => button.getAttribute('aria-current'))).toEqual(['true', null]);
    expect(buttons()[1]?.getAttribute('aria-label')).toContain('passes it around 2053');
    expect(buttons()[1]?.title).toBe(buttons()[1]?.getAttribute('aria-label'));
    buttons()[1]?.click();
    expect(onYear.mock.calls).toEqual([[2053]]);
    // Not laid out, every stop is named.
    expect(stops.root.querySelectorAll('.is-bare')).toHaveLength(0);
    // The year moves on: the same stops, with the other marked.
    const [first] = buttons();
    stops.render(shown(open(2060)));
    expect(buttons()[0]).toBe(first);
    expect(buttons().map((button) => button.getAttribute('aria-current'))).toEqual([null, 'true']);
    // Another page's map: its own stops, the last at the track's end.
    stops.render(shown(open(2100, 'coasts')));
    expect(buttons().map((button) => button.textContent)).toEqual(['2050', '2100']);
    expect(buttons().map((button) => button.className)).toEqual(['map-stop', 'map-stop is-end']);
    buttons()[0]?.click();
    expect(onYear).toHaveBeenLastCalledWith(2050);
    stops.render(null);
    expect(stops.root.hidden).toBe(true);
    expect(track.hasAttribute('data-stops')).toBe(false);
  });

  it('leaves a stop its dot alone where its name has no room, by the widths measured', () => {
    const measure = vi.fn((name: HTMLElement): number => (name.textContent === '1.5°C' ? 29 : 19));
    // A phone's track, 198 px for the industrial era's 350 years.
    let wide = 198;
    const stops = createMapStops(vi.fn(), () => wide, measure);
    const bare = () =>
      [...stops.root.querySelectorAll('button')].map((button) =>
        button.classList.contains('is-bare'),
      );
    stops.render(shown(open(2050)));
    expect(bare()).toEqual([false, true]);
    // 22 years of 350 on 198 px: each stop is as wide to a tap as the 12 px between them.
    expect(
      [...stops.root.querySelectorAll('button')].map((button) =>
        Math.round(Number.parseFloat(button.style.width)),
      ),
    ).toEqual([12, 12]);
    stops.render(shown(open(2060)));
    expect(bare()).toEqual([true, false]);
    // Each name is measured once, however often the bar is drawn.
    expect(measure).toHaveBeenCalledTimes(2);
    // A name with no width yet (the row not laid out) is measured again.
    measure.mockReturnValueOnce(0);
    stops.render(shown(open(2050, 'coasts')));
    expect(bare()).toEqual([false, false]);
    wide = 600;
    stops.render(shown(open(2050)));
    // The row's width is read once for each size it has: still a phone's.
    expect(bare()).toEqual([false, true]);
  });
});
