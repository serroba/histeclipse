import { collectProblems, expect, test } from './support';

test('compare two Jerusalem eclipse phases and clocks @mobile', async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  const player = page.getByRole('region', { name: 'Eclipses over Jerusalem' });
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
  expect(problems).toEqual([]);
});

test('preserve the selected eclipse minute and timeline when following the evidence @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  const player = page.getByRole('region', { name: 'Eclipses over Jerusalem' });
  const first = player.locator('.night-pane').first();
  const slider = player.getByRole('slider');
  await slider.fill('170');
  await page.getByRole('link', { name: 'Evidence' }).click();
  await expect(slider).toHaveValue('170');
  await expect(slider).toBeInViewport();
  await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeInViewport();
  await expect(first.locator('canvas')).toBeVisible();
  await expect(page).toHaveURL(/#investigations\/herod\/evidence$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'What can the sky tell us?' })).toBeVisible();
  await page.getByRole('link', { name: 'To Passover' }).click();
  await expect(page).toHaveURL(/#investigations\/herod\/timelines$/);
  await expect(page.locator('.pass-cards')).toContainText('11 days too late');
  await page.getByRole('button', { name: 'Shorter example' }).click();
  await expect(page.locator('.pass-cards')).toContainText('5 days to spare');
  await page.getByRole('link', { name: 'Eclipses' }).click();
  await page.getByRole('link', { name: 'To Passover' }).click();
  await expect(page.locator('.pass-cards')).toContainText('5 days to spare');
  await page.getByRole('link', { name: 'Evidence' }).click();
  await page.getByText(/Another investigation · The Babylonian/).click();
  await expect(page.getByRole('heading', { name: 'When was Jerusalem destroyed?' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('change event durations and the Passover dates independently @mobile', async ({ page }) => {
  await page.goto('./#investigations/herod/timelines');
  const cards = page.locator('.pass-cards section');
  await expect(cards.first()).toContainText('Mourning ends');
  await expect(cards.last()).toContainText('52 days to spare');
  await expect(page.locator('.night-pane canvas').first()).toBeVisible();
  await page.getByRole('button', { name: 'Shorter example' }).click();
  const medical = page.getByLabel('Herod’s illness worsens · added days');
  await medical.fill('6');
  await expect(cards.first()).toContainText('Same day as Passover');
  await page.getByLabel('Passover shift in 4 BCE').selectOption('1');
  await expect(cards.first()).toContainText('1 day to spare');
  await expect(cards.last()).toContainText('63 days to spare');
  await page.getByText('Herod dies', { exact: true }).click();
  await expect(page.getByText(/Herod revises his will/)).toBeVisible();
  await medical.fill('-1');
  await expect(page.getByText('Enter whole days from 0 to 90.')).toBeVisible();
  await page.getByRole('button', { name: 'Published estimates' }).click();
  await expect(cards.first()).toContainText('11 days too late');
  await expect(page.getByLabel('Passover shift in 4 BCE')).toHaveValue('0');
});

test('move from the comparison into Earth and Sky and back @mobile', async ({ page }) => {
  await page.goto('./#investigations/herod');
  const main = page.getByRole('main');
  await expect(main).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  const slider = main.getByRole('slider');
  await slider.fill('165');
  await main.getByLabel('Eclipse to explore').selectOption('1');
  await main.getByRole('button', { name: 'Earth', exact: true }).click();
  await expect(page.getByTestId('globe')).toBeVisible();
  await expect(page).toHaveURL(/mode=globe.*t=0000-01-09.*cam=31.7780,35.2350/);
  await page.getByRole('link', { name: 'Compare Herod’s eclipses' }).click();
  await expect(slider).toHaveValue('165');
  await main.getByLabel('Eclipse to explore').selectOption('4');
  await main.getByRole('button', { name: 'Sky', exact: true }).click();
  await expect(page).toHaveURL(/mode=sky.*t=-0003-03-13/);
  await expect(main).toHaveCount(0);
  await page.goBack();
  await expect(slider).toHaveValue('165');
});

test('change rotation and site without changing the two Jerusalem skies @mobile', async ({
  page,
}) => {
  await page.goto('./#investigations/herod/evidence');
  const panel = page.locator('.eclipse-survey');
  await expect(panel).toContainText('6 eclipses');
  await panel.getByLabel('Observing site').selectOption('Caesarea');
  await panel.getByLabel('Earth rotation estimate').selectOption('Higher ΔT');
  await expect(panel).toContainText('02:58');
  await expect(page.locator('.night-pane').first()).toContainText('03:04');
  await panel.getByText('All 21 eclipses', { exact: false }).click();
  await expect(panel.locator('details tbody tr')).toHaveCount(21);
  await expect(panel.locator('details tbody tr').last()).toContainText('Rises during');
});

test('slide between live skies, follow a night and return to both @mobile', async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  const main = page.getByRole('main');
  const panes = main.locator('.night-pane');
  const grip = main.getByRole('separator');
  const first = panes.first().locator('.night-field');
  await expect(first).toHaveAttribute('data-look', /,1\.0$/);
  await main.getByRole('button', { name: 'Wide sky' }).click();
  await expect(first.locator('.is-mark', { hasText: 'Moon' })).toBeVisible();
  await expect
    .poll(async () => Number((await first.getAttribute('data-look'))?.split(',')[2]))
    .toBeGreaterThan(50);
  const box = await grip.boundingBox();
  const bounds = await main.locator('.night-fields').boundingBox();
  if (!box || !bounds) throw new Error('Missing night divider');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + bounds.width * 0.2, box.y + box.height / 2, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(grip).toHaveAttribute('aria-valuenow', '70');
  await grip.press('Enter');
  await expect(grip).toHaveAttribute('aria-valuenow', '50');
  await main.getByText('10 Jan 1 BCE', { exact: true }).click();
  await expect(grip).toHaveAttribute('aria-valuenow', '0');
  await expect(main.getByLabel('Eclipse to explore')).toHaveValue('1');
  await main.getByLabel('Eclipse to explore').selectOption('4');
  await expect(grip).toHaveAttribute('aria-valuenow', '100');
  await main.getByLabel('Eclipse to explore').selectOption('1');
  await expect(grip).toHaveAttribute('aria-valuenow', '0');
  await main.getByRole('button', { name: 'Moon close-up' }).click();
  await expect(panes.last().locator('.night-field')).toHaveAttribute('data-look', /,1\.0$/);
  await main.getByText('10 Jan 1 BCE', { exact: true }).click();
  await expect(grip).toHaveAttribute('aria-valuenow', '50');
  expect(problems).toEqual([]);
});

test('enter Jerusalem directly from Explore @mobile', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'People' }).click();
  await page.getByRole('button', { name: 'Herod’s eclipses' }).click();
  await expect(page.getByRole('main').locator('.night-pane canvas')).toHaveCount(2);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});
