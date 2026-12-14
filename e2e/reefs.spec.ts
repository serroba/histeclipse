/**
 * Feature: the reef builders (#1770). Who built the reefs, from the Cambrian to today's corals,
 * find by find, marked in deep time where the plates had them and coloured by their builders, an
 * argued reef dashed; a reef's card says what its paper says, and what is argued; the figure draws
 * the builder groups as rows through time, with five reef crises as bands.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the reef builders mark the Capitan, its builders argued, and draw the builders’ rows with the reef crises @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 262 million years ago over the Capitan as the plates had it, with the reef builders on', async () => {
    await page.goto('./?ma=262.07&scale=all&layers=reefs&cam=4.4,-33.2,2.4');
    await globeRendered(page);
  });
  await test.step('Then the Capitan is marked, its outline dashed', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-reefs', 'off');
    const capitan = page.locator('[data-pick="reef:capitan-reef"]');
    await expect(capitan).toBeAttached();
    await expect(capitan).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it, Then its card names its builders in its source’s words, with the outcrop’s photograph', async () => {
    await page.locator('[data-pick="reef:capitan-reef"]').dispatchEvent('click');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Rudists and others');
    await expect(card).toContainText('bryozoans, calcareous sponges and other organisms');
    await expect(card.getByRole('link', { name: /^Harris & Kerans/ }).last()).toBeVisible();
    await expect(card.locator('img')).toHaveAttribute('src', /Capitan_Reef/);
  });
  await test.step('And “Who built the reefs” shows above the slider, the crises as bands, each told extinction linked', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('reef-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('reef-key')).toContainText('Scleractinian corals');
    await expect(figure.locator('[data-find="saiwan-rudist-biostromes"]')).toBeAttached();
    await expect(figure.locator('[data-crisis]')).toHaveCount(5);
    await expect(figure.locator('a[data-extinction="end-permian-extinction"]')).toHaveAttribute(
      'href',
      '?layers=reefs,extinctions&ma=251.9&scale=all',
    );
  });
  expect(problems).toEqual([]);
});

test('near today, the reef builders mark the Aldabra Limestone, its card showing the photograph cropped from its paper', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 127,000 years ago over Aldabra, with the reef builders on', async () => {
    await page.goto('./?ma=0.127&scale=all&layers=reefs&cam=-9.4,46.3,2.4');
    await globeRendered(page);
  });
  await test.step('Then the Aldabra Limestone is marked', async () => {
    await expect(page.locator('[data-pick="reef:aldabra-limestone"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card shows the crop from its open paper', async () => {
    await page.locator('[data-pick="reef:aldabra-limestone"]').dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('Scleractinian corals');
    await expect(card.locator('img')).toHaveAttribute('src', /reefs\/aldabra-limestone\.webp$/);
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the reef builders: the layer on, played from before the first reefs', async ({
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
  await test.step('When they choose “Reef builders” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="reefs"]');
    await expect(story).toContainText('Who built the reefs');
    await story.click();
  });
  await test.step('Then the reef builders are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*reefs/);
    await expect(page.getByTestId('reef-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
