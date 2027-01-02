/**
 * Feature: Back to the water (#1753). Four-limbed animals that returned to the sea, find by find,
 * marked in deep time where the plates had them and coloured by how far back to the sea each went;
 * a find's story says what its paper says, and what is argued.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  openLifeCatalogue,
  test,
  readMore,
} from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('the Back to the water layer marks Maiacetus, and its story quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given deep time 47.5 million years ago over Maiacetus’s shore as the plates had it, with Back to the water on', async () => {
    await page.goto('./?ma=47.5&scale=all&layers=seaReturns&cam=10,65,2.4');
    await globeRendered(page);
  });
  await test.step('Then Maiacetus is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-sea-returns', 'off');
    await expect(page.locator('[data-pick="seareturn:maiacetus"]')).toBeAttached();
  });
  await test.step('When they open it, Then its story gives its stage and its foetus in its paper’s words', async () => {
    await page.locator('[data-pick="seareturn:maiacetus"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Legs, and swam with them');
    await expect(card).toContainText('near-term fetus');
    await readMore(page);
    await expect(card.getByRole('link', { name: /^Gingerich .+ 2009$/ }).last()).toBeVisible();
  });
  await test.step('And “Returns to the sea” shows above the slider, its key, its rows and its stages', async () => {
    await card.getByRole('button', { name: 'Put away' }).click();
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

test('the Life catalogue opens the Back to the water story: the layer on, played from the first ichthyosaurs', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await openLifeCatalogue(page);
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
