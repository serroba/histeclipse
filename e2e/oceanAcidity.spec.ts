/** How acid the sea's surface is, a map each year since 1983 (#504). */

import { readFileSync } from 'node:fs';

import { collectProblems, expect, globeRendered, test } from './support';

const RELEASES = /histeclipse-earth\/releases\//;

test('over the years, Ocean acidity maps how much more acid the sea is, one measure at a time (#504) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  await page.route(RELEASES, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const picture = path.endsWith('.webp');
    const name = picture ? '2024.webp' : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: picture ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/ocean-acidity/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('acidity-key');
  await test.step('Given 1970 with Ocean acidity on, Then it says its maps start in 1983', async () => {
    await page.goto('./?t=1970-06-01T10:00Z&layers=oceanAcidity&cam=-10,-150,3');
    await globeRendered(page);
    await expect(chip).toContainText('none before 1983 CE');
    await expect(world).not.toHaveAttribute('data-ocean-acidity', 'on');
  });
  await test.step('Given 2024, Then the change is mapped, keyed and drawn under the years', async () => {
    await page.goto('./?t=2024-06-01T10:00Z&layers=oceanAcidity&cam=-10,-150,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-ocean-acidity', 'on');
    await expect(chip).toContainText('+17% since the 1980s');
    await expect(key.getByRole('button', { name: 'Change' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('acidity-strip')).toBeVisible();
    await expect(page.getByTestId('acidity-label')).toContainText('2024: +17.3%');
  });
  await test.step('When pH is picked, Then its map takes the change’s place, and the link says so', async () => {
    await key.getByRole('button', { name: 'pH' }).click();
    await expect(page).toHaveURL(/acidity=ph/);
    await expect(world).toHaveAttribute('data-ocean-acidity', 'on');
    await expect(chip).toContainText('pH 8.04');
    await expect(key).toContainText('lower is more acid');
  });
  expect(problems).toEqual([]);
});

test('when Histeclipse Earth is out of reach, Ocean acidity shows the site’s own map of 2024 (#504) @acceptance @mobile', async ({
  page,
}) => {
  await page.route(RELEASES, (route) => route.abort());
  await page.goto('./?t=2003-06-01T10:00Z&layers=oceanAcidity&cam=-10,-150,3');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-ocean-acidity', 'on');
  await expect(page.getByTestId('acidity-key')).toContainText('(map of 2024)');
  await expect(page.locator('.active-layers').first()).toContainText('Try again');
  // The curve is the site's own, and is still the year's.
  await expect(page.getByTestId('acidity-label')).toContainText('2003: +6.6%');
});
