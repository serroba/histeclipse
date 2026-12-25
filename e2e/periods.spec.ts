/**
 * Feature: Named periods (#446, #2245). About here lists the archaeological and historical periods
 * named for a place in the year shown, from PeriodO, each with the source that defines it.
 */

import { collectProblems, expect, globeRendered, openLayers, openSources, test } from './support';

test('About here names the periods of the place picked, each by its source, and Layers does not list them @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const said = page.getByTestId('here-periods-said');
  const section = page.getByRole('region', { name: 'Named periods' });
  await test.step('Given a place picked in Greece in 2000 BCE, Then Layers has no row for them', async () => {
    await page.goto('./?t=-1999-06-01T12:00&loc=38,23');
    await globeRendered(page);
    await openLayers(page);
    const layers = page.getByRole('dialog', { name: 'Layers' });
    await expect(layers.getByText('States and empires', { exact: true })).toBeAttached();
    await expect(layers.getByText('Named periods', { exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
  await test.step('When they open About here, Then it names periods for Greece then', async () => {
    const more = page.getByRole('button', { name: 'More controls' });
    if (await more.isVisible()) await more.click();
    await page.getByText('About here', { exact: true }).click();
    await expect(said).toHaveText('Greece in 2000 BCE, the shortest first, each by its source');
    await expect(section.getByRole('listitem')).toHaveCount(3);
    await expect(section.getByRole('listitem').first()).toHaveText(/BCE – .+ · .+/);
    await section.getByRole('button', { name: /^Show all \d+$/ }).click();
    expect(await section.getByRole('listitem').count()).toBeGreaterThan(20);
    await expect(page).not.toHaveURL(/layers=[a-z,]*periods/);
  });
  expect(problems).toEqual([]);
});

test('a link to Named periods opens About here, and folding it turns them off @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const said = page.getByTestId('here-periods-said');
  await test.step('Given a link made before, at sea, Then About here asks for land', async () => {
    await page.goto('./?t=-1999-06-01T12:00&loc=0,-30&layers=lunar,solar,periods');
    await globeRendered(page);
    await expect(said).toBeInViewport();
    await expect(said).toHaveText(
      'No country here. Tap a place on land to see the periods named there.',
    );
    await openSources(page);
    await expect(page.getByRole('link', { name: 'PeriodO' })).toBeVisible();
  });
  await test.step('When they fold About here, Then the layer is off', async () => {
    await page.getByText('About here', { exact: true }).click();
    await expect(said).toBeHidden();
    await expect(page).not.toHaveURL(/layers=[a-z,]*periods/);
  });
  expect(problems).toEqual([]);
});

test('Named periods found in Search open About here @mobile', async ({ page }) => {
  await page.goto('./?t=-1999-06-01T12:00&cam=39,22,2');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Named periods');
  await search.getByRole('button', { name: /^Named periods.*Show layer/ }).click();
  await expect(page.getByTestId('here-periods-said')).toHaveText(/^Greece in 2000 BCE/);
  await expect(page.getByTestId('here-periods-said')).toBeInViewport();
});
