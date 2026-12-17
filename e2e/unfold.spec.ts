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
