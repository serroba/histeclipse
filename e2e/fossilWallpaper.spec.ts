import type { Page } from '@playwright/test';
import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test } from './support';

const link = './?ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613';

async function openTree(page: Page) {
  await page.goto(link);
  await globeRendered(page);
  const tree = page.getByRole('group', { name: 'Fossil branches' });
  await tree.getByRole('button', { name: 'Unfold Tyrannosaurus' }).click();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await expect(tree).not.toHaveClass(/has-wallpaper/);
  const crown = tree.getByTestId('sky-depth-canvas');
  const terrain = tree.getByTestId('fossil-wallpaper');
  const clock = tree.getByRole('group', { name: '3D tree timeline' });
  return { tree, crown, terrain, clock };
}

test('the 2D background follows the 3D tree across sites and geological periods @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const { tree, crown, terrain, clock } = await openTree(page);
  const world = page.getByTestId('globe');
  const globe = world.locator('canvas').first();
  const earth = await globe.elementHandle();
  const branches = await crown.elementHandle();
  await crown.press('ArrowLeft');
  await expect(crown).toHaveAttribute('data-yaw', '-0.900');
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  await expect(tree).toHaveClass(/has-wallpaper/);
  await expect(terrain).toBeVisible();
  await expect(terrain).toHaveAttribute('data-terrain-ma', '70');
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await expect(crown).toHaveAttribute('data-yaw', '-0.900');
  expect(await crown.evaluate((el, before) => el === before, branches)).toBe(true);
  const thread = tree.locator('.fossil-thread');
  await expect(thread).toBeVisible();
  await capturePreview(page, 'map-sky');

  await tree.getByRole('button', { name: 'Follow Carnotaurus' }).click();
  await expect(world).toHaveAttribute('data-target', '-45.2,-56.3');
  await expect(tree.getByRole('button', { name: 'Land at Carnotaurus' })).toBeVisible();
  await expect(thread).toBeVisible();
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await capturePreview(page, 'map-sky-south');

  await clock.getByRole('button', { name: /^Jurassic,/ }).click();
  await expect(crown).toHaveAttribute('data-ma', '201.4');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '200');
  await expect(terrain).not.toHaveAttribute('data-blending', 'true');
  await expect(thread).toBeHidden();
  await expect(tree.locator('.sky-gap')).toContainText('No mapped Carnotaurus');
  await capturePreview(page, 'map-sky-gap');

  await tree.getByRole('button', { name: 'Globe', exact: true }).click();
  await expect(tree).not.toHaveClass(/has-wallpaper/);
  await expect(crown).toHaveAttribute('data-ma', '201.4');
  await expect(crown).toHaveAttribute('data-yaw', '-0.900');
  await expect(world).toHaveAttribute('data-target', '-45.2,-56.3');
  expect(await globe.evaluate((el, before) => el === before, earth)).toBe(true);
  expect(await crown.evaluate((el, before) => el === before, branches)).toBe(true);
  expect(problems).toEqual([]);
});

test('the map follows playback and Whole planet restores Earth with reduced motion @mobile', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { tree, crown, terrain, clock } = await openTree(page);
  await tree.getByRole('button', { name: '2D map', exact: true }).press('Enter');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '70');
  await clock.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(terrain).not.toHaveAttribute('data-terrain-ma', '70');
  await clock.getByRole('button', { name: 'Pause', exact: true }).click();
  await clock.getByRole('slider').fill('-69.1');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '70');
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await tree.getByRole('button', { name: 'Whole planet' }).click();
  await expect(tree).not.toHaveClass(/in-flight|has-wallpaper/);
  await expect(crown).toBeHidden();
  await expect(page.getByTestId('globe')).toBeVisible();
  await expect(page).toHaveURL(/ma=69\.1/);
});

test('the site stays registered to the map when panning and rotating a phone @mobile', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 360, height: 640 });
  const { tree, terrain } = await openTree(page);
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  await expect(tree).toHaveClass(/has-wallpaper/);
  const strip = tree.getByRole('region', { name: 'Ancient Earth map' });
  const marker = tree.locator('.fossil-thread circle');
  const error = () =>
    terrain.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const pin = document.querySelector('.fossil-thread circle')?.getBoundingClientRect();
      if (!pin) return Infinity;
      return Math.hypot(
        pin.x + pin.width / 2 - (box.x + (box.width * (180 - 77.8)) / 360),
        pin.y + pin.height / 2 - (box.y + (box.height * (90 - 53)) / 180),
      );
    });
  await expect.poll(error).toBeLessThan(1);
  await capturePreview(page, 'map-phone');
  await strip.evaluate((el) => {
    el.scrollLeft += 200;
  });
  await expect(marker).toBeHidden();
  await tree.getByRole('button', { name: /Centre on Tyrannosaurus/ }).click();
  await expect.poll(error).toBeLessThan(1);
  await expect
    .poll(() => marker.evaluate((el) => Number(el.getAttribute('cx'))))
    .toBeCloseTo(180, 0);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(error).toBeLessThan(1);
  await capturePreview(page, 'map-landscape');
  await tree.getByRole('button', { name: 'Globe', exact: true }).click();
  await expect(tree).not.toHaveClass(/has-wallpaper/);
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  await expect(tree).toHaveClass(/has-wallpaper/);
  await page.keyboard.press('Escape');
  await expect(tree).not.toHaveClass(/in-flight|has-wallpaper/);
  await expect(tree.getByRole('button', { name: 'Unfold Tyrannosaurus' })).toBeVisible();
});

test('a continuous scrub moves both the tree and the terrain before release @mobile', async ({
  page,
}) => {
  test.slow();
  const { tree, clock, crown, terrain } = await openTree(page);
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  await expect(tree).toHaveClass(/has-wallpaper/);
  const slider = clock.getByRole('slider');
  await slider.fill('-100');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '100');
  const result = await slider.evaluate(async (input: HTMLInputElement) => {
    const tree = document.querySelector<HTMLElement>('[data-testid="sky-depth-canvas"]');
    const map = document.querySelector<HTMLElement>('[data-testid="fossil-wallpaper"]');
    const seen = new Set<string>();
    let treeUpdates = 0;
    for (let i = 0; i < 105; i++) {
      await new Promise(requestAnimationFrame);
      const ma = 100 + Math.min(i, 120 - i) / 2;
      input.value = String(-ma);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (tree?.dataset['ma'] === ma.toFixed(1)) treeUpdates++;
      const at = map?.dataset['terrainMa'];
      if (at !== undefined) seen.add(at);
    }
    return { treeUpdates, steps: seen.size };
  });
  expect(result.treeUpdates).toBeGreaterThan(90);
  expect(result.steps).toBeGreaterThan(2);
  await expect(crown).toHaveAttribute('data-ma', '108.0');
  await expect(terrain).not.toHaveAttribute('data-scrubbing', 'true');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '110');
  await expect(terrain).toHaveAttribute('data-detail-grid', '3601×1801');
});

test('terrain pixels follow a reversal while every new elevation grid is held back @mobile', async ({
  page,
}) => {
  test.slow();
  const { tree, clock, terrain } = await openTree(page);
  const sheet = page.waitForResponse('**/paleodem/scrub.webp');
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  await (await sheet).finished();
  await expect(terrain).toHaveAttribute('data-detail-grid', '3601×1801');
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/paleodem\/\d+\.webp$/, async (route) => {
    await held;
    await route.continue();
  });
  try {
    const frames = await clock.getByRole('slider').evaluate(async (input: HTMLInputElement) => {
      const map = document.querySelector<HTMLCanvasElement>('[data-testid="fossil-wallpaper"]');
      const sample = document.createElement('canvas');
      sample.width = 48;
      sample.height = 24;
      const ctx = sample.getContext('2d', { willReadFrequently: true });
      if (!map || !ctx) throw new Error('Missing terrain');
      const images = new Set<string>();
      for (let i = 0; i <= 80; i++) {
        await new Promise(requestAnimationFrame);
        input.value = String(-(70 + Math.min(i, 100 - i)));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (i % 5 || map.dataset['scrubbing'] !== 'true') continue;
        ctx.drawImage(map, 0, 0, 48, 24);
        images.add(sample.toDataURL());
      }
      return images.size;
    });
    expect(frames).toBeGreaterThan(3);
    await expect(terrain).toHaveAttribute('aria-busy', 'true');
    await expect(terrain).toHaveAttribute('data-terrain-ma', '90');
    await expect(terrain).not.toHaveAttribute('data-detail-grid');
  } finally {
    release();
  }
  await expect(terrain).toHaveAttribute('data-detail-grid', '3601×1801');
  await expect(terrain).toHaveAttribute('data-terrain-ma', '90');
});
