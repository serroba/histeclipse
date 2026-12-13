/**
 * Feature: Back to the water (#1753). Four-limbed animals that returned to the sea, find by find,
 * marked in deep time where the plates had them and coloured by how far back to the sea each went;
 * a find's card says what its paper says, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Back to the water layer marks Maiacetus, and its card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 47.5 million years ago over Maiacetus’s shore as the plates had it, with Back to the water on', async () => {
    await page.goto('./?ma=47.5&scale=all&layers=seaReturns&cam=10,65,2.4');
    await globeRendered(page);
  });
  await test.step('Then Maiacetus is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-sea-returns', 'off');
    await expect(page.locator('[data-pick="seareturn:maiacetus"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its stage and its foetus in its paper’s words', async () => {
    await page.locator('[data-pick="seareturn:maiacetus"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Legs, and swam with them');
    await expect(card).toContainText('near-term fetus');
    await expect(card.getByRole('link', { name: /^Gingerich .+ 2009$/ }).last()).toBeVisible();
  });
  await test.step('And “Returns to the sea” shows above the slider, its key, its rows and its stages', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('sea-return-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('sea-return-key')).toContainText(
      'Born at sea, shown by an embryo or foetus',
    );
    await expect(figure.locator('[data-find="thalassocnus"]')).toBeAttached();
    await expect(figure.getByTestId('sea-return-stages')).toContainText('Fully at sea');
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the Back to the water story: the layer on, played from the first ichthyosaurs', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the animals’ finder open', async () => {
    await page.goto('./');
    await globeRendered(page);
    // The header offers the finder where it has room; on a phone, Explore does, under Life.
    const finder = page.getByRole('button', { name: 'Find an animal and follow its story' });
    if (await finder.isVisible()) {
      await finder.click();
    } else {
      await page.getByRole('button', { name: 'Explore' }).click();
      await page.getByRole('tab', { name: 'Life' }).click();
      await page.getByRole('button', { name: /An animal’s story/ }).click();
    }
  });
  await test.step('When they choose “Back to the water” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="seaReturns"]');
    await expect(story).toContainText('returned to the sea');
    await story.click();
  });
  await test.step('Then Back to the water is on in deep time, its figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*seaReturns/);
    await expect(page.getByTestId('sea-return-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
