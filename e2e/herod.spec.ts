import { collectProblems, expect, test } from './support';

test('compare two Jerusalem eclipse phases and clocks @mobile', async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  await page.getByRole('button', { name: 'Compare both eclipses' }).click();
  const player = page.getByRole('dialog', { name: 'Eclipses over Jerusalem' });
  const panels = player.locator('.night-pane');
  const first = panels.first();
  const second = panels.last();
  const button = (name: string) => player.getByRole('button', { name, exact: true });
  const slider = player.getByRole('slider');
  await expect(first).toContainText('13 Mar 4 BCE');
  await expect(second).toContainText('10 Jan 1 BCE');
  await expect(first).toContainText('Partial eclipse');
  await expect(second).toContainText('Total eclipse');
  await expect(second.locator('.night-field')).toHaveAttribute('data-moon-sunlight', '0.000');
  await expect(first.locator('canvas')).toBeVisible();
  await expect(second.locator('canvas')).toBeVisible();
  await button('Start').click();
  await expect(slider).toHaveValue('0');
  await expect(second).toContainText('9 Jan 1 BCE');
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(2);
  await button('Pause').click();
  await button('Wide sky').click();
  await first.locator('.night-field').press('ArrowLeft');
  expect(await first.locator('.night-field').getAttribute('data-look')).toBe(
    await second.locator('.night-field').getAttribute('data-look'),
  );
  await player.getByLabel('Synchronise by').selectOption('sunset');
  await expect(first).toContainText('12 Mar 4 BCE');
  await expect(second).toContainText('9 Jan 1 BCE');
  await slider.press('End');
  await expect(player).toContainText('First sunrise');
  await button('Peak').click();
  await expect(second).toContainText('Total eclipse');
  await button('Back to guide').click();
  await page.getByRole('button', { name: 'Read the evidence →' }).click();
  await expect(page).toHaveURL(/#investigations\/herod\/evidence$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'What can the sky tell us?' })).toBeVisible();
  await page.getByText('Start again →').click();
  await page.getByText(/Another investigation · The Babylonian/).click();
  await expect(page.getByRole('heading', { name: 'When was Jerusalem destroyed?' })).toBeVisible();
  expect(problems).toEqual([]);
});
