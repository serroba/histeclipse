import { collectProblems, expect, globeRendered, test } from './support';

test('one shell gives different ages in cool and warm soil (#1500)', async ({ page }) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.goto('./?ma=0.064&scale=ice&cam=30,112,3&layers=caves');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Hulu cave: its record' }).click();
  await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
  await card.getByRole('button', { name: /The time ladder/ }).click();
  await card.getByRole('button', { name: /^Amino acid racemization/ }).click();
  const slider = card.getByRole('slider', { name: /Right-handed molecules/ });
  await expect(card.locator('.marker-card-body')).toHaveJSProperty('scrollTop', 0);
  await expect(slider).toBeInViewport();
  await slider.press('Home');
  await expect(card).toContainText('all 20 are left-handed');
  await slider.press('End');
  await expect(card).toContainText('9 of 20 right-handed');
  await expect(card).toContainText('twice as old in cool soil');
  await card.getByRole('button', { name: 'Back to the time ladder' }).click();
  await expect(card.locator('.ladder-rung.is-picked')).toHaveAttribute('data-method', 'u-th');
  expect(problems).toEqual([]);
});
