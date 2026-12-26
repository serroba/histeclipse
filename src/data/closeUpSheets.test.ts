import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { loadCloseUpSheet } from './closeUpSheets';
import providers from './scientificProviders.json' with { type: 'json' };

const fixture = (name: string) => new Uint8Array(readFileSync('e2e/fixtures/closeup/' + name));
const last = (url: string) => url.slice(url.lastIndexOf('/') + 1);
const releases = providers.closeUps.root + 'releases/';

it('reads the pinned layers in three requests, their bytes checked', async () => {
  const request = vi.fn((url: string) => Promise.resolve(new Response(fixture(last(url)))));
  const sheet = await loadCloseUpSheet(request);
  const urls = request.mock.calls.map(([url]) => url);
  expect(urls.slice(0, 2)).toEqual([
    `${releases}${providers.closeUps.release}/manifest.json`,
    `${releases}${providers.closeUps.release}/stephans-quintet.json`,
  ]);
  expect(urls[2]).toMatch(/\/releases\/objects\/[0-9a-f]{64}\.webp$/);
  expect(urls).toHaveLength(3);
  expect(sheet).toMatchObject({ width: 1600, height: 1534 });
  expect(sheet.layers.map(({ id }) => id).sort()).toEqual([
    'ngc7317',
    'ngc7318a',
    'ngc7318b',
    'ngc7319',
    'ngc7320',
    'tail',
  ]);
  expect(sheet.image.type).toBe('image/webp');
  expect(sheet.image.size).toBeLessThan(150_000);
});

it('refuses an image that is not the release’s', async () => {
  const request = (url: string) => {
    const bytes = fixture(last(url));
    if (url.endsWith('.webp')) bytes[100] = (bytes[100] ?? 0) ^ 1;
    return Promise.resolve(new Response(bytes));
  };
  await expect(loadCloseUpSheet(request)).rejects.toThrow();
});
