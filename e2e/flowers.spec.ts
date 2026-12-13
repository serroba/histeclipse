/**
 * Feature: Flowers (#1599). Finds of flowering plants, marked in deep time where the plates had
 * them; a find's card says what its paper says, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Flowers layer marks Portugal’s eudicot pollen, and its card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 123 million years ago over Portugal, with the flowers on', async () => {
    await page.goto('./?ma=123&scale=all&layers=flowers&cam=39,-9,2.2');
    await globeRendered(page);
  });
  await test.step('Then the oldest well-dated eudicot pollen is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-flowers', 'off');
    await expect(page.locator('[data-pick="flower:tricolpate-portugal"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its age in its paper’s words', async () => {
    await page.locator('[data-pick="flower:tricolpate-portugal"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('122.97 Ma');
    await expect(card.getByRole('link', { name: 'Gravendyck et al. 2025' })).toBeVisible();
  });
  await test.step('And “How flowers arose” shows above the slider, its key and its tree', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('flower-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('flower-key')).toContainText('Insects carrying pollen');
    await expect(figure.locator('[data-find="tricolpate-portugal"]')).toBeAttached();
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the Flowers story: the layer on, played from the Jurassic', async ({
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
  await test.step('When they choose “Flowers” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="flowers"]');
    await expect(story).toContainText('How flowering plants arose');
    await story.click();
  });
  await test.step('Then the flowers are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*flowers/);
    await expect(page.getByTestId('flower-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
