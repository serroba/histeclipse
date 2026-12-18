import { collectProblems, expect, test } from './support';

test('Compare three 3D nebulae with the telescope images @mobile @acceptance', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-18T05:45Z&cam=-33.9000,151.2000,360000000000000');
  const carina = page.locator('[data-nebula="carina"]');
  await expect(carina).toBeVisible();
  const camera = () => new URL(page.url()).searchParams.get('cam')?.split(',') ?? [];
  const [latitude, longitude, distance] = camera();
  await carina.click();
  const viewer = page.getByRole('dialog', { name: 'Milky Way nebulae' });
  const canvas = viewer.locator('canvas');
  for (const name of ['Carina Nebula', 'Pillars of Creation', 'Lagoon Nebula']) {
    if (name !== 'Carina Nebula') await viewer.getByRole('button', { name }).click();
    await expect(viewer.getByRole('heading')).toHaveText(name);
    await expect(canvas).toBeVisible();
    await viewer.getByRole('button', { name: 'Side', exact: true }).click();
    await expect(viewer.locator('.neb-tag:visible').first()).toBeVisible();
    const cut = viewer.getByRole('button', { name: 'Cutaway' });
    await cut.click();
    await expect(cut).toHaveAttribute('aria-pressed', 'true');
    await cut.click();
    await viewer.getByRole('button', { name: 'Zoom in' }).click();
    await viewer.getByRole('button', { name: 'Reset' }).click();
    await viewer.getByRole('button', { name: 'Telescope image' }).click();
    await expect(viewer.getByRole('img')).toBeVisible();
    await expect(canvas).toBeHidden();
    await viewer.getByRole('button', { name: 'Explore in 3D' }).click();
    await expect(canvas).toBeVisible();
    await viewer.locator('summary').click();
    await expect(viewer.getByRole('link', { name: /View the NASA release/ })).toHaveAttribute(
      'href',
      /^https:\/\/science\.nasa\.gov\/asset\//,
    );
  }
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [id, name] of [
    ['pillars', 'Pillars of Creation'],
    ['lagoon', 'Lagoon Nebula'],
  ] as const) {
    await page.locator('[data-nebula="' + id + '"]').click();
    await expect(viewer.getByRole('heading')).toHaveText(name);
    await expect(canvas).toBeVisible();
    await expect(viewer).not.toHaveClass(/neb-arriving/);
    for (let i = 0; i < 3; i++) await viewer.getByRole('button', { name: 'Zoom out' }).click();
    await expect(viewer).toBeHidden();
    await expect(carina).toBeVisible();
    const [lat, lon, range] = camera();
    expect([lat, lon]).toEqual([latitude, longitude]);
    // Round-tripping the camera vector at galactic distances can shift its length by one ULP.
    expect(Number(range)).toBeCloseTo(Number(distance), 0);
  }
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.locator('[data-destination="nebulae"]').click();
  await expect(canvas).toBeVisible();
  await viewer.getByText('← Back').click();
  await expect(viewer).toBeHidden();
  expect(problems).toEqual([]);
});
