// The time panel follows the view's scale (#1916): Earth's history beside Earth, the date alone
// out in the Solar System, and among the galaxies a chip with the moment that opens it again.

import { collectProblems, expect, globeRendered, test } from './support';

test('flying out to the Milky Way folds the time panel to its moment, and back at Earth it is whole again (#1916) @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const rail = page.getByRole('group', { name: 'Zoom' });
  const bottom = page.locator('.bottom');
  const spans = page.locator('.holocene-bar > .time-scale');
  const chip = page.getByRole('group', { name: 'Time', exact: true });
  const year = page.getByLabel('Year', { exact: true });
  // On a touch screen the stops' names are labels, not targets: the keyboard reaches them.
  const goTo = async (title: string) => {
    await rail.getByRole('button', { name: `Zoom to ${title}` }).press('Enter');
  };
  await test.step('Given Earth in 1986, its spans beside the years', async () => {
    await page.goto('./?t=1986-02-09T12:00&cam=20,0,4.5');
    await globeRendered(page);
    await expect(bottom).toHaveAttribute('data-shape', 'full');
    await expect(spans).toBeVisible();
  });
  await test.step('When they go out to the planets, Then the date stays, without Earth’s spans', async () => {
    await goTo('The inner planets, around the Sun');
    await expect(bottom).toHaveAttribute('data-shape', 'plain', { timeout: 45_000 });
    await expect(spans).toBeHidden();
    await expect(year).toHaveValue('1986');
  });
  await test.step('When they go out of the Milky Way, Then the panel folds to the moment', async () => {
    await goTo('Out of the Milky Way, our Galaxy');
    await expect(chip).toBeVisible({ timeout: 45_000 });
    await expect(chip).toContainText('9 February 1986');
    await expect(year).toBeHidden();
    await expect(page).toHaveURL(/t=1986-02-09T12:00/);
  });
  await test.step('When they ask for the time bar, Then it opens there, on the same year', async () => {
    await chip.getByRole('button', { name: 'Show the time bar' }).click();
    await expect(chip).toBeHidden();
    await expect(year).toHaveValue('1986');
  });
  await test.step('When they come back to Earth, Then the spans are back', async () => {
    await goTo('The whole Earth');
    await expect(bottom).toHaveAttribute('data-shape', 'full', { timeout: 45_000 });
    await expect(spans).toBeVisible();
    await expect(year).toHaveValue('1986');
  });
  expect(problems).toEqual([]);
});
