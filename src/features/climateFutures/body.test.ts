import { beforeEach, describe, expect, it, vi } from 'vitest';

import index from '../../../public/data/warming-levels/index.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { WarmingMap } from '../../data/warmingLevels';
import { PRESENT_YEAR } from '../../time/present';
import { astronomicalYear } from '../../time/year';
import type { FeatureContext } from '../feature';
import { climateFuturesFeature, showingFutures, temperatureAhead } from '.';
import { mountFutures } from './body';
import { climateLayer } from './climateLayer';
import { curtainLayer } from './curtain';
import { heatWorkLayer } from './heatWorkGlobe';
import type * as MapKey from './mapKey';
import { thamesLayer } from './thamesLayer';
import { wholeThames } from './thamesRisk';
import { measuredLayer } from './measuredLayer';
import { loadWarmingMaps, readGrid } from './warmingImages';
import warming from '../../../public/data/warming/index.json';

/** What the key over the years' track is told (#2392): it is drawn in mapKey.dom.test.ts. */
const overTrack = vi.hoisted(() => vi.fn());
vi.mock('./mapKey', async (original) => ({
  ...(await original<typeof MapKey>()),
  futuresKey: () => ({ show: overTrack }),
}));
vi.mock('./warmingImages', () => ({ loadWarmingMaps: vi.fn(), readGrid: vi.fn() }));
vi.mock('../../data/namedPeriods', () => ({
  loadNamedPeriods: () => Promise.resolve({}),
  countryRings: () => [],
}));

const off = defaultViewState(new Date('2016-10-01T12:00:00Z'));
/** Climate futures in a year ahead, where it has a path to show (#2182). */
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'futures', true),
  location: { latitude: 90, longitude: -180 },
  time: { ...off.time, date: { ...off.time.date, year: astronomicalYear(2060) } },
  climate: { ...off.climate, page: 'map' },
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
  const curtain = vi.fn();
  const panel = vi.fn();
  const key = vi.fn();
  const light = vi.fn();
  const refresh = vi.fn();
  const measured = vi.fn();
  const fetchJson = vi.fn((url: string) =>
    Promise.resolve(new Response(JSON.stringify(url.includes('/warming/') ? warming : index))),
  );
  const others = [panel, key];
  const context = {
    base: '/',
    notify: vi.fn(),
    refresh,
    fetchJson,
    globe: {
      // The map, then the panel, then the key past today, as the body adds them.
      addLayer: (factory: unknown) => ({
        update:
          factory === climateLayer
            ? layer
            : factory === measuredLayer
              ? measured
              : factory === curtainLayer
                ? curtain
                : factory === thamesLayer || factory === heatWorkLayer
                  ? vi.fn()
                  : others.shift(),
      }),
    },
    iceAgeEarth: { tileLimits: null },
    evenLight: { setEvenLight: light },
  } as unknown as FeatureContext<'evenLight' | 'camera' | 'overPage' | 'iceAgeEarth'>;
  const feature = mountFutures(context);
  const draw = (state: ViewState) => feature.show?.(state, 2451545);
  return { feature, draw, layer, curtain, measured, panel, key, light, refresh, fetchJson };
}

describe('Climate futures on the modern Earth', () => {
  it('rests away from Earth and follows the camera only while no place is pinned', () => {
    for (const state of [off, { ...on, ma: 1 }, { ...on, focus: 'mars' as const }]) {
      expect(showingFutures(state)).toBe(false);
      expect(climateFuturesFeature.watches(state)).toEqual([]);
    }
    expect(climateFuturesFeature.watches(on)).toEqual([
      on.climate,
      'here',
      null,
      on.location,
      false,
    ]);
    expect(climateFuturesFeature.watches({ ...on, location: null })).toEqual([
      on.climate,
      'here',
      null,
      on.camera.target,
      false,
    ]);
    // With a place pinned, coming to the Thames is a change to draw for (#2060), and so is a
    // step of London's plan (#2395).
    expect(
      climateFuturesFeature.watches({ ...on, camera: wholeThames(true), planStep: 2 }),
    ).toEqual([on.climate, 'here', 2, on.location, true]);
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
    // The key over the years' track is of the map drawn, with its hatching (#2392).
    // With the map picked, for the row of maps at its head (#2403).
    expect(overTrack).toHaveBeenLastCalledWith(
      { map: 'field', variable: 'temperature', level: 2, hatched: true },
      'warming',
    );
    expect(panel).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: [temperature], picked: true }),
    );
    expect(feature.here?.(on)).toMatchObject({
      text: expect.stringContaining('+2.4°C') as unknown,
    });
    expect(light).toHaveBeenCalledExactlyOnceWith(true, 'futures');
    draw(off);
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(overTrack).toHaveBeenLastCalledWith(null, null);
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

it('opens a hypothetical shore without requesting projections until the path returns', async () => {
  const { draw, feature, fetchJson, refresh } = fixture();
  const climate = { ...on.climate, page: 'coasts' as const };
  draw({ ...on, climate: { ...climate, coast: { kind: 'height', cm: 20 } } });
  expect(feature.load?.()).toEqual({ state: 'loading' });
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledOnce();
  });
  expect(new Set(fetchJson.mock.calls.map(([url]) => url))).toEqual(
    new Set(['/data/shelf/index.json']),
  );
  draw({ ...on, climate });
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(2);
  });
  expect(fetchJson.mock.calls.some(([url]) => url.includes('sealevel-projections'))).toBe(true);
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
  // Two files, and nothing else. Neither fits, so each is asked for again past its copy.
  expect(new Set(fetchJson.mock.calls.map(([url]) => url)).size).toBe(2);
  expect(fetchJson).toHaveBeenCalledTimes(4);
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

describe('past today with Temperature on, by the bar’s year and path (#2181)', () => {
  const year = (at: number, layer: 'temperature' | 'futures' = 'temperature'): ViewState => ({
    ...off,
    layers: withLayer(off.layers, layer, true),
    time: { ...off.time, date: { ...off.time.date, year: astronomicalYear(at) } },
    location: on.location,
  });
  const levels = [1.5, 2, 3, 4].map((level) => ({ ...temperature, level }) as WarmingMap);

  it('has the globe only past today, over the years, while the panel is shut', () => {
    expect(temperatureAhead(year(2060), 2026)).toBe(true);
    expect(temperatureAhead(year(2026), 2026)).toBe(false);
    expect([2100, 2101].map((at) => temperatureAhead(year(at), 2026))).toEqual([true, false]);
    expect(temperatureAhead({ ...year(2060), ma: 0 }, 2026)).toBe(false);
    expect(temperatureAhead({ ...year(2060), mode: 'sky' }, 2026)).toBe(false);
    expect(temperatureAhead({ ...year(2060), layers: new Set() }, 2026)).toBe(false);
    const both = { ...year(2060), layers: new Set(['temperature', 'futures'] as const) };
    expect(showingFutures(both)).toBe(true);
    expect(temperatureAhead(both, 2026)).toBe(false);
  });

  it('is wanted and watches the path picked, which is no change of moment', () => {
    const ahead = year(2099);
    expect(climateFuturesFeature.watches(ahead)).toEqual([ahead.climate.scenario]);
    const other = { ...ahead, climate: { ...ahead.climate, scenario: 'SSP5-8.5' as const } };
    expect(climateFuturesFeature.watches(other)).toEqual(['SSP5-8.5']);
  });

  it('lets the Warming curve follow the path without a panel and restore natural Earth in place', async () => {
    const { draw, layer, light, key, panel } = fixture();
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    const curve: ViewState = { ...year(2075), layers: new Set(['warming', 'air']) };
    expect(climateFuturesFeature.watches(curve)).toContain('SSP2-4.5');
    await vi.waitFor(() => {
      draw(curve);
      expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[1] }));
    });
    expect(panel).toHaveBeenLastCalledWith(null);
    expect(key).toHaveBeenLastCalledWith(
      expect.objectContaining({ curve: 'temperature', year: 2075 }),
    );
    draw({ ...curve, climate: { ...curve.climate, scenario: 'SSP5-8.5' } });
    expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[2] }));
    draw({ ...curve, warmingMap: 'natural' });
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(light).toHaveBeenLastCalledWith(false, 'futures');
    expect(key).toHaveBeenLastCalledWith(expect.objectContaining({ curve: 'natural', year: 2075 }));
    draw({ ...curve, warmingMap: 'natural', layers: new Set(['temperature', 'warming']) });
    expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[1] }));
    expect(key).toHaveBeenLastCalledWith(expect.not.objectContaining({ curve: 'natural' }));
    draw(off);
    expect(key).toHaveBeenLastCalledWith(null);
  });

  it('colours the globe at the level the path has passed, hatched, with its key', async () => {
    const { feature, draw, layer, panel, key, light, refresh } = fixture();
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    // No agreement asked for in the panel: past today the hatching shows all the same.
    const ahead = { ...year(2099), climate: { ...off.climate, agreement: false } };
    draw(ahead);
    expect(feature.load?.()).toEqual({ state: 'loading' });
    // The levels and the outlines first, then the maps the levels name.
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    draw(ahead);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    draw(ahead);
    expect(feature.load?.()).toBeNull();
    expect(loadWarmingMaps).toHaveBeenCalledExactlyOnceWith('/', expect.anything(), 'temperature');
    expect(layer).toHaveBeenLastCalledWith({ map: levels[1], agreement: true, countries: [] });
    expect(key).toHaveBeenLastCalledWith(
      expect.objectContaining({
        measured: null,
        ahead: expect.objectContaining({ scenario: 'SSP2-4.5', next: null }) as unknown,
      }),
    );
    expect(panel).toHaveBeenLastCalledWith(null);
    // One key at a time: this map's is beside the globe, so none is over the track (#2392).
    expect(overTrack).toHaveBeenLastCalledWith(null, null);
    expect(light).toHaveBeenLastCalledWith(true, 'futures');
    expect(feature.here?.(ahead)).toMatchObject({
      text: expect.stringContaining('At 2°C of global warming') as unknown,
    });

    // Another path, the same year: a higher level's map.
    draw({ ...ahead, climate: { ...ahead.climate, scenario: 'SSP5-8.5' } });
    expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[3] }));

    // It holds to the paths' last year, and is not carried on past it (#2061).
    draw(year(2100));
    expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[1] }));
    for (const past of [2101, 2126, 2150]) {
      draw(year(past));
      expect(layer).toHaveBeenLastCalledWith(null);
      expect(key).toHaveBeenLastCalledWith(null);
      expect(light).toHaveBeenLastCalledWith(false, 'futures');
      expect(feature.here?.(year(past))).toBeNull();
      draw(year(past, 'futures'));
      expect(layer).toHaveBeenLastCalledWith(null);
      expect(panel).toHaveBeenLastCalledWith({ outside: past });
      expect(light).toHaveBeenLastCalledWith(true, 'futures');
    }
  });

  it('to today shows the five years’ mean that hold the year, then holds the latest until a level is passed', async () => {
    const { feature, draw, layer, measured, key, light } = fixture();
    const read = vi.fn((file: string) =>
      Promise.resolve(
        new Uint8ClampedArray([Number(file.slice(0, 4)) === 2000 ? 110 : 125, 85, 0, 255]),
      ),
    );
    vi.mocked(readGrid).mockReturnValue(read);
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    const shows = (from: number, to: number) =>
      expect.objectContaining({ map: expect.objectContaining({ from, to }) as unknown }) as unknown;
    const drawn = async (state: ViewState, from: number, to: number) => {
      await vi.waitFor(() => {
        draw(state);
        expect(measured).toHaveBeenLastCalledWith(shows(from, to));
      });
    };
    await drawn(year(1998), 1996, 2000);
    expect(loadWarmingMaps).not.toHaveBeenCalled();
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(light).toHaveBeenLastCalledWith(true, 'futures');
    expect(key).toHaveBeenLastCalledWith(
      expect.objectContaining({
        measured: expect.objectContaining({ from: 1996 }) as unknown,
        ahead: null,
      }),
    );
    expect(feature.here?.(year(1998))).toMatchObject({
      text: 'Measured over 1996–2000, the temperature here was +1.0°C against 1850–1900.',
      why: 'temperature',
    });
    // That map, and the next ahead of play: no others.
    expect(read.mock.calls.map(([file]) => file)).toEqual(['2000.png', '2005.png']);

    // Past today, before the Intermediate path's 1.5°C (2031): the latest measured, with its note.
    const waiting = year(PRESENT_YEAR + 1);
    if (PRESENT_YEAR + 1 < 2031) {
      await drawn(waiting, 2020, 2024);
      await vi.waitFor(() => {
        draw(waiting);
        expect(key).toHaveBeenLastCalledWith(
          expect.objectContaining({ ahead: expect.objectContaining({ passed: null }) as unknown }),
        );
      });
    }
    // Once a level is passed the projection has the globe alone.
    await vi.waitFor(() => {
      draw(year(2099));
      expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[1] }));
    });
    expect(measured).toHaveBeenLastCalledWith(null);

    // Before the record, nothing.
    draw(year(1800));
    expect(measured).toHaveBeenLastCalledWith(null);
    expect(key).toHaveBeenLastCalledWith(null);
    expect(light).toHaveBeenLastCalledWith(false, 'futures');
    expect(feature.load?.()).toBeNull();
  });

  it('leaves the globe to the panel while Climate futures shows', async () => {
    const { draw, layer, key, refresh } = fixture();
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    const both: ViewState = { ...year(2099, 'futures'), climate: on.climate };
    draw(both);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    draw(both);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    draw(both);
    // The level picked on the Levels page, 2°C, with the panel's key and not the bar's.
    expect(layer).toHaveBeenLastCalledWith(
      expect.objectContaining({ map: levels[1], agreement: true }),
    );
    expect(key).toHaveBeenLastCalledWith(null);
    // One key at a time: the panel's map has the line over the years' track (#2392).
    expect(overTrack).toHaveBeenLastCalledWith(
      expect.objectContaining({ map: 'field', level: 2 }),
      'warming',
    );
  });

  it('keeps the bar’s year: a choice of year moves it, and the globe and evidence follow (#2182)', async () => {
    const { draw, layer, panel, measured, key } = fixture();
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    vi.mocked(readGrid).mockReturnValue(() =>
      Promise.resolve(new Uint8ClampedArray([110, 85, 0, 255])),
    );
    const at = (shown: number): ViewState => year(shown, 'futures');
    const selection = () =>
      (panel.mock.lastCall?.[0] as { selection?: { year: number } } | undefined)?.selection?.year;
    await vi.waitFor(() => {
      draw(at(2045));
      expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[0] }));
    });
    expect(selection()).toBe(2045);
    draw(at(2070));
    expect(layer).toHaveBeenLastCalledWith(expect.objectContaining({ map: levels[1] }));
    expect(selection()).toBe(2070);
    // Past the paths' end, no map and no evidence: the panel says they have ended (#2061).
    draw(at(2400));
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(panel).toHaveBeenLastCalledWith({ outside: 2400 });

    // In a measured year the panel says so, and what was measured is Temperature's (#2286).
    draw(at(2000));
    expect(measured).toHaveBeenLastCalledWith(null);
    expect(layer).toHaveBeenLastCalledWith(null);
    expect(panel).toHaveBeenLastCalledWith({ outside: 2000 });
    expect(key).toHaveBeenLastCalledWith(null);
  });
  it('hangs a curtain between two paths compared in a year, the other’s map beyond it (#2405)', async () => {
    const { draw, layer, curtain, panel } = fixture();
    vi.mocked(loadWarmingMaps).mockResolvedValue(levels);
    const compared = (at: number): ViewState => {
      const state = year(at, 'futures');
      return { ...state, climate: { ...state.climate, scenario: 'SSP1-2.6', compare: 'SSP5-8.5' } };
    };
    await vi.waitFor(() => {
      draw(compared(2090));
      expect(layer).toHaveBeenLastCalledWith(
        expect.objectContaining({ map: levels[0], other: levels[3] }),
      );
    });
    const sides = {
      left: { path: 'SSP1-2.6', level: 1.5 },
      right: { path: 'SSP5-8.5', level: 4 },
    };
    expect(curtain).toHaveBeenLastCalledWith(sides);
    expect(panel.mock.lastCall?.[0]).toMatchObject({ curtain: sides });
    draw(compared(2030));
    expect(overTrack.mock.lastCall?.[0]).toMatchObject({
      map: 'field',
      curtain: { left: { level: null }, right: { level: 1.5 } },
    });
    // One path again, or another page: the globe is whole.
    draw(year(2090, 'futures'));
    expect(layer.mock.lastCall?.[0]).not.toHaveProperty('other');
    expect(curtain).toHaveBeenLastCalledWith(null);
    const levelsPage = compared(2090);
    draw({ ...levelsPage, climate: { ...levelsPage.climate, page: 'map' } });
    expect(curtain).toHaveBeenLastCalledWith(null);
  });
});
