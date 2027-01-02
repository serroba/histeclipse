import type { Locator } from '@playwright/test';
import { collectProblems, expect, globeRendered, showDeepDetails, test } from './support';
import { swipe } from './touch';

test('swipe how a milestone was dated away, turn Earth and return to the same evidence @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch gestures');
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=4404&scale=eons');
  await globeRendered(page);
  await showDeepDetails(page);
  const milestones = page.getByTestId('deep-milestones');
  await milestones.locator('summary').tap();
  await milestones
    .locator('[data-milestone="oldest-earth-minerals"]')
    .getByRole('button', { name: 'Uranium–lead' })
    .first()
    .tap();
  const timeline = page.locator('.deep-time');
  const card = page.getByTestId('marker-card');
  const title = card.getByRole('heading', { name: /How was this dated/ });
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
  await expect(grip).toHaveAttribute('aria-expanded', 'true');
  await drag(grip, 130);
  await expect(card).toHaveAttribute('data-position', 'half');
  await drag(body, -90);
  const scroll = () => body.evaluate((el) => el.scrollTop);
  await expect.poll(scroll).toBeGreaterThan(0);
  await expect(card).toHaveAttribute('data-position', 'half');
  await drag(title, 120);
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
  await card.getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(card).toBeHidden();
  await expect(timeline).toBeVisible();
  expect(problems).toEqual([]);
});
