/** Where forest has been lost since 2000, what cleared it, and a map each year (#503). */

import { readFileSync } from 'node:fs';

import { collectProblems, expect, globeRendered, test } from './support';

const RELEASES = /histeclipse-earth\/releases\//;

test('over the years, Forest loss maps all since 2000, then the causes, then each year (#503) @acceptance @mobile', async ({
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
      body: readFileSync('e2e/fixtures/forest-loss/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('forest-key');
  await test.step('Given 1990 with Forest loss on, Then it says its maps start in 2001', async () => {
    await page.goto('./?t=1990-06-01T10:00Z&layers=forestLoss&cam=-10,-55,3');
    await globeRendered(page);
    await expect(chip).toContainText('none before 2001 CE');
    await expect(world).not.toHaveAttribute('data-forest-loss', 'on');
  });
  await test.step('Given 2025, Then all the loss since 2000 is mapped from the site itself', async () => {
    await page.goto('./?t=2025-06-01T10:00Z&layers=forestLoss&cam=-10,-55,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-forest-loss', 'on');
    await expect(chip).toContainText('the forest lost from 2001 to 2025');
    await expect(key.getByRole('button', { name: 'Since 2000' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(key).toContainText('50%+');
  });
  await test.step('When Causes is picked, Then what cleared it takes its place, each named', async () => {
    await key.getByRole('button', { name: 'Causes' }).click();
    await expect(page).toHaveURL(/forest=cause/);
    await expect(chip).toContainText('farming in the tropics');
    await expect(key).toContainText('wildfire');
    await expect(world).toHaveAttribute('data-forest-loss', 'on');
    expect(asked).toEqual([]);
  });
  await test.step('When Year by year is picked, Then the year’s map takes its place', async () => {
    await key.getByRole('button', { name: 'Year by year' }).click();
    await expect(page).toHaveURL(/forest=years/);
    await expect(world).toHaveAttribute('data-forest-loss', 'on');
    await expect(chip).toContainText('the forest lost in 2025');
    expect(asked.length).toBeGreaterThan(0);
  });
  expect(problems).toEqual([]);
});

test('when Histeclipse Earth is out of reach, Forest loss shows all since 2000 (#503) @acceptance @mobile', async ({
  page,
}) => {
  await page.route(RELEASES, (route) => route.abort());
  await page.goto('./?t=2016-06-01T10:00Z&layers=forestLoss&forest=years&cam=-10,-55,3');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-forest-loss', 'on');
  await expect(page.getByTestId('forest-key')).toContainText('the year’s map did not load');
  await expect(page.locator('.active-layers').first()).toContainText('Try again');
});
