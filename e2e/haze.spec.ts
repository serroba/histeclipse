/** How hazy the air is, on average, since 2003 and a map each year (#507). */

import { readFileSync } from 'node:fs';

import { collectProblems, expect, globeRendered, test } from './support';

const RELEASES = /histeclipse-earth\/releases\//;

test('over the years, Haze and dust maps the average, then the change, then each year (#507) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const asked: string[] = [];
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  await page.route(RELEASES, async (route) => {
    const path = new URL(route.request().url()).pathname;
    asked.push(path);
    const picture = path.endsWith('.webp');
    const name = picture ? '2025.webp' : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: picture ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/haze/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('haze-key');
  await test.step('Given 1990 with Haze and dust on, Then it says its maps start in 2003', async () => {
    await page.goto('./?t=1990-06-01T10:00Z&layers=haze&cam=25,80,3');
    await globeRendered(page);
    await expect(chip).toContainText('none before 2003 CE');
    await expect(world).not.toHaveAttribute('data-haze', 'on');
  });
  await test.step('Given 2025, Then the average is mapped from the site itself, with both figures', async () => {
    await page.goto('./?t=2025-06-01T10:00Z&layers=haze&cam=25,80,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-haze', 'on');
    await expect(chip).toContainText('haziest over eastern China and northern India');
    await expect(key.getByRole('button', { name: 'Average' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('haze-strip')).toBeVisible();
    await expect(page.getByTestId('haze-label')).toContainText('proposed limit 0.25');
    await expect(page.getByTestId('haze-beside')).toContainText('(limit 0.1)');
  });
  await test.step('When Since 2003 is picked, Then the change takes its place', async () => {
    await key.getByRole('button', { name: 'Since 2003' }).click();
    await expect(page).toHaveURL(/haze=change/);
    await expect(chip).toContainText('22% of the Earth clearer, 11% hazier');
    await expect(world).toHaveAttribute('data-haze', 'on');
    expect(asked).toEqual([]);
  });
  await test.step('When Year by year is picked, Then the year’s map takes its place', async () => {
    await key.getByRole('button', { name: 'Year by year' }).click();
    await expect(page).toHaveURL(/haze=years/);
    await expect(world).toHaveAttribute('data-haze', 'on');
    await expect(chip).toContainText('South Asia 0.3');
    expect(asked.length).toBeGreaterThan(0);
  });
  expect(problems).toEqual([]);
});

test('when Histeclipse Earth is out of reach, Haze and dust shows the average (#507) @acceptance @mobile', async ({
  page,
}) => {
  await page.route(RELEASES, (route) => route.abort());
  await page.goto('./?t=2012-06-01T10:00Z&layers=haze&haze=years&cam=25,80,3');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-haze', 'on');
  await expect(page.getByTestId('haze-key')).toContainText('the year’s map did not load');
  await expect(page.locator('.active-layers').first()).toContainText('Try again');
  // The curves are the site's own, and are still the year's.
  await expect(page.getByTestId('haze-label')).toContainText('2012: 0.32');
});
