// @vitest-environment happy-dom
import { readFile } from 'node:fs/promises';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WarmingMap } from '../../data/warmingLevels';
import type { ScenarioId } from '../../data/warmingTypes';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { moveToYear } from '../../time/yearInput';
import { astronomicalYear } from '../../time/year';
import type { Capability, FeatureContext } from '../feature';
import { mountYearsGlobe } from './yearsGlobe';

const read = vi.hoisted(() => vi.fn<(file: string) => Promise<Uint8ClampedArray>>());
const maps = vi.hoisted(() => vi.fn<() => Promise<readonly WarmingMap[]>>());
vi.mock('../../data/warmingImages', () => ({ readGrid: () => read, loadWarmingMaps: maps }));
vi.mock('../../data/namedPeriods', () => ({
  loadNamedPeriods: () => Promise.resolve({}),
  countryRings: () => [],
}));
vi.mock('../../globe/warmingPaint', async (original) => ({
  ...(await original<object>()),
  measuredPainter: () => () => undefined,
  projectionPainter: () => () => undefined,
}));

const COLUMNS = 361;
const ROWS = 181;
/** Every node with the same bytes: the change in R, against 0 in G. */
const pixels = (red: number, alpha = 255): Uint8ClampedArray => {
  const made = new Uint8ClampedArray(COLUMNS * ROWS * 4);
  for (let at = 0; at < made.length; at += 4) made.set([red, 0, 255, alpha], at);
  return made;
};
const level = (degrees: WarmingMap['level']): WarmingMap => ({
  level: degrees,
  variable: 'temperature',
  columns: COLUMNS,
  rows: ROWS,
  low: 0,
  high: 25.5,
  models: 100,
  pixels: pixels(degrees * 10),
  mask: pixels(0),
});

const base = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...base,
  layers: withLayer(base.layers, 'temperature', true),
  location: { latitude: 10, longitude: 20 },
};
const at = (year: number, scenario: ScenarioId = 'SSP2-4.5'): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  climate: { ...on.climate, scenario },
});

function setUp() {
  const slot = document.createElement('div');
  const container = document.createElement('div');
  const show = vi.fn();
  const setEvenLight = vi.fn();
  const notify = vi.fn();
  let state = on;
  const context = {
    base: '/',
    fetchJson: async (url: string) => new Response(await readFile(`public${url}`, 'utf8')),
    notify,
    refresh: () => {
      instance.show?.(state, 0);
    },
    globe: {
      addLayer: <T>(make: LayerFactory<T>) =>
        make({ container, historyPaint: () => ({ show }) } as unknown as LayerHost),
    },
    evenLight: { setEvenLight },
    globeKey: { slot },
  } as unknown as FeatureContext<Capability>;
  const instance = mountYearsGlobe(context);
  const go = (next: ViewState): void => {
    state = next;
    instance.show?.(next, 0);
  };
  const key = (): string | null => {
    const root = slot.querySelector<HTMLElement>('.warming-key');
    return root?.hidden === false ? root.textContent : null;
  };
  return { instance, go, key, show, setEvenLight, notify, shown: () => container.dataset };
}

beforeEach(() => {
  read.mockImplementation(() => Promise.resolve(pixels(26)));
  maps.mockImplementation(() => Promise.resolve([level(1.5), level(2), level(3), level(4)]));
});
afterEach(() => {
  vi.clearAllMocks();
});

describe('the globe’s temperature over the years (#2181)', () => {
  it('goes from the measured map to the projected one across today, its key with it', async () => {
    const { go, key, shown, setEvenLight, instance } = setUp();
    go(at(2000));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('measured:2000');
    });
    expect(key()).toContain('Globe: measured, 1996–2000 mean');
    expect(key()).toContain('−4');
    expect(key()).toContain('not measured');
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'temperature');
    go(at(2060));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('projected:2');
    });
    expect(key()).toContain('Globe: projected at 2 °C of global warming');
    expect(key()).not.toContain('−4');
    expect(key()).toContain('models agree less');
    expect(instance.said?.()).toContain('Intermediate path');
    go(at(2085, 'SSP5-8.5'));
    expect(shown()['yearsWarming']).toBe('projected:4');
    // Lit once, not again for each map.
    expect(setEvenLight).toHaveBeenCalledOnce();
  });

  it('paints a map once, however many moments it shows for', async () => {
    const { go, show, shown } = setUp();
    go(at(2060));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('projected:2');
    });
    await Promise.resolve();
    const painted = show.mock.calls.length;
    go(at(2061));
    go(at(2070));
    expect(show).toHaveBeenCalledTimes(painted);
  });

  it('says what the map has at the place picked, measured or projected', async () => {
    const { go, shown, instance } = setUp();
    go(at(2000));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('measured:2000');
    });
    expect(instance.here?.(at(2000))).toMatchObject({
      text: 'Measured over 1996–2000: +1.0 °C here, against 1850–1900.',
    });
    expect(instance.here?.({ ...at(2000), location: null })).toBeNull();
    go(at(2060));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('projected:2');
    });
    expect(instance.here?.(at(2060))).toMatchObject({
      text: 'Projected at 2 °C of global warming, which the Intermediate path has reached: +2.0 °C here, against 1850–1900.',
    });
  });

  it('says where nothing was measured', async () => {
    read.mockImplementation(() => Promise.resolve(pixels(0, 0)));
    const { go, shown, instance } = setUp();
    go(at(1860));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('measured:1860');
    });
    expect(instance.here?.(at(1860))).toMatchObject({
      text: 'Measured over 1856–1860: no measurements here.',
    });
  });

  it('leaves the globe as it was with the layer off, or before 1850', async () => {
    const { go, key, shown, setEvenLight, instance } = setUp();
    go(at(2000));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('measured:2000');
    });
    go(at(1800));
    expect(shown()['yearsWarming']).toBe('off');
    expect(key()).toBeNull();
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'temperature');
    expect(instance.said?.()).toBeNull();
    expect(instance.load?.()).toBeNull();
  });

  it('says a measured map could not load, and asks again when next shown', async () => {
    read.mockImplementation(() => Promise.reject(new Error('offline')));
    const { go, notify, shown } = setUp();
    go(at(2000));
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the measured warming: offline');
    });
    read.mockImplementation(() => Promise.resolve(pixels(26)));
    go(at(2000));
    await vi.waitFor(() => {
      expect(shown()['yearsWarming']).toBe('measured:2000');
    });
  });
});
