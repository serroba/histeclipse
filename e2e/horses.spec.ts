/**
 * Feature: Horses, not a straight line (#1772). The horse family as a bush, from the PETM to
 * today, find by find, marked in deep time where the plates had them and coloured by their toes
 * and tooth crowns, an argued find dashed; a find's card says what its papers say, and what is
 * argued; the figure draws the family as a bush, its side branches ending before today.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the horses mark Ashfall’s Pliohippus, its stage argued, and draw the bush with its second brackets @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 11.86 million years ago over Ashfall as the plates had it, with the horses on', async () => {
    await page.goto('./?ma=11.86&scale=all&layers=horses&cam=-96.0,42.8,2.4');
    await globeRendered(page);
  });
  await test.step('Then Ashfall’s Pliohippus is marked, its outline dashed', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-horses', 'off');
    const pliohippus = page.locator('[data-pick="horse:pliohippus-pernix-ashfall"]');
    await expect(pliohippus).toBeAttached();
    await expect(pliohippus).toHaveClass(/is-stage-4/);
    await expect(pliohippus).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it, Then its card says its stage is argued, in its papers’ words', async () => {
    await page.locator('[data-pick="horse:pliohippus-pernix-ashfall"]').dispatchEvent('click');
    await expect(card).toBeVisible();
    await expect(card).toContainText('4. One toe, high-crowned; its stage is argued');
    await expect(card).toContainText('contains both tridactyl and monodactyl individuals');
    await expect(card.getByRole('link', { name: /^Janis & Bernor 2019/ }).last()).toBeVisible();
  });
  await test.step('And “The horse bush” shows above the slider, its key the toes and teeth, its argued placements dashed', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('horse-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('horse-key')).toContainText(
      '3. Three toes, high-crowned (equines)',
    );
    await expect(figure.locator('[data-find="botai-przewalski-horses"]')).toBeAttached();
    await expect(figure.locator('[data-alt-parent]')).toHaveCount(2);
    await expect(figure.locator('details[data-note="ladder"]')).toBeAttached();
  });
  expect(problems).toEqual([]);
});

test('at Messel, the horses mark the mare and her unborn foal, her card showing the photograph cropped from its paper', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 47.64 million years ago over Messel, with the horses on', async () => {
    await page.goto('./?ma=47.64&scale=all&layers=horses&cam=4.8,47.2,2.4');
    await globeRendered(page);
  });
  await test.step('Then the Messel mare is marked', async () => {
    await expect(page.locator('[data-pick="horse:eurohippus-messel-fetus"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card shows the crop from its open paper', async () => {
    await page.locator('[data-pick="horse:eurohippus-messel-fetus"]').dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('1. Four front toes, low-crowned');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /horses\/eurohippus-messel-fetus\.webp$/,
    );
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the horses: the layer on, played from before the PETM', async ({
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
  await test.step('When they choose “Horses, not a straight line” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="horses"]');
    await expect(story).toContainText('toes and tooth crowns');
    await story.click();
  });
  await test.step('Then the horses are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*horses/);
    await expect(page.getByTestId('horse-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
