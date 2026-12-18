import { collectProblems, expect, test } from './support';

test('Explore a planetary system, its publications and a second star @mobile', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-18T00:00Z');
  const open = page.getByRole('button', { name: 'Exoplanets', exact: true });
  await expect(page.locator('.exo-open')).toBeAttached();
  if (!(await open.isVisible())) await page.getByRole('button', { name: 'More tools' }).click();
  await open.click();
  const stage = page.getByRole('dialog', { name: 'Exoplanets' });
  await expect(stage.locator('canvas')).toBeVisible();
  await expect(stage.locator('.exo-marker')).toHaveCount(6);
  await expect(stage.getByText('759 systems')).toBeVisible();
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(stage.locator('output')).not.toHaveText('+0.00 days');
  await stage.getByRole('button', { name: 'Pause' }).click();
  await stage.getByLabel('Linear distances').check();
  await stage.getByRole('navigation').getByText('HD 10180 c').click();
  await expect(stage).toContainText('5.75969 days');
  await stage.getByText('Sources & modelling').click();
  await expect(stage.getByRole('link', { name: /NASA record/ })).toHaveAttribute(
    'href',
    /HD%2010180%20c/,
  );
  await stage.getByRole('searchbox').fill('55 Cnc e');
  await stage.getByRole('searchbox').press('Enter');
  await expect(stage.getByRole('heading', { name: '55 Cnc e', exact: true })).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('exo')).toBe('43587~55 Cnc e');
  await stage.getByRole('button', { name: 'System', exact: true }).click();
  await expect(stage.locator('.exo-marker')).toHaveCount(5);
  await stage.getByText('← Solar System').click();
  await expect(stage).toBeHidden();
  expect(problems).toEqual([]);
});

test('Open a Gaia host in the main simulator', async ({ page }) => {
  test.slow();
  await page.goto('./?t=2015-06-01T00:00Z&list=telescopes');
  await page.locator('[data-telescope="gaia"]').click();
  await page.getByText('Explore Gaia’s discoveries', { exact: true }).click();
  await page.getByText('Explore this system', { exact: true }).click();
  await expect(page.locator('.exo-info h2')).toHaveText('HD 26736');
  await page.keyboard.press('Escape');
  await expect(page.locator('.exo-stage')).toBeHidden();
});
