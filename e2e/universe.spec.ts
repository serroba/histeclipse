import { readFileSync } from 'node:fs';
import { test, expect } from './support';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('distant galaxies load separately and recover without reloading Earth @mobile @acceptance', async ({
  page,
}) => {
  const { root, release } = providers.universe;
  const base = root + 'releases/' + release + '/';
  const requests: string[] = [];
  let available = false;
  await page.route(root + '**', async (route) => {
    const url = route.request().url();
    requests.push(url);
    const file = url === base + 'manifest.json' ? 'manifest.json' : 'landmarks.json';
    await route.fulfill({
      status: available ? 200 : 404,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: available ? readFileSync('e2e/fixtures/universe/' + file) : '{}',
    });
  });
  await page.goto('./?cam=0,0,3');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const destination = page.locator('[data-destination="distant-galaxies"]');
  if (!(await destination.isVisible()))
    await page.getByRole('tab', { name: 'Space', exact: true }).click();
  expect(requests).toEqual([]);
  await destination.click();
  const viewer = page.getByRole('dialog', { name: 'Distant galaxies' });
  await expect(viewer.getByRole('alert')).toBeVisible();
  available = true;
  await viewer.getByRole('button', { name: 'Try again' }).click();
  await expect(viewer).toContainText('283 million years');
  expect(requests).toEqual([
    base + 'manifest.json',
    base + 'manifest.json',
    base + 'landmarks.json',
  ]);
  await viewer.getByRole('combobox').selectOption('3c-273');
  await expect(viewer).toContainText('0.158');
  await viewer.locator('summary').click();
  // One link per credited paper: the fourteen redshifts and the two for the model.
  await expect(viewer.locator('details a')).toHaveCount(16);
  expect(requests).toHaveLength(3);
  await viewer.getByRole('button', { name: 'Close' }).click();
  await expect(viewer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Explore', exact: true })).toBeVisible();
});
