/**
 * Feature: First life (#1765). The earliest traces of life, find by find, from 4.1 to 2.5 billion
 * years ago, marked in deep time where they lie today, since no plate model reaches this far
 * back, coloured by the kind of evidence, dashed where disputed; on all of Earth's history.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the First life layer marks the Apex chert, dashed, and its card quotes both sides @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 3,465 million years ago on all of Earth’s history, over the Pilbara, with First life on', async () => {
    await page.goto('./?ma=3465&scale=eons&layers=firstLife&cam=-21,119,2.4');
    await globeRendered(page);
  });
  await test.step('Then the Apex chert is marked, its outline dashed as disputed', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-first-life', 'off');
    const apex = page.locator('[data-pick="firstlife:apex-chert-microfossils"]');
    await expect(apex).toBeAttached();
    await expect(apex).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it from the figure’s dot (its mark may sit under its Pilbara neighbours’), Then its card gives the claim, its critics and where it lies today', async () => {
    await page
      .getByTestId('first-life-figure')
      .locator('[data-find="apex-chert-microfossils"]')
      .click();
    await expect(card).toBeVisible();
    await expect(card).toContainText('Disputed: read as non-biological');
    await expect(card).toContainText('confirm the biogenicity of the Apex fossils');
    await expect(card).toContainText('are pseudofossils formed from vermiform phyllosilicate');
    await expect(card).toContainText('no plate model reaches this far back');
    await expect(card.getByRole('link', { name: /^Brasier et al\. 2015$/ }).last()).toBeVisible();
  });
  await test.step('And “Traces of first life” shows above the slider, its key, its rows and its context', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('first-life-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('first-life-key')).toContainText('Chemical signs of oxygen');
    await expect(figure.locator('[data-find="roy-hill-biomarkers"]')).toHaveClass(/is-withdrawn/);
    await expect(figure.locator('[data-reading="spike"]')).toBeAttached();
    await expect(figure.getByTestId('first-life-context')).toContainText('LUCA, by the clocks');
  });
  expect(problems).toEqual([]);
});

test('First life draws only on all of Earth’s history, not on the 540 Myr span', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 500 million years ago on the 540 Myr span, with First life on', async () => {
    await page.goto('./?ma=500&scale=all&layers=firstLife');
    await globeRendered(page);
  });
  await test.step('Then no trace is marked and its figure is not shown', async () => {
    await expect(page.locator('[data-pick^="firstlife:"]')).toHaveCount(0);
    await expect(page.getByTestId('first-life-figure')).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the First life story: the layer on, played on all of Earth’s history', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the animals’ finder open', async () => {
    await page.goto('./');
    await globeRendered(page);
    const finder = page.getByRole('button', { name: 'Find an animal and follow its story' });
    if (await finder.isVisible()) {
      await finder.click();
    } else {
      await page.getByRole('button', { name: 'Explore' }).click();
      await page.getByRole('tab', { name: 'Life' }).click();
      await page.getByRole('button', { name: /An animal’s story/ }).click();
    }
  });
  await test.step('When they choose “First life” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="firstLife"]');
    await expect(story).toContainText('earliest traces of life');
    await story.click();
  });
  await test.step('Then First life is on in deep time, on all of Earth’s history, its figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*firstLife/);
    await expect(page).toHaveURL(/scale=eons/);
    await expect(page.getByTestId('first-life-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
