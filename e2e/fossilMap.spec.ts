import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test } from './support';

test('a feathered find opens the same evidence from the full map @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  const trigger = page.getByRole('button', { name: 'Fossil map', exact: true });
  await trigger.click();
  const map = page.getByRole('dialog', { name: 'Fossil map' });
  await expect(map).toContainText('PALEOMAP');
  const berlin = map.locator('[data-record="feathers:archaeopteryx-berlin"]');
  await berlin.click();
  const card = page.getByTestId('marker-card');
  await expect(card.getByAltText(/The Berlin Archaeopteryx fossil/)).toBeVisible();
  await card.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(berlin).toHaveAttribute('aria-pressed', 'true');
  await map.getByRole('slider').fill('-124');
  await expect(map).toContainText('125 Ma');
  await capturePreview(page, 'feathered-finds');
  await map.getByRole('button', { name: 'Return to globe' }).click();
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
  await page.getByRole('button', { name: 'Fossil map', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Fossil map' });
  await expect(map).toContainText('70.5 Ma');
  await expect(map).toContainText('PALEOMAP · 70 Ma');
  await expect(map.locator('[data-record^="lineage:"]')).toHaveCount(5);
  await map.getByRole('button', { name: 'Zoom in' }).click();
  await map.getByRole('button', { name: 'Fit world' }).click();
  await capturePreview(page, 'lineage-world');
  await map.getByRole('searchbox').fill('Tyrannosaurus');
  await map.locator('[data-record^="lineage:"]').first().press('Enter');
  await expect(page.getByTestId('marker-card')).toContainText('Reconstructed latitude');
  expect(problems).toEqual([]);
});
