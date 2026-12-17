/**
 * Feature: The road to mammals (#1759). The synapsids, find by find, marked in deep time where the
 * plates had them and coloured by their jaw joint and middle ear; a find's card says what its paper
 * says, its stage stated, inferred or unknown, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('The road to mammals marks Morganucodon, and its card gives its two jaw joints in its paper’s words @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 200 million years ago over the Welsh fissures as the plates had them, with The road to mammals on', async () => {
    await page.goto('./?ma=200&scale=all&layers=synapsids&cam=37,0,2.4');
    await globeRendered(page);
  });
  await test.step('Then Morganucodon is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-synapsids', 'off');
    await expect(page.locator('[data-pick="synapsid:morganucodon"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its stage, stated, and quotes the paper', async () => {
    await page.locator('[data-pick="synapsid:morganucodon"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('A double joint, stated');
    await expect(card).toContainText(
      'both taxa retain the plesiomorphic articular-quadrate jaw joint',
    );
    await expect(card.getByRole('link', { name: /^Gill et al\. 2014$/ }).last()).toBeVisible();
  });
  await test.step('And “From jaw to ear” shows above the slider, its key, its rows and its stages', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('synapsid-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('synapsid-key')).toContainText(
      'Ear bones held by cartilage only',
    );
    await expect(figure.locator('[data-find="teinolophos"]')).toBeAttached();
    await expect(figure.getByTestId('synapsid-stages')).toContainText('A free middle ear');
    await expect(figure.getByTestId('synapsid-rows')).toContainText(
      'Varanopids: synapsids or reptiles?',
    );
  });
  expect(problems).toEqual([]);
});

test('just after the end-Permian, The road to mammals marks the Lystrosaurus embryo, its card showing its specimen', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 251.35 million years ago over the Karoo as the plates had it, with The road to mammals on', async () => {
    await page.goto('./?ma=251.35&scale=all&layers=synapsids&cam=-64,-19,2.4');
    await globeRendered(page);
  });
  await test.step('Then the embryo is marked, its card opening with the photograph cropped from its paper', async () => {
    const embryo = page.locator('[data-pick="synapsid:lystrosaurus-embryo"]');
    await expect(embryo).toBeAttached();
    await embryo.click({ force: true });
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('Almost complete curled up skeleton');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /synapsids\/lystrosaurus-embryo\.webp$/,
    );
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens The road to mammals: the layer on, played from the first synapsids', async ({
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
  await test.step('When they choose “The road to mammals” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="synapsids"]');
    await expect(story).toContainText('jaw’s hinge bones');
    await story.click();
  });
  await test.step('Then The road to mammals is on in deep time, its figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*synapsids/);
    await expect(page.getByTestId('synapsid-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
