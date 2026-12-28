import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/haze/haze.json' with { type: 'json' };
import worldJson from '../../public/data/haze/index.json' with { type: 'json' };
import boundariesJson from '../../public/data/planetary-boundaries.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import { HazeWorldSchema, LIMITS, loadHazeWorld, openHaze, ownMap } from './haze';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 360, height: 180 } as HTMLImageElement);
});

const root = `${providers.haze.root}releases/`;
const own = `${root}${providers.haze.release}/`;
/** The release as published, with the one picture kept for the tests, 2025's. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2025.webp';
  return Promise.resolve(new Response(new Uint8Array(readFileSync(`e2e/fixtures/haze/${name}`))));
};
const world = v.parse(HazeWorldSchema, worldJson);

describe('the yearly maps of the haze on Histeclipse Earth (#507)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openHaze(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([own + 'manifest.json', own + 'haze.json']);
    expect(await maps.picture(2025)).toMatchObject({ width: 360 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map, and a picture that is not the one listed', async () => {
    const maps = await openHaze(served);
    await expect(maps.picture(2002)).rejects.toThrow('no map of the haze for 2002');
    await expect(maps.picture(2010)).rejects.toThrow();
  });

  it('has a map for each year of the curves, and both of Copernicus’s notices', () => {
    expect(indexJson.years.map(([year]) => year)).toEqual(
      world.southAsia.map((_, i) => world.first + i),
    );
    expect(indexJson.sources).toEqual(providers.haze.sources);
    for (const { credit } of [indexJson, worldJson]) {
      expect(credit).toContain('Contains modified Copernicus');
      expect(credit).toContain('neither the European Commission nor ECMWF is responsible');
    }
  });
});

describe('the two figures of the planetary boundary (#507)', () => {
  const lately = (curve: readonly number[]) =>
    curve.slice(-5).reduce((sum, each) => sum + each, 0) / 5;

  it('come out as the report has them, from the same data, over its last five years', () => {
    const variables = boundariesJson.boundaries.find(({ id }) => id === 'aerosols')?.variables;
    const reported = (id: string) =>
      variables?.find((each) => each.id === id)?.values.phc2026 ?? null;
    const [apart, asia] = [reported('aodDifference'), reported('aodSouthAsia')];
    expect([apart?.boundary, asia?.boundary]).toEqual([LIMITS.difference, LIMITS.southAsia]);
    expect(Math.abs(lately(world.difference) - (apart?.current?.high ?? 0))).toBeLessThan(0.01);
    expect(Math.abs(lately(world.southAsia) - (asia?.current?.high ?? 0))).toBeLessThan(0.01);
  });

  it('are the site’s own file, as two of the maps are, with a figure for each year', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadHazeWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/haze/index.json');
    expect(ownMap('/', 'change')).toBe('/data/haze/change.webp');
    expect([world.clearing, world.thickening].map(Math.round)).toEqual([22, 11]);
    expect(v.safeParse(HazeWorldSchema, { ...world, last: 2026 }).success).toBe(false);
  });
});
