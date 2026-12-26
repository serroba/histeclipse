import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import worldJson from '../../public/data/dams-world.json' with { type: 'json' };
import { isDatedDam, isUndatedDam, loadDams } from './dams';
import { damsIn, DamsWorldSchema, loadDamsWorld, shareOfLast } from './damsWorld';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/dams/';
const served = (url: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    url.endsWith('/manifest.json')
      ? readFileSync(folder + 'manifest.json')
      : gunzipSync(readFileSync(folder + 'dams.json.gz')),
  );
const world = v.parse(DamsWorldSchema, worldJson);

describe('the world’s dams on Histeclipse Earth (#2081)', () => {
  it('reads the pinned release, credits its sources, and holds every dam, most room first', async () => {
    const get = vi.fn((url: string) => Promise.resolve(new Response(served(url))));
    const dams = await loadDams(get);
    const root = `${providers.dams.root}releases/${providers.dams.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      root + 'manifest.json',
      root + 'dams.json',
    ]);
    expect(dams.sources).toEqual(providers.dams.sources);
    expect([dams.dated.length, dams.standingBy.length, dams.undated.length]).toEqual([
      15_226, 2_518, 23_393,
    ]);
    for (const rows of [dams.dated, dams.standingBy, dams.undated]) {
      const room = rows.map((row) => row.at(-1) ?? 0);
      expect(room).toEqual([...room].sort((a, b) => b - a));
    }
    // The names point at dams on the list, and so do the years they went.
    for (const at of [...dams.named.map(({ dam }) => dam), ...dams.gone.map(([dam]) => dam)])
      expect(dams.dated[at]).toBeDefined();
  });

  it('adds up to the site’s own figures, in every year', async () => {
    const dams = await loadDams((url) => Promise.resolve(new Response(served(url))));
    const gone = new Map(dams.gone);
    for (const year of [1750, 1900, 1950, 1984, 1985, 2000, 2022, 2023]) {
      const rows = [
        ...dams.dated.filter((row, at) => row[2] <= year && year < (gone.get(at) ?? Infinity)),
        ...dams.standingBy.filter((row) => row[2] <= year),
      ];
      const room = rows.reduce((sum, row) => sum + (row[3] ?? 0), 0) / 1000;
      expect(damsIn(world, year)?.dams).toBe(rows.length);
      expect(Math.abs((damsIn(world, year)?.room ?? 0) - room)).toBeLessThan(1);
    }
    expect(world.undated.dams).toBe(dams.undated.length);
  });

  it('refuses a file that is not the one reviewed', async () => {
    const get = (url: string) => {
      const body = served(url);
      if (url.endsWith('/dams.json')) body[body.length - 3] = 0x20;
      return Promise.resolve(new Response(body));
    };
    await expect(loadDams(get)).rejects.toThrow('Checksum mismatch');
  });

  it('tells a dam from anything else', () => {
    expect(isDatedDam([0.44, 33.18, 1954, 204_800])).toBe(true);
    expect(isDatedDam([0.44, 33.18, 1954, null])).toBe(true);
    expect(isUndatedDam([0.44, 33.18, 1.5])).toBe(true);
    const wrong: unknown[] = [
      null,
      [0.44, 33.18, 1954],
      [91, 33.18, 1954, 1],
      [0.44, 181, 1954, 1],
      [0.44, 33.18, 0, 1],
      [0.44, 33.18, 1954, 0],
      [0.44, 33.18, 1954, 'much'],
    ];
    expect(wrong.map(isDatedDam)).toEqual(wrong.map(() => false));
    expect([null, [0.44, 33.18], [0.44, 33.18, -1]].map(isUndatedDam)).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe('the room for water behind them all (#2081)', () => {
  it('has a figure for each year from 1750 to 2023, and none outside them', () => {
    expect([world.first, world.last]).toEqual([1750, 2023]);
    expect(damsIn(world, 1960)).toEqual({ room: 1821, dams: 3647 });
    expect(damsIn(world, 1749)).toBeNull();
    expect(damsIn(world, 2024)).toBeNull();
    // The Kakhovka dam went in 2023, and little was built.
    expect(damsIn(world, 2023)?.room).toBeLessThan(damsIn(world, 2022)?.room ?? 0);
    expect(v.safeParse(DamsWorldSchema, { ...world, last: 2024 }).success).toBe(false);
  });

  it('says a year’s share of the last year’s room, never as nothing', () => {
    expect([1800, 1960, 2022].map((year) => shareOfLast(world, year))).toEqual([
      'under 1%',
      '26%',
      '100%',
    ]);
    expect([1700, 2023, 2024].map((year) => shareOfLast(world, year))).toEqual([null, null, null]);
  });

  it('is the site’s own file', async () => {
    const get = vi.fn(() => Promise.resolve(Response.json(worldJson)));
    expect(await loadDamsWorld('/', get)).toEqual(world);
    expect(get).toHaveBeenCalledWith('/data/dams-world.json');
  });
});
