import { expect, test, globeRendered, collectProblems } from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('the globe stays quiet until a returning visitor asks for a Life question @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./');
  await globeRendered(page);
  const hud = page.locator('.hud');
  await expect(hud).not.toContainText(/chicken|dinosaur|Discover/i);
  await page.getByRole('button', { name: 'Close the welcome' }).click();
  await page.goto('./');
  await globeRendered(page);
  await expect(page.getByTestId('welcome')).toBeHidden();
  await expect(hud).not.toContainText(/chicken|dinosaur|Discover/i);
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const bird = panel.getByRole('button', { name: 'Is a chicken a dinosaur?' });
  await expect(bird).toHaveCount(0);
  await panel.getByRole('tab', { name: 'Life' }).click();
  await bird.press('Enter');
  await expect(panel).toBeHidden();
  await expect(page.getByRole('navigation', { name: 'Birds are living dinosaurs' })).toContainText(
    '1 of 6',
  );
  await page.goBack();
  await expect(bird).toBeFocused();
  await panel.getByRole('button', { name: 'My journey' }).click();
  await expect(page.getByRole('dialog', { name: 'My journey' })).toContainText('Gallus');
  expect(problems).toEqual([]);
});

test('questions open the mammoth story and Snowball Earth evidence in place @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?cam=0,0,4');
  await globeRendered(page);
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await panel.getByRole('tab', { name: 'Life' }).click();
  const mammoths = panel.getByRole('button', { name: 'Where did mammoths live?' });
  await mammoths.click();
  await expect(page.getByTestId('life-panel').locator('.life-title')).toHaveText('Mammoth');
  await page.goBack();
  await expect(mammoths).toBeFocused();
  await panel.getByRole('tab', { name: 'Climate' }).click();
  await panel.getByRole('button', { name: 'Did Earth freeze over?' }).click();
  await expect(page.getByTestId('marker-card')).toContainText('Sturtian glaciation');
});

test('on a short phone Explore follows the current layer and respects a different choice @mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?ma=70&layers=temperature');
  await globeRendered(page);
  const explore = page.getByRole('button', { name: 'Explore', exact: true });
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await expect(panel).toBeHidden();
  await expect(page.getByRole('button', { name: 'More controls', exact: true })).toBeVisible();
  expect((await explore.locator('.icon-label').boundingBox())?.width).toBeGreaterThan(10);
  await explore.click();
  await expect(panel.getByRole('tab', { name: 'Climate' })).toBeFocused();
  const question = panel.getByRole('button', { name: 'How warm has Earth been?' });
  await expect(question).toBeInViewport();
  await expect(question).toHaveAccessibleDescription(/56 million years ago/);
  await panel.getByRole('tab', { name: 'Earth' }).click();
  await page.keyboard.press('Escape');
  await expect(explore).toBeFocused();
  await explore.click();
  await expect(panel.getByRole('tab', { name: 'Earth' })).toBeFocused();
});

test('a question in Search opens the same journey and Back restores the query @mobile', async ({
  page,
}) => {
  await page.goto('./');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  await expect(page.getByTestId('welcome')).toBeHidden();
  const input = page.getByRole('searchbox');
  await input.fill('Is a chicken a dinosaur?');
  const hit = page
    .getByRole('region', { name: 'Explore' })
    .getByRole('button', { name: /Birds and dinosaurs/ });
  await hit.click();
  await expect(page.getByRole('navigation', { name: 'Birds are living dinosaurs' })).toBeVisible();
  await page.goBack();
  await expect(hit).toBeFocused();
  await expect(input).toHaveValue('Is a chicken a dinosaur?');
});

test('a horse tooth connects earlier plants and later diets on the same Earth @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?cam=0,0,4');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await panel.getByRole('tab', { name: 'Life' }).click();
  await panel.getByRole('button', { name: 'What can a horse tooth tell us?' }).click();
  const card = page.getByTestId('marker-card');
  await expect(card).toContainText('high-crowned horses');
  await expect(card).toContainText('Go to 23.5 Ma');
  await card.getByRole('button', { name: 'Related', exact: true }).click();
  await expect(card.getByRole('button', { name: /Were grasses already/ })).toBeFocused();
  await card.getByRole('button', { name: /Were grasses already/ }).click();
  await expect(card).toContainText('cool-season grasses');
  await expect(page).toHaveURL(/ma=23\.5/);
  await expect(card.getByRole('link', { name: /Hermans/ }).first()).toBeVisible();
  await card.getByRole('button', { name: /When do we see taller/ }).click();
  await expect(page).toHaveURL(/ma=17(&|$)/);
  await card.getByRole('button', { name: /How can we tell what horses ate/ }).click();
  await expect(card).toContainText('Optima');
  await expect(page).toHaveURL(/ma=6\.6/);
  await expect(card.getByRole('link', { name: /Frederickson/ }).first()).toBeVisible();
  await page.goBack();
  await expect(card).toContainText('high-crowned horses');
  await expect(page).toHaveURL(/ma=17(&|$)/);
});
