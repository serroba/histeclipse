import { capturePreview } from './capturePreview';
import { collectProblems, expect, test } from './support';

test('geological bands follow the tree and Snowball Earth is a separate earlier visit @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?lineages=3d:dinosaurs@247');
  const clock = page.locator('.lineages-clock');
  const current = clock.locator('.lineage-period');
  const slider = page.getByTestId('lineages-slider');
  await expect(current).toHaveText('Triassic · Mesozoic');
  await expect(slider).toHaveAttribute('aria-valuetext', /Triassic period/);
  await expect(clock.locator('.period-band[aria-current=true]')).toHaveAccessibleName(/^Triassic,/);
  await capturePreview(page, 'tree-periods');
  await current.click();
  const guide = clock.locator('.earth-guide');
  await expect(guide).toContainText('Pangaea breaks up');
  await guide.getByRole('button', { name: 'Jump to 240 Ma' }).click();
  await expect(page.getByTestId('depth-canvas')).toHaveAttribute('data-ma', '240.0');
  await expect(guide).toContainText('Earth events at this age');
  await capturePreview(page, 'tree-earth-events');
  await guide.getByRole('button', { name: 'Return to 247 Ma' }).click();
  await expect(page.getByTestId('depth-canvas')).toHaveAttribute('data-ma', '247.0');
  await current.click();
  await clock.getByRole('button', { name: /^Jurassic,/ }).click();
  await expect(current).toHaveText('Jurassic · Mesozoic');
  await slider.fill('-100');
  await expect(current).toHaveText('Cretaceous · Mesozoic');
  await page.getByRole('button', { name: '2D fan' }).click();
  await expect(current).toHaveText('Cretaceous · Mesozoic');
  await slider.fill('-66');
  await expect(current).toHaveText('Paleogene · Cenozoic');
  await page.goto('./?lineages=3d:dinosaurs:38613@70.5');
  await expect(current).toHaveText('Cretaceous · Mesozoic');
  await current.click();
  await guide.getByRole('button', { name: 'Jump to 66.043 Ma' }).click();
  await expect(clock).toContainText('66.043 million years ago');
  await expect(current).toHaveText('Cretaceous · Mesozoic');
  await guide.locator('summary').first().click();
  await expect(guide.locator('a').first()).toBeVisible();
  await guide.getByRole('button', { name: 'Return to 70.5 Ma' }).click();
  await expect(clock).toContainText('635 million years ago');
  await clock.getByRole('button', { name: /Sturtian/ }).click();
  await expect(page).toHaveURL(/scale=eons/);
  await expect(page.getByTestId('globe').first()).toHaveAttribute('data-sketch', 'ocean 0.000 -1');
  await expect(page.getByRole('button', { name: 'Life · 70.5 Ma' })).toBeVisible();
  await capturePreview(page, 'life-snowball');
  await page.goBack();
  await expect(page.getByTestId('depth-canvas')).toHaveAttribute('data-ma', '70.5');
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Tyrannosaurus');
  await page.getByRole('button', { name: 'My journey' }).click();
  await expect(page.getByRole('dialog', { name: 'My journey' })).toContainText(
    'Sturtian glaciation',
  );
  expect(problems).toEqual([]);
});
