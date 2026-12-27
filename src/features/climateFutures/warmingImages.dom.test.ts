// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';

import json from '../../../public/data/warming-levels/index.json';
import { loadWarmingLevels } from '../../data/warmingLevels';
import { WARMING_LEVELS } from '../../data/warmingTypes';
import { loadWarmingMaps } from './warmingImages';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const index = () =>
  loadWarmingLevels('/data/warming-levels/index.json', () =>
    Promise.resolve(new Response(JSON.stringify(json))),
  );

/** Return different bytes for each of the eight files, as if read through a shared canvas. */
function images(width = json.columns) {
  const urls: string[] = [];
  class Image extends EventTarget {
    readonly naturalWidth = width;
    readonly naturalHeight = json.rows;
    byte = 0;
    set src(url: string) {
      this.byte = urls.push(url);
      this.dispatchEvent(new Event('load'));
    }
  }
  vi.stubGlobal('Image', Image);
  let byte = 0;
  const context = {
    clearRect: vi.fn(),
    drawImage(image: Image) {
      byte = image.byte;
    },
    getImageData: () => ({ data: new Uint8ClampedArray([byte, byte, byte, 255]) }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return urls;
}

it('loads only the chosen variable, pairing each map with its own mask in warming order', async () => {
  const urls = images();
  const data = await index();
  data.variables.precipitation.levels.reverse();
  const maps = await loadWarmingMaps('/site/', data, 'precipitation');
  expect(maps.map(({ level }) => level)).toEqual(WARMING_LEVELS);
  expect(urls).toHaveLength(8);
  for (const map of maps) {
    const stem = `/site/data/warming-levels/precipitation-${String(map.level)}`;
    expect(map.pixels[0]).toBe(urls.indexOf(`${stem}.png`) + 1);
    expect(map.mask[0]).toBe(urls.indexOf(`${stem}-robustness.webp`) + 1);
    expect(map).toMatchObject({ variable: 'precipitation', low: -50, high: 180 });
  }
});

it('rejects a mismatched grid instead of stretching the image or showing stale pixels', async () => {
  images(360);
  await expect(loadWarmingMaps('/', await index(), 'temperature')).rejects.toThrow('dimensions');
});

it('reports an unavailable canvas', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  await expect(loadWarmingMaps('/', await index(), 'temperature')).rejects.toThrow('2D canvas');
});
