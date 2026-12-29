import type { Page } from '@playwright/test';
import { test, expect, globeRendered, collectProblems } from './support';

async function researchPath(page: Page) {
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  const search = page.getByRole('dialog', { name: 'Search', exact: true });
  const graph = page.getByRole('dialog', { name: 'Connections' });
  const control = (name: string) => graph.getByRole('button', { name, exact: true });
  await page.getByRole('button', { name: 'Search the texts' }).click();
  await search.getByRole('searchbox').fill('Impact craters');
  await search.getByRole('button', { name: 'Connections', exact: true }).click();
  await expect(graph.getByRole('heading', { name: 'Impact craters' })).toBeVisible();
  await expect(graph.locator('canvas')).toBeVisible();
  expect(await graph.evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(true);
  await control('Find path').click();
  await graph.getByRole('searchbox').fill('dinosaurs');
  await graph.getByRole('searchbox').press('Enter');
  await expect(graph.getByRole('status')).toContainText('5 stops');
  await control('Next step').click();
  await expect(graph.getByRole('link', { name: /Read publication/ })).toHaveAttribute(
    'href',
    /^https:/,
  );
  await control('Next step').click();
  await expect(graph.getByRole('heading', { name: 'Mass extinctions' })).toBeVisible();
  return { graph, control, search };
}

test('a study journey opens a simulator view and restores the graph @mobile @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const { graph, control, search } = await researchPath(page);
  await control('See in simulator').click();
  await expect(graph).toBeHidden();
  await expect(page).toHaveURL(/why=extinctions/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Search the texts' }).click();
  await search.getByRole('button', { name: 'Return to connections' }).click();
  await expect(control('See in simulator')).toBeFocused();
  await expect(graph.getByRole('heading', { name: 'Mass extinctions' })).toBeVisible();
  await expect(graph.getByRole('status')).toContainText('5 stops');
  await control('Explore here').click();
  await control('Time').click();
  await expect(graph.locator('h3')).toContainText('Dated views');
  await control('Surprise me').click();
  await expect(control('Play journey')).toBeVisible();
  await control('Back to search').click();
  await expect(search.getByRole('searchbox')).toHaveValue('Impact craters');
  expect(problems).toEqual([]);
});

test('paper connections and text similarity stay separate', async ({ page }) => {
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search', exact: true });
  await search.getByRole('searchbox').fill('Abbott 2016');
  await search.getByRole('button', { name: /^Papers/ }).click();
  await search.getByRole('button', { name: 'Explore connections' }).first().click();
  const graph = page.getByRole('dialog', { name: 'Connections' });
  await expect(graph.getByRole('heading', { name: /Abbott/ })).toBeVisible();
  await graph.getByRole('button', { name: 'Gravitational waves', exact: true }).click();
  await graph.getByRole('button', { name: 'Similar text', exact: true }).click();
  await expect(graph.getByRole('status')).toContainText('Dotted');
  await graph.getByRole('button', { name: 'Evidence' }).click();
  await expect(graph.locator('.cx-list')).not.toContainText('Similar text');
  await page.keyboard.press('Escape');
  await expect(graph).toBeHidden();
});

test('a named return and browser history keep the selected study in place @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { graph, control } = await researchPath(page);
  if (await control('Expand details').isVisible()) await control('Expand details').click();
  await graph.locator('.cx-more summary').click();
  const side = graph.locator('.cx-side');
  const visit = control('See in simulator');
  await visit.focus();
  const offset = await side.evaluate((el) => {
    el.scrollTop = 48;
    return el.scrollTop;
  });
  await page.keyboard.press('Enter');
  const back = page.getByRole('button', { name: /Connections.*3 \/ 5 · Mass extinctions/ });
  await expect(back).toBeVisible();
  await expect(page).toHaveURL(/why=extinctions/);
  await back.click();
  await expect(visit).toBeFocused();
  await expect(graph.locator('.cx-more')).toHaveAttribute('open', '');
  expect(await side.evaluate((el) => el.scrollTop)).toBe(offset);
  await expect(graph.locator('.cx-bar')).toContainText('3 / 5');
  await page.goForward();
  await expect(graph).toBeHidden();
  await expect(page.locator('.why-dialog .cx-return')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hud-when + .cx-return')).toBeVisible();
  await page.goBack();
  await expect(visit).toBeFocused();
  await expect(control('Play journey')).toBeVisible();
  await page.goForward();
  await page.reload();
  await globeRendered(page);
  await expect(page.locator('.cx-return')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a short phone keeps the subject and primary action in view @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { graph, control } = await researchPath(page);
  await expect(graph.locator('canvas')).toBeInViewport();
  await expect(graph.getByRole('heading', { name: 'Mass extinctions' })).toBeInViewport({
    ratio: 1,
  });
  await expect(control('See in simulator')).toBeInViewport({ ratio: 1 });
  await control('Path tools').click();
  await expect(control('Time')).toBeVisible();
  await control('Path tools').click();
  await control('Expand details').click();
  await expect(control('Collapse details')).toBeInViewport();
  await expect(control('Next step')).toBeInViewport();
  // Turning the phone with the details expanded used to collapse the graph to zero height.
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(graph.locator('canvas')).toBeVisible();
  await expect(control('See in simulator')).toBeInViewport({ ratio: 1 });
  await expect(control('Next step')).toBeInViewport({ ratio: 1 });
});
