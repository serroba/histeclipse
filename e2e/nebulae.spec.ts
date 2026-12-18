import { collectProblems, expect, test } from './support';

test('Compare three 3D nebulae with the telescope images @mobile @acceptance', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-18T05:45Z&cam=-33.9000,151.2000,360000000000000');
  await page.locator('.neb-jump').click();
  const viewer = page.getByRole('dialog', { name: 'Milky Way nebulae' });
  const canvas = viewer.locator('canvas');
  for (const name of ['Carina Nebula', 'Pillars of Creation', 'Lagoon Nebula']) {
    if (name !== 'Carina Nebula') await viewer.getByRole('button', { name }).click();
    await expect(viewer.getByRole('heading')).toHaveText(name);
    await expect(canvas).toBeVisible();
    await viewer.getByRole('button', { name: 'Zoom in' }).click();
    await viewer.getByRole('button', { name: 'Reset' }).click();
    await viewer.getByRole('button', { name: 'Telescope image' }).click();
    await expect(viewer.getByRole('img')).toBeVisible();
    await expect(canvas).toBeHidden();
    await viewer.getByRole('button', { name: 'Explore in 3D' }).click();
    await expect(canvas).toBeVisible();
    await viewer.locator('summary').click();
    await expect(viewer.getByRole('link')).toHaveAttribute(
      'href',
      /^https:\/\/science\.nasa\.gov\/asset\//,
    );
  }
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.locator('[data-destination="nebulae"]').click();
  await expect(canvas).toBeVisible();
  await viewer.getByText('← Back').click();
  await expect(viewer).toBeHidden();
  expect(problems).toEqual([]);
});
