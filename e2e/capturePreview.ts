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
  // One-off review export of the two public feathered animal views for #1830.
  if (view !== 'feathered-finds') return;
  const data = body.toString('base64');
  for (let i = 0; i < data.length; i += 3000) {
    const offset = String(i);
    const chunk = data.slice(i, i + 3000);
    process.stdout.write(`PREVIEW|${name}|${offset}|${String(data.length)}|${chunk}|END\n`);
  }
}
