import { beforeEach, describe, expect, it, vi } from 'vitest';

import index from '../../../public/data/warming-levels/index.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { WarmingMap } from '../../data/warmingLevels';
import type { FeatureContext } from '../feature';
import { showingFutures } from '../../state/warmingShown';
import { climateFuturesFeature } from '.';
import { mountFutures } from './body';
import { climateLayer } from './climateLayer';
import { loadWarmingMaps } from '../../data/warmingImages';

vi.mock('../../data/warmingImages', () => ({ loadWarmingMaps: vi.fn() }));
vi.mock('../../data/namedPeriods', () => ({
  loadNamedPeriods: () => Promise.resolve({}),
  countryRings: () => [],
}));

const off = defaultViewState(new Date('2016-10-01T12:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'futures', true),
  location: { latitude: 90, longitude: -180 },
};
const rain: ViewState = { ...on, climate: { ...on.climate, variable: 'precipitation' } };
const temperature: WarmingMap = {
  variable: 'temperature',
  level: 2,
  columns: 361,
  rows: 181,
  low: 0,
  high: 15,
  models: 137,
  pixels: new Uint8ClampedArray([41, 0, 255, 255]),
  mask: new Uint8ClampedArray([0, 0, 0, 255]),
};

beforeEach(() => {
  vi.resetAllMocks();
});

function fixture() {
  const layer = vi.fn();
  const panel = vi.fn();
  const light = vi.fn();
  const refresh = vi.fn();
  const fetchJson = vi.fn(() => Promise.resolve(new Response(JSON.stringify(index))));
  const context = {
    base: '/',
    notify: vi.fn(),
    refresh,
    fetchJson,
    globe: {
      addLayer: (factory: unknown) => ({ update: factory === climateLayer ? layer : panel }),
    },
    evenLight: { setEvenLight: light },
  } as unknown as FeatureContext<'evenLight'>;
  const feature = mountFutures(context);
  const draw = (state: ViewState) => feature.show?.(state, 2451545);
  return { feature, draw, layer, panel, light, refresh, fetchJson };
}

describe('Climate futures on the modern Earth', () => {
  it('rests away from Earth and follows the camera only while no place is pinned', () => {
    for (const state of [off, { ...on, ma: 1 }, { ...on, focus: 'mars' as const }]) {
      expect(showingFutures(state)).toBe(false);
      expect(climateFuturesFeature.watches(state)).toEqual([]);
    }
    expect(climateFuturesFeature.watches(on)).toEqual([on.climate, on.location]);
    expect(climateFuturesFeature.watches({ ...on, location: null })).toEqual([
      on.climate,
      on.camera.target,
    ]);
  });

  it('keeps a late rainfall response from replacing the selected temperature map', async () => {
    const { feature, draw, layer, light, panel, refresh, fetchJson } = fixture();
    let finishRain!: (data: readonly WarmingMap[]) => void;
    const request = new Promise<readonly WarmingMap[]>((resolve) => {
      finishRain = resolve;
    });
    vi.mocked(loadWarmingMaps).mockReturnValueOnce(request).mockResolvedValueOnce([temperature]);
    draw(off);
    expect(fetchJson).not.toHaveBeenCalled();
    draw(rain);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    draw(rain);
    expect(feature.load?.()).toEqual({ state: 'loading' });
    draw(on);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    draw(on);
    finishRain([{ ...temperature, variable: 'precipitation' }]);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    draw(on);
    expect(layer).toHaveBeenLastCalledWith({ map: temperature, agreement: true, countries: [] });
    expect(panel).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: [temperature], picked: true }),
    );
    expect(feature.here?.(on)).toMatchObject({
      text: expect.stringContaining('+2.4°C') as unknown,
    });
    expect(light).toHaveBeenCalledExactlyOnceWith(true, 'futures');
    draw(off);
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(panel).toHaveBeenLastCalledWith(null);
    expect(light).toHaveBeenLastCalledWith(false, 'futures');
    expect(feature.here?.(on)).toBeNull();
    expect(feature.load?.()).toBeNull();
    expect(fetchJson).toHaveBeenCalledOnce();
  });

  it('waits for an explicit retry after an image failure and reuses the index', async () => {
    const { feature, draw, panel, refresh, fetchJson } = fixture();
    vi.mocked(loadWarmingMaps)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([temperature]);
    draw(on);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    draw(on);
    await vi.waitFor(() => {
      expect(feature.load?.()?.state).toBe('failed');
    });
    draw(on);
    expect(loadWarmingMaps).toHaveBeenCalledOnce();
    expect(panel).toHaveBeenLastCalledWith(expect.objectContaining({ data: null, failed: true }));
    const failure = feature.load?.();
    if (failure?.state !== 'failed') throw new Error('Expected retry');
    failure.retry();
    await vi.waitFor(() => {
      expect(feature.load?.()).toBeNull();
    });
    draw({ ...on, location: null });
    expect(panel).toHaveBeenLastCalledWith(
      expect.objectContaining({ point: on.camera.target, failed: false }),
    );
    expect(fetchJson).toHaveBeenCalledOnce();
  });
});

it('requests only sea levels and terrain on a direct Coasts link and clears a failed load', async () => {
  const { draw, feature, fetchJson, light, panel, refresh } = fixture();
  const state: ViewState = { ...on, climate: { ...on.climate, page: 'coasts' } };
  draw(state);
  expect(feature.load?.()).toEqual({ state: 'loading' });
  expect(light).toHaveBeenCalledWith(true, 'futures');
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(2);
  });
  draw(state);
  expect(fetchJson).toHaveBeenCalledTimes(2);
  expect(panel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      coastFailed: true,
      fields: expect.objectContaining({ seaFailed: true }) as unknown,
    }),
  );
  expect(loadWarmingMaps).not.toHaveBeenCalled();
  draw(off);
  expect(feature.load?.()).toBeNull();
});
