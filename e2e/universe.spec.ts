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
  // Out to the farthest galaxy measured, with nothing over the view.
  await expect(page).toHaveURL(/cosmos=webb-mom-z14/);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  const guide = page.locator('.sky-coverage');
  await expect(guide).toContainText('distant objects', { timeout: 30_000 });
  if ((await guide.getAttribute('open')) === null) await guide.locator('summary').first().click();
  available = true;
  await guide.getByRole('button', { name: /distant objects/ }).click();
  const reading = guide.locator('.distant-reading');
  await expect(reading).toContainText('MoM-z14');
  await expect(reading).toContainText('283 million years');
  await expect(page.locator('.distant-pin')).toHaveCount(16);
  await guide.getByLabel('Distant objects').selectOption('3c-273');
  await expect(reading).toContainText('z = 0.158');
  await guide.locator('.distant-credit > summary').click();
  // One link per credited paper: the fourteen redshifts and the two for the model.
  await expect(guide.locator('.distant-credit a')).toHaveCount(16);
  expect(requests.filter((url) => url.endsWith('landmarks.json'))).toHaveLength(1);
  await expect(page.getByRole('button', { name: 'Explore', exact: true })).toBeVisible();
});
