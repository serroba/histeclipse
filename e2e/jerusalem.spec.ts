import { collectProblems, expect, test } from './support';

test('a shared investigation opens on the question and leads into the checker @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/jerusalem');
  const guide = page.locator('.case-guide');
  await expect(guide.getByRole('heading', { name: 'When was Jerusalem destroyed?' })).toBeVisible();
  await guide.getByText('Explore the evidence →').click();
  await expect(guide).toContainText('597 BCE');
  await guide.getByText('Compare the skies →').click();
  await expect(guide).toContainText('10 May 588 BCE');
  await expect(guide).toContainText('30 Apr 568 BCE');
  await guide.getByRole('checkbox').check();
  await expect(guide).toContainText('29 Apr 568 BCE');
  await expect(guide).toContainText('Fits the westward distance');
  await expect(page).toHaveURL(/#investigations\/jerusalem\/skies$/);
  await page.reload();
  await expect(guide).toContainText('10 May 588 BCE');
  await guide.getByText('Check the other records →').click();
  await expect(guide).toContainText('20 of 21 fit');
  await expect(guide).toContainText('10 of 21 fit');
  await guide.getByText('Test the assumptions →').click();
  await guide.getByText('Test the May dates').click();
  await expect(page.locator('[data-record="I-9-moon"]')).toContainText('10 May 588 BCE');
  await page.locator('[data-record="I-9-moon"]').click();
  await expect(page.getByTestId('tablet-record')).toContainText('β Virginis');
  await page.getByRole('button', { name: 'Back to the tablet' }).click();
  await expect(page.locator('[data-record="I-9-moon"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await guide.getByText('What can we conclude? →').click();
  await expect(guide).toContainText('568/567 BCE');
  await guide.getByText('Close', { exact: true }).click();
  await expect(page).not.toHaveURL(/#investigations/);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'People' }).click();
  await page.getByRole('button', { name: 'Historical investigations' }).click();
  await expect(guide.getByRole('heading', { name: 'When was Jerusalem destroyed?' })).toBeVisible();
  expect(problems).toEqual([]);
});
