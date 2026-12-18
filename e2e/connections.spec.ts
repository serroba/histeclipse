import { test, expect, globeRendered, collectProblems } from './support';
test('a study journey opens a simulator view and restores the graph @mobile @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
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
  await expect(graph.getByRole('status')).toContainText('4 steps');
  await control('Next step').click();
  await expect(graph.getByRole('link', { name: /Read publication/ })).toHaveAttribute(
    'href',
    /^https:/,
  );
  await control('Next step').click();
  await expect(graph.getByRole('heading', { name: 'Mass extinctions' })).toBeVisible();
  await control('See in simulator').click();
  await expect(graph).toBeHidden();
  await expect(page).toHaveURL(/why=extinctions/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Search the texts' }).click();
  await search.getByRole('button', { name: 'Return to connections' }).click();
  await expect(graph.getByRole('heading', { name: 'Mass extinctions' })).toBeVisible();
  await expect(graph.getByRole('status')).toContainText('4 steps');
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
