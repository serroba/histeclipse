/**
 * Feature: Snowball Earth (#1547). The Cryogenian's snowball glaciations marked in deep time
 * where their records lay, and a place's card: how it began, lasted and ended, and whose.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Snowball Earth layer marks the Sturtian’s places, and a card says how it began and ended @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 700 million years ago, with the snowballs on, facing the Franklin province', async () => {
    await page.goto('./?ma=700&scale=eons&layers=snowball&cam=5,140,3');
    await globeRendered(page);
  });
  await test.step('Then the Franklin province and the Sturtian’s records are marked', async () => {
    await expect(globe).toHaveAttribute('data-snowball', '3');
    await expect(page.locator('[data-pick="snowball:otavi"]')).toBeAttached();
  });
  await test.step('When they open the Franklin province’s card, Then it says how the Sturtian began and ended, and what is argued', async () => {
    await page.locator('[data-pick="snowball:franklin"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Sturtian glaciation');
    await expect(card).toContainText('716.33 ± 0.54');
    await expect(card).toContainText('nearly as long as the entire Cenozoic era');
    await expect(card).toContainText('slushball');
    await expect(card.getByRole('link', { name: 'Cox et al. 2016' })).toBeAttached();
  });
  expect(problems).toEqual([]);
});
