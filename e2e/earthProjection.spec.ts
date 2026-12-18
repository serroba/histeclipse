import type { Page } from '@playwright/test';
import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeCentre, globeRendered, test } from './support';
import { press } from './touch';

// Keep the phone layout and touch controls at one pixel per CSS pixel. These
// journeys check position and time, not texture resolution on software WebGL.
test.use({ deviceScaleFactor: 1 });

function projection(page: Page) {
  const controls = page.getByRole('group', { name: 'Earth projection' });
  return {
    world: page.getByTestId('globe'),
    globe: controls.getByRole('button', { name: 'Globe', exact: true }),
    map: controls.getByRole('button', { name: 'Map', exact: true }),
    curve: controls.getByRole('slider', { name: 'Earth curvature' }),
  };
}

test('pan a modern coastline on the flat map and refold the same Earth there @acceptance @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?t=2024-04-08T18:17&layers=&cam=-33.9,151.2,1.7');
  await globeRendered(page);
  const { world, map, globe } = projection(page);
  const canvas = world.locator(':scope > canvas').first();
  const original = await canvas.elementHandle();
  await expect(world).toHaveAttribute('data-target', '-33.9,151.2');
  if (isMobile) await map.tap();
  else await map.press('Enter');
  await expect(world).toHaveAttribute('data-flat', '1.000');
  await expect(page).toHaveURL(/[?&]projection=map(&|$)/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(world).toHaveAttribute('data-target', '-33.9,151.2');
  await expect(world).toHaveAttribute('data-distance', '1.70');
  const { x, y } = await globeCentre(page);
  if (isMobile) {
    // Pan and lift at rest. A synthetic fling can swallow the next real tap
    // when the browser is still processing touch events on a slow GPU.
    const finger = await press(page, x, y);
    await finger.move(48);
    await finger.lift();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 48, { steps: 4 });
    await page.mouse.up();
  }
  await expect(world).not.toHaveAttribute('data-target', '-33.9,151.2');
  const target = await world.getAttribute('data-target');
  if (target === null) throw Error('Missing camera target after panning');
  expect(Number(target.split(',')[0])).toBeGreaterThan(-33.9);
  await capturePreview(page, 'earth-projection-map');
  if (isMobile) await globe.tap();
  else await globe.press('Enter');
  await expect(world).toHaveAttribute('data-flat', '0.000');
  await expect(world).toHaveAttribute('data-target', target);
  await expect(page).not.toHaveURL(/[?&]projection=map(&|$)/);
  await expect(world).toHaveAttribute('data-distance', '1.70');
  expect(await canvas.evaluate((current, start) => current === start, original)).toBe(true);
  expect(problems).toEqual([]);
});

test('scrub and reverse a partial unfold without losing the camera or age @mobile', async ({
  page,
}) => {
  test.slow();
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  await page.goto('./?ma=150&scale=all&layers=&cam=42,13,2.2');
  await globeRendered(page);
  const { world, map, globe, curve } = projection(page);
  await expect(curve).toBeInViewport();
  const box = await curve.boundingBox();
  if (!box) throw Error('Missing projection slider');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, y, { steps: 3 });
  await expect(world).toHaveAttribute('data-flat', /^0\.[456]/);
  await page.mouse.move(box.x + 3, y);
  await page.mouse.up();
  await expect(world).toHaveAttribute('data-flat', '0.000');

  // Hold the transition mid-flight even when software WebGL draws infrequently.
  await page.clock.pauseAt(start + 120000);
  await map.dispatchEvent('click');
  await page.clock.runFor(240);
  const halfway = Number(await world.getAttribute('data-flat'));
  expect(halfway).toBeGreaterThan(0);
  expect(halfway).toBeLessThan(1);
  await capturePreview(page, 'earth-projection-fold');
  await globe.dispatchEvent('click');
  await page.clock.resume();
  await expect(world).toHaveAttribute('data-flat', '0.000');
  await expect(world).toHaveAttribute('data-target', '42.0,13.0');
  await expect(world).toHaveAttribute('data-distance', '2.20');
  await expect(page).toHaveURL(/[?&]ma=150(&|$)/);
});

test('a shared flat map opens on the chosen fossil and curves into its tree @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto(
    './?ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613&projection=map',
  );
  await globeRendered(page);
  const { world, map } = projection(page);
  await expect(world).toHaveAttribute('data-flat', '1.000');
  await expect(map).toHaveAttribute('aria-pressed', 'true');
  const tree = page.getByRole('group', { name: 'Fossil branches' });
  await tree.getByRole('button', { name: 'Unfold Tyrannosaurus' }).click();
  await expect(tree).toHaveAttribute('data-depth', '1.000');
  await expect(world).toHaveAttribute('data-flat', '0.000');
  await expect(tree).toContainText('Cretaceous · 69.1 Ma');
  await expect(page).toHaveURL(/finds=dinosaurs:38613/);
  expect(problems).toEqual([]);
});

test('deep time keeps playing through both projections without a fossil layer @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  await page.goto('./?ma=500&scale=all&layers=&cam=20,-70,3');
  await globeRendered(page);
  const { world, map, globe } = projection(page);
  const clock = page.getByRole('navigation', { name: 'Deep time' });
  const pause = clock.getByRole('button', { name: 'Pause', exact: true });
  await clock.getByLabel('Pace').selectOption('slow');
  // Sample the real clock and fold together at a few chosen frames. Software
  // WebGL can otherwise spend the test budget rendering intermediate terrain.
  await page.clock.pauseAt(start + 120_000);
  await clock.getByRole('button', { name: 'Play', exact: true }).click();
  await map.click();
  await page.clock.fastForward(400);
  await expect(world).toHaveAttribute('data-flat', /^0\.[45]/);
  await page.clock.fastForward(450);
  await expect(world).toHaveAttribute('data-flat', '1.000');
  await expect(pause).toBeVisible();
  const age = () => Number(new URL(page.url()).searchParams.get('ma'));
  const flatAge = age();
  // Advance playback on the map, then let the half-second URL sync publish it.
  await page.clock.fastForward(500);
  await page.clock.fastForward(500);
  expect(age()).toBeLessThan(flatAge);
  await globe.click();
  await page.clock.fastForward(850);
  await expect(world).toHaveAttribute('data-flat', '0.000');
  await pause.click();
  await expect(world).toHaveAttribute('data-target', '20.0,-70.0');
  await expect(world).toHaveAttribute('data-distance', '3.00');
  expect(problems).toEqual([]);
});
