/**
 * Wikimedia's pictures, answered from the test: a scenario about a card or a panel does not
 * depend on Wikimedia serving the runner, which it sometimes turns away (#2344).
 */

import type { BrowserContext, Page } from '@playwright/test';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

/** Answer every picture from upload. and thumb.wikimedia.org with one pixel, on this page, or on every page of a context. */
export async function stubWikimedia(target: Page | BrowserContext): Promise<void> {
  await target.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
}
