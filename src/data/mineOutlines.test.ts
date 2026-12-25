import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

import { openMineOutlines } from './mineOutlines';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/mine-outlines/';
const manifest = readFileSync(folder + 'manifest.json');
const chile = gunzipSync(readFileSync(folder + 's40w080.json.gz'));
const served = (url: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(url.endsWith('/manifest.json') ? manifest : chile);

describe('the largest mines’ outlines on Histeclipse Earth (#2078)', () => {
  it('reads the pinned release a square at a time, each crediting its sources', async () => {
    const get = vi.fn((url: string) => Promise.resolve(new Response(served(url))));
    const outlines = await openMineOutlines(get);
    const root = `${providers.mineOutlines.root}releases/${providers.mineOutlines.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([root + 'manifest.json']);
    expect(outlines.has('s40w080')).toBe(true);
    expect(outlines.has('s60w180')).toBe(false);
    const square = await outlines.read('s40w080');
    expect(get.mock.calls.at(-1)?.[0]).toBe(root + 's40w080.json');
    expect(square.sources).toEqual(providers.mineOutlines.sources);
    expect(square.licence).toBe('CC BY-SA 4.0');
    expect(square.square).toBe('s40w080');
  });

  it.each([
    ['a mine with a step too few', (row: unknown[]) => (row[2] as number[]).pop()],
    ['a mine with a regrown step below nought', (row: unknown[]) => ((row[3] as number[])[0] = -1)],
    ['a ring that is not closed pairs', (row: unknown[]) => (row[4] as number[][])[0]?.pop()],
    ['a mine with no edge', (row: unknown[]) => (row[4] = [])],
    ['land below nought', (row: unknown[]) => (row[1] = -1)],
    ['a row too short', (row: unknown[]) => row.pop()],
    ['no row at all', (_: unknown[], mines: unknown[]) => (mines[0] = 'a mine')],
  ])('refuses %s, even in a release that says it is right', async (_, spoil) => {
    const file = JSON.parse(chile.toString()) as { mines: unknown[][] };
    spoil(file.mines[0] ?? [], file.mines);
    const body = new TextEncoder().encode(JSON.stringify(file));
    const sha256 = Buffer.from(await crypto.subtle.digest('SHA-256', body)).toString('hex');
    const index = JSON.stringify({
      schemaVersion: 1,
      source: 'mine-outlines',
      release: providers.mineOutlines.release,
      datasets: [{ id: 's40w080', file: 's40w080.json', bytes: body.length, sha256 }],
    });
    const pin = Buffer.from(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(index)),
    ).toString('hex');
    const reviewed = providers.mineOutlines.manifestSha256;
    providers.mineOutlines.manifestSha256 = pin;
    try {
      const outlines = await openMineOutlines((url) =>
        Promise.resolve(new Response(url.endsWith('/manifest.json') ? index : body)),
      );
      await expect(outlines.read('s40w080')).rejects.toThrow();
    } finally {
      providers.mineOutlines.manifestSha256 = reviewed;
    }
  });
});
