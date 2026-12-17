/**
 * Feature: Four-limbed animals (#1728). How fish came onto land, find by find, marked in deep time
 * where the plates had them and coloured by what their limbs were; a find's card says what its
 * paper says, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Four-limbed animals layer marks Tiktaalik, and its card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 381 million years ago over Tiktaalik’s streams as the plates had them, with the four-limbed animals on', async () => {
    await page.goto('./?ma=381&scale=all&layers=tetrapods&cam=-3,-17,2.4');
    await globeRendered(page);
  });
  await test.step('Then Tiktaalik is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-tetrapods', 'off');
    await expect(page.locator('[data-pick="tetrapod:tiktaalik"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its limbs and age in its paper’s words', async () => {
    await page.locator('[data-pick="tetrapod:tiktaalik"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Fin with wrist-like bones');
    await expect(card).toContainText('a functional wrist joint');
    // Named in its text and listed among its papers: the list's link, last.
    await expect(card.getByRole('link', { name: 'Daeschler et al. 2006' }).last()).toBeVisible();
  });
  await test.step('And “From fins to limbs” shows above the slider, its key, its tree and its stages', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('tetrapod-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('tetrapod-key')).toContainText('Tracks only');
    await expect(figure.locator('[data-find="hylonomus"]')).toBeAttached();
    await expect(figure.getByTestId('tetrapod-stages')).toContainText('Limb with many digits');
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the Four-limbed animals story: the layer on, played from the first fishes', async ({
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
  await test.step('When they choose “Four-limbed animals” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="tetrapods"]');
    await expect(story).toContainText('How fish came onto land');
    await story.click();
  });
  await test.step('Then the four-limbed animals are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*tetrapods/);
    await expect(page.getByTestId('tetrapod-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
