/** Where rain, drought and the year's extreme days have changed (#530), one map at a time. */

import { collectProblems, expect, globeRendered, test } from './support';

test('rain, drought and heat paint their trends, one map at a time, and say the trend at a place @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('rain-panel');
  await test.step('Given 2020 with it on, Then rain since 1951 is painted and said', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=rain&cam=10,20,3');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-rain', 'gpcc-1951');
    await expect(panel.locator('.rain-said')).toHaveText(/^Land, 1951–2024: on average/);
    await expect(panel.locator('.rain-line')).toHaveCount(2);
  });
  await test.step('When drought is picked, Then it is painted, and the link keeps it', async () => {
    await panel.getByRole('combobox', { name: 'Which map' }).selectOption('drought');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-rain', 'drought');
    await expect(panel.locator('.rain-key')).toHaveText(/Land in drought\s*26%/);
    await expect(page).toHaveURL(/rain=drought/);
  });
  await test.step('Given a link to a place, Then the trend there', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=rain&rain=hottest&loc=48.9,2.4');
    await expect(panel.locator('.rain-place')).toHaveText(
      /°C hotter each decade, a clear trend\.$/,
    );
  });
  expect(problems).toEqual([]);
});
