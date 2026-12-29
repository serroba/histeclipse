import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { startupCatalogues } from './startupCatalogues';

it('asks for all three required files together under the base path, leaving individual eclipses on demand', async () => {
  const paths: string[] = [];
  const pending = startupCatalogues('/site/', (url) => {
    paths.push(url);
    return Promise.resolve(new Response(readFileSync('public/' + url.slice(6), 'utf8')));
  });
  expect(paths).toEqual([
    '/site/data/delta-t.json',
    '/site/data/lunar/index.json',
    '/site/data/solar/index.json',
  ]);
  await expect(pending).resolves.toHaveLength(3);
  expect(paths).toHaveLength(3);
});

it('propagates failed startup so the reader can retry', async () => {
  await expect(
    startupCatalogues('/', () => Promise.resolve(new Response(null, { status: 503 }))),
  ).rejects.toThrow('503');
});
