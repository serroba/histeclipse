/** Histeclipse Earth's ground tiles as published, for tests: they ask nothing of the live site. */

import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import providers from '../src/data/scientificProviders.json' with { type: 'json' };

const FOLDER = 'e2e/fixtures/ground/';
/** Kept here: the manifest, the list of NASA's part C1, and the tile over the Nile's delta. */
const KEPT = [
  'manifest.json',
  'ground-c1.json',
  'cbf0439abd147ef46d6d9a81e79fc1ac3fb99ebcdf7e870623b62d62e034c4ae.webp',
];

/**
 * Serve the release to a view of the Nile's delta, or, with `down`, nothing of it: the level kept
 * on the site is drawn. The files asked for, by name.
 */
export async function serveGround(page: Page, down = false): Promise<string[]> {
  const asked: string[] = [];
  await page.route(`${providers.ground.root}releases/ground-*/**`, answer);
  await page.route(`${providers.ground.root}releases/objects/**`, answer);
  async function answer(route: Parameters<Parameters<Page['route']>[1]>[0]): Promise<void> {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    asked.push(name);
    // No content, rather than an error: the console stays clean, and the reader refuses it.
    if (down || !KEPT.includes(name)) await route.fulfill({ status: 204 });
    else
      await route.fulfill({
        contentType: name.endsWith('.json') ? 'application/json' : 'image/webp',
        headers: { 'access-control-allow-origin': '*' },
        body: readFileSync(FOLDER + name),
      });
  }
  return asked;
}
