/** Where the sea has lost oxygen since 2004, by depth and at a place (#531). */

import { collectProblems, expect, globeRendered, test } from './support';

test('ocean oxygen paints where the sea has lost it, and says the change at a place @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('ocean-oxygen-panel');
  await test.step('Given 2020 with it on, Then the map is painted, with the loss said', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=oceanOxygen&cam=-20,-20,3');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-ocean-oxygen', 'on');
    await expect(panel.locator('.ocean-oxygen-said')).toHaveText(
      /^2004–2024: the top 2 km of the sea lost about 0\.5% of its oxygen each decade\. Clearly less on 5\d%/,
    );
    await expect(panel.locator('dd')).toHaveText(['−0.3%', '−0.5%', '−0.5%, not clear']);
  });
  await test.step('Given a link to a place, Then how the sea by it changed', async () => {
    await page.goto('./?t=2020-06-01T12:00Z&layers=oceanOxygen&loc=-33.9,18.4');
    await expect(panel.locator('.ocean-oxygen-place')).toHaveText(
      /: \d+ g less under each square metre each decade, a clear trend\.$/,
    );
  });
  expect(problems).toEqual([]);
});
