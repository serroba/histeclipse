import { describe, expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { parseViewState } from '../../state/url';
import type { ViewState } from '../../state/viewState';
import { createAsking, hereOffered, whyAsked } from './asking';

const state = (): ViewState => parseViewState('', new Date(2024, 0, 1)).state;

function actions() {
  const choose = vi.fn();
  const enter = vi.fn();
  return {
    stop: vi.fn(),
    sync: { step: vi.fn() },
    scenes: () => ({ choose, enter }),
    zoomRail: { setWhyHere: vi.fn() },
    root: { classList: { toggle: vi.fn() } },
  };
}

describe('asking "Why here?"', () => {
  it("is offered on Earth's globe in the years only", () => {
    const years = state();
    expect(hereOffered(years)).toBe(true);
    expect(hereOffered({ ...years, camera: { ...years.camera, distance: 60000 } })).toBe(false);
    expect(hereOffered({ ...years, mode: 'sky' })).toBe(false);
    expect(hereOffered({ ...years, focus: 'moon' })).toBe(false);
    expect(hereOffered({ ...years, ma: 66 })).toBe(false);
  });

  it('opens "Here" when asked, and shuts only "Here" when not', () => {
    expect(whyAsked(true, null)).toBe('here');
    expect(whyAsked(true, 'ways')).toBe('here');
    expect(whyAsked(false, 'here')).toBe(null);
    expect(whyAsked(false, 'ways')).toBe('ways');
  });

  it('toggles, stops when the sheet is closed, and marks the rail and the page', () => {
    let view = state();
    const store = {
      get: () => view,
      set: (update: (s: ViewState) => ViewState) => {
        view = update(view);
      },
    };
    const zoomRail = { setWhyHere: vi.fn() };
    const toggle = vi.fn<(token: string, force?: boolean) => boolean>(() => true);
    const asking = createAsking({ ...actions(), store, zoomRail, root: { classList: { toggle } } });
    expect(asking.on()).toBe(false);
    asking.toggle();
    expect(asking.on()).toBe(true);
    expect(view.why).toBe('here');
    asking.render(view);
    expect(zoomRail.setWhyHere).toHaveBeenLastCalledWith(true, true);
    expect(toggle).toHaveBeenLastCalledWith('is-asking-here', true);
    asking.request('ways');
    expect(asking.on()).toBe(true);
    asking.request(null);
    expect(asking.on()).toBe(false);
    asking.render({ ...view, ma: 66 });
    expect(zoomRail.setWhyHere).toHaveBeenLastCalledWith(false, false);
    expect(toggle).toHaveBeenLastCalledWith('is-asking-here', false);
    asking.toggle();
    asking.toggle();
    expect(view.why).toBe(null);
  });
});

describe('questions at a pin', () => {
  const setup = (view: string) => {
    const store = createStore(
      parseViewState('?loc=37.97,23.72&why=here&' + view, new Date()).state,
    );
    const context = actions();
    const asking = createAsking({ ...context, store });
    return { store, asking, context };
  };

  it('adds the nearest assessment to borders and opens the same moment in the sky', () => {
    const { store, asking, context } = setup('t=-499-06-01T12:00&layers=empires');
    const before = store.get();
    const [ways, sky] = asking.related();
    expect(ways?.explain).toContain('Check nearest assessment');
    ways?.run();
    expect(store.get()).toEqual({ ...before, layers: new Set(['empires', 'ways']) });
    expect(asking.related()[0]?.explain).toContain('21,000 years ago');
    sky?.run();
    expect(context.sync.step).toHaveBeenCalledOnce();
    expect(context.stop).toHaveBeenCalledTimes(2);
    expect(context.scenes().choose).toHaveBeenCalledWith('sky');
    expect(store.get().why).toBeNull();
    expect(store.get().location).toEqual(before.location);
  });

  it('avoids replacing an active fill, offering ice at the same pin instead', () => {
    const { store, asking, context } = setup('t=2024-05-10T12:00&layers=');
    const [rock] = asking.related();
    expect(rock?.explain).toContain('today’s rock map');
    rock?.run();
    expect(store.get().layers.has('rocks')).toBe(true);
    asking.related()[0]?.run();
    expect(context.scenes().enter).toHaveBeenCalledWith(0.021, 'ice');
    expect(store.get().why).toBeNull();
    rock?.run();
    expect(context.stop).toHaveBeenCalledTimes(2);
  });

  it('respects the assessment range and existing questions about water or projections', () => {
    const first = (view: string) => setup(view).asking.related()[0]?.label;
    expect(first('t=1850-01-01T12:00&layers=ways')).toContain('states');
    expect(first('t=1851-01-01T12:00')).toContain('rock');
    for (const layer of ['rain', 'seaTrend', 'fishing', 'temperature', 'futures'])
      expect(first('t=2024-01-01T12:00&layers=' + layer)).toContain('ice ages');
    expect(first('mode=sky')).toBeUndefined();
    expect(first('ma=66')).toBeUndefined();
    expect(first('focus=moon')).toBeUndefined();
  });
});

it.each([
  ['2027', '56,10', 2024, 'countries'],
  ['2020', '56,10', 2020, 'countries'],
  ['1850', '53,-2', 1850, 'societies'],
  ['0100', '41.9,12.5', 100, 'societies'],
  ['0150', '37.68,30.52', 150, 'societies'],
  ['1985', '39,-98', 1985, 'accounts'],
  ['1970', '59,18', 1970, 'accounts'],
] as const)('keeps the pin and previews energy from %s', (date, point, year, view) => {
  const start = parseViewState(
    '?layers=empires&loc=' + point + '&why=here&t=' + date + '-06-01T12:00Z&energyArea=DNK',
    new Date(),
  ).state;
  const store = createStore(start);
  const context = actions();
  const ask = createAsking({ ...context, store });
  const question = ask.related().find((q) => q.label.includes('energy'));
  expect(question?.explain).toContain(String(year));
  question?.run();
  expect(context.sync.step).toHaveBeenCalledOnce();
  expect(store.get()).toMatchObject({
    location: start.location,
    camera: start.camera,
    why: null,
    energyArea: null,
    energyView: view,
    time: { date: { year } },
  });
  expect(store.get().layers.has('energy')).toBe(true);
  expect(ask.related().some((q) => q.label.includes('energy'))).toBe(false);
});
