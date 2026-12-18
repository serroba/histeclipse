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
