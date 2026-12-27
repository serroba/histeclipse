import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import indexJson from '../../e2e/fixtures/forest-loss/forest-loss.json' with { type: 'json' };
import ownJson from '../../public/data/forest-loss/index.json' with { type: 'json' };
import { loadImage } from '../util/loadImage';
import {
  CAUSES,
  causeAt,
  causeOf,
  forestMap,
  ForestLossSchema,
  loadForestLoss,
  lossAt,
  openForestMaps,
  shareOf,
} from './forestLoss';
import providers from './scientificProviders.json' with { type: 'json' };

vi.mock('../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 1440, height: 720 } as HTMLImageElement);
});

const root = `${providers.forestLoss.root}releases/`;
const own = `${root}${providers.forestLoss.release}/`;
/** The release as published, with the one picture kept for the tests, 2025's. */
const served = (url: string): Promise<Response> => {
  const name = url.startsWith(own) ? url.slice(own.length) : '2025.webp';
  const body = readFileSync(`e2e/fixtures/forest-loss/${name}`);
  return Promise.resolve(new Response(new Uint8Array(body)));
};

describe('the yearly maps of forest loss on Histeclipse Earth (#503)', () => {
  it('reads the pinned list, and a year’s picture only when it is asked for', async () => {
    const get = vi.fn(served);
    const maps = await openForestMaps(get);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      own + 'manifest.json',
      own + 'forest-loss.json',
    ]);
    expect(await maps.picture(2025)).toMatchObject({ width: 1440 });
    expect(get.mock.lastCall?.[0]).toBe(
      `${root}objects/${String(indexJson.years.at(-1)?.[2])}.webp`,
    );
  });

  it('refuses a year with no map, and a picture that is not the one listed', async () => {
    const maps = await openForestMaps(served);
    await expect(maps.picture(2000)).rejects.toThrow('no map of forest loss for 2000');
    await expect(maps.picture(2010)).rejects.toThrow();
  });

  it('has a map for each year counted, and the credit its makers ask for', () => {
    const { first, last } = ownJson;
    expect(indexJson.years.map(([year]) => year)).toEqual(
      Array.from({ length: last - first + 1 }, (_, i) => first + i),
    );
    expect(indexJson.sources).toEqual(providers.forestLoss.sources);
    for (const { credit } of [indexJson, ownJson])
      expect(credit).toContain('Hansen/UMD/Google/USGS/NASA');
  });
});

describe('the site’s own maps of forest loss (#503)', () => {
  it('come with how to read them', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(ownJson)));
    expect(await loadForestLoss('/', get)).toEqual(ownJson);
    expect(get).toHaveBeenCalledWith('/data/forest-loss/index.json');
    expect(forestMap('/', 'cause')).toBe('/data/forest-loss/cause.webp');
    expect(v.safeParse(ForestLossSchema, { ...ownJson, last: ownJson.first }).success).toBe(false);
  });

  it('pack a share as the square of the byte, and a cause as its number', () => {
    expect([0, 1, 127, 253].map(shareOf)).toEqual([null, 0, 0.25, 1]);
    expect([30, 150, 210].map(causeOf)).toEqual(['farming', 'wildfire', 'other']);
    expect([0, 240].map(causeOf)).toEqual([null, null]);
    expect(CAUSES).toHaveLength(7);
  });

  it('give the share and the cause of the square a place is in', () => {
    // Two squares by one: the west lost a quarter of its forest, the east had none.
    const lost = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([127, 127, 127, 255, 0, 0, 0, 255]),
    };
    const [west, east] = [-90, 90].map((longitude) => ({ latitude: 0, longitude }));
    expect(west && lossAt(lost, west)).toBe(0.25);
    expect(east && lossAt(lost, east)).toBeNull();
    const cause = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([150, 124, 0, 255, 0, 0, 0, 255]),
    };
    expect(west && causeAt(cause, west)).toEqual({ cause: 'wildfire', lead: 0.5 });
    expect(east && causeAt(cause, east)).toBeNull();
  });
});
