import type { Locator } from '@playwright/test';
import { collectProblems, expect, globeRendered, test } from './support';
import { swipe } from './touch';

test('swipe a find away, turn Earth and return to the same evidence @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch gestures');
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=122&scale=all&layers=flowers&cam=40,115,3.25');
  await globeRendered(page);
  const timeline = page.locator('.deep-time');
  await expect(timeline).toHaveAttribute('data-position', 'half');
  await timeline.locator('.deep-handle').tap();
  await page.locator('[data-pick="flower:archaefructus"]').tap();
  const card = page.getByTestId('marker-card');
  const title = card.getByRole('heading', { name: /Archaefructus/ });
  const grip = card.locator('.sheet-toggle');
  const body = card.locator('.marker-card-body');
  const drag = async (from: Locator, distance: number) => {
    const box = await from.boundingBox();
    if (!box) throw new Error('Missing swipe target');
    await swipe(page, box.x + box.width / 2, box.y + box.height / 2, distance);
  };
  await expect(title).toBeVisible();
  await expect(timeline).toBeHidden();
  await drag(title, -120);
  await expect(card).toHaveAttribute('data-position', 'full');
  await expect(card.getByRole('button', { name: 'Collapse' })).toBeVisible();
  await drag(grip, 130);
  await expect(card).toHaveAttribute('data-position', 'half');
  await drag(body, -90);
  const scroll = () => body.evaluate((el) => el.scrollTop);
  await expect.poll(scroll).toBeGreaterThan(0);
  await expect(card).toHaveAttribute('data-position', 'half');
  await drag(card.locator('.fossil-age'), 120);
  await expect(card).toHaveAttribute('data-position', 'map');
  await expect(grip).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toBeHidden();
  const globe = page.getByTestId('globe');
  const target = () => globe.getAttribute('data-target');
  const before = await target();
  await swipe(page, 175, 500, 90);
  await expect.poll(target).not.toBe(before);
  await drag(grip, -120);
  await expect(card).toHaveAttribute('data-position', 'half');
  await expect(title).toBeVisible();
  await expect.poll(scroll).toBeGreaterThan(0);
  await card.getByRole('button', { name: 'Resume' }).tap();
  await expect(card).toBeHidden();
  await expect(timeline).toBeVisible();
  await expect(timeline).toHaveAttribute('data-position', 'map');
  expect(problems).toEqual([]);
});
