/**
 * Feature: Caves (#1493). On the ice-age span, the caves whose stalagmites grew at the moment
 * shown, from SISALv3; each is flown to, and told of with its speleothems and how they were dated.
 */

import { collectProblems, expect, globeRendered, showDeepDetails, test } from './support';

test('the caves growing 64,000 years ago include Hulu, dated by uranium–thorium @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given 64,000 years ago on the ice-age span, Caves on, looking at China', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
    await globeRendered(page);
  });
  await test.step('Then the caves growing then are marked, and the note says so with its source', async () => {
    await expect(page.getByTestId('globe')).toHaveAttribute('data-caves', /^[1-9]\d*$/);
    await showDeepDetails(page);
    const note = page.getByTestId('caves-note');
    await expect(note).toContainText(/Caves: \d+ of \d+ with a speleothem growing now/);
    await expect(note.getByRole('link', { name: 'SISALv3' })).toHaveAttribute(
      'href',
      'https://doi.org/10.5287/ora-2nanwp4rk',
    );
  });
  await test.step('When they tap Hulu Cave', async () => {
    await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
  });
  await test.step('Then the view is at it, with nothing over it, and its story gives the stalagmite growing then, and the database', async () => {
    await expect(card.getByRole('heading')).toHaveText('Hulu cave');
    await expect(page).toHaveURL(/cam=32\.\d+,119\.\d+,1\.06/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(card).toContainText('MSL (growing then)');
    await expect(card).toContainText('uranium–thorium dates');
    await card.getByText('More about it').click();
    await expect(card.getByRole('link', { name: 'SISALv3 database (CC BY 4.0)' })).toBeVisible();
  });
  await test.step('When they ask how it was dated (#1485)', async () => {
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
  });
  await test.step('Then the method’s card says how many dates, in the database’s words, and leads back', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Uranium-series (U–Th)');
    await expect(card).toContainText(/[\d,]+ uranium–thorium dates in its age models \(SISALv3\)/);
    const time = card.getByRole('slider', { name: 'Time since the crust formed' });
    await time.fill('76');
    await expect(time).toHaveAttribute('aria-valuetext', /76,000 years.*50%/);
    await card.getByRole('button', { name: 'Back to Hulu cave' }).click();
    await expect(card.getByRole('heading')).toHaveText('Hulu cave');
  });
  await test.step('When they ask for only what uranium–thorium dated (#1485)', async () => {
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
    await card.getByRole('button', { name: 'Show only what Uranium-series (U–Th) dated' }).click();
  });
  await test.step('Then only the caves it dated are marked, said so, with every cave a step away', async () => {
    await expect(page).toHaveURL(/dated=u-th/);
    const note = page.getByTestId('caves-note');
    await expect(note).toContainText(
      /Only the caves dated by Uranium-series \(U–Th\): \d+ in all\./,
    );
    await expect(page.getByRole('button', { name: 'Hulu cave: its record' })).toBeVisible();
    await note.getByRole('button', { name: 'Show every cave' }).click();
    await expect(page).not.toHaveURL(/dated=/);
    await expect(note).not.toContainText('Only the caves');
  });
  expect(problems).toEqual([]);
});

test('a cave’s uranium–thorium measurements: each date’s thorium-230 against its age (#1656) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Hulu Cave’s card, 64,000 years ago', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
    await expect(card.getByRole('heading')).toHaveText('Hulu cave');
  });
  await test.step('When they open its uranium–thorium measurements', async () => {
    await card.getByRole('button', { name: 'Its uranium–thorium measurements' }).click();
  });
  await test.step('Then each speleothem’s dates and ratios, drawn against the ingrowth curves, with the way back', async () => {
    await expect(card.getByRole('heading')).toHaveText('Hulu cave: its uranium–thorium dates');
    await expect(card).toContainText(
      /\d+ dates, [\d,]+ to [\d,]+ years ago; \d+ with their ratios/,
    );
    await expect(card.locator('svg.uth-drawing .uth-date').first()).toBeAttached();
    await expect(card.getByRole('img')).toHaveAccessibleName(/thorium-230 to uranium-238/);
    await expect(
      card.getByRole('link', { name: /The half-lives, Cheng and others 2013/ }),
    ).toHaveAttribute('href', 'https://doi.org/10.1016/j.epsl.2013.04.006');
    await card.getByRole('button', { name: 'Back to Hulu cave' }).click();
    await expect(card.getByRole('heading')).toHaveText('Hulu cave');
  });
  expect(problems).toEqual([]);
});
