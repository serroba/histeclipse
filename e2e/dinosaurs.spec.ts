/**
 * Feature: the dinosaurs (#1767). From their first kin to the impact, find by find, marked in deep
 * time where the plates had them and coloured by their lineage, an argued place or claim dashed; a
 * find's card says what its paper says, and what is argued; the figure draws the dinosaur tree, the
 * classic split solid and Ornithoscelida dashed.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the dinosaurs mark Eoraptor at Ischigualasto, its place argued, and draw the dinosaur tree with Ornithoscelida dashed @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 230 million years ago over Ischigualasto as the plates had it, with the dinosaurs on', async () => {
    await page.goto('./?ma=230.25&scale=all&layers=dinosaurs&cam=-45,-34,2.4');
    await globeRendered(page);
  });
  await test.step('Then Eoraptor is marked, its outline dashed', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-dinosaurs', 'off');
    const eoraptor = page.locator('[data-pick="dinosaur:eoraptor"]');
    await expect(eoraptor).toBeAttached();
    await expect(eoraptor).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it, Then its card gives its lineage and placements in its papers’ words', async () => {
    await page.locator('[data-pick="dinosaur:eoraptor"]').dispatchEvent('click');
    await expect(card).toBeVisible();
    await expect(card).toContainText(
      'Early dinosaurs and close kin; its place on the tree is argued',
    );
    await expect(card).toContainText('requiring nine additional steps');
    await expect(card.getByRole('link', { name: /^Martínez et al\. 2013$/ }).last()).toBeVisible();
  });
  await test.step('And “The dinosaur tree” shows above the slider, Ornithoscelida a dashed second parent', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('dinosaur-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('dinosaur-key')).toContainText('Ornithoscelida’s tree');
    await expect(figure.locator('[data-find="patagotitan"]')).toBeAttached();
    await expect(figure.locator('[data-alt-parent="ornithoscelida"]')).toBeAttached();
    await expect(figure.getByTestId('dinosaur-rows')).toContainText(
      'Ornithoscelida, proposed in 2017',
    );
  });
  expect(problems).toEqual([]);
});

test('at the end, the dinosaurs mark Tanis, its claim argued, and its card shows its paper’s field jacket', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 66 million years ago over North Dakota as the plates had it, with the dinosaurs on', async () => {
    await page.goto('./?ma=66&scale=all&layers=dinosaurs&cam=52,-79,2.4');
    await globeRendered(page);
  });
  await test.step('Then the Tanis deposit is marked', async () => {
    await expect(page.locator('[data-pick="dinosaur:tanis-event-deposit"]')).toBeAttached();
  });
  await test.step('When they open it, Then its card says it describes no dinosaur, with the photograph cropped from its paper', async () => {
    await page.locator('[data-pick="dinosaur:tanis-event-deposit"]').dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('It describes no dinosaur fossil');
    await expect(card).toContainText('Editor’s Note');
    await expect(card.locator('img')).toHaveAttribute(
      'src',
      /dinosaurs\/tanis-event-deposit\.webp$/,
    );
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the dinosaurs: the layer on, played from before their first kin', async ({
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
  await test.step('When they choose “The dinosaurs” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="dinosaurs"]');
    await expect(story).toContainText('From their first kin to the impact');
    await story.click();
  });
  await test.step('Then the dinosaurs are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*dinosaurs/);
    await expect(page.getByTestId('dinosaur-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
