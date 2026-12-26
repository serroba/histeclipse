/** How much water the land holds, its change since 2003 and a map each year (#506). */

import { readFileSync } from 'node:fs';

import { collectProblems, expect, globeRendered, test } from './support';

const RELEASES = /histeclipse-earth\/releases\//;

test('over the years, Land water maps where the land has lost and gained water, then each year (#506) @acceptance @mobile', async ({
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
      body: readFileSync('e2e/fixtures/land-water/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('land-water-key');
  await test.step('Given 1990 with Land water on, Then it says its maps start in 2003', async () => {
    await page.goto('./?t=1990-06-01T10:00Z&layers=landWater&cam=35,50,3');
    await globeRendered(page);
    await expect(chip).toContainText('none before 2003 CE');
    await expect(world).not.toHaveAttribute('data-land-water', 'on');
  });
  await test.step('Given 2025, Then the change since 2003 is mapped from the site itself', async () => {
    await page.goto('./?t=2025-06-01T10:00Z&layers=landWater&cam=35,50,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-land-water', 'on');
    await expect(chip).toContainText('31% of land drying, 19% wetting');
    await expect(key.getByRole('button', { name: 'Since 2003' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('land-water-strip')).toBeVisible();
    await expect(page.getByTestId('land-water-label')).toContainText('about 3,700 km³ below');
    expect(asked).toEqual([]);
  });
  await test.step('When Year by year is picked, Then the year’s map takes its place, and the link says so', async () => {
    await key.getByRole('button', { name: 'Year by year' }).click();
    await expect(page).toHaveURL(/landWater=years/);
    await expect(world).toHaveAttribute('data-land-water', 'on');
    await expect(chip).toContainText('3,700 km³ less than average');
    await expect(key).toContainText('against 2002–2020');
  });
  await test.step('Given 2017, Then there is no map, and it says that too few months were measured', async () => {
    await page.goto('./?t=2017-06-01T10:00Z&layers=landWater&landWater=years&cam=35,50,3');
    await globeRendered(page);
    await expect(chip).toContainText('too few months measured');
    await expect(key).toContainText('too few months measured in 2017');
    await expect(world).not.toHaveAttribute('data-land-water', 'on');
  });
  expect(problems).toEqual([]);
});

test('when Histeclipse Earth is out of reach, Land water shows the change since 2003 (#506) @acceptance @mobile', async ({
  page,
}) => {
  await page.route(RELEASES, (route) => route.abort());
  await page.goto('./?t=2012-06-01T10:00Z&layers=landWater&landWater=years&cam=35,50,3');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-land-water', 'on');
  await expect(page.getByTestId('land-water-key')).toContainText('the year’s map did not load');
  await expect(page.locator('.active-layers').first()).toContainText('Try again');
  // The total is the site's own, and is still the year's.
  await expect(page.getByTestId('land-water-label')).toContainText('2012: about 700 km³ below');
});
