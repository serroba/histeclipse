/**
 * Feature: The road to mammals (#1759). The synapsids, find by find, marked in deep time where the
 * plates had them and coloured by their jaw joint and middle ear; a find's story says what its paper
 * says, its stage stated, inferred or unknown, and what is argued.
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

test('The road to mammals marks Morganucodon, and its story gives its two jaw joints in its paper’s words @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given deep time 200 million years ago over the Welsh fissures as the plates had them, with The road to mammals on', async () => {
    await page.goto('./?ma=200&scale=all&layers=synapsids&cam=37,0,2.4');
    await globeRendered(page);
  });
  await test.step('Then Morganucodon is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-synapsids', 'off');
    await expect(page.locator('[data-pick="synapsid:morganucodon"]')).toBeAttached();
  });
  await test.step('When they open it, Then its story gives its stage, stated, and quotes the paper', async () => {
    await page.locator('[data-pick="synapsid:morganucodon"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('A double joint, stated');
    await expect(card).toContainText(
      'both taxa retain the plesiomorphic articular-quadrate jaw joint',
    );
    await readMore(page);
    await expect(card.getByRole('link', { name: /^Gill et al\. 2014$/ }).last()).toBeVisible();
  });
  await test.step('And “From jaw to ear” shows above the slider, its key, its rows and its stages', async () => {
    await card.getByRole('button', { name: 'Put away' }).click();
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

test('just after the end-Permian, The road to mammals marks the Lystrosaurus embryo, its story showing its specimen', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 251.35 million years ago over the Karoo as the plates had it, with The road to mammals on', async () => {
    await page.goto('./?ma=251.35&scale=all&layers=synapsids&cam=-64,-19,2.4');
    await globeRendered(page);
  });
  await test.step('Then the embryo is marked, its story opening with the photograph cropped from its paper', async () => {
    const embryo = page.locator('[data-pick="synapsid:lystrosaurus-embryo"]');
    await expect(embryo).toBeAttached();
    await embryo.click({ force: true });
    const card = page.getByTestId('thing');
    await expect(card).toContainText('Almost complete curled up skeleton');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /synapsids\/lystrosaurus-embryo\.webp$/,
    );
  });
  expect(problems).toEqual([]);
});

test('the Life catalogue opens The road to mammals: the layer on, played from the first synapsids', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await openLifeCatalogue(page);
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
