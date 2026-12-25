/** How fast the sea has risen since 1993, place by place (#528). */

import { collectProblems, expect, globeRendered, test } from './support';

test('sea level rise paints how fast the sea has risen, and says the rise at a place @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('sea-trend-panel');
  await test.step('Given 2020 with it on, Then the map is painted, with its average said', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=seaTrend&cam=10,150,3');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-sea-trend', 'on');
    await expect(panel.locator('.sea-trend-said')).toHaveText(
      /^1993–2025: up 3\.2 mm a year on average, about 10 cm in all\. The sea has risen on 99%/,
    );
  });
  await test.step('Given a link to a city, Then the rise of the sea by it', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=seaTrend&loc=40.7,-74');
    await expect(panel.locator('.sea-trend-place')).toHaveText(
      /: up \d\.\d mm a year, about \d+ cm since 1993, \d\.\d times the average\.$/,
    );
  });
  expect(problems).toEqual([]);
});
