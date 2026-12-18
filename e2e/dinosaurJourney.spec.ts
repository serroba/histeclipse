import { collectProblems, expect, globeRendered, test } from './support';

// Keep the phone viewport and touch input. The assertions use CSS pixels, and
// drawing seven times as many pixels stalls the impact on software WebGL.
test.use({ deviceScaleFactor: 1 });

test('follow T. rex to Chicxulub and back on one globe @acceptance @mobile', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?t=2026-01-01T12:00Z&cam=0,0,3');
  await globeRendered(page);
  const globe = page.getByTestId('globe');
  const canvas = globe.locator('canvas').first();
  const original = await canvas.elementHandle();
  const panel = page.getByRole('dialog', { name: 'Explore' });
  const journey = page.locator('.dinosaur-journey');
  const tree = page.getByRole('group', { name: 'Fossil branches' });
  const climate = journey.getByRole('button', { name: 'Temperature' });
  await test.step('Find the fossil through Life and lift its family', async () => {
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    await panel.getByRole('tab', { name: 'Life' }).click();
    await panel.getByRole('button', { name: 'From T. rex to the impact' }).click();
    await expect(panel).toBeHidden();
    await tree.getByRole('button', { name: 'Unfold Tyrannosaurus' }).click();
    await expect(tree).toHaveAttribute('data-depth', '1.000');
    await tree.getByRole('button', { name: 'Land at Tyrannosaurus' }).click();
    await expect(tree).toHaveAttribute('data-depth', '0.000');
  });
  await test.step('Compare the temperature map at the find and travel to the impact', async () => {
    await climate.click();
    await expect(globe).toHaveAttribute('data-temperature', /70\.png/);
    await expect(page).toHaveURL(/finds=dinosaurs:38613/);
    await journey.getByRole('button', { name: /Chicxulub impact/ }).click();
    await expect(page).toHaveURL(/ma=66&/);
    await expect(page.locator('[data-pick="extinction:chicxulub"]')).toBeAttached();
    await expect(page.locator('.strike-clock')).toBeHidden();
  });
  await test.step('Return to the same site, time and temperature layer, then go forward', async () => {
    await journey.getByRole('button', { name: /Back to fossil/ }).click();
    await expect(climate).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/ma=70&/);
    await expect(page).toHaveURL(/finds=dinosaurs:38613/);
    await expect(globe).toHaveAttribute('data-target', '53.0,-77.8');
    expect(await canvas.evaluate((el, started) => el === started, original)).toBe(true);
    await page.goForward();
    await expect(journey.getByRole('button', { name: 'Play impact' })).toBeVisible();
    await expect(page.locator('.strike-clock')).toBeHidden();
  });
  expect(problems).toEqual([]);
});

// Exercise the animated impact on a fresh globe. Rendering the family tree and
// the strike in the same test exhausted the software renderer's time budget.
test('play Chicxulub and read the evidence without leaving the timeline @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?explore=chicxulub');
  await globeRendered(page);
  const journey = page.locator('.dinosaur-journey');
  const clock = page.getByRole('region', { name: 'Chicxulub impact' });
  await journey.getByRole('button', { name: 'Play impact' }).press('Enter');
  await expect(clock).toHaveAttribute('data-playing', 'true');
  await clock.getByRole('button', { name: 'Pause' }).press('Enter');
  await expect(clock).toHaveAttribute('data-playing', 'false');
  await expect(page.locator('.deep-time')).toBeHidden();
  await clock.getByRole('slider').press('End');
  const moment = clock.locator('.strike-clock-when');
  await expect(moment).toContainText('after');
  const when = await moment.innerText();
  const toggle = journey.getByRole('button', { name: 'Evidence' });
  await toggle.click();
  const facts = journey.getByRole('region', { name: 'End-Cretaceous extinction' });
  await expect(facts).toContainText('Chicxulub');
  await expect(facts.locator('a').first()).toHaveAttribute('href', /^https:/);
  await facts.getByRole('button', { name: /Sources/ }).click();
  await expect(facts.locator('.marker-card-links a').first()).toBeFocused();
  await expect(page.getByTestId('marker-card')).toBeHidden();
  await expect(clock.getByRole('slider')).toBeInViewport();
  await expect(moment).toHaveText(when);
  await expect(clock).toHaveAttribute('data-playing', 'false');
  await clock.getByRole('button', { name: 'Return to deep time' }).click();
  await expect(page.locator('.deep-time')).toBeVisible();
  await expect(facts).toBeVisible();
  await toggle.click();
  await expect(facts).toBeHidden();
  expect(problems).toEqual([]);
});

test('a shared impact link offers a start without assuming a past visit @mobile', async ({
  page,
}) => {
  // The initial visit and the reload each initialise WebGL.
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?explore=chicxulub');
  await globeRendered(page);
  await expect(page.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(page.locator('.strike-clock')).toBeHidden();
  await page.getByRole('button', { name: 'Start with T. rex' }).click();
  await expect(page.getByRole('button', { name: 'Unfold Tyrannosaurus' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Start with T. rex' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(page.locator('.strike-clock')).toBeHidden();
});
