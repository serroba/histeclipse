import { atPhoneDensity, test, expect, globeRendered, collectProblems } from './support';
import { capturePreview } from './capturePreview';

// Canvases sized by the screen's pixel ratio, read back or tapped by position: at the phone's
// own density here, where a mix-up of CSS and device pixels would show (#1963).
test.use(atPhoneDensity);
test('explore native relief around a fossil without changing the shared timeline @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?lineages=3d:mammals:40675@10~0');
  await globeRendered(page);
  const map = page.getByTestId('lineages-map');
  const tools = page.locator('.map-tools');
  const zoom = tools.getByRole('button', { name: 'Zoom map in' });
  await expect(map).toHaveAttribute('data-grid', '1801×901', { timeout: 20000 });
  const small = await map.boundingBox();
  await tools.getByText('Expand').click();
  const large = await map.boundingBox();
  if (!small || !large) throw new Error('Missing map');
  expect(large.width * large.height).toBeGreaterThan(small.width * small.height);
  if (isMobile) await zoom.tap();
  else await zoom.click();
  await zoom.click();
  await expect(tools).toContainText('2.3×');
  if (
    await map.evaluate((el: HTMLCanvasElement) => Math.max(el.width, 2 * el.height) * 2.25 >= 1800)
  ) {
    await expect(map).toHaveAttribute('data-detail-grid', '3601×1801');
  }
  await expect(map).not.toHaveAttribute('data-blending', 'true');
  await capturePreview(page, 'native-fossil-map');
  const image = () => map.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const initial = await image();
  const switcher = page.getByRole('group', { name: 'Fossil geography' });
  await switcher.getByRole('button', { name: 'Globe' }).click();
  await expect(map).toHaveCSS('aspect-ratio', '1 / 1');
  expect((await map.boundingBox())?.width).toBe(large.width);
  await switcher.getByRole('button', { name: 'Map' }).click();
  await expect(map).toHaveCSS('aspect-ratio', '2 / 1');
  expect((await image()) === initial).toBe(true);
  await map.press('ArrowRight');
  expect((await image()) === initial).toBe(false);
  await page.getByTestId('lineages-slider').fill('-5');
  await expect(map).toHaveAttribute('data-ma', '5.0');
  await expect(map).toHaveAttribute('data-grid', '1801×901');
  await expect(tools).toContainText('2.3×');
  await tools.getByText('Fit', { exact: true }).click();
  await expect(tools).toContainText('1×');
  await expect(tools).toContainText('Expand');
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Lasiurus');
  expect(problems).toEqual([]);
});
