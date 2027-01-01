import { test, expect, collectProblems, globeRendered, LIVE, ON_A_SITE } from './support';

/** As links to it were written before there was anything to fly into: 2,500 light-years off. */
const OLD_LINK = './?t=2026-12-26T12:00&cam=27.13,-167.14,3708000000000&galactic=omega-centauri';
/** The cluster whole, from Earth's side. */
const CLUSTER = './?t=2026-12-26T12:00&cam=47.48,21.7,126300000000&galactic=omega-centauri';

test('fly into Omega Centauri, its story told in the view, and back out @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(OLD_LINK);
  await globeRendered(page);
  const globe = page.getByTestId('globe');
  const story = page.getByRole('region', { name: 'The way in to Omega Centauri' });
  await expect(story).toHaveCount(0);
  await test.step('When the reader goes in, Then the seven fast stars are there and told of', async () => {
    await page.getByRole('button', { name: 'Go in to Omega Centauri' }).click();
    await expect(globe).toHaveAttribute('data-cluster', 'fast');
    await expect(story.getByRole('heading')).toHaveText('Seven stars that move too fast');
    await expect(page.getByTestId('cluster-labels')).toContainText('Black hole?');
    await expect(page.getByRole('button', { name: 'Go in to Omega Centauri' })).toBeHidden();
  });
  await test.step('When a mass is picked, Then its paper is there, and nothing covers the view', async () => {
    await story.getByRole('button', { name: 'At least 8,200 Suns' }).click();
    await expect(story.getByRole('link', { name: 'Häberle et al. 2024' }).last()).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  await test.step('When the reader goes back out, Then the cluster is whole again', async () => {
    await story.getByRole('button', { name: '← Whole cluster' }).click();
    await expect(globe).toHaveAttribute('data-cluster', 'cluster');
    await expect(story.getByRole('heading')).toHaveText('A ball of old stars');
  });
  expect(problems).toEqual([]);
});

test('Omega Centauri’s stars, from the published release, are drawn', LIVE, async ({ page }) => {
  test.skip(!ON_A_SITE, 'a local test asks no provider for them (support.ts)');
  const problems = collectProblems(page);
  await page.goto(CLUSTER);
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-cluster-stars', '54951', {
    timeout: 20_000,
  });
  expect(problems).toEqual([]);
});
