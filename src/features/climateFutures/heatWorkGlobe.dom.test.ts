// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { loadHeatWork, type HeatWork } from '../../data/heatWork';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import * as packedMaps from '../../globe/packedMaps';
import { packedOf } from '../../util/packedImage';
import type { FeatureContext } from '../feature';
import * as climate from './climateLayer';
import { heatWorkGlobe } from './heatWorkGlobe';

vi.mock('../../data/heatWork', async (original) => ({
  ...(await original<object>()),
  loadHeatWork: vi.fn(),
}));
vi.mock('../../util/packedImage', async (original) => ({
  ...(await original<object>()),
  packedOf: vi.fn(),
}));

const maps: HeatWork = {
  north: 84,
  south: -56,
  most: 1500,
  mostWon: 360,
  levels: [0, 1, 2, 3].map((warmer) => ({
    warmer,
    lost: 228,
    wonBack: 30,
    money: 670,
    image: { width: 2, height: 1 } as HTMLImageElement,
  })),
};
const land = { latitude: 10, longitude: -90 };
const sea = { latitude: 10, longitude: 90 };
const canvas = document.createElement('canvas');

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(loadHeatWork).mockResolvedValue(maps);
  vi.mocked(packedOf).mockReturnValue({
    width: 2,
    height: 1,
    data: new Uint8ClampedArray([128, 128, 0, 255, 0, 0, 0, 255]),
  });
  vi.spyOn(packedMaps, 'coloured').mockReturnValue(canvas);
});

function setup() {
  const show = vi.fn();
  const container = document.createElement('div');
  const refresh = vi.fn();
  const notify = vi.fn();
  const host = { container, historyPaint: () => ({ show }) } as unknown as LayerHost;
  const globe = heatWorkGlobe({
    fetchJson: vi.fn(),
    refresh,
    notify,
    globe: { addLayer: <T>(factory: LayerFactory<T>) => factory(host) },
  } as unknown as FeatureContext);
  return { globe, show, container, refresh, notify };
}

it('reads the maps when the row is opened, and shows the highest level passed', async () => {
  const { globe, show, container, refresh } = setup();
  expect(globe.show(true, 2, null)).toBe(false);
  expect(loadHeatWork).not.toHaveBeenCalled();
  expect(globe.file().at(land)).toBeNull();
  globe.opened(true);
  globe.opened(true);
  expect(refresh).toHaveBeenCalledOnce();
  globe.show(true, 2, null);
  await vi.waitFor(() => {
    expect(globe.file().maps).toBe(maps);
  });
  expect(globe.shown()).toBeNull();
  expect(globe.show(true, 2, null)).toBe(true);
  // The second of the study's maps, which the bar's key names (#2392).
  expect(globe.shown()).toBe(1);
  expect(container.dataset['heatWork']).toBe('on');
  expect(globe.here(land)).toMatchObject({ title: 'Heat and work', why: 'futures' });
  expect(globe.here(land)?.text).toMatch(/^At 2°C of global warming, heat takes about 375 hours/);
  expect(globe.here(sea)).toBeNull();
  expect(globe.here(null)).toBeNull();
  expect(globe.file().at(land)).toHaveLength(4);
  // The same map again is not painted again; another level's is.
  const painted = show.mock.calls.length;
  globe.show(true, 2, null);
  expect(show).toHaveBeenCalledTimes(painted);
  globe.show(true, null, null);
  expect(show).toHaveBeenCalledTimes(painted + 1);
  expect(globe.here(land)?.text).toMatch(/^In 2001–2020/);
  // Another page of the panel, or the row shut: the climate's own map is back.
  expect(globe.show(false, 2, null)).toBe(false);
  expect(globe.shown()).toBeNull();
  expect(container.dataset['heatWork']).toBe('off');
  expect(show).toHaveBeenLastCalledWith(null);
  expect(globe.here(land)).toBeNull();
});

it('is asked for from the bar as from its row, which hears of it (#2403)', () => {
  const { globe, refresh } = setup();
  const hear = vi.fn();
  // Before the row is there to hear, the pick still asks.
  globe.pick(true);
  expect(refresh).toHaveBeenCalledOnce();
  globe.show(true, 2, null);
  expect(globe.wanted()).toBe(true);
  globe.follow(hear);
  globe.pick(false);
  expect(hear).toHaveBeenCalledExactlyOnceWith(false);
  expect(refresh).toHaveBeenCalledTimes(2);
  globe.show(true, 2, null);
  expect(globe.wanted()).toBe(false);
  // Asked for on another page of the panel: not wanted there.
  globe.pick(true);
  globe.show(false, 2, null);
  expect(globe.wanted()).toBe(false);
});

it('draws the countries over the map once they are here', async () => {
  const { globe, show } = setup();
  const drawBetween = vi.spyOn(packedMaps, 'drawBetween').mockReturnValue();
  const outline = vi.spyOn(climate, 'outline').mockReturnValue();
  globe.opened(true);
  globe.show(true, 3, null);
  await vi.waitFor(() => {
    expect(globe.show(true, 3, null)).toBe(true);
  });
  const paint = () => {
    (show.mock.lastCall?.[0] as (canvas: HTMLCanvasElement) => void)(canvas);
  };
  paint();
  expect(drawBetween).toHaveBeenCalledOnce();
  expect(outline).not.toHaveBeenCalled();
  const countries: Parameters<typeof climate.outline>[1] = [];
  globe.show(true, 3, countries);
  paint();
  expect(outline).toHaveBeenCalledExactlyOnceWith(canvas, countries);
});

it('offers another try when the maps do not come', async () => {
  vi.mocked(loadHeatWork).mockRejectedValue(new Error('offline'));
  const { globe, notify } = setup();
  globe.opened(true);
  expect(globe.show(true, 2, null)).toBe(false);
  await vi.waitFor(() => {
    expect(globe.file().failed).toBe(true);
  });
  expect(notify).toHaveBeenCalledWith(
    expect.stringContaining('heat and work'),
    expect.any(Function),
  );
});
