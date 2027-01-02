/**
 * Feature: First animals (#1757). The first animals, find by find, from the Ediacaran to the
 * Cambrian explosion, marked in deep time where the plates had them and coloured by body plan;
 * the oldest are older than the 540 Myr span, so the story draws on all of Earth's history too.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  openLifeCatalogue,
  test,
  readMore,
} from './support';

test('the First animals layer marks Dickinsonia before the maps, and its story gives both sides @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given deep time 558 million years ago on all of Earth’s history, over the White Sea as the plates had it, with First animals on', async () => {
    await page.goto('./?ma=558&scale=eons&layers=firstAnimals&cam=-24,-98,2.4');
    await globeRendered(page);
  });
  await test.step('Then Dickinsonia is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-first-animals', 'off');
    await expect(
      page.locator('[data-pick="firstanimal:dickinsonia-white-sea-steroids"]'),
    ).toBeAttached();
  });
  await test.step('When they open it, Then its story gives its body plan, its steroids and the lichen reading against them', async () => {
    await page
      .locator('[data-pick="firstanimal:dickinsonia-white-sea-steroids"]')
      .click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Quilted or segmented, with no clear head');
    await expect(card).toContainText('93% cholesteroids');
    await expect(card).toContainText('Glomeromycota');
    await readMore(page);
    await expect(card.getByRole('link', { name: /^Retallack 2022$/ }).last()).toBeVisible();
  });
  await test.step('And “The early animal tree” shows above the slider, its key, its branches and its body plans', async () => {
    await card.getByRole('button', { name: 'Put away' }).click();
    const figure = page.getByTestId('first-animal-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('first-animal-key')).toContainText('Argued, outside the key');
    await expect(figure.locator('[data-find="weng-an-embryos"]')).toBeAttached();
    await expect(figure.getByTestId('first-animal-rows')).toContainText('Comb jellies');
  });
  expect(problems).toEqual([]);
});

test('on the 540 Myr span, First animals marks Opabinia in the Burgess Shale', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 507.5 million years ago on the 540 Myr span, with First animals on', async () => {
    await page.goto('./?ma=507.5&scale=all&layers=firstAnimals&cam=2,-81,2.4');
    await globeRendered(page);
  });
  await test.step('Then Opabinia is marked, its story opening with a picture of its specimen', async () => {
    const opabinia = page.locator('[data-pick="firstanimal:burgess-opabinia"]');
    await expect(opabinia).toBeAttached();
    await opabinia.click({ force: true });
    const card = page.getByTestId('thing');
    await expect(card).toContainText('five eyes on top of the head');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /first-animals\/burgess-opabinia\.webp$/,
    );
  });
  expect(problems).toEqual([]);
});

test('the Life catalogue opens the First animals story: the layer on, played on all of Earth’s history', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await openLifeCatalogue(page);
  });
  await test.step('When they choose “First animals” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="firstAnimals"]');
    await expect(story).toContainText('Cambrian explosion');
    await story.click();
  });
  await test.step('Then First animals is on in deep time, on all of Earth’s history, its figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*firstAnimals/);
    await expect(page).toHaveURL(/scale=eons/);
    await expect(page.getByTestId('first-animal-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
