import { showPeriodBands, expect, test } from './support';

// Words a newcomer may not know explain themselves on a tap, phones having no hover (#1571).
test('a tap on a dotted word says what it means, and a second tap puts it away @mobile', async ({
  page,
}) => {
  await page.goto('./');
  // On a phone the spans wait behind a first visit's welcome (#1917).
  await page.getByRole('button', { name: 'Close the welcome' }).click();
  await page
    .locator('.time-scale .time-option')
    .filter({ hasText: 'Ice ages', visible: true })
    .first()
    .click();
  const tip = page.getByTestId('term-tip');
  await expect(tip).toBeHidden();

  await showPeriodBands(page);
  await page.getByTestId('deep-rate').click();
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('kyr means a thousand years');
  const box = await tip.boundingBox();
  const view = page.viewportSize();
  expect(box !== null && view !== null && box.x >= 0 && box.x + box.width <= view.width).toBe(true);

  await page.getByTestId('deep-period').click();
  await expect(tip).toContainText('names geologists give to stretches of Earth’s past');

  await page.getByTestId('deep-period').click();
  await expect(tip).toBeHidden();

  // The bands' names: a tap on a band goes to it, so the ⓘ beside them says what they are.
  await page.locator('.period-info').filter({ visible: true }).first().click();
  await expect(tip).toContainText('names geologists give to stretches of Earth’s past');
});
