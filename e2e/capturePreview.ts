import type { Page } from '@playwright/test';

import { test } from './support';

/** Capture the viewport as the reader sees it, at one pixel per CSS pixel on both devices. */
export async function capturePreview(page: Page, view: string): Promise<void> {
  const info = test.info();
  const name = `${info.project.name}-${view}.jpg`;
  const body = await page.screenshot({
    path: `test-results/previews/${name}`,
    type: 'jpeg',
    quality: 85,
    scale: 'css',
    animations: 'disabled',
  });
  await info.attach(name, { body, contentType: 'image/jpeg' });
}
