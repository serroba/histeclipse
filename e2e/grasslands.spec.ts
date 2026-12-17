/**
 * Feature: Grasses and grasslands (#1781). When and where grasses, then grasslands, spread, find
 * by find, from grass on a dinosaur's teeth to C4 grasses on today's Great Plains, marked in deep
 * time where the plates had them and coloured by their kind of evidence, an argued reading
 * dashed; a find's card says what its papers say, and what is argued; the figure sets the finds
 * on a row for each region through time.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the grasslands mark Pikermi, its card with the photograph cropped from its paper, and set the finds by region @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 7.24 million years ago over Pikermi as the plates had it, with the grasslands on', async () => {
    await page.goto('./?ma=7.24&scale=all&layers=grasslands&cam=37.8,23.7,2.4');
    await globeRendered(page);
  });
  await test.step('Then Pikermi is marked as phytoliths', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-grasslands', 'off');
    const pikermi = page.locator('[data-pick="grass:pikermi-c4-phytoliths"]');
    await expect(pikermi).toBeAttached();
    await expect(pikermi).toHaveClass(/is-evidence-phytoliths/);
  });
  await test.step('When they open it, Then its card gives its evidence, the savanna and the other side, with its picture', async () => {
    await page.locator('[data-pick="grass:pikermi-c4-phytoliths"]').dispatchEvent('click');
    await expect(card).toBeVisible();
    await expect(card).toContainText(
      'Phytoliths: phytoliths, with pollen, charcoal and soil carbonates',
    );
    await expect(card).toContainText('a savannah biome for the Pikermi Formation');
    await expect(card).toContainText('Quade and colleagues, 1994');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /grasslands\/pikermi-c4-phytoliths\.webp$/,
    );
  });
  await test.step('And “Where the grass spread” shows above the slider, its key the six kinds of evidence', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('grass-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('grass-key')).toContainText('Fossil soils');
    await expect(figure.locator('[data-find="mazongshan-equijubus-grass"]')).toBeAttached();
    await expect(figure.locator('details[data-note="why-c4"]')).toBeAttached();
  });
  expect(problems).toEqual([]);
});

test('at 30 million years ago, the grasslands mark the John Day soils, dashed, their card giving the other reading', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 30 million years ago over Oregon, with the grasslands on', async () => {
    await page.goto('./?ma=30&scale=all&layers=grasslands&cam=44.2,-109.1,2.4');
    await globeRendered(page);
  });
  await test.step('Then the John Day soils are marked as fossil soils, their outline dashed', async () => {
    const johnDay = page.locator('[data-pick="grass:john-day-bunch-to-sod-grassland"]');
    await expect(johnDay).toBeAttached();
    await expect(johnDay).toHaveClass(/is-evidence-soils/);
    await expect(johnDay).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it, Then its card says its reading is argued, beside the phytoliths’ and the teeth’s', async () => {
    await page
      .locator('[data-pick="grass:john-day-bunch-to-sod-grassland"]')
      .dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('Argued: its reading is disputed');
    await expect(card).toContainText('grit and soil that are ingested during feeding');
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the grasslands: the layer on, played from before the first grass', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the animals’ finder open', async () => {
    await page.goto('./');
    await globeRendered(page);
    // The header offers the finder where it has room; on a phone, Explore does, under Life.
    const finder = page.getByRole('button', { name: 'Find an animal and follow its story' });
    if (await finder.isVisible()) {
      await finder.click();
    } else {
      await page.getByRole('button', { name: 'Explore' }).click();
      await page.getByRole('tab', { name: 'Life' }).click();
      await page.getByRole('button', { name: /An animal’s story/ }).click();
    }
  });
  await test.step('When they choose “Grasses and grasslands” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="grasslands"]');
    await expect(story).toContainText('phytoliths');
    await story.click();
  });
  await test.step('Then the grasslands are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*grasslands/);
    await expect(page.getByTestId('grass-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
