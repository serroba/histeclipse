import { atPhoneDensity, collectProblems, expect, globeRendered, test } from './support';
import { capturePreview } from './capturePreview';

// Canvases sized by the screen's pixel ratio, read back or tapped by position: at the phone's
// own density here, where a mix-up of CSS and device pixels would show (#1963).
test.use(atPhoneDensity);

test('switching geography keeps the bat family, timeline and evidence in place @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?lineages=3d:mammals:40675@24');
  await globeRendered(page);
  const world = page.getByTestId('lineages-map');
  const control = page.getByRole('group', { name: 'Fossil geography' });
  const globe = control.getByRole('button', { name: 'Globe' });
  const map = control.getByRole('button', { name: 'Map' });
  const tree = page.getByTestId('depth-canvas');
  await expect(tree).toHaveAttribute('data-ma', '24.0');
  if (isMobile) await globe.tap();
  else await globe.click();
  await expect(globe).toHaveAttribute('aria-pressed', 'true');
  await expect(world).toHaveCSS('aspect-ratio', '1 / 1');
  await expect(page.locator('.lineages-map-caption')).toContainText('Lasiurus · No recorded finds');
  await world.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
  });
  await capturePreview(page, 'bat-globe');
  const first = await world.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await world.press('ArrowRight');
  expect((await world.evaluate((el: HTMLCanvasElement) => el.toDataURL())) === first).toBe(false);
  await world.press('Home');
  await page.getByTestId('lineages-slider').fill('-10');
  await expect(tree).toHaveAttribute('data-ma', '10.0');
  await expect(world).toHaveAttribute('data-ma', '10.0');
  await expect(page.locator('.lineages-map-caption')).toContainText('Lasiurus · 1 site');
  await expect(page).toHaveURL(/lineages=globe:3d:mammals:40675(?:%40|@)10/);
  await page.reload();
  await globeRendered(page);
  await expect(globe).toHaveAttribute('aria-pressed', 'true');
  await expect(world).toHaveAttribute('data-ma', '10.0');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const point = await world.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
    const rect = el.getBoundingClientRect();
    return { x: rect.width / 2, y: rect.height / 2 };
  });
  if (isMobile) await world.tap({ position: point });
  else await world.click({ position: point });
  await expect(page).toHaveURL(/40675(?:%40|@)10(?:%7E|~)0/);
  await map.click();
  await expect(world).toHaveCSS('aspect-ratio', '2 / 1');
  await expect(tree).toHaveAttribute('data-ma', '10.0');
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Lasiurus');
  await page.goBack();
  await expect(globe).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '2D fan' }).click();
  await expect(globe).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lineages-canvas')).toHaveAttribute('data-ma', '10.0');
  expect(problems).toEqual([]);
});

test('the shared clock plays through projection changes and dragging leaves the selection alone @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?lineages=3d:dinosaurs:38613@80~0');
  await globeRendered(page);
  const world = page.getByTestId('lineages-map');
  const group = page.getByRole('group', { name: 'Fossil geography' });
  const play = page.getByTestId('lineages-play');
  await expect(world).toHaveAttribute('data-ma', '80.0');
  await play.click();
  await group.getByRole('button', { name: 'Globe' }).click();
  await expect(world).toHaveCSS('aspect-ratio', '1 / 1');
  const at = await world.getAttribute('data-ma');
  await expect(world).not.toHaveAttribute('data-ma', at ?? '80.0');
  await play.click();
  await world.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
  });
  const paused = await world.getAttribute('data-ma');
  const box = await world.boundingBox();
  if (!box) throw new Error('No fossil globe');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 4, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await group.getByRole('button', { name: 'Map' }).click();
  await expect(world).toHaveCSS('aspect-ratio', '2 / 1');
  expect(await world.getAttribute('data-ma')).toBe(paused);
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Tyrannosaurus');
  await expect(page).toHaveURL(/38613%40[\d.]+%7E0/);
});

test('Earth and Life share a place and time across a polar orbit @mobile', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=70.5&scale=all&layers=fossils&cam=50,-80,3&finds=dinosaurs:38613');
  await globeRendered(page);
  const mode = page.getByRole('group', { name: 'Perspective', exact: true });
  const earth = page.getByTestId('globe');
  const local = page.getByTestId('lineages-map');
  await expect(earth).toHaveAttribute('data-target', '50.0,-80.0');
  await capturePreview(page, 'earth-perspective');
  await mode.getByRole('button', { name: 'All groups', exact: true }).click();
  await expect(local).toHaveAttribute('data-target', '50.0,-80.0');
  await expect(local).toHaveAttribute('data-terrain-ma', '70');
  await local.press('ArrowUp');
  await expect(local).toHaveAttribute('data-target', '65.0,-80.0');
  await local.press('+');
  await expect(local).toHaveAttribute('data-zoom', /^1\.47/);
  await expect(local).toHaveAttribute('data-detail-grid', '3601×1801');
  await local.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
  });
  await capturePreview(page, 'life-north');
  await mode.getByRole('button', { name: 'Earth', exact: true }).click();
  await expect(earth).toHaveAttribute('data-target', '65.0,-80.0');
  await expect(page).toHaveURL(/ma=70\.5/);
  await expect(earth).toHaveAttribute('data-distance', /^2\.2/);
  await mode.getByRole('button', { name: 'All groups', exact: true }).click();
  await expect(local).toHaveAttribute('data-target', '65.0,-80.0');
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Tyrannosaurus');
  expect(problems).toEqual([]);
});

test('the dinosaur globe keeps moving inside a single terrain interval during playback @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?lineages=globe:dinosaurs@220');
  await globeRendered(page);
  const globe = page.getByTestId('lineages-map');
  const play = page.getByTestId('lineages-play');
  await expect(globe).toHaveAttribute('data-terrain-ma', '220');
  await expect(globe).toHaveCSS('aspect-ratio', '1 / 1');
  await play.click();
  await expect(globe).toHaveAttribute('data-playback', 'true');
  await expect(page.getByTestId('lineages-slider')).toHaveAttribute('step', '0.01');
  const block = /\/paleodem\/\d+\.webp$/;
  await page.route(block, (route) => route.abort());
  const frames = await globe.evaluate(async (canvas: HTMLCanvasElement) => {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 36;
    const pen = sample.getContext('2d', { willReadFrequently: true });
    if (!pen) throw new Error('No canvas');
    const ages = new Map<string, Set<string>>();
    for (let i = 0; i < 36; i++) {
      await new Promise(requestAnimationFrame);
      const age = canvas.dataset['terrainMa'] ?? '';
      const images = ages.get(age) ?? new Set<string>();
      pen.drawImage(canvas, 0, 0, 36, 36);
      images.add(sample.toDataURL());
      ages.set(age, images);
    }
    return Math.max(...Array.from(ages.values(), (images) => images.size));
  });
  expect(frames).toBeGreaterThan(3);
  await page.unroute(block);
  await play.click();
  await expect(globe).not.toHaveAttribute('data-playback');
  await expect(page.getByTestId('lineages-slider')).toHaveAttribute('step', '0.5');
  await expect(globe).toHaveAttribute('data-grid', '1801×901');
});
