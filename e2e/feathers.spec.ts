/**
 * Feature: Feathered animals (#1575). Fossils with feathers, marked in deep time where the plates
 * had them; a find's card says what its paper says of its feathers, and what is argued.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Berlin Archaeopteryx has a credited photograph and an optional museum cast @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .click({ force: true });
  const card = page.getByTestId('marker-card');
  await expect(card).toBeVisible();
  const photo = card.getByAltText(/The Berlin Archaeopteryx fossil/);
  await expect(photo).toBeVisible();
  await expect(photo).toHaveJSProperty('naturalWidth', 740);
  await expect(card.getByRole('link', { name: 'CC BY-SA 3.0' })).toBeVisible();
  await expect(card).toContainText('not a scan of the original');
  const model = card.getByRole('link', { name: 'Explore cast in 3D (opens a new tab)' });
  await expect(model).toHaveAttribute(
    'href',
    'https://sketchfab.com/3d-models/archaeopteryx-fossil-cast-eea4d66eaad34adb80969d9939835d05',
  );
  await expect(model).toHaveAttribute('target', '_blank');
  await expect(model).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(card.locator('iframe')).toHaveCount(0);
  await expect.poll(() => card.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await card.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(card).toBeHidden();
  await expect(card.locator('iframe')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('the Feathered animals layer marks the Jehol finds, and a card quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 124 million years ago, with the feathered animals on', async () => {
    await page.goto('./?ma=124&scale=all&layers=feathers&cam=43,122,2.2');
    await globeRendered(page);
  });
  await test.step('Then the Jehol finds are marked, Confuciusornis among them', async () => {
    await expect(globe).not.toHaveAttribute('data-feathers', 'off');
    await expect(page.locator('[data-pick="feather:confuciusornis"]')).toBeAttached();
  });
  await test.step('When they open Confuciusornis, Then its card gives its feathers in its paper’s words', async () => {
    await page.locator('[data-pick="feather:confuciusornis"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Confuciusornis sanctus');
    await expect(card).toContainText('Asymmetric vanes (stage V)');
    await expect(card).toContainText('a thin outer vane and a much wider inner vane');
    await expect(card.getByRole('link', { name: 'Chiappe et al. 1999' })).toBeVisible();
  });
  await test.step('And “How feathers evolved” shows above the slider, its key and a note that opens', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('feather-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('feather-key')).toContainText('Asymmetric vanes (stage V)');
    await expect(figure.locator('[data-find="confuciusornis"]')).toBeAttached();
    const note = figure.locator('details[data-note="colour"]');
    await note.locator('summary').click();
    await expect(note).toHaveAttribute('open', '');
    // Named in the note's words and listed after them, each a link (#1625).
    const lindgren = note.getByRole('link', { name: 'Lindgren et al. 2015' });
    await expect(lindgren).toHaveCount(2);
    await expect(note.locator('a.cite').and(lindgren)).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the Feathered animals story: the layer on, played from the Jurassic', async ({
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
  await test.step('When they choose “Feathered animals” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="feathers"]');
    await expect(story).toContainText('How feathers evolved');
    await story.click();
  });
  await test.step('Then the feathered animals are on in deep time', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-feathers', 'off');
    await expect(page.getByTestId('feather-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('one story at a time: the feathers end the eclipse of Thales, and fitting Thales brings its eclipse back (#1612) @mobile', async ({
  page,
}) => {
  // Two arrivals and a trip to deep time: 20–33 s on CI's phones, past the default 30 s.
  test.slow();
  const problems = collectProblems(page);
  await test.step('Given the eclipse of Thales arrived at from Explore', async () => {
    await page.goto('./?explore=eclipse-of-thales');
    await globeRendered(page);
    await expect(page.locator('.explore-context')).toContainText('The eclipse of Thales');
  });
  await test.step('When they open the Feathered animals story', async () => {
    const finder = page.getByRole('button', { name: 'Find an animal and follow its story' });
    if (await finder.isVisible()) {
      await finder.click();
    } else {
      await page.getByRole('button', { name: 'Explore' }).click();
      await page.getByRole('tab', { name: 'Life' }).click();
      await page.getByRole('button', { name: /An animal’s story/ }).click();
    }
    await page.locator('.life-stories [data-story="feathers"]').click();
  });
  await test.step('Then the header no longer names Thales', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page).not.toHaveURL(/explore=/);
    await expect(page.locator('.explore-context')).toBeHidden();
  });
  await test.step('When they go Back, Then Thales is shown again, the feathers gone (#1634)', async () => {
    await page.goBack();
    await expect(page).toHaveURL(/explore=eclipse-of-thales/);
    await expect(page).not.toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page.locator('.explore-context')).toContainText('The eclipse of Thales');
  });
  await test.step('When they go to deep time and fit Thales, Then its eclipse is picked again', async () => {
    await page.locator('.hud-date-button').click();
    await page.getByRole('textbox', { name: 'A year or an age' }).fill('250 Ma');
    await page.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(page.locator('.hud-date')).toHaveText('250 million years ago');
    await page.getByRole('button', { name: /^Fit this topic/ }).click();
    await expect(page).toHaveURL(/sel=solar:-0584-05-28/);
    await expect(page.locator('.hud-date')).toContainText('585 BCE');
  });
  expect(problems).toEqual([]);
});

test('Australian museum feathers have credited images and collection references @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  for (const specimen of [
    {
      id: 'koonwarra',
      ma: 118,
      credit: 'Martin Kundrat',
      imageWidth: 878,
      collection: 'Museums Victoria',
    },
    {
      id: 'mcgraths-flat',
      ma: 13.5,
      credit: 'CC BY 4.0; cropped',
      imageWidth: 750,
      collection: 'Australian Museum, Sydney',
    },
  ]) {
    await page.goto(`./?ma=${String(specimen.ma)}&scale=all&layers=feathers`);
    await globeRendered(page);
    await page
      .getByTestId('feather-figure')
      .locator(`[data-find="${specimen.id}"]`)
      .click({ force: true });
    const card = page.getByTestId('marker-card');
    await expect(card).toBeVisible();
    await expect(card).toContainText(specimen.collection);
    await expect(card).toContainText(specimen.credit);
    await expect(card).toContainText('CC BY 4.0');
    await expect(card.locator('.marker-card-image img')).toHaveJSProperty(
      'naturalWidth',
      specimen.imageWidth,
    );
    await expect
      .poll(() => card.evaluate((node) => node.scrollWidth <= node.clientWidth))
      .toBe(true);
  }
  expect(problems).toEqual([]);
});
