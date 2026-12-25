// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { mountSeaTrend } from './body';
import type { SeaTrendNeeds } from './here';
import { seaTrendFeature } from '.';

const images = vi.hoisted(() => ({ fail: false, urls: [] as string[] }));
vi.mock('../../util/loadImage', () => ({
  loadImage: (url: string) => {
    images.urls.push(url);
    return images.fail
      ? Promise.reject(new Error('offline'))
      : Promise.resolve({ width: 3, height: 3 });
  },
}));

const off = defaultViewState(new Date('2024-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'seaTrend', true) };
const JD = 2460000;
const drawImage = vi.fn();

function mounted() {
  const container = document.createElement('div');
  const painters: unknown[] = [];
  const host = {
    container,
    historyPaint: () => ({ show: (painter: unknown) => painters.push(painter) }),
  } as unknown as LayerHost;
  const [refresh, notify, setEvenLight] = [vi.fn(), vi.fn(), vi.fn()];
  const context = {
    base: '/',
    fetchJson: (url: string) => Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
    globe: { addLayer: <T>(factory: LayerFactory<T>) => factory(host) },
    evenLight: { setEvenLight },
    refresh,
    notify,
  } as unknown as FeatureContext<SeaTrendNeeds>;
  return { context, container, painters, refresh, notify, setEvenLight };
}

const settled = (refresh: ReturnType<typeof vi.fn>): Promise<void> =>
  vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledOnce();
  });

beforeEach(() => {
  images.fail = false;
  images.urls.length = 0;
  drawImage.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return {
      canvas: this,
      drawImage,
      putImageData: vi.fn(),
      createImageData: () => ({ data: new Uint8ClampedArray(36) }),
      getImageData: () => ({ data: new Uint8ClampedArray(36).fill(255) }),
    } as unknown as CanvasRenderingContext2D;
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('sea level rise', () => {
  it('Given it off, Then nothing loads and nothing is said', () => {
    const { context, container } = mounted();
    const shown = mountSeaTrend(context);
    shown.show?.(off, JD);
    expect(images.urls).toEqual([]);
    expect(container.dataset['seaTrend']).toBe('off');
    expect(shown.said?.()).toBeNull();
    expect(shown.here?.(off)).toBeNull();
    expect(seaTrendFeature.watches(on)).toContain(on.layers);
  });

  it('Given it on, Then the map is painted once with its scale and words, and goes in deep time', async () => {
    const { context, container, painters, refresh, setEvenLight } = mounted();
    const shown = mountSeaTrend(context);
    shown.show?.(on, JD);
    const panel = container.querySelector<HTMLElement>('.sea-trend-panel');
    expect(panel?.textContent).toContain('Loading the map…');
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await settled(refresh);
    shown.show?.(on, JD);
    shown.show?.(on, JD);
    expect(images.urls).toEqual(['/data/sealevel-modern/trend.png']);
    expect(container.dataset['seaTrend']).toBe('on');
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
    expect(shown.said?.()).toMatch(/^1993–2025: up 3\.2 mm a year on average/);
    expect(panel?.querySelector('.sea-trend-ends')?.textContent).toContain('average 3.2');
    expect(panel?.querySelector('.sea-trend-place')?.textContent).toMatch(/^Tap the globe/);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'seaTrend');
    shown.show?.({ ...on, ma: 5 }, JD);
    expect(panel?.hidden).toBe(true);
    expect(painters.at(-1)).toBeNull();
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'seaTrend');
  });

  it('Given a place, Then its rise, in the panel and About here', async () => {
    const { context, container, refresh } = mounted();
    const shown = mountSeaTrend(context);
    const there: ViewState = { ...on, location: { latitude: 0, longitude: 0 } };
    shown.show?.(there, JD);
    await settled(refresh);
    shown.show?.(there, JD);
    const words = container.querySelector('.sea-trend-place')?.textContent;
    expect(words).toMatch(/^At the place picked: up 24\.0 mm a year/);
    expect(shown.here?.(there)).toEqual({ title: 'Sea level rise', text: words, why: 'seaTrend' });
  });

  it('Given a map that does not load, Then it says so, and Try again asks for it again', async () => {
    images.fail = true;
    const { context, container, notify, refresh } = mounted();
    const shown = mountSeaTrend(context);
    shown.show?.(on, JD);
    await settled(refresh);
    shown.show?.(on, JD);
    expect(notify).toHaveBeenCalledWith('Could not load the map of sea level rise: offline');
    expect(container.querySelector('.sea-trend-said')?.textContent).toBe('Could not load the map.');
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    images.fail = false;
    failed.retry();
    await vi.waitFor(() => {
      expect(shown.load?.()).toBeNull();
    });
  });
});
