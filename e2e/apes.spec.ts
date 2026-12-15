/**
 * Feature: Our ape ancestors before Homo (#1786). The hominins before Homo, find by find, about 7
 * to 2.5 million years ago, marked in deep time where the plates had them and coloured by how each
 * walked: upright on the ground, upright with climbing, or argued, its outline dashed and its card
 * quoting both readings; the figure sets the finds on their branches through time.
 */

import { collectProblems, expect, globeRendered, test } from './support';

test('the apes before Homo mark Lucy, her card with her bones cropped from their paper, and set the finds on their branches @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given deep time 3.18 million years ago over the Afar as the plates had it, with the apes on', async () => {
    await page.goto('./?ma=3.18&scale=all&layers=apes&cam=10.9,40.2,2.4');
    await globeRendered(page);
  });
  await test.step('Then Lucy is marked as upright with climbing', async () => {
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-apes', 'off');
    const lucy = page.locator('[data-pick="ape:lucy-hadar"]');
    await expect(lucy).toBeAttached();
    await expect(lucy).toHaveClass(/is-walk-climbing/);
  });
  await test.step('When they open it, Then her card gives how she walked, the other reading, and her picture', async () => {
    await page.locator('[data-pick="ape:lucy-hadar"]').dispatchEvent('click');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Upright with climbing: read from arm and leg bone strength');
    await expect(card).toContainText('the most terrestrially adapted australopith');
    await expect(card.locator('img')).toHaveAttribute('src', /apes\/lucy\.webp$/);
  });
  await test.step('And “How they walked” shows above the slider, its key the three walks', async () => {
    await page.keyboard.press('Escape');
    const figure = page.getByTestId('ape-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('ape-key')).toContainText('Argued, both readings shown');
    await expect(figure.locator('[data-find="toumai-tm266"]')).toBeAttached();
    await expect(figure.locator('details[data-note="sahelanthropus"]')).toBeAttached();
  });
  expect(problems).toEqual([]);
});

test('at 7 million years ago, the apes mark the TM 266 femur, dashed, its card giving both readings and who holds them', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given deep time 7 million years ago over Chad, with the apes on', async () => {
    await page.goto('./?ma=7&scale=all&layers=apes&cam=15.9,17.2,2.4');
    await globeRendered(page);
  });
  await test.step('Then the femur is marked as argued, its outline dashed', async () => {
    const femur = page.locator('[data-pick="ape:tm266-femur-ulnae"]');
    await expect(femur).toBeAttached();
    await expect(femur).toHaveClass(/is-walk-argued/);
    await expect(femur).toHaveClass(/is-disputed/);
  });
  await test.step('When they open it, Then its card quotes both readings and says the against side is one group', async () => {
    await page.locator('[data-pick="ape:tm266-femur-ulnae"]').dispatchEvent('click');
    const card = page.getByTestId('marker-card');
    await expect(card).toContainText('habitual bipedality');
    await expect(card).toContainText('not habitually bipedal');
    await expect(card).toContainText('one research group');
  });
  expect(problems).toEqual([]);
});

test('the animals’ finder opens the apes before Homo: the layer on, played from before Danuvius', async ({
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
  await test.step('When they choose “Our ape ancestors before Homo” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="apes"]');
    await expect(story).toContainText('How they walked');
    await story.click();
  });
  await test.step('Then the apes are on in deep time, their figure shown', async () => {
    await expect(page).toHaveURL(/layers=[A-Za-z,]*apes/);
    await expect(page.getByTestId('ape-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});
