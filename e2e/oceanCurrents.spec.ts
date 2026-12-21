/** Ocean currents (#927): the month's currents near the surface and at 1,500 m, as moving streaks. */

import { readFileSync } from 'node:fs';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { collectProblems, expect, globeRendered, test } from './support';

const release = providers.currents.root + 'releases/';
const manifest = release + providers.currents.release + '/manifest.json';
const view = './?t=2010-01-15T12:00Z&layers=oceanCurrents&cam=30,-50,2.6';

test.beforeEach(async ({ page }, info) => {
  if (
    (info.tags.includes('@live') && process.env['BASE_URL'] !== undefined) ||
    process.env['CURRENTS_LIVE'] === '1'
  )
    return;
  await page.route(release + '**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    if (!/^[a-z0-9-]+\.(json|png)$/.test(name)) throw new Error('Unexpected Earth file');
    await route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: name.endsWith('.png') ? 'image/png' : 'application/json',
      body: readFileSync('e2e/fixtures/currents/' + name),
    });
  });
});

test('currents are optional on startup and recover after a failed manifest @acceptance @mobile', async ({
  page,
}) => {
  let attempts = 0;
  await page.route(manifest, async (route) => {
    attempts += 1;
    if (attempts === 1)
      await route.fulfill({
        status: 404,
        headers: { 'access-control-allow-origin': '*' },
        body: 'offline',
      });
    else await route.fallback();
  });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  expect(attempts).toBe(0);
  await page.goto(view);
  await globeRendered(page);
  if ((page.viewportSize()?.width ?? 1000) < 600)
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
  const chip = page
    .getByRole('group', { name: 'Layers on' })
    .locator('[data-layer="oceanCurrents"]');
  await expect(chip).toHaveAttribute('data-coverage', 'failed');
  expect(attempts).toBe(1);
  await chip.getByRole('button', { name: /try again/ }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-ocean-currents', 'on');
  expect(attempts).toBe(2);
});

test('the ocean’s currents move near the surface for the month, and at 1,500 m when picked @acceptance @mobile @live', async ({
  page,
}) => {
  // Two months of streaks, the deep one loaded after: past 30 s on CI's phone runner (#1247).
  test.slow();
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'Ocean currents' });
  await test.step('Given January 2010 over the Atlantic, with Ocean currents on', async () => {
    await page.goto(view);
    await globeRendered(page);
  });
  await test.step('Then the currents near the surface stream for the month', async () => {
    await expect(page.getByTestId('globe')).toHaveAttribute('data-ocean-currents', 'on');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-current-bound', '1');
    await expect(panel).toContainText('The currents near the surface, January 2010');
    await expect(panel).toContainText('to 1 m/s and beyond');
  });
  await test.step('When they pick 1,500 m, Then the deep currents, on their own scale', async () => {
    await panel.getByRole('combobox', { name: 'Depth' }).selectOption({ label: 'at 1,500 m' });
    await expect(page.getByTestId('globe')).toHaveAttribute('data-current-bound', '0.2');
    await expect(panel).toContainText('The currents at 1,500 m, January 2010');
    await expect(panel).toContainText('to 0.2 m/s and beyond');
  });
  expect(problems).toEqual([]);
});

test('after IAP’s last year, the ocean’s currents show the same month of 2021, said so @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given January 2024, after IAP’s currents end, with Ocean currents on', async () => {
    await page.goto('./?t=2024-01-15T12:00Z&layers=oceanCurrents&cam=30,-50,2.6');
    await globeRendered(page);
  });
  await test.step('Then January 2021 streams, said so', async () => {
    await expect(page.getByRole('region', { name: 'Ocean currents' })).toContainText(
      'showing January 2021',
    );
  });
  expect(problems).toEqual([]);
});
