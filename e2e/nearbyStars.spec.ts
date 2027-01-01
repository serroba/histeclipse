import type { Locator, Page } from '@playwright/test';

import { expect, globeRendered, test } from './support';
import { pinch } from './touch';

/** Bring a phone's faded names back, then go to the stop. */
async function goTo(page: Page, rail: Locator, title: string, touch: boolean): Promise<void> {
  const stop = rail.getByRole('button', { name: `Zoom to ${title}` });
  if (!touch) {
    await stop.click();
    return;
  }
  await rail.getByRole('slider', { name: 'Distance' }).hover();
  await page.mouse.wheel(0, 60);
  await expect(stop).toHaveCSS('opacity', '1');
  await stop.tap();
}

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [409, 879],
] as const) {
  test(`at ${String(width)} px wide one tap goes from the Solar System to the stars round the Sun, and one more to the Galaxy (#2337) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.slow();
    if (isMobile) await page.setViewportSize({ width, height });
    else test.skip(width !== 409, 'A wide screen is one size');
    const rail = page.getByRole('group', { name: 'Zoom', exact: true });
    const pressed = rail.locator('.zoom-stop[aria-pressed="true"]');
    const named = rail.locator('.zoom-stop:not([hidden])');
    const reading = page.getByTestId('zoom-readout');
    await test.step('Given the Solar System, at the Kuiper belt stop', async () => {
      await page.goto('./?t=2024-05-08T12:00&cam=20,-70,3750000');
      await globeRendered(page);
      await expect(pressed).toHaveText('Kuiper belt');
    });
    await test.step('Then the rail names Earth, this stop and the next one out, among at least three', async () => {
      const names = await named.allTextContents();
      expect(names.length).toBeGreaterThanOrEqual(3);
      expect(names).toEqual(expect.arrayContaining(['Earth', 'Kuiper belt', 'Nearby stars']));
    });
    await test.step('When Nearby stars is chosen, Then the view is 100 light-years out, among the stars', async () => {
      await goTo(page, rail, 'The stars round the Sun, 100 light-years out', isMobile);
      await expect(reading).toHaveText('100 light-years', { timeout: 20_000 });
      await expect(pressed).toHaveText('Nearby stars');
      const names = await named.allTextContents();
      expect(names).toEqual(expect.arrayContaining(['Earth', 'Nearby stars', 'Milky Way']));
      await expect(page.getByRole('button', { name: 'Beyond the Milky Way' })).toBeHidden();
      const row = page.locator(isMobile ? '.galaxy-topic-row' : '.galaxy-panel-topics');
      await expect(row.getByRole('button', { name: 'Map key', exact: true })).toBeInViewport();
      await expect(
        row.getByRole('button', { name: 'Planetary systems', exact: true }),
      ).toBeInViewport();
      if (isMobile)
        await expect(row.getByRole('button', { name: 'Where am I?' })).toBeInViewport({ ratio: 1 });
    });
    await test.step('When the Milky Way is chosen, Then the view is of the whole Galaxy', async () => {
      await goTo(page, rail, 'Out of the Milky Way, our Galaxy', isMobile);
      await expect(pressed).toHaveText('Milky Way', { timeout: 20_000 });
      await expect(page.getByRole('button', { name: 'Beyond the Milky Way' })).toBeVisible();
    });
  });
}

test('zooming in on a star goes to it, and zooming out comes back to the same view @mobile', async ({
  page,
  isMobile,
}) => {
  await page.goto('./?t=2027-01-01T00:16Z&cam=-12.5092,134.2520,148330624954.92');
  await globeRendered(page);
  const vega = page.locator('.star-space-name', { hasText: 'Vega' });
  await expect(vega).toBeVisible({ timeout: 25_000 });
  const here = page.url();
  const name = await vega.boundingBox();
  if (!name) throw new Error('Vega has no place');
  const visit = page.getByRole('dialog', { name: 'Exoplanets' });
  await test.step('When zoomed in on, Then the star fills the view', async () => {
    const [x, y] = [name.x, name.y + name.height / 2];
    if (isMobile) await pinch(page, x, y, 40, 150);
    else {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, -300);
    }
    await expect(visit.getByRole('heading', { name: 'Vega' })).toBeVisible({ timeout: 25_000 });
    await expect(page).toHaveURL(/exo=91262%7Estar/);
    await expect(visit).not.toHaveClass(/approaching|arriving/);
  });
  await test.step('When zoomed out past its surroundings, Then the map is as it was', async () => {
    const box = await visit.locator('.exo-field canvas').boundingBox();
    if (!box) throw new Error('The star has no view');
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await expect(async () => {
      if (isMobile) await pinch(page, x, y, 230, 36);
      else {
        await page.mouse.move(x, y);
        await page.mouse.wheel(0, 3400);
      }
      await expect(visit).toBeHidden({ timeout: 600 });
    }).toPass({ timeout: 20_000 });
    expect(page.url()).toBe(here);
    await expect(vega).toBeVisible();
  });
});
