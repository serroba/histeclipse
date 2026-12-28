import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/land-water/land-water.json' with { type: 'json' };
import worldJson from '../../public/data/land-water/index.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import {
  about,
  LandWaterWorldSchema,
  loadLandWaterWorld,
  openLandWater,
  trendMap,
  waterAt,
} from './landWater';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 360, height: 180 } as HTMLImageElement);
});

const root = `${providers.landWater.root}releases/`;
const own = `${root}${providers.landWater.release}/`;
/** The release as published, with the one picture kept for the tests, 2025's. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2025.webp';
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/land-water/${name}`))),
  );
};
const world = v.parse(LandWaterWorldSchema, worldJson);

describe('the yearly maps of the land’s water on Histeclipse Earth (#506)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openLandWater(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'land-water.json',
    ]);
    expect(await maps.picture(2025)).toMatchObject({ width: 360 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map, and a picture that is not the one listed', async () => {
    const maps = await openLandWater(served);
    await expect(maps.picture(2017)).rejects.toThrow('no map of the land’s water for 2017');
    await expect(maps.picture(2010)).rejects.toThrow();
  });

  it('has a map for each year with a total, and none for the two between the missions', () => {
    const totalled = world.total.flatMap((total, i) => (total === null ? [] : [world.first + i]));
    expect(indexJson.years.map(([year]) => year)).toEqual(totalled);
    expect(totalled).not.toContain(2017);
    expect(totalled).not.toContain(2018);
    expect(indexJson.sources).toEqual(providers.landWater.sources);
  });
});

describe('what a picture says of a place (#506)', () => {
  it('gives the water there and whether it is clear, and nothing at sea', () => {
    const of = (red: number, green: number) =>
      waterAt(
        { width: 1, height: 1, data: new Uint8ClampedArray([red, green, 0, 255]) },
        [-15, 5],
        { latitude: 0, longitude: 0 },
      );
    expect(of(0, 0)).toBeNull();
    expect(of(255, 255)).toEqual({ centimetres: 5, clear: true });
  });
});

describe('the land’s total (#506)', () => {
  it('falls as the texts say: about 250 cubic kilometres a year, on 31% of the land', () => {
    const known = world.total.flatMap((total, i) => (total === null ? [] : [[i, total] as const]));
    const mean = (values: number[]) => values.reduce((sum, each) => sum + each, 0) / values.length;
    const [x, y] = [mean(known.map(([i]) => i)), mean(known.map(([, total]) => total))];
    const slope =
      known.reduce((sum, [i, total]) => sum + (i - x) * (total - y), 0) /
      known.reduce((sum, [i]) => sum + (i - x) ** 2, 0);
    expect(slope).toBeGreaterThan(-260);
    expect(slope).toBeLessThan(-245);
    expect([world.drying, world.wetting].map(Math.round)).toEqual([31, 19]);
    expect([-3716, 92, 40].map(about)).toEqual(['about 3,700', 'about 100', 'about 0']);
  });

  it('is the site’s own file, as the change’s map is, with a place for each year', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadLandWaterWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/land-water/index.json');
    expect(trendMap('/')).toBe('/data/land-water/trend.webp');
    expect(v.safeParse(LandWaterWorldSchema, { ...world, last: 2026 }).success).toBe(false);
    expect(v.safeParse(LandWaterWorldSchema, { ...world, scale: [5, -15] }).success).toBe(false);
  });
});
