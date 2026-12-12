/**
 * Feature: the first visit's tour. A bare first visit is shown, one at a time, the years along
 * the bottom, the tools and views at the top and the rail at the side; each pointer rings a
 * control on screen and stays inside the window. Once seen it stays away, and can be taken again.
 */

import { expect, test } from './support';

test.use({ firstVisitTour: true });

test('a first visit is shown around once, and can be shown again @mobile', async ({ page }) => {
  await page.goto('./');
  const tour = page.getByTestId('tour');
  await expect(tour).toBeVisible();
  await expect(tour.getByRole('heading')).toHaveText('How far back');

  const count = (await tour.locator('.tour-count').textContent()) ?? '';
  const stops = Number(count.split(' of ')[1]);
  expect(stops).toBeGreaterThanOrEqual(3);
  for (let stop = 1; stop <= stops; stop += 1) {
    await expect(tour.locator('.tour-count')).toHaveText(`${String(stop)} of ${String(stops)}`);
    // The bubble stays inside the window, and the ring is round something on screen.
    const inside = await page.evaluate(() => {
      const box = document.querySelector('.tour')?.getBoundingClientRect();
      const ring = document.querySelector('.tour-ring')?.getBoundingClientRect();
      return (
        box !== undefined &&
        ring !== undefined &&
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= window.innerWidth &&
        box.bottom <= window.innerHeight &&
        ring.width > 0
      );
    });
    expect(inside).toBe(true);
    await tour.getByRole('button', { name: stop === stops ? 'Done' : 'Next' }).click();
  }
  await expect(tour).toBeHidden();

  // A bare visit again (the page has since written its place into the address).
  await page.goto('./');
  await expect(page.getByTestId('welcome')).toBeVisible();
  await expect(tour).toBeHidden();

  await page.getByRole('button', { name: 'Show me around' }).click();
  await expect(tour).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
});

test('a link to a place opens without the tour', async ({ page }) => {
  await page.goto('./?mode=globe&t=-584-05-28T12:00Z');
  await expect(page.locator('.hud-tools')).toBeVisible();
  await expect(page.getByTestId('tour')).toBeHidden();
});
