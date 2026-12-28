import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../public/data/built-up-world.json' with { type: 'json' };
import indexJson from '../../e2e/fixtures/built-up/built-up.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import { openBuiltUp, shareAt } from './builtUp';
import { builtText, BuiltUpWorldSchema, loadBuiltUpWorld, yearCounted } from './builtUpWorld';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 3600, height: 1450 } as HTMLImageElement);
});

const root = `${providers.builtUp.root}releases/`;
const own = `${root}${providers.builtUp.release}/`;
/** The release as published, with the one picture kept for the tests. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2020.webp';
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/built-up/${name}`))),
  );
};
const world = v.parse(BuiltUpWorldSchema, worldJson);

describe('the maps of built-up land on Histeclipse Earth (#2349)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openBuiltUp(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'built-up.json',
    ]);
    expect(maps).toMatchObject({ north: 85, south: -60, years: world.years });
    expect(await maps.picture(2020)).toMatchObject({ width: 3600 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map, a picture that is not the one listed, and another grid', async () => {
    const maps = await openBuiltUp(served);
    await expect(maps.picture(1987)).rejects.toThrow('no map of built-up land for 1987');
    // The tests' one picture is 2020's.
    await expect(maps.picture(1985)).rejects.toThrow();
    vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 360 } as HTMLImageElement);
    await expect(maps.picture(2020)).rejects.toThrow('wrong grid');
  });

  it('comes from the sources the pin names', () => {
    expect(indexJson.sources).toEqual(providers.builtUp.sources);
  });
});

describe('what a picture says of a place (#2349)', () => {
  // Two by two cells, 85 north to 60 south: none, a quarter, all, and next to nothing.
  const packed = {
    width: 2,
    height: 2,
    data: new Uint8ClampedArray([0, 126, 252, 4].flatMap((byte) => [byte, 0, 0, 255])),
  };
  const at = (latitude: number, longitude: number) =>
    shareAt(packed, { north: 85, south: -60 }, { latitude, longitude });

  it('gives the share the byte stands for, and nothing off the map', () => {
    expect([at(50, -90), at(50, 90), at(-30, -90)]).toEqual([0, 0.25, 1]);
    expect(at(-30, 90)).toBeCloseTo(0.00025, 5);
    // The far side of 180 degrees east is the first column again.
    expect(at(50, 180)).toBe(0);
    expect([at(88, 0), at(-80, 0)]).toEqual([null, null]);
  });
});

describe('the world’s built-up land (#2349)', () => {
  it('has a figure by every fifth year, each more than the last', async () => {
    const get = vi.fn(() => Promise.resolve(new Response(JSON.stringify(worldJson))));
    expect(await loadBuiltUpWorld('/', get)).toEqual(world);
    expect(world.years).toEqual([1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020]);
    expect(world.built).toEqual([...world.built].sort((a, b) => a - b));
    expect(v.is(BuiltUpWorldSchema, { ...worldJson, built: [1, 2] })).toBe(false);
    expect(v.is(BuiltUpWorldSchema, { ...worldJson, years: [1985, 1991], built: [1, 2] })).toBe(
      false,
    );
  });

  it('comes within 4% of the makers’ own totals: 511.6 in 1985, 1,087.1 in 2020', () => {
    expect(Math.abs((world.built[0] ?? 0) / 511.6 - 1)).toBeLessThan(0.04);
    expect(Math.abs((world.built.at(-1) ?? 0) / 1087.1 - 1)).toBeLessThan(0.04);
  });

  it('says a count in words, and which count holds in a year', () => {
    expect(builtText({ ...world, built: [512, 600, 700, 800, 900, 950, 1000, 1087] }, 2020)).toBe(
      '1.09 million km², 2.1 times 1985’s',
    );
    expect(builtText({ ...world, built: [512, 600] }, 1985)).toBe('0.51 million km²');
    expect([1984, 1985, 1989, 1990, 2026].map((year) => yearCounted(world.years, year))).toEqual([
      null,
      1985,
      1985,
      1990,
      2020,
    ]);
  });
});
