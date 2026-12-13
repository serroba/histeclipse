/**
 * Feature: Tree rings (#1491). A calendar to the year, told part by part, each part in its
 * source's own words, with the Vikings at L'Anse aux Meadows in 1021 as its example, and
 * crossdating to try: an old beam slid along a master chronology until its rings agree.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('tree rings open from the time ladder, tell the Vikings’ year, and crossdate a beam (#1491) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given the time ladder, from Hulu Cave’s uranium–thorium card', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
    await card
      .getByRole('button', { name: 'The time ladder: which clock reaches which years' })
      .click();
  });
  await test.step('When they tap tree rings’ bar', async () => {
    await card.locator('.ladder-rung[data-method="dendro"] .ladder-bar').click();
  });
  await test.step('Then its card tells it part by part, with the Vikings in Newfoundland in 1021', async () => {
    await expect(card.getByRole('heading')).toHaveText('Tree rings: how it dates');
    for (const label of [
      'What starts the clock',
      'What ticks',
      'What is measured',
      'Reaches',
      'What can go wrong',
      'On the globe',
    ])
      await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('the exact felling year of the tree');
    await expect(card).toContainText('the Vikings were present in Newfoundland in AD 1021');
    await expect(card.getByRole('link', { name: 'Kuitems et al. 2022' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1038/s41586-021-03972-8',
    );
  });
  const crossdating = card.getByRole('group', { name: /An old beam and a master tree-ring/ });
  const slider = crossdating.getByRole('slider', { name: 'Year of the beam’s outer ring' });
  const reading = card.getByTestId('crossdating-reading');
  await test.step('And an old beam sits beside the master, not yet matching', async () => {
    await expect(reading).toContainText('hardly agree');
  });
  await test.step('When they slide its outer ring to 1903, Then its rings fall on the master’s, and it was felled that year', async () => {
    await slider.fill('1903');
    await expect(reading).toContainText('It matches');
    await expect(reading).toContainText('the tree was felled in 1903');
  });
  expect(problems).toEqual([]);
});
