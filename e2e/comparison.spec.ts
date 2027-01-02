import { expect, globeRendered, headerTool, test, collectProblems } from './support';
import { capturePreview } from './capturePreview';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('compare horses and grasses, inspect a find and share the ordered tracks @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=120');
  await globeRendered(page);
  await (await headerTool(page, 'Life · Browse stories and animals')).click();
  await page.getByLabel('Compare stories', { exact: true }).selectOption('grass');
  const panel = page.getByRole('region', { name: 'Shared timeline' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-track="horses"] [data-record]')).toHaveCount(25);
  await expect(panel.locator('[data-track="grasslands"] [data-record]').first()).toBeVisible();
  await capturePreview(page, 'horses-and-grasslands');
  await panel.locator('[data-track="horses"] summary').click();
  await panel
    .getByLabel('Choose evidence for Horses')
    .selectOption('parahippus-leonensis-thomas-farm');
  await expect(panel.getByRole('button', { name: /Inspect .*Parahippus/ })).toBeVisible();
  await panel.getByRole('button', { name: 'Move Horses down' }).click();
  await expect(page).toHaveURL(/compare=grasslands,horses:horses:parahippus/);
  await page.reload();
  await globeRendered(page);
  await expect(panel.locator('[data-track]').first()).toHaveAttribute('data-track', 'grasslands');
  await expect(panel.locator('[aria-pressed=true]')).toHaveAttribute(
    'data-record',
    'parahippus-leonensis-thomas-farm',
  );
  await panel.getByRole('button', { name: /Inspect .*Parahippus/ }).click();
  const told = page.getByTestId('thing');
  await expect(told).toContainText('Toes and teeth');
  await told.getByRole('button', { name: 'Put away' }).click();
  await panel.getByLabel('Add story').selectOption('dinosaurs');
  await expect(panel.getByText('No records in view')).toBeVisible();
  await panel.getByRole('button', { name: /Remove .*dinosaurs/i }).click();
  await expect(panel.locator('[data-track]')).toHaveCount(2);
  await panel.getByRole('button', { name: 'End comparison' }).click();
  await expect(panel).toBeHidden();
  await expect(page).not.toHaveURL(/compare=/);
  expect(problems).toEqual([]);
});

test('compare mammal intervals with local dinosaur finds across the boundary @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  await page.goto('./');
  await globeRendered(page);
  await (await headerTool(page, 'Life · Browse stories and animals')).click();
  await page.getByLabel('Compare stories', { exact: true }).selectOption('boundary');
  const panel = page.getByRole('region', { name: 'Shared timeline' });
  await expect(panel.locator('[data-record="tanis-spring"]')).toBeVisible();
  const bin = panel.locator('[data-record="bin-65"]');
  await expect(bin).toBeVisible();
  await capturePreview(page, 'mammals-and-dinosaurs');
  const slider = page.getByRole('slider', { name: 'Millions of years ago' });
  await slider.fill('-72');
  await expect(panel).toContainText('No mammal records in this interval');
  await expect(panel.locator('.comparison-cursor').first()).toHaveCSS('left', /px$/);
  await expect(panel.locator('.comparison-cursor').first()).toHaveAttribute('style', /32%/);
  await expect(panel.locator('.comparison-cursor').last()).toHaveAttribute('style', /32%/);
  await bin.click();
  await expect(panel).toContainText('Worldwide');
  await expect(panel.locator('strong')).toHaveText('67.5 Ma');
  await panel.getByRole('button', { name: 'Go to the end-Cretaceous boundary' }).click();
  await expect(panel.locator('strong')).toHaveText('66 Ma');
  await expect(panel.locator('.comparison-cursor')).toHaveCount(2);
  await expect(page).toHaveURL(/ma=66(&|$)/);
});
