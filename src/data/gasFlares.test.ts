import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

import { isFlare, loadFlares } from './gasFlares';
import providers from './scientificProviders.json' with { type: 'json' };

const folder = 'e2e/fixtures/flares/';
const served = (url: string): Uint8Array<ArrayBuffer> =>
  new Uint8Array(
    url.endsWith('/manifest.json')
      ? readFileSync(folder + 'manifest.json')
      : gunzipSync(readFileSync(folder + 'flares.json.gz')),
  );

describe('the gas flares on Histeclipse Earth (#2077)', () => {
  it('reads the pinned release, and credits its source', async () => {
    const get = vi.fn((url: string) => Promise.resolve(new Response(served(url))));
    const flares = await loadFlares(get);
    const root = `${providers.flares.root}releases/${providers.flares.release}/`;
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      root + 'manifest.json',
      root + 'flares.json',
    ]);
    expect(flares.sources).toEqual(providers.flares.sources);
    expect(flares.flares).toHaveLength(16471);
    // Every year's flares listed carry nearly all of that year's gas, as the file says they do.
    flares.world.forEach((world, i) => {
      const listed = flares.flares.reduce((sum, flare) => sum + (flare[3 + i] ?? 0), 0);
      expect(listed / world).toBeCloseTo(flares.share[i] ?? 0, 2);
      expect(flares.share[i]).toBeGreaterThan(0.99);
    });
  });

  it('refuses a file that is not the one reviewed', async () => {
    const get = (url: string) => {
      const body = served(url);
      if (url.endsWith('/flares.json')) body[body.length - 3] = 0x20;
      return Promise.resolve(new Response(body));
    };
    await expect(loadFlares(get)).rejects.toThrow('Checksum mismatch');
  });

  it('knows a flare from what is not one', () => {
    const years = Array.from({ length: 14 }, () => 5);
    expect(isFlare([31, 47, 0, ...years])).toBe(true);
    expect(isFlare([31, 47, 2, null, ...years.slice(1)])).toBe(true);
    expect(isFlare('a flare')).toBe(false);
    expect(isFlare([31, 47, 0])).toBe(false);
    expect(isFlare([91, 47, 0, ...years])).toBe(false);
    expect(isFlare([31, 181, 0, ...years])).toBe(false);
    expect(isFlare([31, 47, 3, ...years])).toBe(false);
    expect(isFlare([31, 47, 0, -1, ...years.slice(1)])).toBe(false);
    expect(isFlare([31, 47, 0, 'much', ...years.slice(1)])).toBe(false);
  });
});
