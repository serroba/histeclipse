import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../public/data/fertiliser-world.json' with { type: 'json' };
import indexJson from '../../e2e/fixtures/fertiliser/fertiliser.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import { byteOf, openFertiliser, rateAt } from './fertiliser';
import { FertiliserWorldSchema, loadFertiliserWorld, usedText } from './fertiliserWorld';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 280 } as HTMLImageElement);
});

const root = `${providers.fertiliser.root}releases/`;
const own = `${root}${providers.fertiliser.release}/`;
/** The release as published, with the two pictures kept for the tests. */
const served = (url: string): Promise<Response> => {
  const phosphorus = indexJson.nutrients.phosphorus.years.some(([, , sha]) =>
    url.endsWith(`${String(sha)}.webp`),
  );
  const picture = `${phosphorus ? 'phosphorus' : 'nitrogen'}-2013.webp`;
  const name = url.startsWith(own) ? url.slice(own.length) : picture;
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/fertiliser/${name}`))),
  );
};
const world = v.parse(FertiliserWorldSchema, worldJson);

describe('the maps of fertiliser on Histeclipse Earth (#2081)', () => {
  it('reads the pinned list, and a nutrient’s picture of a year only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openFertiliser(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'fertiliser.json',
    ]);
    expect(maps).toMatchObject({ first: 1961, last: 2013, north: 84, south: -56 });
    expect([maps.most('nitrogen'), maps.most('phosphorus')]).toEqual([750, 180]);
    expect(await maps.picture('nitrogen', 2013)).toMatchObject({ width: 720 });
    expect(await maps.picture('phosphorus', 2013)).toMatchObject({ width: 720 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.nutrients.phosphorus.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map, a picture that is not the one listed, and another grid', async () => {
    const maps = await openFertiliser(served);
    await expect(maps.picture('nitrogen', 1960)).rejects.toThrow('no map of nitrogen for 1960');
    // The test's one picture of nitrogen is 2013's.
    await expect(maps.picture('nitrogen', 1990)).rejects.toThrow();
    vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 360 } as HTMLImageElement);
    await expect(maps.picture('nitrogen', 2013)).rejects.toThrow('wrong grid');
  });

  it('has the same years for both nutrients, from sources the pin names', () => {
    const years = Object.values(indexJson.nutrients).map((each) => each.years.map(([y]) => y));
    expect(years[0]).toEqual(years[1]);
    expect(indexJson.sources).toEqual(providers.fertiliser.sources);
  });
});

describe('what a picture says of a place (#2081)', () => {
  // Two by two cells, the north at 84 and the south at 56 below: 0, 1, 128 and 255.
  const packed = {
    width: 2,
    height: 2,
    data: new Uint8ClampedArray([0, 1, 128, 255].flatMap((byte) => [byte, 0, 0, 255])),
  };
  const at = (latitude: number, longitude: number) =>
    rateAt(packed, { north: 84, south: -56 }, 750, { latitude, longitude });

  it('gives the rate the byte stands for, and nothing at sea or off the map', () => {
    expect(at(50, -90)).toBeNull();
    expect(at(50, 90)).toBe(0);
    expect(at(-30, -90)).toBeCloseTo(187.5, 0);
    expect(at(-30, 90)).toBe(750);
    // The far side of 180 degrees east is the first column again.
    expect(at(-30, 180)).toBeCloseTo(187.5, 0);
    expect([at(88, 0), at(-80, 0)]).toEqual([null, null]);
  });

  it('is what the byte was made from', () => {
    expect([byteOf(0, 750), byteOf(187.5, 750), byteOf(750, 750)]).toEqual([1, 128, 255]);
  });
});

describe('the world’s fertiliser (#2081)', () => {
  it('has a figure for each year, ten times as much nitrogen at the end', () => {
    expect([world.first, world.last, world.nitrogen.length]).toEqual([1961, 2024, 64]);
    expect(usedText(world, 'nitrogen', 1961)).toBe('11.5 million tonnes');
    expect(usedText(world, 'nitrogen', 2024)).toBe('115.2 million tonnes, 10 times 1961’s');
    expect(usedText(world, 'phosphorus', 2013)).toBe('19.3 million tonnes, 4 times 1961’s');
    expect(usedText(world, 'nitrogen', 2030)).toBe(usedText(world, 'nitrogen', 2024));
    expect(v.safeParse(FertiliserWorldSchema, { ...world, last: 2025 }).success).toBe(false);
  });

  it('is the site’s own file', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadFertiliserWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/fertiliser-world.json');
  });
});
