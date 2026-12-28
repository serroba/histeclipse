/** How much of the land was cropped and grazed, from 10,000 BCE to today (#503). */

import { readFileSync } from 'node:fs';

import { collectProblems, expect, globeRendered, test } from './support';

const RELEASES = /histeclipse-earth\/releases\//;

test('over the years, Farmland maps today from the site, and the past from Histeclipse Earth (#503) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const asked: string[] = [];
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  const listed = JSON.parse(readFileSync('e2e/fixtures/farmland/farmland.json', 'utf8')) as {
    years: [number, number, string][];
  };
  const kept = String(listed.years.find(([year]) => year === 1700)?.[2]);
  await page.route(RELEASES, async (route) => {
    const path = new URL(route.request().url()).pathname;
    asked.push(path);
    const headers = { 'access-control-allow-origin': '*' };
    const file = path.slice(path.lastIndexOf('/') + 1);
    if (file.endsWith('.json'))
      await route.fulfill({
        contentType: 'application/json',
        headers,
        body: readFileSync('e2e/fixtures/farmland/' + file),
      });
    // The one picture kept stands for itself; those fetched ahead of it are held back.
    else if (file === `${kept}.webp`)
      await route.fulfill({
        contentType: 'image/webp',
        headers,
        body: readFileSync('e2e/fixtures/farmland/1700.webp'),
      });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('farmland-key');
  await test.step('Given today with Farmland on, Then the last map is the site’s own', async () => {
    await page.goto('./?t=2026-06-01T10:00Z&layers=farmland&cam=45,30,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-farmland', 'on');
    await expect(chip).toContainText('of the land cropped or grazed');
    await expect(key).toContainText('map of 2023 CE');
    await expect(page.getByTestId('farmland-label')).toContainText('Cropland, 2023 CE: 16.');
  });
  await test.step('When Crops is picked, Then only cropland is told of, and the link keeps it', async () => {
    await key.getByRole('button', { name: 'Crops' }).click();
    await expect(page).toHaveURL(/farmland=cropland/);
    await expect(chip).toContainText('of the land cropped');
    await expect(world).toHaveAttribute('data-farmland', 'on');
    expect(asked).toEqual([]);
  });
  await test.step('Given 1704, Then the map of 1700 is Histeclipse Earth’s', async () => {
    await page.goto('./?t=1704-06-01T10:00Z&layers=farmland&cam=45,30,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-farmland', 'on');
    await expect(key).toContainText('map of 1700 CE');
    await expect(page.getByTestId('farmland-beside')).toContainText('6.0 million km²');
    expect(asked.length).toBeGreaterThan(0);
  });
  expect(problems).toEqual([]);
});

test('when Histeclipse Earth is out of reach, Farmland shows its last map (#503) @acceptance @mobile', async ({
  page,
}) => {
  await page.route(RELEASES, (route) => route.abort());
  await page.goto('./?t=1500-06-01T10:00Z&layers=farmland&cam=45,30,3');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-farmland', 'on');
  await expect(page.getByTestId('farmland-key')).toContainText('as this year’s did not load');
  await expect(page.locator('.active-layers').first()).toContainText('Try again');
});
