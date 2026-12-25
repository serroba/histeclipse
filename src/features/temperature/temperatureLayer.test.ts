import { readFile } from 'node:fs/promises';

import { describe, expect, it, vi } from 'vitest';

import type { PaleoTempIndex } from '../../data/paleoTemp';
import type { TemperatureSurface } from '../../globe/surfaces';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { SOME_RASTER } from '../../test/raster';
import {
  createTemperatureLayer,
  framesToFetch,
  towardsNow,
  type TemperatureLayerContext,
} from './temperatureLayer';
import {
  TEMPERATURE_MODEL_FOLDERS,
  TEMPERATURE_MODELS,
  type TemperatureModel,
} from '../../deepTime/temperatureModels';

function index(
  frames: readonly [number, number][],
  coverage: 'global' | 'land' = 'global',
): PaleoTempIndex {
  return {
    schemaVersion: 1,
    credit: 'test',
    source: 'https://example.org/',
    coverage,
    columns: 361,
    rows: 181,
    coldest: -60,
    warmest: 40,
    raster: SOME_RASTER,
    frames: frames.map(([ma, mean]) => ({
      ma,
      file: `${String(Math.round(ma * 1000))}.png`,
      mean,
    })),
  };
}

const krapp = index(
  [
    [0, 13],
    [0.002, 12],
    [0.8, 9],
  ],
  'land',
);
const INDEXES: Readonly<Record<TemperatureModel, PaleoTempIndex>> = {
  // A note on the map 2,000 years ago, as the pipeline might give one.
  krapp: { ...krapp, frames: krapp.frames.map((f, i) => (i === 1 ? { ...f, note: 'Cold.' } : f)) },
  scotese: index([
    [0, 14.6],
    [5, 16],
    [540, 20],
  ]),
  cesm: index([
    [0, 13.2],
    [250, 25],
  ]),
};

/** A layer over fake maps: what the globe was asked, and what failed to load. */
function setUp(failing: readonly string[] = [], clock?: () => number) {
  const surfaces: (TemperatureSurface | null)[] = [];
  const prefetched: string[][] = [];
  const notices: string[] = [];
  const arrived = vi.fn();
  const context: TemperatureLayerContext = {
    dataUrl: (path) => `/data/${path}`,
    fetchJson: async (url) => {
      // The records charted beside the models (#534): the site's own.
      if (/phanda|cenogrid/.test(url)) return new Response(await readFile(`public${url}`, 'utf8'));
      const folder = url.split('/')[2];
      const model = TEMPERATURE_MODELS.find((each) => TEMPERATURE_MODEL_FOLDERS[each] === folder);
      if (model === undefined || failing.includes(model)) throw new Error('gone');
      const found = INDEXES[model];
      return new Response(JSON.stringify(found));
    },
    globe: {
      setTemperature: (surface) => surfaces.push(surface),
      prefetch: (urls) => prefetched.push([...urls]),
    },
    notify: (message) => notices.push(message),
    arrived,
    ...(clock === undefined ? {} : { clock }),
  };
  return { layer: createTemperatureLayer(context), surfaces, prefetched, notices, arrived };
}

const off: ViewState = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'temperature', true) };
const deep = { ma: 0.021, ice: false, uncharted: false };
const ice = { ...deep, ice: true };

/** Ask once so every model's maps start loading, and let them arrive. */
async function loaded(failing: readonly string[] = [], clock?: () => number) {
  const set = setUp(failing, clock);
  set.layer.view(on, deep);
  await vi.waitFor(() => {
    // Each model's load and each record's asks to draw again when it ends, either way (#762).
    expect(set.arrived).toHaveBeenCalledTimes(5);
  });
  return set;
}

describe('the temperature layer', () => {
  it('lends the records charted over deep time, the same until more loads; none over the ice ages (#534)', async () => {
    const { layer } = await loaded();
    const { records } = layer.view(on, deep);
    expect(records?.stages).toHaveLength(85);
    expect(records?.isotopes?.length).toBeGreaterThan(6000);
    expect(layer.view(on, { ...deep, ma: 100 }).records).toBe(records);
    expect(layer.view(on, ice).records).toBeNull();
  });

  it('says nothing, and loads nothing, while it is off', () => {
    const { layer, surfaces } = setUp();
    expect(layer.view(off, deep)).toMatchObject({ on: false, shown: null, readings: [] });
    expect(layer.drawn(off, deep)).toBe(false);
    layer.show(off, deep, null);
    expect(surfaces).toEqual([null]);
  });

  it('colours the ice ages with Krapp’s maps, by the change from today', async () => {
    const { layer, surfaces } = await loaded();
    const view = layer.view(on, deep);
    expect(view).toMatchObject({ shown: 'krapp', wanted: 'krapp', changing: true });
    expect(view.readings.map((each) => [each.model, each.coverage])).toEqual([
      ['krapp', 'land'],
      ['scotese', 'global'],
      ['cesm', 'global'],
    ]);
    layer.show(on, deep, null);
    expect(surfaces.at(-1)).toMatchObject({
      younger: '/data/krapp/2.png',
      older: '/data/krapp/800.png',
      change: true,
      coldest: -60,
      warmest: 40,
    });
  });

  it('colours by the temperature itself when asked, and never by change on another model', async () => {
    const { layer, surfaces } = await loaded();
    layer.show({ ...on, temperatureShow: 'actual' }, deep, null);
    expect(surfaces.at(-1)?.change).toBe(false);
    const scotese = { ...on, temperatureModel: 'scotese' } as const;
    expect(layer.view(scotese, deep)).toMatchObject({ shown: 'scotese', changing: false });
    layer.show(scotese, deep, null);
    expect(surfaces.at(-1)).toMatchObject({ younger: '/data/paleotemp/0.png', change: false });
  });

  it('stands Scotese in beyond the ice ages; on the ice-age scale, none', async () => {
    const { layer, surfaces } = await loaded();
    const older = { ...deep, ma: 100 };
    expect(layer.view(on, older)).toMatchObject({ wanted: 'krapp', shown: 'scotese' });
    expect(layer.drawn(on, { ...ice, ma: 2 })).toBe(false);
    // Coloured at the ice ages' last glacial maximum, then cleared beyond their reach.
    layer.show(on, ice, null);
    layer.show(on, { ...ice, ma: 2 }, null);
    expect(surfaces.at(-1)).toBeNull();
    // On the ice-age scale even Scotese asked for gives way to the ice ages' maps.
    const scotese = { ...on, temperatureModel: 'scotese' } as const;
    expect(layer.view(scotese, ice)).toMatchObject({ shown: 'krapp' });
    expect(layer.drawn(on, { ...deep, uncharted: true })).toBe(false);
  });

  it('fetches the maps ahead while playing', async () => {
    const { layer, prefetched } = await loaded();
    layer.show(on, { ...deep, ma: 0.8 }, 0.01);
    expect(prefetched.at(-1)?.[0]).toBe('/data/krapp/2.png');
    expect(framesToFetch(INDEXES.krapp, 0.01)).toBe(20);
    expect(framesToFetch(INDEXES.scotese, 0.01)).toBe(4);
    expect(framesToFetch({ ...INDEXES.cesm, frames: [] }, 1)).toBe(4);
  });

  it('fetches ahead too while the moment is carried towards the present, as by a story', async () => {
    let now = 1000;
    const { layer, prefetched } = await loaded([], () => now);
    layer.show(on, { ...ice, ma: 0.4 }, null);
    expect(prefetched).toEqual([]);
    now += 100;
    layer.show(on, { ...ice, ma: 0.39 }, null);
    // 0.1 Myr a second: the maps ahead, the nearer first.
    expect(prefetched.at(-1)).toEqual(['/data/krapp/2.png', '/data/krapp/0.png']);
  });

  it('tells how fast the moment moves towards the present, if it does', () => {
    const at = (ma: number, ms: number) => ({ ma, at: ms });
    expect(towardsNow(null, at(0.4, 0))).toBeNull();
    expect(towardsNow(at(0.4, 0), at(0.39, 100))).toBeCloseTo(0.1);
    // Standing, going back, at the same instant, or after a pause: not moving.
    expect(towardsNow(at(0.4, 0), at(0.4, 100))).toBeNull();
    expect(towardsNow(at(0.4, 0), at(0.41, 100))).toBeNull();
    expect(towardsNow(at(0.4, 100), at(0.39, 100))).toBeNull();
    expect(towardsNow(at(0.4, 0), at(0.39, 600))).toBeNull();
  });

  it('gives the note of the map nearer the moment', async () => {
    const { layer } = await loaded();
    expect(layer.view(on, { ...deep, ma: 0.0021 }).note).toBe('Cold.');
    expect(layer.view(on, { ...deep, ma: 0.5 }).note).toBeNull();
  });

  it('says when a model’s maps cannot be had, its chip offers Try again, and the moments do not ask again (#762)', async () => {
    const { layer, notices } = await loaded(['cesm']);
    expect(notices).toEqual(['Could not load the CESM, Li et al. 2023 temperature maps: gone']);
    expect(layer.view(on, deep).readings.map((each) => each.model)).toEqual(['krapp', 'scotese']);
    layer.view(on, ice);
    expect(notices).toHaveLength(1);
    expect(layer.load(false)).toBeNull();
    const failed = layer.load(true);
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(notices).toHaveLength(2);
    });
  });

  it('draws nothing while no map has arrived', () => {
    const { layer, surfaces } = setUp();
    expect(layer.view(on, deep)).toMatchObject({ on: true, shown: null, readings: [] });
    layer.show(on, deep, null);
    // Cleared once at first, so the globe says it is off.
    expect(surfaces).toEqual([null]);
    layer.show(on, deep, null);
    expect(surfaces).toEqual([null]);
  });

  it('clears only what it drew, once, so another surface on the globe stays', async () => {
    const { layer, surfaces } = await loaded();
    layer.show(on, ice, null);
    expect(surfaces).toHaveLength(1);
    layer.show(off, ice, null);
    layer.show(off, ice, null);
    expect(surfaces.slice(1)).toEqual([null]);
  });
});
