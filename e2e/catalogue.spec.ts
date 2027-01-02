import { collectProblems, expect, globeRendered, readMore, test } from './support';

test('browse all views, return from the impact and check how a layer changes time @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?t=2026-01-01T12:00Z&cam=0,0,3');
  await globeRendered(page);
  const explore = page.getByRole('button', { name: 'Explore', exact: true });
  await explore.click();
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await panel.getByRole('tab', { name: 'Life' }).click();
  await panel.getByRole('button', { name: 'A–Z index' }).press('Enter');
  const list = panel.getByRole('list', { name: 'All views and layers' });
  const impact = list.getByRole('button', { name: /Chicxulub impact.*66 million years ago/ });
  const extinctions = list.getByRole('button', { name: /^Mass extinctions/ });
  await expect(extinctions).toContainText('251.9 million years ago');
  await impact.focus();
  const scroll = await list.evaluate((el) => el.scrollTop);
  expect(scroll).toBeGreaterThan(0);
  await impact.press('Enter');
  await expect(panel).toBeHidden();
  await expect(page.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start with T. rex' })).toBeVisible();
  await page.goBack();
  await expect(impact).toBeFocused();
  await expect(impact).toBeInViewport();
  expect(await list.evaluate((el) => el.scrollTop)).toBe(scroll);
  await page.goForward();
  await expect(panel).toBeHidden();
  await explore.click();
  await expect(impact).toBeFocused();
  await panel.getByRole('button', { name: 'I–M' }).click();
  await expect(list.getByRole('button', { name: /^Ice and snow/ })).toBeFocused();
  await expect(extinctions).toContainText('Keep current time');
  await panel.getByRole('button', { name: 'Topics' }).click();
  await expect(panel.getByRole('tab', { name: 'Life' })).toHaveAttribute('aria-selected', 'true');
  await panel.press('Escape');
  await expect(explore).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(panel).toBeHidden();
  expect(problems).toEqual([]);
});

test('return from the impact to the dinosaur map and then to the index @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Explore' });
  await panel.getByRole('button', { name: 'A–Z index' }).click();
  const map = panel.getByRole('button', { name: /Age of dinosaurs.*68 million/ });
  await map.click();
  const journey = page.locator('.dinosaur-journey');
  await expect(journey.getByRole('button', { name: /Find T. rex/ })).toBeVisible();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-target', '40.0,-100.0');
  await journey.getByRole('button', { name: /Chicxulub impact/ }).click();
  await expect(journey.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(page.locator('.strike-clock')).toBeHidden();
  await journey.getByRole('button', { name: /Back to dinosaur map · 68 Ma/ }).click();
  await expect(page).toHaveURL(/explore=age-of-dinosaurs/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-target', '40.0,-100.0');
  await expect(panel).toBeHidden();
  await page.goBack();
  await expect(map).toBeFocused();
  expect(problems).toEqual([]);
});

test('a fresh dinosaur map shows tappable dinosaur counts with their evidence @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({
      contentType: 'image/gif',
      body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64'),
    }),
  );
  await page.goto('./?explore=age-of-dinosaurs');
  await globeRendered(page);
  await expect(page.locator('.hud-date')).toHaveText('68 million years ago');
  const sites = page.locator('.fossil-cell.is-dinosaurs:visible');
  await expect(sites.first()).toBeVisible();
  // Check that a person can reach at least one count clear of the header and timeline.
  const index = await sites.evaluateAll((buttons) =>
    buttons.findIndex((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === button;
    }),
  );
  expect(index).toBeGreaterThanOrEqual(0);
  await sites.nth(index).click();
  const card = page.getByTestId('thing');
  await expect(card).toContainText('70–65 million years ago');
  await expect(card).toContainText('Non-avian dinosaurs');
  await readMore(page);
  await expect(card.locator('a[href*="paleobiodb.org"]').first()).toBeVisible();
});

test('find the same sky investigations by people or space without knowing a name @mobile', async ({
  page,
}) => {
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Explore' });
  for (const topic of ['Space', 'People']) {
    await panel.getByRole('tab', { name: topic }).click();
    await expect(panel.getByRole('button', { name: 'Babylonian diary', exact: true })).toHaveCount(
      1,
    );
    await expect(panel.getByRole('button', { name: 'Herod’s eclipses', exact: true })).toHaveCount(
      1,
    );
  }
  await panel.getByRole('button', { name: 'Herod’s eclipses', exact: true }).click();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/investigation=herod:observer/);
});
