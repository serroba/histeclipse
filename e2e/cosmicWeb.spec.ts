import { test, expect } from './support';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('the cosmic web loads on demand and leaves Earth intact during a survey outage @mobile @acceptance', async ({
  page,
  isMobile,
}) => {
  const { root, release } = providers.universe;
  const manifest = root + 'releases/' + release + '/manifest.json';
  const requests: string[] = [];
  await page.route(root + '**', async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./?ma=70&scale=all&cam=1,2,5');
  const params = () => new URL(page.url()).searchParams;
  const explore = page.getByRole('button', { name: 'Explore', exact: true });
  await explore.click();
  const destination = page.locator('[data-destination="cosmic-web"]');
  if (!(await destination.isVisible()))
    await page.getByRole('tab', { name: 'Space', exact: true }).click();
  expect(requests).toEqual([]);
  await destination.click();

  const viewer = page.getByRole('dialog', { name: 'The cosmic web' });
  const error = viewer.getByRole('alert');
  await expect(error).toContainText('unavailable');
  await expect.poll(() => params().get('cosmos')).toBe('desi');
  expect(requests).toEqual([manifest]);
  await viewer.getByRole('button', { name: 'Try again' }).click();
  await expect.poll(() => requests).toEqual([manifest, manifest]);
  await expect(error).toContainText('unavailable');

  if (isMobile) await viewer.getByRole('button', { name: 'Close', exact: true }).click();
  else await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(explore).toBeVisible();
  await expect.poll(() => params().has('cosmos')).toBe(false);
  expect(Number(params().get('ma'))).toBe(70);
  expect(params().get('cam')?.split(',').map(Number)).toEqual([1, 2, 5]);
  expect(requests).toEqual([manifest, manifest]);
});
