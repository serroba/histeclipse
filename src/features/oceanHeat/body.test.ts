import { describe, expect, it, vi } from 'vitest';

import index from '../../../public/data/ocean-heat-map/index.json';
import imbalance from '../../../public/data/ocean-heat/imbalance.json';
import heat from '../../../public/data/ocean-heat/index.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { oceanHeatLayer } from './oceanHeatLayer';
import { mountOceanHeat } from './body';
import { oceanHeatHere } from './here';
import { oceanHeatFeature } from '.';

const loaded = vi.hoisted(() => ({ fail: false, urls: [] as string[] }));
vi.mock('../../util/loadImage', () => ({
  loadImage: (url: string) => {
    loaded.urls.push(url);
    return loaded.fail
      ? Promise.reject(new Error('offline'))
      : Promise.resolve({ width: 361, height: 181 });
  },
}));

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'oceanHeat', true) };
const JD = 2451545;

/** The served file at an address. */
function served(url: string): unknown {
  if (url.endsWith('ocean-heat/index.json')) return heat;
  return url.endsWith('imbalance.json') ? imbalance : index;
}

function fakeContext(options: { readonly failing?: boolean; readonly noRecord?: boolean } = {}) {
  const painted: unknown[] = [];
  const panels: unknown[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) =>
      options.failing === true || (options.noRecord === true && !url.includes('ocean-heat-map'))
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(served(url)))),
    globe: {
      addLayer: (factory: unknown) => {
        if (factory === oceanHeatLayer) return { update: (input: unknown) => painted.push(input) };
        return { update: (input: unknown) => panels.push(input) };
      },
    },
    notify,
    refresh,
  } as unknown as FeatureContext;
  return { context, painted, panels, refresh, notify };
}

describe('ocean heat as a feature', () => {
  it('Given it off, Then nothing is loaded or said', () => {
    const { context, painted } = fakeContext();
    const shown = mountOceanHeat(context);
    shown.show?.(off, JD);
    expect(painted.every((each) => each === null)).toBe(true);
    expect(shown.said?.()).toBeNull();
  });

  it('Given it on, Then the index loads, the first map is painted once its image loads, and it goes in deep time', async () => {
    loaded.urls.length = 0;
    const { context, painted, panels, refresh } = fakeContext();
    const shown = mountOceanHeat(context);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the ocean heat maps…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    // The app shows the moment again once data arrives.
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(painted.at(-1)).toMatchObject({ bound: 3 });
    });
    expect(loaded.urls).toEqual(['/data/ocean-heat-map/0-2000m-1960-2025.png']);
    expect(panels.at(-1)).toMatchObject({ shown: '0-2000m-1960-2025' });
    expect(shown.said?.()).toMatch(/^0-2000 m, 1960–2025: on average 0\.54 W\/m² gained/);
    shown.show?.(on, JD);
    shown.show?.({ ...on, ma: 5 }, JD);
    expect(painted.at(-1)).toBeNull();
    expect(panels.at(-1)).toBeNull();
    expect(shown.said?.()).toBeNull();
    shown.show?.(on, JD);
    expect(painted.at(-1)).toMatchObject({ bound: 3 });
  });

  it('Given the index or a map does not load, Then it says so, and the index waits on its chip for Try again (#762)', async () => {
    const failing = fakeContext({ failing: true });
    const broken = mountOceanHeat(failing.context);
    broken.show?.(on, JD);
    expect(broken.load?.()).toEqual({ state: 'loading' });
    // Shown again while it loads, as the moments go by: still one fetch.
    broken.show?.(on, JD);
    await vi.waitFor(() => {
      expect(failing.notify).toHaveBeenCalledWith('Could not load the ocean heat maps: offline');
    });
    broken.show?.(on, JD);
    expect(broken.said?.()).toBe('Could not load the ocean heat maps.');
    // The maps and the charts, once each.
    expect(failing.notify).toHaveBeenCalledTimes(2);
    const failed = broken.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(failing.notify).toHaveBeenCalledTimes(4);
    });
    loaded.fail = true;
    const { context, notify, refresh } = fakeContext();
    const shown = mountOceanHeat(context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the ocean heat map: offline');
    });
    loaded.fail = false;
  });

  it('Given the yearly record too, Then its charts follow the year and the map picked (#527)', async () => {
    const { context, panels, refresh } = fakeContext();
    const shown = mountOceanHeat(context);
    const at = (iso: string): ViewState => ({
      ...on,
      time: defaultViewState(new Date(iso)).time,
    });
    shown.show?.(at('2020-06-01T00:00:00Z'), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(at('2020-06-01T00:00:00Z'), JD);
    expect(shown.said?.()).toContain('In 2020, the top 2,000 m held');
    const drawn = panels.length;
    shown.show?.(at('2020-07-01T00:00:00Z'), JD);
    expect(panels).toHaveLength(drawn);
    shown.show?.(at('2015-06-01T00:00:00Z'), JD);
    expect(shown.said?.()).toContain('In 2015, the top 2,000 m held');
    expect(shown.load?.()).toBeNull();
  });

  it('Given the yearly record does not load, Then the maps still show, and Try again is offered', async () => {
    const { context, panels, notify } = fakeContext({ noRecord: true });
    const shown = mountOceanHeat(context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the ocean’s heat by year: offline');
    });
    shown.show?.(on, JD);
    expect(panels.at(-1)).toMatchObject({ shown: '0-2000m-1960-2025', heat: null });
    expect(shown.load?.()?.state).toBe('failed');
  });

  it('Given the front, Then its body is wanted only with the layer on, over the years', () => {
    expect(oceanHeatFeature.id).toBe('oceanHeat');
    expect(oceanHeatHere(on)).toBe(true);
    expect(oceanHeatHere(off)).toBe(false);
    expect(oceanHeatHere({ ...on, ma: 5 })).toBe(false);
  });
});
