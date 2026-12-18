import type { Locator, Page } from '@playwright/test';
import { test, expect, globeRendered } from './support';
import { swipe } from './touch';

async function middle(canvas: Locator) {
  return canvas.evaluate((el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
}
async function move(
  page: Page,
  canvas: Locator,
  dx: number,
  dy: number,
  second = false,
  spread = 0,
) {
  const { x, y } = await middle(canvas);
  const session = await page.context().newCDPSession(page);
  try {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const offset = second ? 40 + spread * t : 0;
      const touchPoints = [{ id: 1, x: x + dx * t - offset, y: y + dy * t }];
      if (second) touchPoints.push({ id: 2, x: x + dx * t + offset, y: y + dy * t });
      await session.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints,
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}

test('vertical swipes scroll Life over the globe, map, fan and 3D tree @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch gestures');
  await page.goto('./?lineages=globe:dinosaurs@216');
  await globeRendered(page);
  const sheet = page.locator('.lineages-sheet');
  const world = page.getByTestId('lineages-map');
  const group = page.getByRole('group', { name: 'Fossil geography' });
  await expect(world).toHaveAttribute('data-target', /.+/);
  const scrollOver = async (canvas: Locator) => {
    const { x, y } = await middle(canvas);
    const top = await sheet.evaluate((el) => el.scrollTop);
    const dy = await sheet.evaluate((el) => (el.scrollTop > 150 ? 110 : -110));
    await swipe(page, x, y, dy, 10);
    await expect
      .poll(() => sheet.evaluate((el, from) => Math.abs(el.scrollTop - from), top))
      .toBeGreaterThan(45);
  };
  const target = await world.getAttribute('data-target');
  await scrollOver(world);
  expect(await world.getAttribute('data-target')).toBe(target);
  await group.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(world).toHaveCSS('aspect-ratio', '2 / 1');
  await scrollOver(world);
  await scrollOver(page.getByTestId('lineages-canvas'));
  await page.getByRole('button', { name: '3D tree', exact: true }).click();
  const tree = page.getByTestId('depth-canvas');
  await expect(tree).toBeVisible();
  await scrollOver(tree);
  await expect(tree).toHaveAttribute('data-yaw', '-0.700');
});

test('sideways drags rotate, two fingers tilt and pinch without scrolling Life @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch gestures');
  await page.goto('./?lineages=globe:dinosaurs@216');
  await globeRendered(page);
  const globe = page.getByTestId('lineages-map');
  await expect(globe).toHaveAttribute('data-target', /.+/);
  const target = () => globe.getAttribute('data-target');
  const before = await target();
  await move(page, globe, 85, 0);
  await expect.poll(target).not.toBe(before);
  const lat = async () => (await target())?.split(',')[0];
  const tilt = await lat();
  const sheet = page.locator('.lineages-sheet');
  const top = await sheet.evaluate((el) => el.scrollTop);
  await move(page, globe, 0, 80, true);
  await expect.poll(lat).not.toBe(tilt);
  expect(await sheet.evaluate((el) => el.scrollTop)).toBe(top);
  await move(page, globe, 0, 0, true, 50);
  await expect.poll(async () => Number(await globe.getAttribute('data-zoom'))).toBeGreaterThan(1.5);
});
