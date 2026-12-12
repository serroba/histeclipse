/**
 * Feature: Feathered animals (#1575). Fossils with feathers, marked in deep time where the plates
 * had them; a find's card says what its paper says of its feathers, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Feathered animals layer marks the Jehol finds, and a card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 124 million years ago, with the feathered animals on', async () => {
    await page.goto('./?ma=124&scale=all&layers=feathers&cam=43,122,2.2');
    await globeRendered(page);
  });
  await test.step('Then the Jehol finds are marked, Confuciusornis among them', async () => {
    await expect(globe).not.toHaveAttribute('data-feathers', 'off');
    await expect(page.locator('[data-pick="feather:confuciusornis"]')).toBeAttached();
  });
  await test.step('When they open Confuciusornis, Then its card gives its feathers in its paper’s words', async () => {
    await page.locator('[data-pick="feather:confuciusornis"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Confuciusornis sanctus');
    await expect(card).toContainText('Asymmetric vanes (stage V)');
    await expect(card).toContainText('a thin outer vane and a much wider inner vane');
    await expect(card).toContainText('Chiappe et al. 1999');
  });
  await test.step('And “How feathers evolved” shows above the slider, its key and a note that opens', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('feather-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('feather-key')).toContainText('Asymmetric vanes (stage V)');
    await expect(figure.locator('[data-find="confuciusornis"]')).toBeAttached();
    const note = figure.locator('details[data-note="colour"]');
    await note.locator('summary').click();
    await expect(note).toHaveAttribute('open', '');
    await expect(note.getByRole('link', { name: 'Lindgren et al. 2015' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});
