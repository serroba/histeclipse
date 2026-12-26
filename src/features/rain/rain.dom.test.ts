// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { mountRain } from './body';
import type { RainNeeds } from './here';
import { rainFeature } from '.';

const images = vi.hoisted(() => ({ fail: false, urls: [] as string[] }));
vi.mock('../../util/loadImage', () => ({
  loadImage: (url: string) => {
    images.urls.push(url);
    return images.fail
      ? Promise.reject(new Error('offline'))
      : Promise.resolve({ width: 2, height: 2 });
  },
}));

const off = defaultViewState(new Date('2024-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'rain', true) };
const JD = 2460000;

/** A 2D context that holds a map of one value: rising by the most there is, clearly. */
const drawImage = vi.fn();
function fakeCanvas(): void {
  drawImage.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return {
      canvas: this,
      drawImage,
      putImageData: vi.fn(),
      createImageData: () => ({ data: new Uint8ClampedArray(16) }),
      getImageData: () => ({ data: new Uint8ClampedArray(16).fill(255) }),
    } as unknown as CanvasRenderingContext2D;
  });
}

function mounted() {
  const container = document.createElement('div');
  const painters: unknown[] = [];
  const host = {
    container,
    historyPaint: () => ({ show: (painter: unknown) => painters.push(painter) }),
  } as unknown as LayerHost;
  const refresh = vi.fn();
  const notify = vi.fn();
  const change = vi.fn();
  const setEvenLight = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) => Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
    globe: { addLayer: <T>(factory: LayerFactory<T>) => factory(host) },
    evenLight: { setEvenLight },
    refresh,
    notify,
    change,
  } as unknown as FeatureContext<RainNeeds>;
  return { context, container, painters, refresh, notify, change, setEvenLight };
}

const settled = (refresh: ReturnType<typeof vi.fn>, times = 1): Promise<void> =>
  vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(times);
  });

beforeEach(() => {
  images.fail = false;
  images.urls.length = 0;
  fakeCanvas();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('rain, drought and heat', () => {
  it('Given it off, Then nothing loads; its front wants the body only over the years', () => {
    const { context, container } = mounted();
    const shown = mountRain(context);
    shown.show?.(off, JD);
    expect(shown.said?.()).toBeNull();
    expect(shown.here?.(off)).toBeNull();
    expect(images.urls).toEqual([]);
    expect(container.dataset['rain']).toBe('off');
    expect(rainFeature.watches(on)).toContain('gpcc-1951');
  });

  it('Given it on, Then the map is painted once with its colours, words and chart, and goes in deep time', async () => {
    const { context, container, painters, refresh, setEvenLight } = mounted();
    const shown = mountRain(context);
    shown.show?.(on, JD);
    const panel = container.querySelector<HTMLElement>('.rain-panel');
    expect(panel?.hidden).toBe(false);
    expect(panel?.textContent).toContain('Loading the map…');
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await settled(refresh);
    shown.show?.(on, JD);
    shown.show?.(on, JD);
    expect(images.urls).toEqual(['/data/precipitation/gpcc-1951.png']);
    expect(container.dataset['rain']).toBe('gpcc-1951');
    expect(painters).toHaveLength(1);
    const canvas = document.createElement('canvas');
    (painters[0] as (canvas: HTMLCanvasElement) => void)(canvas);
    expect(drawImage).toHaveBeenLastCalledWith(
      expect.anything(),
      0,
      0,
      canvas.width,
      canvas.height,
    );
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'rain');
    expect(shown.said?.()).toContain('1951–2024');
    expect(panel?.querySelector('.rain-ends')?.textContent).toBe(
      '−120 driermm a year, per decade+120 wetter',
    );
    expect(panel?.querySelectorAll('.rain-line')).toHaveLength(2);
    expect(panel?.querySelector('.rain-cursor')).not.toBeNull();
    expect(panel?.querySelector('.rain-place')?.textContent).toMatch(/^Tap the globe/);
    shown.show?.({ ...on, ma: 5 }, JD);
    expect(panel?.hidden).toBe(true);
    expect(painters.at(-1)).toBeNull();
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'rain');
    expect(shown.load?.()).toBeNull();
  });

  it('Given a place, Then its trend, in the panel and About here', async () => {
    const { context, container, refresh } = mounted();
    const shown = mountRain(context);
    const there: ViewState = {
      ...on,
      rainMap: 'hottest',
      location: { latitude: 10, longitude: 20 },
    };
    shown.show?.(there, JD);
    await settled(refresh);
    shown.show?.(there, JD);
    const words = 'At the place picked: at least 0.80 °C hotter each decade, a clear trend.';
    expect(container.querySelector('.rain-place')?.textContent).toBe(words);
    expect(shown.here?.(there)).toEqual({
      title: 'Hottest day of the year',
      text: words,
      why: 'rain',
    });
    // Its record ends before the year shown.
    expect(container.querySelector('.rain-cursor')).toBeNull();
  });

  it('Given another map picked, Then the view changes to it, and the maps are in three groups', () => {
    const { context, container, change } = mounted();
    mountRain(context);
    const select = container.querySelector('select');
    expect(
      [...(select?.querySelectorAll('optgroup') ?? [])].map((group) => group.getAttribute('label')),
    ).toEqual(['Rain and snow in a year', 'Extreme days', 'Drought']);
    if (select === null) throw new Error('no picker');
    select.value = 'drought';
    select.dispatchEvent(new Event('change'));
    const [[update]] = change.mock.calls as [[(state: ViewState) => ViewState]];
    expect(update(on).rainMap).toBe('drought');
    select.replaceChildren();
    select.dispatchEvent(new Event('change'));
    expect(change).toHaveBeenCalledOnce();
  });

  it('Given a map that does not load, Then it says so, and Try again asks for it again', async () => {
    images.fail = true;
    const { context, container, notify, refresh } = mounted();
    const shown = mountRain(context);
    shown.show?.(on, JD);
    await settled(refresh);
    shown.show?.(on, JD);
    expect(notify).toHaveBeenCalledWith('Could not load the map: offline');
    expect(container.querySelector('.rain-said')?.textContent).toBe('Could not load the map.');
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    images.fail = false;
    failed.retry();
    await vi.waitFor(() => {
      expect(shown.load?.()).toBeNull();
    });
  });

  it('Given no canvas to read the map on, Then the map does not load', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const { context, notify, refresh } = mounted();
    mountRain(context).show?.(on, JD);
    await settled(refresh);
    expect(notify).toHaveBeenCalledWith('Could not load the map: no canvas to read the map on');
  });
});
