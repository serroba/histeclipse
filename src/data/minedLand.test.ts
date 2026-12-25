import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

import { loadMinedLand } from './minedLand';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/mines/';
const served = (url: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    url.endsWith('/manifest.json')
      ? readFileSync(folder + 'manifest.json')
      : gunzipSync(readFileSync(folder + 'mined-land.json.gz')),
  );
const sum = (counts: readonly number[]): number => counts.reduce((all, each) => all + each, 0);

describe('the land cleared for mines on Histeclipse Earth (#2078)', () => {
  it('reads the pinned release, credits its sources, and its cells hold the world’s land', async () => {
    const get = vi.fn((url: string) => Promise.resolve(new Response(served(url))));
    const land = await loadMinedLand(get);
    const root = `${providers.mines.root}releases/${providers.mines.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      root + 'manifest.json',
      root + 'mined-land.json',
    ]);
    expect(land.sources).toEqual(providers.mines.sources);
    expect(land.licence).toBe('CC BY-SA 4.0');
    // The paper's own figures: 82,552 km² of outlines, 40,596 cleared, 29,285 green again.
    expect([land.outlines, sum(land.cleared), sum(land.regrown)].map((ha) => ha / 100)).toEqual([
      82552.35, 40596.16, 29284.68,
    ]);
    // Each cell is rounded on its own, so together they are a little apart.
    const dated = sum(land.cells.map(([, , , , ...counts]) => sum(counts)));
    expect(Math.abs(dated / sum(land.cleared) - 1)).toBeLessThan(0.001);
    expect(land.countries.map(({ name }) => name).slice(0, 3)).toEqual([
      'China',
      'USA',
      'Australia',
    ]);
  });

  it('refuses a file that is not the one reviewed', async () => {
    const get = (url: string) => {
      const body = served(url);
      if (url.endsWith('/mined-land.json')) body[body.length - 3] = 0x20;
      return Promise.resolve(new Response(body));
    };
    await expect(loadMinedLand(get)).rejects.toThrow('Checksum mismatch');
  });
});
