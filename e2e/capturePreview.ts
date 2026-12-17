import type { Page } from '@playwright/test';

import { test } from './support';

/** Capture the viewport as the reader sees it, at one pixel per CSS pixel on both devices. */
export async function capturePreview(page: Page, view: string): Promise<void> {
  const info = test.info();
  const name = `${info.project.name}-${view}.jpg`;
  const body = await page.screenshot({
    type: 'jpeg',
    quality: 85,
    scale: 'css',
    animations: 'disabled',
  });
  await info.attach(name, { body, contentType: 'image/jpeg' });
  // One-off export of the public demo screens for the two merged pull requests.
  const data = body.toString('base64');
  for (let i = 0; i < data.length; i += 3000) {
    process.stdout.write(`PREVIEW|${name}|${i}|${data.length}|${data.slice(i, i + 3000)}|END\n`);
  }
}
