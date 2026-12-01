/**
 * Feature: Volcanic eruptions. Eruptions dated near the year shown, from the Smithsonian's
 * Global Volcanism Program, sized by explosivity; each opens a card with its photo, summary,
 * eruptions and a link to its page.
 */

import { collectProblems, expect, globeRendered, openLayers, pickSpan, test } from './support';

// A one-pixel image, for the GVP's photos: the suite does not reach out to the Smithsonian.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

test('the eruptions of 1815 include Tambora, and a volcano opens its card @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route('https://volcano.si.edu/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given April 1815', async () => {
    await page.goto('./?t=1815-04-10T12:00');
    await globeRendered(page);
  });
  await test.step('When they turn on Volcanic eruptions in Layers', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'Volcanic eruptions' }).check();
  });
  await test.step('Then the eruptions near 1815 are marked, Tambora the largest', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*volcanoes/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-volcanoes', /^[1-9]\d*$/);
    await expect(page.getByTestId('layer-note-volcanoes')).toContainText(
      'within 25 years of 1815 CE',
    );
    await expect(page.getByTestId('layer-note-volcanoes')).toContainText(
      'The largest: Tambora, VEI 7.',
    );
  });
  await test.step('When they tap a volcano', async () => {
    await page.getByRole('button', { name: 'Close' }).first().click();
    await page.locator('.volcano-mark:visible').first().click();
  });
  await test.step('Then its card lists its eruptions, its summary and its page', async () => {
    await expect(card).toBeVisible();
    await expect(card).toContainText('Eruption');
    await expect(card.locator('.marker-card-note')).not.toHaveText('Loading its summary…');
    await expect(card.getByRole('link', { name: 'Global Volcanism Program' })).toHaveAttribute(
      'href',
      /^https:\/\/volcano\.si\.edu\/volcano\.cfm\?vn=\d+$/,
    );
  });
  const volcano = (await card.getByRole('heading').textContent()) ?? '';
  await test.step('When they ask how its eruptions were dated (#1485)', async () => {
    await card
      .getByRole('button', { name: /^How was this dated\?/ })
      .first()
      .click();
  });
  await test.step('Then the method’s card says what it dated, as the GVP put it, and leads back', async () => {
    await expect(card.getByRole('heading')).toHaveText(/^How was this dated\? /);
    await expect(card).toContainText('As the source puts it');
    await expect(card).toContainText('Smithsonian Global Volcanism Program');
    await card.getByRole('button', { name: `Back to ${volcano}` }).click();
    await expect(card.getByRole('heading')).toHaveText(volcano);
  });
  expect(problems).toEqual([]);
});

test('in deep time there are no eruptions to show', async ({ page }) => {
  const globe = page.getByTestId('globe');
  await test.step('Given a link straight to 66 million years ago, Then no eruption is marked', async () => {
    // The layer's markers load only when wanted, in historical time (#1324): here they never do.
    await page.goto('./?ma=66&layers=volcanoes');
    await globeRendered(page);
    await expect(page.locator('.volcano-mark')).toHaveCount(0);
    await expect(globe).not.toHaveAttribute('data-volcanoes', /^\d/);
  });
  await test.step('Given 1815 with its eruptions marked, When they go into deep time, Then they go', async () => {
    await page.goto('./?t=1815-04-10T12:00&layers=volcanoes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-volcanoes', /^[1-9]\d*$/);
    await pickSpan(page, 'Ice ages');
    await expect(globe).toHaveAttribute('data-volcanoes', 'off');
    await expect(page.locator('.volcano-mark:visible')).toHaveCount(0);
  });
});
