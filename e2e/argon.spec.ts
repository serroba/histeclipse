/**
 * Feature: Potassium–argon and argon–argon (#1488). The clock that starts when lava cools, told
 * part by part, each part in its source's own words: opened from a find it dated, Olduvai Gorge's
 * Bed I, and on its own from the time ladder, where it reaches from recorded history to the
 * Earth's formation.
 */

import { collectProblems, expect, globeRendered, test } from './support';

// A one-pixel image, for Wikimedia's pictures: the suite does not reach out to Wikimedia.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

test('a find dated by argon–argon opens the clock told part by part, each part quoted (#1488) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the finds 1.82 million years ago, looking at Olduvai Gorge', async () => {
    await page.goto('./?ma=1.82&scale=ice&cam=-3,35.4,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they go to Olduvai and ask how it was dated', async () => {
    await page.locator('.human-site', { hasText: 'Olduvai' }).first().click();
    await card.getByText('Where next?', { exact: true }).click();
    await card.getByRole('button', { name: 'How was this dated? Argon–argon' }).click();
  });
  await test.step('Then the corner tells the clock part by part, with its reach, each part in its source’s words', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Argon–argon');
    for (const label of [
      'What starts the clock',
      'What ticks',
      'What is measured',
      'Reaches',
      'What can go wrong',
      'On the globe',
    ])
      await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('“⁴⁰K undergoes a branched decay to ⁴⁰Ar and ⁴⁰Ca');
    await expect(card).toContainText('a plateau');
    await expect(card.getByRole('link', { name: 'Deino 2012' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1016/j.jhevol.2012.05.004',
    );
    await expect(card.getByRole('link', { name: 'Schaen et al. 2021' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1130/B35560.1',
    );
  });
  expect(problems).toEqual([]);
});

test('on the time ladder, argon–argon reaches the Earth’s formation and opens its own card (#1488) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the time ladder, from Hulu Cave’s uranium–thorium card', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
    await card
      .getByRole('button', { name: 'The time ladder: which clock reaches which years' })
      .click();
  });
  await test.step('Then argon–argon is the longest bar, quoted from its source', async () => {
    await expect(card).toContainText(
      '“having the potential to date a broad variety of K-bearing materials spanning from the time of Earth’s formation into the historical realm”',
    );
  });
  await test.step('When they tap its bar, Then its card tells it part by part, and leads back', async () => {
    await card.locator('.ladder-rung[data-method="ar-ar"] .ladder-bar').click();
    await expect(card.getByRole('heading')).toHaveText('Argon–argon: how it dates');
    await expect(card.getByText('What is measured', { exact: true })).toBeVisible();
    await expect(card).toContainText('Vesuvius in 79 CE');
    await card.getByRole('button', { name: 'Back to the time ladder' }).click();
    await expect(card.getByRole('heading')).toHaveText(
      'The time ladder: which clock reaches which years',
    );
  });
  expect(problems).toEqual([]);
});
