import type { Locator, Page } from '@playwright/test';

import { expect, globeRendered, test } from './support';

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
