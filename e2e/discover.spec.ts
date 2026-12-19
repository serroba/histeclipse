import { expect, test, globeRendered, collectProblems } from './support';

test('returning visitors can see the bird question and reopen their journey @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Close the welcome' }).click();
  const nav = page.getByRole('navigation', { name: 'Discover journeys' });
  await expect(nav).toBeVisible();
  await page.goto('./');
  await globeRendered(page);
  await expect(page.getByTestId('welcome')).toBeHidden();
  await nav.getByRole('button', { name: /Is a chicken/ }).click();
  await expect(page.getByRole('navigation', { name: 'Birds are living dinosaurs' })).toContainText(
    '1 of 6',
  );
  await expect(nav).toBeHidden();
  await page.goBack();
  await nav.getByRole('button', { name: 'Discover', exact: true }).click();
  await nav.getByRole('button', { name: 'My journey' }).click();
  await expect(page.getByRole('dialog', { name: 'My journey' })).toContainText('Gallus');
  expect(problems).toEqual([]);
});

test('Discover opens the mammoth story and Snowball Earth evidence in place @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?cam=0,0,4');
  await globeRendered(page);
  const nav = page.getByRole('navigation', { name: 'Discover journeys' });
  const toggle = nav.getByRole('button', { name: 'Discover', exact: true });
  await toggle.click();
  await nav.getByText('Where did mammoths live?').click();
  await expect(page.getByTestId('life-panel').locator('.life-title')).toHaveText('Mammoth');
  await page.goBack();
  await toggle.click();
  await nav.getByText('Did Earth freeze over?').click();
  await expect(page.getByTestId('marker-card')).toContainText('Sturtian glaciation');
});

test('a short phone keeps Discover beside More controls @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?cam=0,0,4');
  await globeRendered(page);
  const nav = page.getByRole('navigation', { name: 'Discover journeys' });
  const toggle = nav.getByRole('button', { name: 'Discover', exact: true });
  const more = page.getByRole('button', { name: 'More controls', exact: true });
  await expect(toggle).toBeVisible();
  await expect(more).toBeVisible();
  const a = await toggle.boundingBox();
  const b = await more.boundingBox();
  expect(a && b && a.x + a.width <= b.x && Math.abs(a.y - b.y) < 10).toBe(true);
  await toggle.click();
  await expect(nav.getByRole('button', { name: /Is a chicken/ })).toBeVisible();
});

test('a horse tooth connects earlier plants and later diets on the same Earth @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?cam=0,0,4');
  await globeRendered(page);
  const nav = page.getByRole('navigation', { name: 'Discover journeys' });
  await nav.getByRole('button', { name: 'Discover', exact: true }).click();
  await nav.getByText('What can a horse tooth tell us?').click();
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
