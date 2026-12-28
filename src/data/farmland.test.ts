import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/farmland/farmland.json' with { type: 'json' };
import ownJson from '../../public/data/farmland/index.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import {
  FarmlandSchema,
  lastFarmland,
  LAST_MAPPED,
  levelOf,
  loadFarmland,
  openFarmlandMaps,
  usedAt,
} from './farmland';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 1440, height: 720 } as HTMLImageElement);
});

const root = `${providers.farmland.root}releases/`;
const own = `${root}${providers.farmland.release}/`;
/** The release as published, with the one picture kept for the tests, 1700's. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '1700.webp';
  const body = readFileSync(`e2e/fixtures/farmland/${name}`);
  return Promise.resolve(new Response(new Uint8Array(body)));
};

describe('the maps of farmland on Histeclipse Earth (#503)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openFarmlandMaps(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'farmland.json',
    ]);
    expect(await maps.picture(1700)).toMatchObject({ width: 1440 });
    const listed = indexJson.years.find(([year]) => year === 1700);
    expect(get.mock.lastCall?.[0]).toBe(`${root}objects/${String(listed?.[2])}.webp`);
  });

  it('refuses a year with no map, and a picture that is not the one listed', async () => {
    const maps = await openFarmlandMaps(served);
    await expect(maps.picture(1705)).rejects.toThrow('no map of farmland for 1705');
    await expect(maps.picture(-4999)).rejects.toThrow();
  });

  it('has the maps the site’s own file says it has, and the credit its makers ask for', () => {
    expect(indexJson.years.map(([year]) => year)).toEqual(ownJson.mapped);
    expect(indexJson.sources).toEqual(providers.farmland.sources);
    for (const { credit } of [indexJson, ownJson])
      expect(credit).toContain('10.5194/essd-9-927-2017');
  });
});

describe('the site’s own file of farmland (#503)', () => {
  it('comes with the totals of each year, and a map of the last', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(ownJson)));
    expect(await loadFarmland('/', get)).toEqual(ownJson);
    expect(get).toHaveBeenCalledWith('/data/farmland/index.json');
    expect(ownJson.years.at(-1)).toBe(LAST_MAPPED);
    expect(lastFarmland('/')).toBe('/data/farmland/2023.webp');
  });

  it('is refused with a total missing, years out of order or a map of a year unknown', () => {
    const fits = (change: object) => v.safeParse(FarmlandSchema, { ...ownJson, ...change }).success;
    expect(fits({})).toBe(true);
    expect(fits({ grazing: ownJson.grazing.slice(1) })).toBe(false);
    expect(fits({ years: ownJson.years.toReversed() })).toBe(false);
    expect(fits({ mapped: [1700, 1705] })).toBe(false);
    expect(fits({ mapped: [1700, 2023] })).toBe(false);
  });

  it('packs a share as the square of the byte, and says both where a place is', () => {
    expect([0, 1, 129, 253, 255].map(levelOf)).toEqual([null, 0, 32, 63, 63]);
    // Two squares by one: the west is all grazed and a little cropped, the east is sea.
    const picture = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([85, 253, 0, 255, 0, 0, 0, 255]),
    };
    const west = usedAt(picture, { latitude: 0, longitude: -90 });
    expect(west?.cropland).toBeCloseTo(1 / 9);
    expect(west?.grazing).toBe(1);
    expect(usedAt(picture, { latitude: 0, longitude: 90 })).toBeNull();
  });
});
