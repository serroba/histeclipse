// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { mountOceanOxygen } from './body';
import type { OceanOxygenNeeds } from './here';
import { oceanOxygenFeature } from '.';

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
const on: ViewState = { ...off, layers: withLayer(off.layers, 'oceanOxygen', true) };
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
  } as unknown as FeatureContext<OceanOxygenNeeds>;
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

describe('ocean oxygen', () => {
  it('Given it off, Then nothing loads and nothing is said', () => {
    const { context, container } = mounted();
    const shown = mountOceanOxygen(context);
    shown.show?.(off, JD);
    expect(images.urls).toEqual([]);
    expect(container.dataset['oceanOxygen']).toBe('off');
    expect(shown.said?.()).toBeNull();
    expect(shown.here?.(off)).toBeNull();
    expect(oceanOxygenFeature.watches(on)).toContain(on.layers);
  });

  it('Given it on, Then the map is painted once with its scale and words, and goes in deep time', async () => {
    const { context, container, painters, refresh, setEvenLight } = mounted();
    const shown = mountOceanOxygen(context);
    shown.show?.(on, JD);
    const panel = container.querySelector<HTMLElement>('.ocean-oxygen-panel');
    expect(panel?.textContent).toContain('Loading the map…');
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await settled(refresh);
    shown.show?.(on, JD);
    shown.show?.(on, JD);
    expect(images.urls).toEqual(['/data/ocean-oxygen/column-trend.png']);
    expect(container.dataset['oceanOxygen']).toBe('on');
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
    expect(shown.said?.()).toMatch(
      /^2004–2024: the top 2 km of the sea lost about 0\.5% of its oxygen each decade/,
    );
    expect(panel?.querySelector('.ocean-oxygen-ends')?.textContent).toBe(
      '192 g lessper m², each decade192 g more',
    );
    expect([...(panel?.querySelectorAll('dd') ?? [])].map((each) => each.textContent)).toEqual([
      '−0.3%',
      '−0.5%',
      '−0.5%, not clear',
    ]);
    expect(panel?.querySelector('.ocean-oxygen-place')?.textContent).toMatch(/^Tap the globe/);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'oceanOxygen');
    shown.show?.({ ...on, ma: 5 }, JD);
    expect(panel?.hidden).toBe(true);
    expect(painters.at(-1)).toBeNull();
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'oceanOxygen');
  });

  it('Given a place, Then its change, in the panel and About here', async () => {
    const { context, container, refresh } = mounted();
    const shown = mountOceanOxygen(context);
    const there: ViewState = { ...on, location: { latitude: 0, longitude: 0 } };
    shown.show?.(there, JD);
    await settled(refresh);
    shown.show?.(there, JD);
    const words = container.querySelector('.ocean-oxygen-place')?.textContent;
    expect(words).toMatch(
      /^At the place picked: at least 192 g more under each square metre each decade, a clear/,
    );
    expect(shown.here?.(there)).toEqual({ title: 'Ocean oxygen', text: words, why: 'oceanOxygen' });
  });

  it('Given a map that does not load, Then it says so, and Try again asks for it again', async () => {
    images.fail = true;
    const { context, container, notify, refresh } = mounted();
    const shown = mountOceanOxygen(context);
    shown.show?.(on, JD);
    await settled(refresh);
    shown.show?.(on, JD);
    expect(notify).toHaveBeenCalledWith('Could not load the map of the ocean’s oxygen: offline');
    expect(container.querySelector('.ocean-oxygen-said')?.textContent).toBe(
      'Could not load the map.',
    );
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    images.fail = false;
    failed.retry();
    await vi.waitFor(() => {
      expect(shown.load?.()).toBeNull();
    });
  });
});
