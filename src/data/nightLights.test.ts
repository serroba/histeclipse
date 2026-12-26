import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../public/data/night-lights-world.json' with { type: 'json' };
import indexJson from '../../e2e/fixtures/night-lights/night-lights.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import { openNightLights } from './nightLights';
import { loadNightLightsWorld, NightLightsWorldSchema } from './nightLightsWorld';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 3600, height: 1400 } as HTMLImageElement);
});

const root = `${providers.nightLights.root}releases/`;
const own = `${root}${providers.nightLights.release}/`;
/** The release as published, with the one picture kept for the tests. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2024.webp';
  return Promise.resolve(
    new Response(new Uint8Array(readFileSync(`e2e/fixtures/night-lights/${name}`))),
  );
};
const world = v.parse(NightLightsWorldSchema, worldJson);

describe('the lights at night on Histeclipse Earth (#2081)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const lights = await openNightLights(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'night-lights.json',
    ]);
    expect(lights).toMatchObject({ first: 1992, last: 2024, north: 75, south: -65 });
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    expect(await lights.picture(2024)).toMatchObject({ width: 3600 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
    expect(revoke).toHaveBeenCalledOnce();
    revoke.mockRestore();
  });

  it('refuses a year with no map, a picture that is not the one listed, and another grid', async () => {
    const lights = await openNightLights(served);
    await expect(lights.picture(1991)).rejects.toThrow('no night lights for 1991');
    // The test's one picture is 2024's.
    await expect(lights.picture(2000)).rejects.toThrow();
    vi.mocked(loadImage).mockResolvedValue({ width: 3600, height: 1800 } as HTMLImageElement);
    await expect(lights.picture(2024)).rejects.toThrow('wrong grid');
  });

  it('agrees with the site’s own figures on the years, and on how far north each was seen', () => {
    expect(indexJson.years.map(([year]) => year)).toEqual(
      world.bright.map((_, at) => world.first + at),
    );
    expect(indexJson.years.map((row) => row[3])).toEqual(world.north);
    expect(indexJson.sources).toEqual(providers.nightLights.sources);
  });
});

describe('the world’s brightly lit land (#2081)', () => {
  it('has a figure for each year, three times as much at the end', () => {
    expect([world.first, world.last, world.bright.length]).toEqual([1992, 2024, 33]);
    expect((world.bright.at(-1) ?? 0) / (world.bright[0] ?? 1)).toBeCloseTo(3.1, 1);
    expect(v.safeParse(NightLightsWorldSchema, { ...world, last: 2025 }).success).toBe(false);
  });

  it('is the site’s own file', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadNightLightsWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/night-lights-world.json');
  });
});
