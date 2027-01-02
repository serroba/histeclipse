/**
 * Feature: Snowball Earth (#1547). The Cryogenian's snowball glaciations marked in deep time
 * where their records lay, and a place's card: how it began, lasted and ended, and whose; the
 * Makganyene's rocks where they are today (#1551).
 */

import { collectProblems, expect, globeRendered, openLayers, test } from './support';

test('the Snowball Earth layer marks the Sturtian’s places, and a card says how it began and ended @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 700 million years ago, with the snowballs on, facing the Franklin province', async () => {
    await page.goto('./?ma=700&scale=eons&layers=snowball&cam=5,140,3');
    await globeRendered(page);
  });
  await test.step('Then the Franklin province and the Sturtian’s records are marked', async () => {
    await expect(globe).toHaveAttribute('data-snowball', '3');
    await expect(page.locator('[data-pick="snowball:otavi"]')).toBeAttached();
  });
  await test.step('When they tap the Franklin province, Then the view goes there, and its story says how the Sturtian began and ended, and what is argued', async () => {
    await page.locator('[data-pick="snowball:franklin"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Sturtian glaciation');
    await expect(page).toHaveURL(/cam=[-\d.]+,[-\d.]+,1\.4/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await card.getByText('More about it').click();
    await expect(card).toContainText('716.33 ± 0.54');
    await expect(card).toContainText('nearly as long as the entire Cenozoic era');
    await expect(card).toContainText('slushball');
    await expect(card.getByRole('link', { name: 'Cox et al. 2016' })).toBeAttached();
    // The evidence each way, counted, the hard snowball drawn by default (#1550).
    await expect(card).toContainText(
      /Argued: \d+ studies read the rocks as ice over the whole sea/,
    );
    await expect(card).toContainText(/what .+ favour/);
    await expect(
      card.getByRole('link', { name: 'Hoffman et al.', exact: true }).first(),
    ).toBeAttached();
    await expect(card.getByRole('link', { name: 'Allen & Etienne 2008' })).toBeAttached();
    // A study named in a sentence links to its DOI where it is named (#1620).
    await expect(
      card
        .locator('.marker-card-facts')
        .getByRole('link', { name: 'Allen & Etienne', exact: true }),
    ).toHaveAttribute('href', 'https://doi.org/10.1038/ngeo355');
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
    // How much CO₂ it took, by study, the rise drawn as an illustration (#1549); folded, as on a
    // phone, behind More (#1691).
    const more = clock.getByRole('button', { name: 'More' });
    if (await more.isVisible()) await more.click();
    const record = clock.locator('.proxy-chart:visible');
    await expect(record).toContainText('Carbon dioxide, bar: what it took to melt the ice');
    await expect(record).toContainText('Illustration, not a record');
    // Into the freeze: the ice over the whole globe, the hard snowball being the default.
    const slider = clock.getByRole('slider');
    // The ice spreads from slider positions 1 to 3. Scrub halfway, then take the
    // last step into the long freeze by keyboard.
    await slider.fill('2');
    await expect(globe).toHaveAttribute('data-snowball-ice', '45');
    await slider.fill('2.9');
    await slider.press('ArrowRight');
    await expect(globe).toHaveAttribute('data-snowball-ice', '90');
    await expect(clock).toContainText('The long freeze');
    await expect(clock.locator('.strike-clock-drawn a.cite').first()).toHaveAttribute(
      'href',
      /^https:\/\/doi\.org\//,
    );
  });
  await test.step('When they turn Snowball Earth off with its clock open, Then the clock closes with it (#1676)', async () => {
    const clock = page.getByRole('dialog', { name: 'The Sturtian, in its own time' });
    // From its chip by the date, as a reader watching the clock would; on a phone, the chips
    // are in Layers.
    // Unfolded, as it is after More, the clock gives way to the Layers sheet (#1700).
    const chip = page.getByRole('button', { name: 'Turn off Snowball Earth' }).first();
    if (!(await chip.isVisible())) await openLayers(page);
    await page.getByRole('button', { name: 'Turn off Snowball Earth' }).first().click();
    await expect(clock).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('the first snowball marks the Makganyene rocks where they are today and has no clock (#1551) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the first snowball, 2.43 billion years ago', async () => {
    await page.goto('./?ma=2430&scale=eons&layers=snowball&cam=-28,23,3');
    await globeRendered(page);
  });
  await test.step('Then the story of Griqualand West explains the location and offers no clock', async () => {
    await page.locator('[data-pick="snowball:griqualand-west"]').click({ force: true });
    await expect(card).toContainText('Makganyene glaciation');
    await expect(card).toContainText('no plate model drawn here reaches back');
    await expect(card.getByRole('button', { name: 'Watch it in its own time' })).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});
