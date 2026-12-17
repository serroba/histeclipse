import { collectProblems, expect, globeRendered, test } from './support';

test('compare recorded intervals, switch geography and resume either branch @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?lineages=3d:mammals:40675@24');
  await globeRendered(page);
  const tree = page.getByTestId('depth-canvas');
  await expect(tree).toHaveAttribute('data-ma', '24.0');
  const open = page.getByRole('button', { name: 'Compare organisms' });
  await open.click();
  const pair = page.getByRole('region', { name: 'Compare organisms' });
  const click = async (name: string) => pair.getByRole('button', { name, exact: true }).click();
  await expect(pair.locator('.pair-branch').first()).toContainText('Lasiurus');
  await click('Bird and bat');
  await expect(pair).toContainText('No shared 5 Myr intervals');
  await expect(pair).toContainText('powered flight independently');
  await expect(pair.locator('.pair-evidence a')).toHaveCount(5);
  await click('145 Ma ●');
  const caption = pair.locator('.lineages-map-caption');
  await expect(caption).toContainText('Icaronycteris · no recorded sites');
  await expect(pair.getByTestId('pair-map')).toHaveAttribute('data-grid', /×/);
  await click('Globe');
  await expect(pair.getByTestId('pair-map')).toHaveCSS('aspect-ratio', '1 / 1');
  await click('Swap');
  await expect(pair.locator('.pair-branch').first()).toContainText('Icaronycteris');
  await click('← Back to tree');
  await expect(tree).toHaveAttribute('data-ma', '24.0');
  await expect(page).toHaveURL(/mammals:40675(?:%40|@)24/);
  await open.click();
  await click('Two bats');
  await expect(pair).toContainText('Vespertilionidae');
  await click('10 Ma ●■');
  await expect(caption).toContainText('Lasiurus · 1 site');
  await click('Remove Lasiurus');
  await expect(tree).toHaveAttribute('data-ma', '10.0');
  await expect(page).toHaveURL(/mammals:40671(?:%40|@)10/);
  expect(problems).toEqual([]);
});
