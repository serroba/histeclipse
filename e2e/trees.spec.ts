/**
 * Feature: Trees (#1602). Fossil forests, trunks and woods, and living trees of old branches,
 * marked in deep time where the plates had them and coloured by their branch of the tree family;
 * a find's card says what its paper says, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Trees layer marks Wuda’s forest buried in ash, and its card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 298 million years ago over Wuda as the plates had it, with the trees on', async () => {
    await page.goto('./?ma=298&scale=all&layers=trees&cam=21,82,2.4');
    await globeRendered(page);
  });
  await test.step('Then Wuda’s forest is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-trees', 'off');
    await expect(page.locator('[data-pick="tree:wuda"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its age in its paper’s words', async () => {
    await page.locator('[data-pick="tree:wuda"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('298.34');
    await expect(card.getByRole('link', { name: 'Wang et al. 2012' })).toBeVisible();
  });
  await test.step('And “The branches of the tree family” shows above the slider, its key, its tree and its branches', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('tree-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('tree-key')).toContainText('Many branches');
    await expect(figure.locator('[data-find="wuda"]')).toBeAttached();
    await expect(figure.getByTestId('tree-branches')).toContainText('Cladoxylopsids');
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the Trees story: the layer on, played from the first forests', async ({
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
  await test.step('When they choose “Trees” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="trees"]');
    await expect(story).toContainText('The branches of the tree family');
    await story.click();
  });
  await test.step('Then the trees are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*trees/);
    await expect(page.getByTestId('tree-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
