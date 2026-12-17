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
  await expect(guide).toContainText('What if the planet names are uncertain?');
  await expect(
    guide.getByText('The case for an alternative calendar and lunar readings'),
  ).toBeHidden();
  await guide.getByText('Sources and further reading').click();
  await expect(
    guide.getByText('The case for an alternative calendar and lunar readings'),
  ).toBeVisible();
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

test('explore a night in Babylon, change dates and return to the same reading @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/jerusalem');
  await page.getByRole('button', { name: 'Look up from Babylon' }).click();
  const player = page.getByRole('dialog', { name: 'A night in Babylon' });
  const field = player.locator('.night-field');
  const slider = player.getByRole('slider');
  const button = (name: string) => player.getByRole('button', { name, exact: true });
  await expect(player).toContainText('10 May 588 BCE');
  await expect(player).toContainText('0.98° east');
  await expect(field.locator('.is-mark', { hasText: 'Moon' })).toBeVisible();
  const before = await field.getAttribute('data-moon-altitude');
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(108);
  await expect(field).not.toHaveAttribute('data-moon-altitude', before ?? '');
  await button('Pause').click();
  const stopped = Number(await slider.inputValue());
  await button('Reverse').click();
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(stopped - 5);
  await button('Pause').click();
  await button('Sunset').click();
  await expect(slider).toHaveValue('0');
  await slider.press('End');
  await expect(player).toContainText('Sunrise');
  await slider.press('Home');
  await button('Wide sky').click();
  await expect(button('Follow Moon')).toHaveAttribute('aria-pressed', 'false');
  await button('Follow Moon').click();
  await field.press('ArrowLeft');
  await button('Zoom in').click();
  const box = await field.boundingBox();
  if (!box) throw new Error('Missing sky');
  const start = await field.getAttribute('data-look');
  await page.mouse.move(box.width / 2, box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.width / 2 + 80, box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(field).not.toHaveAttribute('data-look', start ?? '');
  await expect(button('Follow Moon')).toHaveAttribute('aria-pressed', 'false');
  await player.getByLabel('Candidate year').selectOption('568');
  await player.getByLabel('Nisannu night').selectOption('8');
  await expect(player).toContainText('29 Apr 568 BCE');
  await expect(slider).toHaveValue('0');
  await button('Back to guide').click();
  await page.locator('.case-next').click();
  await page.locator('.case-next').click();
  await page.getByRole('checkbox').check();
  await page.locator('.case-pair article').last().getByRole('button').click();
  await expect(player).toContainText('29 Apr 568 BCE');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('checkbox')).toBeChecked();
  expect(problems).toEqual([]);
});
