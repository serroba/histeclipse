import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/ocean-acidity/ocean-acidity.json' with { type: 'json' };
import worldJson from '../../public/data/ocean-acidity/index.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import {
  acidityAt,
  AcidityWorldSchema,
  loadAcidityWorld,
  openAcidity,
  siteMap,
  valueOf,
} from './oceanAcidity';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 360, height: 180 } as HTMLImageElement);
});

const root = `${providers.oceanAcidity.root}releases/`;
const own = `${root}${providers.oceanAcidity.release}/`;
/** The release as published, with the one picture kept for the tests, 2024's. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2024.webp';
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/ocean-acidity/${name}`))),
  );
};
const world = v.parse(AcidityWorldSchema, worldJson);

describe('the maps of the sea’s acidity on Histeclipse Earth (#504)', () => {
  it('reads the pinned list, and a year’s picture once, only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openAcidity(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'ocean-acidity.json',
    ]);
    expect([maps.first, maps.last]).toEqual([1983, 2024]);
    expect(await maps.picture(2024)).toMatchObject({ width: 360 });
    // The picture holds all three maps: another of them asks for nothing.
    await maps.picture(2024);
    expect(get).toHaveBeenCalledTimes(3);
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map and a picture not listed, and asks again after a failure', async () => {
    const maps = await openAcidity(served);
    await expect(maps.picture(1982)).rejects.toThrow('no map of the sea’s acidity for 1982');
    await expect(maps.picture(1990)).rejects.toThrow();
    vi.mocked(loadImage).mockResolvedValueOnce({ width: 360, height: 90 } as HTMLImageElement);
    await expect(maps.picture(2024)).rejects.toThrow('wrong grid');
    expect(await maps.picture(2024)).toMatchObject({ height: 180 });
  });

  it('has the curve’s years and scales, and the site’s own map is its last', () => {
    const years = indexJson.years.map(([year]) => year);
    expect([years[0], years.at(-1)]).toEqual([world.first, world.last]);
    expect(indexJson.scales).toEqual(world.scales);
    expect(indexJson.sources).toEqual(providers.oceanAcidity.sources);
    expect(siteMap('/', world)).toBe('/data/ocean-acidity/2024.webp');
    expect(readFileSync(`public${siteMap('/', world)}`)).toEqual(
      readFileSync('e2e/fixtures/ocean-acidity/2024.webp'),
    );
  });
});

describe('what a picture says of a place (#504)', () => {
  // Two by two squares: land, then the least, the middle and the most of every scale.
  const packed = {
    width: 2,
    height: 2,
    data: new Uint8ClampedArray([0, 1, 128, 255].flatMap((byte) => [byte, byte, byte, 255])),
  };
  const at = (latitude: number, longitude: number) =>
    acidityAt(packed, world.scales, { latitude, longitude });

  it('gives each map’s value there, and nothing on land', () => {
    expect(at(45, -90)).toBeNull();
    expect(at(45, 90)).toEqual({ aragonite: 0, ph: 7.75, change: -50 });
    expect(at(-45, -90)?.ph).toBeCloseTo(8.05);
    expect(at(-90, 90)).toEqual({ aragonite: 5, ph: 8.35, change: 50 });
    // The far side of 180 degrees east is the first column again.
    expect(at(-45, 180)).toEqual(at(-45, -90));
    expect(valueOf(128, [0, 5])).toBe(2.5);
  });
});

describe('the world’s curve (#504)', () => {
  it('has a figure for each year, and rises as the Great Acceleration’s does', () => {
    expect(world.change).toHaveLength(42);
    expect([world.change.at(-1), world.ph.at(-1), world.aragonite.at(-1)]).toEqual([
      17.3, 8.036, 2.977,
    ]);
    expect(v.safeParse(AcidityWorldSchema, { ...world, last: 2025 }).success).toBe(false);
    const { curves } = JSON.parse(readFileSync('public/data/great-acceleration.json', 'utf8')) as {
      curves: { id: string; first: number; values: number[] }[];
    };
    const other = curves.find(({ id }) => id === 'acidification');
    const ions = other?.values.slice(world.first - other.first) ?? [];
    const start = ions.slice(0, 5).reduce((sum, each) => sum + each, 0) / 5;
    expect(((ions.at(-1) ?? 0) / start - 1) * 100).toBeCloseTo(world.change.at(-1) ?? 0, 0);
  });

  it('is the site’s own file', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadAcidityWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/ocean-acidity/index.json');
  });
});
