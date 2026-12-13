/**
 * Feature: Flight, four times (#1763). Insects, pterosaurs, birds and bats, find by find, marked in
 * deep time where the plates had them and coloured by what their wing is made of; a find's card
 * says what its paper says, a glider and a wing by lineage only flagged, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('Flight, four times marks Archaeopteryx at Solnhofen, and its card gives its wing in its paper’s words @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 150 million years ago over Solnhofen as the plates had it, with Flight, four times on', async () => {
    await page.goto('./?ma=150&scale=all&layers=flight&cam=41,19,2.4');
    await globeRendered(page);
  });
  await test.step('Then Archaeopteryx is marked', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-flight', 'off');
    await expect(page.locator('[data-pick="flight:archaeopteryx-flight"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card gives its wing, and quotes the paper', async () => {
    await page.locator('[data-pick="flight:archaeopteryx-flight"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Feathers (birds)');
    await expect(card).toContainText('short-distance flapping');
    await expect(card.getByRole('link', { name: /^Voeten et al\. 2018$/ }).last()).toBeVisible();
  });
  await test.step('And “Four wings” shows above the slider, its key, its rows and its wings', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('flight-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('flight-key')).toContainText('Skin across the hand (bats)');
    await expect(figure.locator('[data-find="palaeochiropteryx"]')).toBeAttached();
    await expect(figure.getByTestId('flight-wings')).toContainText('Skin on a rod of bone');
    await expect(figure.getByTestId('flight-rows')).toContainText('Yi and Ambopteryx: a dead end');
  });
  expect(problems).toEqual([]);
});

test('in the Jurassic, Flight, four times marks Yi qi, and its card, a glider’s, shows its specimen', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 160.05 million years ago over Mutoudeng as the plates had it, with Flight, four times on', async () => {
    await page.goto('./?ma=160.05&scale=all&layers=flight&cam=42,123,2.4');
    await globeRendered(page);
  });
  await test.step('Then Yi is marked, its label hidden under the anurognathids’ from the same beds', async () => {
    await expect(page.locator('[data-pick="flight:yi-qi"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card is a glider’s, with the photograph cropped from its paper', async () => {
    await page.locator('[data-pick="flight:yi-qi"]').dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('a glider, no powered flight');
    await expect(card).toContainText('the intriguing possibility');
    await expect(card.locator('img')).toHaveAttribute('src', /flight\/yi-qi\.webp$/);
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens Flight, four times: the layer on, played from before the first winged insects', async ({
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
  await test.step('When they choose “Flight, four times” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="flight"]');
    await expect(story).toContainText('each with a wing of its own');
    await story.click();
  });
  await test.step('Then Flight, four times is on in deep time, its figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*flight/);
    await expect(page.getByTestId('flight-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
