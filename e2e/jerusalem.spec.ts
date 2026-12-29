import type { Page, Locator } from '@playwright/test';
import { collectProblems, expect, test } from './support';

function study(page: Page) {
  const bar = page.locator('.study-bar');
  const button = (name: string) => bar.getByRole('button', { name, exact: true });
  const year = (n: number) => page.locator('.lift-night[data-year="' + String(n) + '"]');
  const slider = bar.getByRole('slider', { name: 'Time through the night' });
  return { bar, button, year, slider };
}

test('a shared investigation opens in the sky and leads into the checker @mobile', async ({
  page,
}) => {
  test.slow(); // Reload the app, open the tablet checker and return through Explore.
  const problems = collectProblems(page);
  await page.goto('./#investigations/jerusalem');
  const { button } = study(page);
  await expect(page.locator('.observer-location')).toContainText('Babylon');
  await expect(page.locator('.observer-question')).toContainText('VAT 4956');
  await button('Evidence').click();
  const guide = page.locator('.case-guide');
  await expect(guide.getByRole('heading', { name: 'When was Jerusalem destroyed?' })).toBeVisible();
  await guide.getByText('Explore the evidence').click();
  await expect(guide).toContainText('597 BCE');
  await guide.getByText('Compare the skies').click();
  await expect(guide).toContainText('10 May 588 BCE');
  await expect(guide).toContainText('30 Apr 568 BCE');
  await guide.getByRole('checkbox').check();
  await expect(guide).toContainText('29 Apr 568 BCE');
  await expect(guide).toContainText('Fits the westward distance');
  await expect(page).toHaveURL(/investigation=jerusalem.*skies/);
  await page.reload();
  await expect(guide.getByRole('checkbox')).toBeChecked();
  await expect(guide).toContainText('29 Apr 568 BCE');
  await guide.getByText('Check the other records').click();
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
  await guide.getByText('Test the assumptions').click();
  await guide.getByText('Test the May dates').click();
  await expect(page.locator('[data-record="I-9-moon"]')).toContainText('10 May 588 BCE');
  await page.locator('[data-record="I-9-moon"]').click();
  await expect(page.getByTestId('tablet-record')).toContainText('β Virginis');
  await page.getByRole('button', { name: 'Back to the tablet' }).click();
  await expect(page.locator('[data-record="I-9-moon"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await guide.getByText('What can we conclude?').click();
  await expect(guide).toContainText('568/567 BCE');
  await button('World timeline').click();
  await expect(page).not.toHaveURL(/investigation=/);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'People' }).click();
  await page.getByRole('button', { name: /Babylonian diary/ }).click();
  await expect(page.locator('.observer-location')).toContainText('Babylon');
  expect(problems).toEqual([]);
});

test('play both Babylon skies together and reverse time @mobile', async ({ page }) => {
  test.slow(); // Two WebGL skies, both overlays and two playback directions on software rendering.
  const problems = collectProblems(page);
  await page.goto('./#investigations/jerusalem');
  const { button, year, slider } = study(page);
  await button('Compare').click();
  const earlier = year(588);
  const later = year(568);
  const field = earlier.locator('.lift-field');
  const other = later.locator('.lift-field');
  await expect(field).toBeVisible();
  await expect(other).toBeVisible();
  await expect(earlier).toContainText('10 May 588 BCE');
  await expect(later).toContainText('30 Apr 568 BCE');
  await expect(earlier).toContainText('3.18° from target');
  await expect(later).toContainText('13.15° from target');
  await expect(earlier).toContainText('Closer');
  await expect(other).toHaveAttribute('data-planets', /Mars/);
  const planets = await other.getAttribute('data-planets');
  const otherBefore = await other.getAttribute('data-moon-altitude');
  // The 568 BCE Moon can return to the same altitude after crossing the meridian.
  expect(await azimuth(other)).toBeLessThan(180);
  await expect(field.locator('.is-mark', { hasText: 'Moon' })).toBeVisible();
  const guide = field.locator('.sky-guide polyline');
  await expect(guide).toHaveAttribute('points', /.+/);
  const overlay = button('Show tablet overlay');
  await overlay.click();
  await expect(overlay).toHaveAttribute('aria-pressed', 'false');
  await expect(guide).toHaveAttribute('points', '');
  await expect(other.locator('.is-mark')).toHaveCount(0);
  await overlay.click();
  await expect(guide).toHaveAttribute('points', /.+/);
  await expect(other.locator('.sky-guide polyline')).toHaveAttribute('points', /.+/);
  const points = await guide.getAttribute('points');
  const before = await field.getAttribute('data-moon-altitude');
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(108);
  await button('Pause').click();
  await expect(field).not.toHaveAttribute('data-moon-altitude', before ?? '');
  await expect.poll(() => azimuth(other)).toBeGreaterThan(180);
  await expect(other).not.toHaveAttribute('data-planets', planets ?? '');
  expect(otherBefore).not.toBe(before);
  await expect(guide).not.toHaveAttribute('points', points ?? '');
  await expect(earlier).not.toContainText('3.18° from target');
  const stopped = Number(await slider.inputValue());
  await button('Reverse playback').click();
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(stopped - 5);
  await button('Pause').click();
  await slider.press('Home');
  await expect(slider).toHaveValue('0');
  await slider.press('End');
  await expect(earlier).toContainText('Cannot compare');
  expect(problems).toEqual([]);
});

async function azimuth(field: Locator): Promise<number> {
  const value = await field.getAttribute('data-look');
  return Number(value?.split(',')[0]);
}

test('pan the linked skies, then stand in Babylon on either night @mobile', async ({ page }) => {
  test.slow(); // Drag across two WebGL skies, then render the observer’s sky.
  const problems = collectProblems(page);
  await page.goto('./?investigation=jerusalem:compare:588:90:9:on');
  const { bar, year, button, slider } = study(page);
  const field = year(588).locator('.lift-field');
  const other = year(568).locator('.lift-field');
  const tracking = bar.getByLabel('Centre both skies on');
  await expect(field).toBeVisible();
  const original = await field.getAttribute('data-look');
  const second = await other.getAttribute('data-look');
  await tracking.selectOption('Mars');
  await expect(field).not.toHaveAttribute('data-look', original ?? '');
  await expect(other).not.toHaveAttribute('data-look', second ?? '');
  await tracking.selectOption('Moon');
  await expect(field).toHaveAttribute('data-look', original ?? '');
  const before = await azimuth(field),
    otherBefore = await azimuth(other);
  await field.press('ArrowLeft');
  await expect(field).not.toHaveAttribute('data-look', original ?? '');
  await expect(other).not.toHaveAttribute('data-look', second ?? '');
  const box = await field.boundingBox();
  if (!box) throw new Error('Missing sky');
  const start = await field.getAttribute('data-look');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(field).not.toHaveAttribute('data-look', start ?? '');
  // The two cameras follow different Moons. They must turn by the same angle.
  const turn = (await azimuth(field)) - before;
  const otherTurn = (await azimuth(other)) - otherBefore;
  expect(Math.abs(turn - otherTurn)).toBeLessThan(0.25);
  await page.getByRole('button', { name: 'Centre both skies', exact: true }).click();
  await expect(field).toHaveAttribute('data-look', original ?? '');
  await bar.getByLabel('Nisannu night').selectOption('8');
  await expect(year(568)).toContainText('29 Apr 568 BCE');
  await expect(year(568)).toContainText('Fits the distance');
  await expect(year(568)).toContainText('Closer');
  await expect(year(588)).toContainText('Too far west');
  await year(568)
    .getByRole('button', { name: /Stand in Babylon/ })
    .click();
  await expect(page.locator('.observer-location')).toContainText('29 Apr 568 BCE');
  await expect(slider).toHaveValue('90');
  await expect(page.locator('.observer-status')).toContainText('Fits the distance');
  await bar.getByLabel('Follow a body').selectOption('Mars');
  await expect(page.locator('.observer-direction')).toContainText('Following Mars');
  await page.locator('.observer-foreground').press('ArrowLeft');
  await expect(bar.getByLabel('Follow a body')).toHaveValue('');
  await button('Horizon').click();
  await expect(page.locator('.observer-skyline')).toBeVisible();
  await button('588 BCE').click();
  await expect(page.locator('.observer-location')).toContainText('9 May 588 BCE');
  await bar.getByLabel('Nisannu night').selectOption('9');
  await expect(page.locator('.observer-location')).toContainText('10 May 588 BCE');
  await expect(page.locator('.observer-status')).toContainText('3.18° from target');
  expect(problems).toEqual([]);
});

test('the diary chart links to both skies and individual observations @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./#investigations/jerusalem/skies');
  const { bar, button, year } = study(page);
  const guide = page.locator('.case-guide');
  await guide.getByRole('checkbox').check();
  await guide.getByRole('button', { name: 'Play both skies together' }).click();
  await expect(bar.getByLabel('Nisannu night')).toHaveValue('8');
  await expect(year(568)).toContainText('Fits the distance');
  await button('Evidence').click();
  await expect(guide.getByRole('checkbox')).toBeChecked();
  await guide.locator('.case-pair article').last().getByRole('button').click();
  await expect(page.locator('.observer-location')).toContainText('29 Apr 568 BCE');
  expect(problems).toEqual([]);
});
