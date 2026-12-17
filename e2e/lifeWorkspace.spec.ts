import { test, expect, globeRendered, collectProblems } from './support';
import { capturePreview } from './capturePreview';

test('Life takes the whole page and sharpens the zoomed terrain at the same age @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?lineages=mammals@50');
  await globeRendered(page);
  const scene = page.getByRole('region', { name: /Life through time/ });
  const map = page.getByTestId('lineages-map');
  await expect(map).toHaveAttribute('data-terrain-ma', '50');
  await expect(page.locator('.hud').first()).toBeHidden();
  await expect(page.locator('.bottom').first()).toBeHidden();
  await expect(scene).toBeVisible();
  expect(await scene.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await capturePreview(page, 'life-workspace');
  await scene.getByRole('button', { name: 'Expand', exact: true }).click();
  for (let i = 0; i < 4; i++) await scene.getByRole('button', { name: 'Zoom map in' }).click();
  await expect(map).toHaveAttribute('data-detail-grid', '3601×1801');
  await expect(map).toHaveAttribute('data-terrain-ma', '50');
  await expect(map).toHaveAttribute('data-ma', '50.0');
  await expect(map).not.toHaveAttribute('data-blending', 'true');
  await capturePreview(page, 'life-detail');
  await scene.getByRole('button', { name: 'Back to previous view' }).click();
  await expect(scene).toBeHidden();
  await expect(page.locator('.hud').first()).toBeVisible();
  await expect(page).not.toHaveURL(/lineages=/);
  expect(problems).toEqual([]);
});
