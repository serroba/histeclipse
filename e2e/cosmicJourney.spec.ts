import { readFileSync } from 'node:fs';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { test, expect, globeRendered, collectProblems } from './support';

test('from the Big Bang through Webb observations to the map today @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const { root, release } = providers.universe;
  for (const file of ['manifest.json', 'landmarks.json']) {
    await page.route(root + 'releases/' + release + '/' + file, async (route) => {
      await route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'application/json',
        body: readFileSync('e2e/fixtures/universe/' + file),
      });
    });
  }
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
  const button = (name: string) => story.getByRole('button', { name, exact: true });
  const params = () => new URL(page.url()).searchParams;
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await clock.getByRole('button', { name: 'Big Bang' }).click();
  await expect(story).toContainText('Hot plasma');
  await button('Oldest light').click();
  await expect(story).toContainText('ESA/Planck');
  await button('Early galaxies').click();
  await expect(story).toContainText('Simulated matter');
  await button('Sources').click();
  const credits = page.getByRole('dialog', { name: 'Sources and credits' });
  await expect(credits).toContainText('CAMB');
  await credits.getByRole('button', { name: 'Back to timeline' }).click();
  await button('Webb galaxies').click();
  const gallery = page.getByRole('dialog', { name: 'Webb’s early galaxies' });
  await expect(gallery.locator('figcaption')).toContainText('Naidu');
  await expect(gallery.getByRole('img')).toHaveJSProperty('naturalWidth', 1280);
  await button('JADES-GS-z14-0').click();
  await expect(gallery.locator('figcaption')).toContainText('Robertson');
  await expect(gallery.getByRole('img')).toHaveJSProperty('naturalWidth', 1280);
  await button('Follow its light').click();
  const light = page.getByRole('dialog', { name: 'Cosmic expansion' });
  await expect(light.getByRole('combobox', { name: 'Source of the light' })).toHaveValue(
    'jades-gs-z14-0',
  );
  await expect(light.getByRole('slider', { name: 'Cosmic age' })).toHaveAttribute(
    'aria-valuetext',
    '290 million years',
  );
  await light.getByRole('button', { name: 'Close', exact: true }).click();
  await clock.getByRole('button', { name: 'Back to timeline' }).click();
  await expect(story.getByRole('slider')).toHaveValue('325');
  await button('Webb galaxies').click();
  await button('Find in 3D').click();
  await expect.poll(() => params().get('cosmos')).toBe('webb-mom-z14');
  await expect(page.locator('.distant-pin[aria-pressed=true]')).toBeVisible();
  await expect(page.locator('.distant-reading')).toContainText('MoM-z14');
  await clock.getByRole('button', { name: 'Back to timeline' }).click();
  await expect(story.locator('.cosmic-line')).toBeHidden();
  const markers = story.locator('.cosmic-pair');
  const startWidth = (await markers.boundingBox())?.width ?? 0;
  expect(startWidth).toBeGreaterThan(0);
  await button('Spacing').click();
  await expect(markers).toBeHidden();
  await button('Spacing').click();
  await button('Acceleration').click();
  expect((await markers.boundingBox())?.width).toBeGreaterThan(startWidth * 2);
  await expect(story).toContainText('Expansion speeds up');
  await button('Pull back').click();
  await expect(markers).toContainText('48.2 million light-years apart');
  await expect(story.locator('.cosmic-measure')).toContainText('482 million light-years');
  const distance = () => Number(params().get('cam')?.split(',')[2]);
  await expect.poll(distance).toBeLessThan(1e18);
  const initial = distance();
  await story.getByRole('slider').fill('850');
  await expect(story.locator('.cosmic-field')).toBeHidden();
  await expect(story.locator('.cosmic-ring:visible').first()).toBeVisible();
  await expect.poll(distance).toBeGreaterThan(initial * 10);
  expect(distance()).toBeLessThan(2.6e20);
  expect(params().has('ageGyr')).toBe(false);
  await button('Sources').click();
  await expect(credits).toContainText('scale to the map for comparison only');
  await expect(credits).toContainText('6dF Galaxy Survey');
  await credits.getByRole('button', { name: 'Back to timeline' }).click();
  await button('Cosmic web').click();
  await expect(story.locator('.cosmic-field')).toBeVisible();
  await button('Play the universe').click();
  await expect(story).toBeHidden({ timeout: 35000 });
  await expect.poll(() => Number(params().get('cam')?.split(',')[2]) / 2.6e20).toBeCloseTo(1, 10);
  await expect(
    page.getByRole('button', { name: 'Zoom to The observable universe' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(params().has('ageGyr')).toBe(false);
  expect(params().has('cosmos')).toBe(false);
  expect(problems).toEqual([]);
});
