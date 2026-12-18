import { parseLineages } from '../src/data/lineages';
import { crownOf, projection } from '../src/features/treeOfLife/depthLayout';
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
  await page.getByLabel('Select a genus or group in 3D').selectOption({ label: 'Albertosaurus' });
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

test('hollow branch points preview the group and open its subtree @mobile', async ({
  page,
  isMobile,
}) => {
  await page.goto('./?lineages=3d:mammals@192');
  const canvas = page.getByTestId('depth-canvas');
  await expect(canvas).toHaveAttribute('data-ma', '192.0');
  const raw: unknown = await (await page.request.get('./data/time-tree/mammals.json')).json();
  const crown = crownOf(parseLineages(raw), -1);
  const size = await canvas.evaluate((el) => [el.clientWidth, el.clientHeight] as const);
  const frame = projection(crown, { yaw: -0.7, tilt: 0.35, zoom: 1 }, size[0], size[1]);
  const branch = crown.branches.find(
    (b) =>
      b.parent !== null &&
      !b.bins.length &&
      b.node.children.length > 1 &&
      crown.branches.every(
        (other) =>
          other === b ||
          Math.hypot(
            frame.project(b).x - frame.project(other).x,
            frame.project(b).y - frame.project(other).y,
          ) > 10,
      ),
  );
  if (!branch) throw new Error('Missing distinct branch');
  const { x, y } = frame.project(branch);
  const position = { x, y };
  if (isMobile) await canvas.tap({ position });
  else {
    await canvas.hover({ position });
    const preview = page.locator('.depth-preview');
    await expect(preview.locator('strong')).toHaveText(branch.node.name);
    await expect(preview.locator('svg')).toBeVisible();
    await capturePreview(page, 'group-preview');
    await canvas.click({ position });
  }
  await expect(page.locator('.depth-caption strong')).toHaveText(branch.node.name);
  await expect(page.locator('.depth-selection svg')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-ma', '192.0');
});
