import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test } from './support';

test('Explore a fossil family in 3D and return to the fan at the same age @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?ma=70.5&layers=fossils&lineages=dinosaurs:38613@70.5');
  await globeRendered(page);
  const heading = page.getByTestId('lineages-focus').getByRole('heading');
  await expect(heading).toHaveText('Tyrannosaurus', { timeout: 20000 });
  await page.getByRole('button', { name: '3D tree', exact: true }).click();
  const canvas = page.getByTestId('depth-canvas');
  await expect(canvas).toHaveAttribute('data-ma', '70.5');
  await expect(page.locator('.depth-caption')).toContainText('Tyrannosauridae');
  await capturePreview(page, 'tyrannosaurus-3d');
  const rotation = await canvas.getAttribute('data-yaw');
  await canvas.press('ArrowRight');
  expect(await canvas.getAttribute('data-yaw')).not.toBe(rotation);
  await canvas.press('Home');
  expect(await canvas.getAttribute('data-yaw')).toBe(rotation);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Tree missing');
  await page.mouse.move(box.x + 100, box.y + 130);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 150, { steps: 5 });
  await page.mouse.up();
  expect(await canvas.getAttribute('data-yaw')).not.toBe(rotation);
  await page.getByRole('button', { name: 'Reset 3D view' }).click();
  const old = page.locator('[data-bin="80"]');
  if (isMobile) await old.tap();
  else await old.click();
  await expect(canvas).toHaveAttribute('data-ma', '80.0');
  await page.getByTestId('lineages-slider').fill('-75');
  await expect(page.locator('.depth-records [aria-pressed=true]')).toHaveCount(0);
  await page.getByTestId('lineages-slider').fill('-70.5');
  await page.getByLabel('Select a genus in 3D').selectOption({ label: 'Albertosaurus' });
  await expect(heading).toHaveText('Albertosaurus');
  await expect(page.getByTestId('lineage-evidence')).toContainText('2 mapped sites');
  await page.reload();
  await globeRendered(page);
  await expect(canvas).toHaveAttribute('data-ma', '70.5');
  await expect(heading).toHaveText('Albertosaurus');
  await page.getByRole('button', { name: '2D fan' }).click();
  await expect(page.getByTestId('lineages-canvas')).toHaveAttribute('data-ma', '70.5');
  await expect(canvas).toBeHidden();
  await expect(heading).toHaveText('Albertosaurus');
  await page.goBack();
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Show this moment on the globe' }).click();
  await expect(page).toHaveURL(/finds=dinosaurs:38607/);
  expect(problems).toEqual([]);
});
