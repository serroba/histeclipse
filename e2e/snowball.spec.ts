/**
 * Feature: Snowball Earth (#1547). The Cryogenian's snowball glaciations marked in deep time
 * where their records lay, and a place's card: how it began, lasted and ended, and whose.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the Snowball Earth layer marks the Sturtian’s places, and a card says how it began and ended @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 700 million years ago, with the snowballs on, facing the Franklin province', async () => {
    await page.goto('./?ma=700&scale=eons&layers=snowball&cam=5,140,3');
    await globeRendered(page);
  });
  await test.step('Then the Franklin province and the Sturtian’s records are marked', async () => {
    await expect(globe).toHaveAttribute('data-snowball', '3');
    await expect(page.locator('[data-pick="snowball:otavi"]')).toBeAttached();
  });
  await test.step('When they open the Franklin province’s card, Then it says how the Sturtian began and ended, and what is argued', async () => {
    await page.locator('[data-pick="snowball:franklin"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Sturtian glaciation');
    await expect(card).toContainText('716.33 ± 0.54');
    await expect(card).toContainText('nearly as long as the entire Cenozoic era');
    await expect(card).toContainText('slushball');
    await expect(card.getByRole('link', { name: 'Cox et al. 2016' })).toBeAttached();
    // The evidence each way, counted, the hard snowball drawn by default (#1550).
    await expect(card).toContainText(
      /Argued: \d+ studies read the rocks as ice over the whole sea/,
    );
    await expect(card).toContainText('what Hoffman et al. favour');
    await expect(card.getByRole('link', { name: 'Allen & Etienne 2008' })).toBeAttached();
  });
  await test.step('When they watch it in its own time, Then its clock opens before the ice, and draws the ice as it spreads (#1548)', async () => {
    const clock = page.getByRole('dialog', { name: 'The Sturtian, in its own time' });
    await card.getByRole('button', { name: 'Watch it in its own time' }).click();
    await expect(clock).toBeVisible();
    await clock.getByRole('button', { name: 'Pause' }).click();
    await expect(clock.locator('.strike-clock-when')).toHaveText(/before the ice spread$/);
    await expect(clock).toContainText('Lavas near the equator');
    await expect(clock).toContainText('Its steps are not alike');
    await expect(globe).toHaveAttribute('data-snowball-ice', '0');
    // How much CO₂ it took, by study, the rise drawn as an illustration (#1549).
    const record = clock.locator('.proxy-chart:visible');
    await expect(record).toContainText('Carbon dioxide, bar: what it took to melt the ice');
    await expect(record).toContainText('Illustration, not a record');
    // Into the freeze: the ice over the whole globe, the hard snowball being the default.
    const slider = clock.getByRole('slider');
    await slider.focus();
    for (let step = 0; step < 32; step += 1) await slider.press('ArrowRight');
    await expect(globe).toHaveAttribute('data-snowball-ice', '90');
    await expect(clock).toContainText('The long freeze');
  });
  expect(problems).toEqual([]);
});
