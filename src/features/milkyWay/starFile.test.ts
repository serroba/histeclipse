import { describe, expect, it, vi } from 'vitest';

import type { NearbyStars } from '../../data/nearbyStars';
import type { StarNames } from '../../data/starNames';
import { chartStars, starFile, type StarFile } from './starFile';

const header = {
  sources: ['hipparcos'],
  credit: 'ESA',
  licence: 'CC BY-NC 3.0 IGO',
  accessed: '2026-12-01',
  changes: 'none',
};

/** The Sun's neighbour, an orange giant, and a star whose colour was not measured. */
const STARS: NearbyStars = {
  schemaVersion: 1,
  ...header,
  units: {},
  epoch: 2000,
  minParallaxOverError: 5,
  columns: ['ra', 'dec', 'parallax', 'vmag', 'bv'],
  stars: [
    [219.9, -60.8, 742, -0.01, 0.71],
    [213.9, 19.2, 88.8, -0.05, 1.24],
    [10, 10, 50, 6, null],
  ],
};

const NAMES: StarNames = {
  schemaVersion: 1,
  ...header,
  of: 3,
  columns: ['index', 'hip', 'name', 'bayer'],
  stars: [
    [0, 71683, 'Rigil Kentaurus', 'α Cen A'],
    [1, 69673, 'Arcturus', 'α Boo'],
  ],
};

/** A site that serves `stars` and `names`: null for a file that cannot be had. */
function site(stars: NearbyStars | null, names: StarNames | null) {
  const fetchJson = vi.fn((url: string) => {
    const file = url.endsWith('nearby-stars.json') ? stars : names;
    return file === null
      ? Promise.reject(new Error('gone'))
      : Promise.resolve(new Response(JSON.stringify(file)));
  });
  return { fetchJson, file: starFile({ base: '/', fetchJson }) };
}

describe('the measured stars’ file', () => {
  it('is asked for once, whoever asks, and has each star’s kind and colour index', async () => {
    const { fetchJson, file } = site(STARS, NAMES);
    const [first, again, charted] = await Promise.all([file.stars(), file.stars(), file.charted()]);
    expect(again).toBe(first);
    expect(fetchJson.mock.calls.map(([url]) => url)).toEqual([
      '/data/nearby-stars.json',
      '/data/star-names.json',
    ]);
    expect(first?.count).toBe(3);
    expect([...(first?.groups ?? [])]).toEqual([1, 2, 0]);
    expect(first?.light).toHaveLength(3);
    expect(charted?.bv[0]).toBeCloseTo(0.71, 5);
    expect(charted?.bv[2]).toBeNaN();
    expect(await file.charted()).toBe(charted);
  });

  it('counts each kind and names its best known, by the name it goes by in space', async () => {
    const charted = await site(STARS, NAMES).file.charted();
    expect(charted?.found.map(({ count }) => count)).toEqual([1, 1, 0, 0]);
    expect(charted?.found[0]?.names).toEqual(['Alpha Centauri']);
    expect(charted?.found[1]?.names).toEqual(['Arcturus']);
    expect(charted?.found[1]?.farthest).toBeCloseTo(36.7, 1);
  });

  it('gives the names once, and none with a kind where their file cannot be had', async () => {
    const { fetchJson, file } = site(STARS, null);
    const charted = await file.charted();
    expect(charted?.found.map(({ names }) => names)).toEqual([[], [], [], []]);
    await expect(file.names(3)).rejects.toThrow('gone');
    expect(fetchJson).toHaveBeenCalledTimes(2);
    const named = site(STARS, NAMES).file;
    expect(await named.names(3)).toHaveLength(2);
    expect(await named.names(3)).toBe(await named.names(3));
  });

  it('is null, for the stars and for their chart, where it cannot be had', async () => {
    const { file } = site(null, NAMES);
    expect(await file.stars()).toBeNull();
    expect(await file.charted()).toBeNull();
  });
});

describe('the chart’s stars', () => {
  const fileOf = (charted: StarFile['charted']): StarFile => ({
    stars: () => Promise.resolve(null),
    names: () => Promise.resolve([]),
    charted,
  });

  it('are asked for once when first wanted, and fill the chart again when they come', async () => {
    const all = await site(STARS, NAMES).file.charted();
    const charted = vi.fn(() => Promise.resolve(all));
    const refill = vi.fn();
    const shown = chartStars(fileOf(charted), refill);
    expect(shown().stars).toBeNull();
    expect(charted).not.toHaveBeenCalled();
    shown().want();
    shown().want();
    expect(charted).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(all).not.toBeNull();
    expect(shown().stars).toBe(all);
    expect(refill).toHaveBeenCalledTimes(1);
  });

  it('are `failed` where the file cannot be had', async () => {
    const refill = vi.fn();
    const shown = chartStars(
      fileOf(() => Promise.resolve(null)),
      refill,
    );
    shown().want();
    await Promise.resolve();
    expect(shown().stars).toBe('failed');
    expect(refill).toHaveBeenCalledTimes(1);
  });
});
