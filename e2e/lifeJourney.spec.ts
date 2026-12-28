import {
  blockTelemetry,
  expect,
  test,
  openLifeCatalogue,
  globeRendered,
  collectProblems,
} from './support';
import { capturePreview } from './capturePreview';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ context }) => stubWikimedia(context));

test('My journey restores a specimen and shares only chosen stops @mobile', async ({
  page,
  context,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=147.1&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  const card = page.getByTestId('marker-card');
  await expect(card).toContainText('Berlin specimen');
  await card.getByRole('button', { name: /Could Archaeopteryx/ }).click();
  await expect(card).toContainText('wing bones built for flapping');
  const slider = page.getByTestId('lineages-slider');
  let release: () => void = () => undefined;
  const loading = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/data/time-tree/dinosaurs.json*', async (route) => {
    await loading;
    await route.continue();
  });
  await page.goto('./?lineages=3d:dinosaurs:38613@70.5');
  try {
    await expect(slider).toBeDisabled();
    await expect(page.getByTestId('lineages-play')).toBeDisabled();
  } finally {
    release();
  }
  await expect(slider).toBeEnabled();
  await slider.fill('-75');
  await slider.fill('-80');
  await page.getByRole('button', { name: 'My journey' }).click();
  const view = page.getByRole('dialog', { name: 'My journey' });
  const stops = view.locator('li button');
  await expect(stops).toHaveCount(3);
  await expect(stops.last()).toContainText('80 Ma');
  await capturePreview(page, 'life-journey');
  await view.getByRole('checkbox').first().check();
  await view.getByRole('checkbox').last().check();
  await view.getByText('Create link').click();
  const url = await view.getByLabel('Journey link').inputValue();
  expect(url).not.toContain('archaeopteryx-flight');
  const fresh = await context.newPage();
  await blockTelemetry(fresh);
  await fresh.goto(url);
  const shared = fresh.getByRole('dialog', { name: 'My journey' });
  await expect(shared.locator('li')).toHaveCount(2);
  await shared.getByRole('button', { name: /Tyrannosaurus/ }).click();
  await expect(fresh.getByTestId('depth-canvas')).toHaveAttribute('data-ma', '80.0');
  await fresh.close();
  await stops.first().click();
  await expect(card).toContainText('Berlin specimen');
  await page.goBack();
  await expect(page.getByTestId('depth-canvas')).toHaveAttribute('data-ma', '80.0');
  await page.getByRole('button', { name: 'Earth', exact: true }).click();
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'My journey' }).click();
  await view.getByText('Clear journey').click();
  await expect(stops).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a saved flat Earth stop restores its fossil, camera and time in a fresh tab @mobile', async ({
  page,
  context,
}) => {
  test.slow();
  await page.goto(
    './?ma=69.1&scale=all&layers=fossils&cam=53,-77.8,3&finds=dinosaurs:38613&projection=map',
  );
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-flat', '1.000');
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'My journey' }).click();
  const dialog = page.getByRole('dialog', { name: 'My journey' });
  await dialog.getByText('Save current view').click();
  await dialog.getByLabel('Include Fossil view').check();
  await dialog.getByText('Create link').click();
  const fresh = await context.newPage();
  await blockTelemetry(fresh);
  await fresh.goto(await dialog.getByLabel('Journey link').inputValue());
  await globeRendered(fresh);
  await fresh.getByRole('button', { name: /Fossil view.*Map.*69.1 Ma/ }).click();
  await expect(fresh.getByTestId('globe')).toHaveAttribute('data-flat', '1.000', {
    timeout: 30_000,
  });
  await expect(fresh).toHaveURL(/finds=dinosaurs:38613/);
  await expect(fresh).toHaveURL(/cam=53.0000,-77.8000,3.00/);
  await expect(fresh).toHaveURL(/ma=69.1/);
  await fresh.close();
});
