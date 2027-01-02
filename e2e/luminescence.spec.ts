/**
 * Feature: Luminescence (#1492). When a grain last saw daylight, or a flint a fire: each clock
 * told part by part, each part in its source's own words, opened from the human finds it dated,
 * Madjedbebe in Australia and Jebel Irhoud in Morocco, with the store played emptying and
 * filling.
 */

import { collectProblems, expect, globeRendered, test } from './support';

// A one-pixel image, for Wikimedia's pictures: the suite does not reach out to Wikimedia.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

const PARTS = [
  'What starts the clock',
  'What ticks',
  'What is measured',
  'Reaches',
  'What can go wrong',
  'On the globe',
];

test('Madjedbebe opens optical dating told part by part, and its grain empties in daylight and fills buried (#1492) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the finds 65,000 years ago, looking at northern Australia', async () => {
    await page.goto('./?ma=0.065&scale=ice&cam=-12.5,132.9,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they go to Madjedbebe and ask how it was dated', async () => {
    await page.locator('.human-site', { hasText: 'Madjedbebe' }).first().click();
    await card.getByText('Where next?', { exact: true }).click();
    await card
      .getByRole('button', { name: 'How was this dated? Optically stimulated luminescence' })
      .click();
  });
  await test.step('Then the corner tells the clock part by part, each part in its source’s words', async () => {
    await expect(card.getByRole('heading')).toHaveText(
      'How was this dated? Optically stimulated luminescence',
    );
    for (const label of PARTS) await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('typically less than a minute in sunlight');
    await expect(card).toContainText('Human occupation began around 65,000 years ago');
    await expect(card.getByRole('link', { name: 'Penkman et al. 2022' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1073/pnas.2109324119',
    );
  });
  const grain = card.getByRole('group', { name: /A grain of sand, emptied by daylight/ });
  const reading = card.getByTestId('bleach-reading');
  await test.step('And the grain starts in daylight, its store emptying', async () => {
    await expect(reading).toContainText('In daylight, the grain’s store empties');
  });
  await test.step('When they play it, Then it is buried and its store fills, nearly full by the end', async () => {
    await grain.getByRole('button', { name: 'Play' }).click();
    await expect(reading).toContainText('nearly full, and the clock is running out', {
      timeout: 15_000,
    });
  });
  await test.step('When they step back to just after burial, Then the store is empty and the clock starts', async () => {
    await grain.getByRole('slider', { name: 'Time, from the reset to burial' }).fill('20');
    await expect(reading).toHaveText(
      'The clock starts: buried out of the light, its store is empty.',
    );
  });
  expect(problems).toEqual([]);
});

test('Jebel Irhoud opens thermoluminescence told part by part, its flints emptied by a fire (#1492) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the finds 315,000 years ago, looking at Morocco', async () => {
    await page.goto('./?ma=0.315&scale=ice&cam=31.9,-8.9,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they go to Jebel Irhoud and ask how it was dated', async () => {
    await page.locator('.human-site', { hasText: 'Jebel Irhoud' }).first().click();
    await card.getByText('Where next?', { exact: true }).click();
    await card.getByRole('button', { name: 'How was this dated? Thermoluminescence' }).click();
  });
  await test.step('Then the corner tells the clock part by part, with the flints’ 315,000 years', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Thermoluminescence');
    for (const label of PARTS) await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('heated to high temperatures in a fire');
    await expect(card).toContainText('315 ± 34 thousand years ago');
    await expect(card.getByRole('link', { name: 'Richter et al. 2017' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1038/nature22335',
    );
  });
  await test.step('And its drawing is a flint emptied by a fire', async () => {
    await expect(card.getByTestId('bleach-reading')).toContainText(
      'In the fire, the flint’s store empties',
    );
  });
  expect(problems).toEqual([]);
});
