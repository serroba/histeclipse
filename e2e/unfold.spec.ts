import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test } from './support';

const link = './?ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613';

test('lift Tyrannosaurus and land at Carnotaurus on the same Earth @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto(link);
  await globeRendered(page);
  const world = page.getByTestId('globe');
  const original = await world.locator('canvas').first().elementHandle();
  const tree = page.getByRole('group', { name: 'Fossil branches' });
  const rex = tree.getByRole('button', { name: 'Unfold Tyrannosaurus' });
  await expect(rex).toBeVisible();
  await capturePreview(page, 'before-unfold');
  if (isMobile) await rex.tap();
  else await rex.click();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await expect(tree.locator('.unfold-heading option')).toHaveCount(1);
  await expect(tree).toContainText('Cretaceous · 69.1 Ma');
  await expect(tree).toContainText('Averostra');
  await expect(tree.locator('.fossil-thread')).toBeVisible();
  await capturePreview(page, 'branches');
  await tree.getByRole('button', { name: 'Follow Carnotaurus' }).click();
  await expect(world).toHaveAttribute('data-target', '-45.2,-56.3');
  await expect(tree.locator('.fossil-thread')).toBeVisible();
  await capturePreview(page, 'chubut');
  await tree.getByRole('button', { name: 'Land at Carnotaurus' }).click();
  await expect(tree).toHaveAttribute('data-depth', '0.000');
  await expect(page).toHaveURL(/ma=69\.1/);
  await expect(page).toHaveURL(/finds=dinosaurs:54533/);
  await expect(tree.getByRole('button', { name: 'Unfold Carnotaurus' })).toBeVisible();
  expect(
    await world
      .locator('canvas')
      .first()
      .evaluate((el, started) => el === started, original),
  ).toBe(true);
  await capturePreview(page, 'after-unfold');
  expect(problems).toEqual([]);
});

test('pulling stops between Earth and the tree and reverses without changing age @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto(link);
  await globeRendered(page);
  const tree = page.locator('.fossil-entry');
  const pin = tree.getByRole('button', { name: 'Unfold Tyrannosaurus' });
  await expect(pin).toBeVisible();
  const start = await pin.boundingBox();
  if (!start) throw Error('Missing entry');
  const x = start.x + start.width / 2,
    y = start.y + start.height - 22;
  const range = await page.evaluate(() => innerHeight * 0.23);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - range * 0.56, { steps: 6 });
  await page.mouse.up();
  await expect(tree).toHaveAttribute('data-depth', /^0\.5/);
  await expect(tree.getByRole('button', { name: 'Follow Triceratops' })).toBeVisible();
  const picker = tree.getByRole('combobox', { name: 'Explore a genus in this interval' });
  await expect(picker.locator('option:checked')).toHaveText('Tyrannosaurus');
  await expect(picker).toContainText('Tarbosaurus');
  await capturePreview(page, 'between');
  await expect(tree).toHaveAttribute('data-depth', /^0\.5/);
  await page.keyboard.press('Escape');
  await expect(tree).not.toHaveClass(/in-flight/);
  await expect(page).toHaveURL(/ma=69\.1/);
});

test('a real fossil site card unfolds over the live globe with reduced motion @mobile', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(link);
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore fossils in 2D and 3D', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Fossil explorer' });
  await map.getByRole('button', { name: '2D map' }).click();
  const browse = map.getByRole('button', { name: /Browse finds/ });
  if (await browse.isVisible()) await browse.click();
  await map.getByRole('searchbox').fill('Tyrannosaurus');
  await map.locator('[data-record^="lineage:"]').first().press('Enter');
  await page
    .getByTestId('marker-card')
    .getByRole('button', { name: 'Enter the tree through Tyrannosaurus' })
    .click();
  const tree = page.locator('.fossil-entry');
  await expect(map).toBeHidden();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await tree.getByRole('button', { name: /Site .* of 5/ }).click();
  await expect(tree.getByRole('button', { name: /Site 2 of 5/ })).toBeVisible();
  await tree.getByRole('button', { name: 'Follow Triceratops' }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-target', '49.6,-80.0');
  await tree.getByRole('button', { name: 'Land at Triceratops' }).press('Enter');
  await expect(tree).not.toHaveClass(/in-flight/);
});

test('orbiting Earth inside a mammal branch and landing on its fossil @mobile', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?ma=10&scale=all&layers=fossils&cam=43.1,-97.4,3&finds=mammals:40675');
  await globeRendered(page);
  const world = page.getByTestId('globe');
  const tree = page.locator('.fossil-entry');
  await tree.getByRole('button', { name: 'Unfold Lasiurus' }).click();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await capturePreview(page, 'bat-branches');
  const box = await world.boundingBox();
  if (!box) throw Error('No globe');
  const x = box.width * 0.34,
    y = box.height * 0.82;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 65, { steps: 6 });
  await page.mouse.up();
  await expect(world).not.toHaveAttribute('data-target', '43.1,-97.4');
  await tree.getByRole('button', { name: 'Land at Lasiurus' }).click();
  await expect(world).toHaveAttribute('data-target', '43.1,-97.4');
  await expect(tree.getByRole('button', { name: 'Unfold Lasiurus' })).toBeVisible();
});

test('the 3D tree spans a fossil gap, plays on Earth and fits the planet from close up @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto(link.replace('-77.8,3', '-77.8,1.65'));
  await globeRendered(page);
  const world = page.getByTestId('globe');
  const original = await world.locator('canvas').first().elementHandle();
  const tree = page.locator('.fossil-entry');
  await tree.getByRole('button', { name: 'Unfold Tyrannosaurus' }).click();
  const crown = tree.getByTestId('sky-depth-canvas');
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await crown.press('ArrowLeft');
  await expect(crown).toHaveAttribute('data-yaw', '-0.900');
  await tree.getByRole('button', { name: 'Family', exact: true }).click();
  await expect(tree.locator('.depth-caption strong')).toHaveText('Tyrannosauridae');
  await capturePreview(page, 'sky-family');
  await tree.getByRole('button', { name: 'Whole group' }).click();
  const clock = tree.getByRole('group', { name: '3D tree timeline' });
  await clock.getByRole('button', { name: /^Jurassic,/ }).click();
  await expect(crown).toHaveAttribute('data-ma', '201.4');
  await expect(page).toHaveURL(/ma=201\.4/);
  await expect(tree.locator('.fossil-thread')).toBeHidden();
  await expect(tree.locator('.sky-gap')).toContainText('No mapped Tyrannosaurus');
  await capturePreview(page, 'sky-gap');
  await tree.getByRole('button', { name: 'Return to 69.1 Ma' }).click();
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await expect(tree.getByRole('button', { name: 'Land at Tyrannosaurus' })).toBeVisible();
  await clock.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(crown).not.toHaveAttribute('data-ma', '69.1');
  await clock.getByRole('button', { name: 'Pause' }).click();
  const slider = clock.getByRole('slider');
  await slider.fill('-69.1');
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await tree.getByRole('button', { name: 'Whole planet' }).click();
  await expect(tree).not.toHaveClass(/in-flight/);
  await expect(crown).toBeHidden();
  await expect(page).toHaveURL(/ma=69\.1/);
  await expect
    .poll(async () => Number(await world.getAttribute('data-distance')))
    .toBeGreaterThan(3);
  await capturePreview(page, 'whole-planet');
  const cells = world.locator('.fossil-cell');
  await expect(cells.first()).toBeAttached();
  const firstInterval = await cells.count();
  const familyTree = page
    .getByRole('group', { name: 'Perspective' })
    .getByRole('button', { name: 'Family tree', exact: true });
  await familyTree.click();
  await expect(crown).toHaveAttribute('data-ma', '69.1');
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await slider.fill('-150');
  await expect(tree.locator('.sky-gap')).toBeVisible();
  // Hidden labels stay untouched until the globe returns with the latest interval.
  await expect(cells).toHaveCount(firstInterval);
  await tree.getByRole('button', { name: 'Whole planet' }).click();
  await expect(tree).not.toHaveClass(/in-flight/);
  await expect(cells).not.toHaveCount(firstInterval);
  await expect(cells.first()).toBeAttached();
  await familyTree.click();
  await expect(crown).toBeVisible();
  await expect(crown).toHaveAttribute('data-ma', '150.0');
  await expect(tree.locator('.sky-gap')).toBeVisible();
  await expect(page).toHaveURL(/ma=150/);
  expect(
    await world
      .locator('canvas')
      .first()
      .evaluate((canvas, from) => canvas === from, original),
  ).toBe(true);
  expect(problems).toEqual([]);
});

test('the planet control and tree survive rotating a small phone @mobile', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(link);
  await globeRendered(page);
  const tree = page.locator('.fossil-entry');
  await tree.getByRole('button', { name: 'Unfold Tyrannosaurus' }).click();
  const planet = tree.getByRole('button', { name: 'Whole planet' });
  const canvas = tree.getByTestId('sky-depth-canvas');
  for (const size of [
    { width: 360, height: 640 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    await expect(canvas).toBeVisible();
    await expect(planet).toBeInViewport({ ratio: 1 });
    await tree.getByRole('button', { name: 'Family', exact: true }).click();
    await expect(tree.locator('.depth-caption strong')).toHaveText('Tyrannosauridae');
    await capturePreview(page, 'sky-' + String(size.width));
    await tree.getByRole('button', { name: 'Whole group' }).click();
  }
  await planet.click();
  await expect(tree).not.toHaveClass(/in-flight/);
  await expect(canvas).toBeHidden();
});

test('a selected fossil leads straight to its tree and back to its find @mobile', async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 393, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  await page.goto(
    './?ma=122.5&scale=all&layers=fossils,flowers&cam=43.8,117,4.6&finds=dinosaurs:119300',
  );
  await globeRendered(page);
  const focus = page.getByRole('group', { name: 'Perspective', exact: true });
  const family = focus.getByRole('button', { name: 'Family tree' });
  await expect(family).toBeVisible();
  await expect(focus).toContainText('Vescornis');
  const chart = page.getByTestId('flower-figure');
  await expect(chart).toBeAttached();
  await expect(chart).toBeHidden();
  const handle = page.locator('.deep-handle');
  await handle.click();
  await expect(chart).toBeVisible();
  await handle.click();
  await expect(chart).toBeHidden();
  const free = await page.evaluate(() => {
    const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? innerHeight;
    const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? 0;
    return (bottom - top) / innerHeight;
  });
  expect(free).toBeGreaterThan(0.5);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(chart).toBeHidden();
  await expect(page.locator('.deep-slider')).toBeInViewport();
  await page.setViewportSize({ width: 393, height: 844 });
  await family.click();
  const sky = page.getByTestId('sky-depth-canvas');
  await expect(sky).toBeInViewport();
  await expect(page.locator('.fossil-sky .depth-caption em')).toHaveText('Vescornis');
  await expect(sky).toHaveAttribute('data-ma', '122.5');
  await page.locator('.sky-clock input').fill('-100');
  await expect(page.locator('.sky-gap')).toContainText('No mapped Vescornis');
  await page.getByRole('button', { name: 'Whole planet' }).click();
  await expect(focus).toContainText('No mapped finds');
  await focus.getByRole('button', { name: 'Return to 122.5 Ma' }).click();
  await expect(page.getByRole('button', { name: 'Unfold Vescornis' })).toBeVisible();
  await expect(page).toHaveURL(/ma=122\.5/);
  await focus.getByRole('button', { name: 'Stop marking Vescornis' }).click();
  await expect(chart).toBeHidden();
  await handle.click();
  await expect(chart).toBeVisible();
  await page.locator('.hud-fold').click();
  await expect(focus.getByRole('button', { name: 'Life', exact: true })).toBeVisible();
  expect(problems).toEqual([]);
});
