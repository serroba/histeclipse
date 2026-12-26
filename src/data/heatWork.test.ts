import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/heat-work/heat-work.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import { hoursAt, loadHeatWork } from './heatWork';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 280 } as HTMLImageElement);
});

/** The release as published. */
const served = (url: string): Promise<Response> => {
  const level = indexJson.levels.find(({ picture }) => url.endsWith(`${String(picture[2])}.webp`));
  const name = level ? `${String(level.warmer)}.webp` : url.slice(url.lastIndexOf('/') + 1);
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/heat-work/${name}`))),
  );
};

describe('the maps of heat and work on Histeclipse Earth (#2060)', () => {
  it('reads the pinned list and its four pictures, with the world’s totals', async () => {
    const get = vi.fn(served);
    const maps = await loadHeatWork(get);
    const root = `${providers.heatWork.root}releases/`;
    expect(get.mock.calls.slice(0, 2).map(([url]) => url)).toEqual([
      `${root}${providers.heatWork.release}/manifest.json`,
      `${root}${providers.heatWork.release}/heat-work.json`,
    ]);
    expect(get).toHaveBeenCalledTimes(6);
    expect(maps.levels.map(({ warmer, lost, wonBack }) => [warmer, lost, wonBack])).toEqual([
      [0, 228, 30],
      [1, 362, 28],
      [2, 547, 26],
      [3, 789, 24],
    ]);
    expect(maps).toMatchObject({ north: 84, south: -56, most: 1500, mostWon: 360 });
    expect(indexJson.sources).toEqual(providers.heatWork.sources);
  });

  it('refuses a picture on another grid', async () => {
    vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 360 } as HTMLImageElement);
    await expect(loadHeatWork(served)).rejects.toThrow('wrong grid');
  });

  it('says a place’s hours, and nothing at sea or off the map', () => {
    // Two by two cells between 84 north and 56 south.
    const packed = {
      width: 2,
      height: 2,
      data: new Uint8ClampedArray([255, 255, 0, 255, 0, 0, 0, 255, 128, 1, 0, 255, 1, 1, 0, 255]),
    };
    const maps = { north: 84, south: -56, most: 1500, mostWon: 360 };
    const at = (latitude: number, longitude: number) =>
      hoursAt(packed, maps, { latitude, longitude });
    expect(at(50, -90)).toEqual({ lost: 1500, won: 360 });
    expect(at(50, 90)).toBeNull();
    expect(at(0, -90)).toEqual({ lost: 375, won: 0 });
    expect(at(0, 90)).toEqual({ lost: 0, won: 0 });
    expect(at(0, 180)).toEqual({ lost: 375, won: 0 });
    expect(at(89, 0)).toBeNull();
    expect(at(-80, 0)).toBeNull();
  });
});
