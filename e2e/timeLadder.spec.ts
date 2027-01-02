/**
 * Feature: The time ladder (#1486). From any method's "How was this dated?" card, the ladder of
 * clocks, each across the years it dates, the moment shown marked across them; a bar opens its
 * clock's card.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the time ladder marks the moment shown, and a bar opens its clock (#1486) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const ladder = card.getByRole('img', { name: /clocks on a scale from one year/ });
  await test.step('Given Hulu Cave’s uranium–thorium card, 64,000 years ago', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
  });
  await test.step('When they open the time ladder', async () => {
    await card
      .getByRole('button', { name: 'The time ladder: which clock reaches which years' })
      .click();
  });
  await test.step('Then every clock is on it, sourced, and the moment shown is marked: only some reach it', async () => {
    await expect(card.getByRole('heading')).toHaveText(
      'The time ladder: which clock reaches which years',
    );
    await expect(ladder).toHaveAccessibleName(
      /At the moment shown, 64,\d{3} years ago, \d+ of them reach it\./,
    );
    await expect(card).toContainText('“GICC05 continuously covers the past 60 ka”');
    await expect(card.locator('.ladder-rung.is-picked')).toHaveAttribute('data-method', 'u-th');
    await expect(card.locator('.ladder-rung[data-method="radiocarbon"]')).toHaveClass(/is-out/);
  });
  await test.step('When they tap the tree-ring bar, Then its card, which leads back to the ladder and on to the cave’s method', async () => {
    await card.locator('.ladder-rung[data-method="dendro"] .ladder-bar').click();
    await expect(card.getByRole('heading')).toHaveText('Tree rings: how it dates');
    await card.getByRole('button', { name: 'Back to the time ladder' }).click();
    await card
      .getByRole('button', { name: 'Back to How was this dated? Uranium-series (U–Th)' })
      .click();
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Uranium-series (U–Th)');
  });
  expect(problems).toEqual([]);
});

test('the moment marked moves with the time shown: a core in 1980 is within reach of lead-210 (#1486) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given how a core was dated by lead-210, in 1980', async () => {
    await page.goto('./?t=1980-06-01T12:00&cam=63.5,10.1,2.2&layers=cores');
    await globeRendered(page);
    await expect(page.locator('[data-pick="core:572"]')).toBeVisible();
    await page.locator('[data-pick="core:572"]').click({ force: true });
    await card
      .getByRole('button', { name: 'How was this dated? Lead-210 and caesium-137' })
      .click();
    await card
      .getByRole('button', { name: 'The time ladder: which clock reaches which years' })
      .click();
  });
  await test.step('Then the moment is marked some decades ago, and lead-210 reaches it', async () => {
    await expect(card.getByRole('img', { name: /clocks on a scale/ })).toHaveAccessibleName(
      /At the moment shown, \d{2} years ago, \d+ of them reach it\./,
    );
    await expect(card.locator('.ladder-rung[data-method="pb210-cs137"]')).not.toHaveClass(/is-out/);
  });
  expect(problems).toEqual([]);
});

test('obsidian hydration has a temperature comparison without a date range (#1501)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
  await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
  await card.getByRole('button', { name: /The time ladder/ }).click();
  await expect(card.locator('[data-method="obsidian"] .ladder-bar')).toHaveCount(0);
  await card.getByRole('button', { name: /Obsidian hydration/ }).click();
  await expect(card).toContainText('OHD is unreliable.');
  const slider = card.getByRole('slider', { name: 'Time since the glass broke' });
  await slider.press('Home');
  await expect(card).toContainText('Neither has a rim');
  await slider.press('End');
  await expect(card).toContainText('warmer glass has a thicker rim');
  await card.getByRole('button', { name: 'Back to the time ladder' }).click();
  await expect(card.locator('.ladder-rung.is-picked')).toHaveAttribute('data-method', 'u-th');
  expect(problems).toEqual([]);
});
