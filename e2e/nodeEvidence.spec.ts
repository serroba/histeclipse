import type { Locator, Page } from '@playwright/test';
import { swipe } from './touch';
import { parseLineages } from '../src/data/lineages';
import { crownOf, projection } from '../src/features/treeOfLife/depthLayout';
import { collectProblems, expect, globeRendered, test } from './support';

async function open(page: Page, link: string) {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Use the actual picture metadata and credits, with an offline stand-in for the pixels.
  await page.route(
    /^https:\/\/(images\.phylopic\.org|api\.gbif\.org|(upload|thumb)\.wikimedia\.org)\//,
    (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"/>',
      }),
  );
  await page.goto(link);
  await globeRendered(page);
  return problems;
}

/** Locate the hollow family node or a dated bead on the actual canvas at this screen size. */
async function pick(page: Page, canvas: Locator, isMobile: boolean, ma?: number) {
  const raw: unknown = await (await page.request.get('./data/time-tree/dinosaurs.json')).json();
  const lines = parseLineages(raw);
  const crown = crownOf(
    lines,
    lines.nodes.findIndex((n) => n.name === 'Lufengosaurus'),
  );
  const branch =
    ma === undefined ? crown.branches[0] : crown.tips.find((b) => b.node.name === 'Lufengosaurus');
  if (!branch) throw new Error('Missing fossil branch');
  const [width, height] = await canvas.evaluate((el) => [el.clientWidth, el.clientHeight] as const);
  const frame = projection(crown, { yaw: -0.7, tilt: 0.35, zoom: 1 }, width, height);
  const { x, y } = frame.project({ ...branch, ma: ma ?? branch.ma });
  const position = { x, y };
  if (isMobile) await canvas.tap({ position });
  else await canvas.click({ position });
}

test('a fossil bead opens its photo, credit and dating evidence over the same ancient map @acceptance @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = await open(
    page,
    './?ma=170&scale=all&layers=fossils&cam=30.6,110.3,3&finds=dinosaurs:38641',
  );
  const tree = page.getByRole('group', { name: 'Fossil branches' });
  await tree.getByRole('button', { name: 'Unfold Lufengosaurus' }).click();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await tree.getByRole('button', { name: 'Family', exact: true }).click();
  await tree.getByRole('button', { name: '2D map', exact: true }).click();
  const canvas = tree.getByTestId('sky-depth-canvas');
  const panel = tree.locator('aside[aria-label="Fossil evidence"]');
  await expect(canvas).toHaveAttribute('data-ma', '170.0');
  await expect(tree.locator('.depth-caption')).toContainText('Massospondylidae');
  await expect(panel).toBeHidden();
  await pick(page, canvas, isMobile, 195);
  await expect(canvas).toHaveAttribute('data-ma', '195.0');
  await expect(panel.getByRole('heading', { name: 'Lufengosaurus', exact: true })).toBeVisible();
  await expect(panel.locator('a[href*="taxon_no=38641"]')).toBeVisible();
  await expect(panel.locator('img[src*="Lufengosaurus_huenei_holotype"]')).toBeVisible();
  await expect(panel.getByRole('link', { name: /Jonathan Chen, CC BY 4.0/ })).toHaveAttribute(
    'href',
    /commons\.wikimedia\.org\/wiki\/File:Lufengosaurus_huenei_holotype\.jpg/,
  );
  await panel.getByRole('button', { name: /^How was this dated\?/ }).click();
  const method = page.locator('.marker-card[open]');
  await expect(method.getByRole('heading')).toHaveText(
    'How was this dated? Fossils in their layers',
  );
  if (isMobile) {
    const grip = method.locator('.sheet-toggle');
    const box = await grip.boundingBox();
    if (!box) throw new Error('Missing evidence grip');
    await swipe(page, box.x + box.width / 2, box.y + box.height / 2, 120);
    await expect(method).toHaveAttribute('data-position', 'map');
    await expect(canvas).toHaveAttribute('data-ma', '195.0');
    await grip.tap();
    await expect(method).toHaveAttribute('data-position', 'half');
  }
  await method.getByRole('button', { name: 'Back to Lufengosaurus' }).click();
  await expect(method).toBeHidden();
  await panel.getByRole('button', { name: 'Close fossil evidence' }).click();
  await expect(panel).toBeHidden();
  await expect(tree).toHaveClass(/has-wallpaper/);
  await expect(tree.getByTestId('fossil-wallpaper')).toHaveAttribute('data-terrain-ma', '195');
  await expect(canvas).toHaveAttribute('data-ma', '195.0');
  await canvas.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-yaw', '-0.500');
  expect(problems).toEqual([]);
});

test('the catalogue opens a selected genus with the keyboard and a hollow family node by touch or click @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = await open(page, './?lineages=3d:dinosaurs:38641@170');
  const canvas = page.getByTestId('depth-canvas');
  await expect(canvas).toHaveAttribute('data-ma', '170.0');
  const tree = page.locator('.depth-root').filter({ has: canvas });
  const panel = tree.locator('aside[aria-label="Fossil evidence"]');
  const evidence = tree.getByRole('button', { name: 'View fossil evidence' });
  if (isMobile) await evidence.tap();
  else await evidence.press('Enter');
  await expect(panel.getByRole('heading', { name: 'Lufengosaurus', exact: true })).toBeVisible();
  await panel.getByRole('button', { name: 'Close fossil evidence' }).click();
  await pick(page, canvas, isMobile);
  await expect(panel.getByRole('heading', { name: 'Massospondylidae', exact: true })).toBeVisible();
  await expect(panel.locator('a[href*="taxon_no=56621"]')).toBeVisible();
  await expect(panel.locator('a[href*="taxon_no=38641"]')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Close fossil evidence' }).click();
  await expect(panel).toBeHidden();
  await expect(canvas).toHaveAttribute('data-ma', '170.0');
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText(
    'Massospondylidae',
  );
  const picker = tree.getByLabel('Select a genus or group in 3D');
  await picker.selectOption({ label: 'Lufengosaurus' });
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Lufengosaurus');
  await picker.selectOption({ label: 'Massospondylidae' });
  await evidence.press('Enter');
  await expect(panel.getByRole('heading', { name: 'Massospondylidae', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(canvas).toBeVisible();
  expect(problems).toEqual([]);
});
