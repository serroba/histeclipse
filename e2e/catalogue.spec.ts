import { collectProblems, expect, globeRendered, test } from './support';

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
  await expect(list.getByRole('button', { name: /^Impact craters/ })).toBeFocused();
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
