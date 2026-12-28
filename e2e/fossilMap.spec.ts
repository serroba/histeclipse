import type { Locator } from '@playwright/test';
import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test } from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

async function browse(map: Locator): Promise<void> {
  const toggle = map.getByRole('button', { name: /Browse finds/ });
  if (await toggle.isVisible()) await toggle.click();
}

test('a feathered find opens the same evidence from the full map @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  const trigger = page.getByRole('button', { name: 'Explore fossils in 2D and 3D', exact: true });
  await trigger.click();
  const map = page.getByRole('dialog', { name: 'Fossil explorer' });
  await map.getByRole('button', { name: '2D map' }).click();
  await browse(map);
  await expect(map).toContainText('PALEOMAP');
  const berlin = map.locator('[data-record="feathers:archaeopteryx-berlin"]');
  await berlin.click();
  const card = page.getByTestId('marker-card');
  await expect(card.getByAltText(/The Berlin Archaeopteryx fossil/)).toBeVisible();
  if (test.info().project.name === 'mobile') {
    const grip = card.locator('.sheet-toggle');
    await grip.tap();
    await expect(card).toHaveAttribute('data-position', 'map');
    await map.getByRole('button', { name: '3D globe' }).tap();
    await expect(map.getByTestId('globe')).toBeVisible();
    await map.getByRole('button', { name: '2D map' }).tap();
    await grip.tap();
    await expect(card.getByRole('heading')).toContainText('Berlin');
  }
  await card.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(berlin).toHaveAttribute('aria-pressed', 'true');
  await map.getByRole('slider').fill('-124');
  await expect(map).toContainText('125 Ma');
  await capturePreview(page, 'feathered-finds');
  await map.getByRole('button', { name: '3D globe' }).click();
  await expect(map.getByTestId('globe')).toBeVisible();
  await expect(map.getByRole('button', { name: '3D globe' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(map.getByRole('slider')).toHaveValue('-124');
  await map.getByRole('button', { name: 'Close explorer' }).click();
  await expect(map).toBeHidden();
  await expect(page).toHaveURL(/ma=124(&|$)/);
  expect(problems).toEqual([]);
});

test('a lineage stays at the chosen age over the nearest geography @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=70.5&scale=all&layers=fossils&finds=dinosaurs:38613');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore fossils in 2D and 3D', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Fossil explorer' });
  await map.getByRole('button', { name: '2D map' }).click();
  await expect(map).toContainText('70.5 Ma');
  await expect(map).toContainText('PALEOMAP · 70 Ma');
  await expect(map.locator('[data-record^="lineage:"]')).toHaveCount(5);
  await map.getByRole('button', { name: 'Zoom in' }).click();
  await map.getByRole('button', { name: 'Fit world' }).click();
  await capturePreview(page, 'lineage-world');
  await browse(map);
  await map.getByRole('searchbox').fill('Tyrannosaurus');
  await map.locator('[data-record^="lineage:"]').first().press('Enter');
  await expect(page.getByTestId('marker-card')).toContainText('Reconstructed latitude');
  expect(problems).toEqual([]);
});

test('a selected fossil stays in sight through the fold and an instant return @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?ma=124&scale=all&layers=feathers&cam=43,122,2.2');
  await globeRendered(page);
  const open = page.getByRole('button', { name: 'Explore fossils in 2D and 3D', exact: true });
  const map = page.getByRole('dialog', { name: 'Fossil explorer' });
  await open.click();
  await map.getByRole('button', { name: '2D map' }).click();
  await browse(map);
  await expect(map).toContainText('PALEOMAP');
  await expect(map.locator('.atlas-fold')).toHaveCount(0);
  const site = map.locator('[data-record]').first();
  const selected = await site.getAttribute('data-record');
  if (selected === null) throw Error('Missing fossil id');
  await site.click();
  await page.getByTestId('marker-card').getByRole('button', { name: 'Close', exact: true }).click();
  await expect(site).toHaveAttribute('aria-pressed', 'true');
  await capturePreview(page, 'selected-find');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Hold the real projection between endpoints, independently of runner frame rate.
  await page.clock.pauseAt(start + 120000);
  await map.getByRole('button', { name: '3D globe' }).dispatchEvent('click');
  await page.clock.runFor(320);
  await expect(map.locator('.atlas-fold')).toBeVisible();
  await capturePreview(page, 'folding-earth');
  await page.clock.runFor(380);
  await page.clock.resume();
  await expect(map.getByTestId('globe')).toBeVisible();
  await expect(map.getByRole('button', { name: '3D globe' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.atlas-selected')).toHaveAttribute('data-atlas-id', selected);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await map.getByRole('button', { name: '2D map' }).click();
  await expect(map.locator('[data-record][aria-pressed=true]')).toHaveAttribute(
    'data-record',
    selected,
  );
  await expect(map.locator('.atlas-fold')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('one Earth keeps its controls and reading position while the specimen loads @acceptance @mobile', async ({
  page,
}, info) => {
  test.slow();
  const mobile = info.project.name === 'mobile';
  if (mobile) await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/pictures/feathers/archaeopteryx-berlin.webp', async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  const trigger = page.getByRole('button', { name: 'Explore fossils in 2D and 3D' });
  await trigger.click();
  const explorer = page.getByRole('dialog', { name: 'Fossil explorer' });
  await expect(explorer.getByTestId('globe')).toBeVisible();
  const slider = explorer.getByRole('slider');
  await expect(slider).toHaveValue('-150');
  const location = await slider.boundingBox();
  await capturePreview(page, 'earth-round');
  await explorer.getByRole('button', { name: '2D map' }).click();
  await expect(explorer).toContainText('PALEOMAP');
  expect(await slider.boundingBox()).toEqual(location);
  await capturePreview(page, 'earth-flat');
  const cluster = explorer.locator('.atlas-pin').filter({ hasText: /[23]/ }).first();
  if (mobile) await cluster.click();
  const berlin = explorer.locator('[data-record="feathers:archaeopteryx-berlin"]');
  await berlin.press('Enter');
  const card = page.getByTestId('marker-card');
  await expect(card.getByRole('heading')).toContainText('Berlin');
  await expect(card.locator('.fossil-age')).toHaveText('147.1 Ma');
  const resume = card.getByRole('button', { name: 'Resume', exact: true });
  const position = await resume.boundingBox();
  release?.();
  await expect(card.getByAltText(/The Berlin Archaeopteryx fossil/)).toHaveJSProperty(
    'naturalWidth',
    740,
  );
  expect(await resume.boundingBox()).toEqual(position);
  await capturePreview(page, 'read-fossil');
  if (mobile) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '125%';
    });
  }
  await card.getByRole('button', { name: 'Expand evidence' }).click();
  await expect(resume).toBeInViewport();
  await expect(card.getByRole('heading')).toBeInViewport();
  await capturePreview(page, 'inspect-fossil');
  await card.getByRole('button', { name: 'Collapse' }).click();
  await resume.click();
  await expect(berlin).toBeFocused();
  await explorer.getByRole('button', { name: '3D globe' }).click();
  await expect(explorer.getByTestId('globe')).toBeVisible();
  await expect(slider).toHaveValue('-150');
  await explorer.getByRole('button', { name: 'Close explorer' }).click();
  await expect(trigger).toBeFocused();
  await globeRendered(page);
  expect(problems).toEqual([]);
});

test('a coastline travels between projections without a selected find @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore fossils in 2D and 3D' }).click();
  const explorer = page.getByRole('dialog', { name: 'Fossil explorer' });
  const globe = explorer.getByTestId('globe');
  const flat = explorer.getByRole('button', { name: '2D map' });
  const round = explorer.getByRole('button', { name: '3D globe' });
  await flat.click();
  await expect(explorer).toContainText('PALEOMAP');
  await round.click();
  await expect(globe).toHaveAttribute('data-target', '42.0,13.0');
  await expect(globe).toHaveAttribute('data-distance', '2.20');
  await flat.click();
  const stage = explorer.locator('.atlas-stage');
  await stage.press('ArrowRight');
  await stage.press('ArrowDown');
  await explorer.getByRole('button', { name: 'Zoom in' }).click();
  await capturePreview(page, 'coast-flat');
  await round.click();
  await expect(globe).toHaveAttribute('data-distance', '1.80');
  const target = await globe.getAttribute('data-target');
  expect(target).not.toBe('42.0,13.0');
  await capturePreview(page, 'coast-round');
  await flat.click();
  await round.click();
  await expect(globe).toHaveAttribute('data-target', String(target));
  await expect(globe).toHaveAttribute('data-distance', '1.80');
});
