/** Histeclipse Earth's ozone release as published, for tests: they ask nothing of the live site. */

import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

const FOLDER = 'e2e/fixtures/ozone/';
/** The pictures kept here, by first day; any other is held back, as one fetched ahead may be. */
const KEPT = ['2003-07-01', '2006-07-01'];

/** Serve the release; while `down` says so, refuse it. */
export async function serveOzone(page: Page, down: () => boolean = () => false): Promise<void> {
  const { pictures } = JSON.parse(readFileSync(FOLDER + 'ozone.json', 'utf8')) as {
    pictures: { first: string; sha256: string }[];
  };
  const kept = new Map(
    pictures
      .filter(({ first }) => KEPT.includes(first))
      .map(({ first, sha256 }) => [`${sha256}.webp`, `${first}.webp`]),
  );
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    const headers = { 'access-control-allow-origin': '*' };
    const file = name.endsWith('.json') ? name : kept.get(name);
    if (down()) await route.fulfill({ status: 503, headers, body: 'down' });
    else if (file !== undefined)
      await route.fulfill({
        contentType: name.endsWith('.json') ? 'application/json' : 'image/webp',
        headers,
        body: readFileSync(FOLDER + file),
      });
  });
}
