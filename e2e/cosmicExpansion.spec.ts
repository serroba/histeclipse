import { readFileSync } from 'node:fs';
import { test, expect } from './support';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('a light is followed on its way to us in the view, works offline and leaves Earth as it was @mobile @acceptance', async ({
  page,
}) => {
  const { root, release } = providers.universe;
  const base = root + 'releases/' + release + '/';
  const requests: string[] = [];
  let available = false;
  // The survey's own tiles are not asked of the provider here: the light stands without them.
  await page.route(root + '**', async (route) => {
    const file = route.request().url().replace(base, '');
    const ours = file === 'manifest.json' || file === 'landmarks.json';
    if (ours) requests.push(file);
    const given = ours && available;
    await route.fulfill({
      status: given ? 200 : 404,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: given ? readFileSync('e2e/fixtures/universe/' + file) : '{}',
    });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?ma=70&scale=all&cam=1,2,5');
  const params = () => new URL(page.url()).searchParams;
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const destination = page.locator('[data-destination="cosmic-expansion"]');
  if (!(await destination.isVisible()))
    await page.getByRole('tab', { name: 'Space', exact: true }).click();
  expect(requests).toEqual([]);
  await destination.click();

  const story = page.getByRole('region', { name: 'Light on its way to us' });
  const button = (name: string) => story.getByRole('button', { name });
  const far = (mark: string) => story.locator(`[data-mark=${mark}] dd`);
  const source = story.getByRole('combobox', { name: 'Follow the light of' });
  const clock = page.getByRole('group', { name: 'The universe’s clock' });

  await test.step('Given no measured galaxies, the rings stand and it can be tried again', async () => {
    await expect(button('Try again')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('.light-sky')).toBeVisible();
    await expect(far('horizon')).toHaveText('21.2');
    available = true;
    await button('Try again').click();
    await expect(story.getByRole('heading')).toHaveText('Light from MoM-z14');
    await expect(far('light')).toHaveText('5.1');
  });

  await test.step('When the clock goes to when it left, and space to today’s spacing', async () => {
    await button('When it left').click();
    await expect.poll(() => params().get('ageGyr')).toBe('0.283');
    await expect(far('light')).toHaveText('2.2');
    await button('Today’s spacing').click();
    await expect.poll(() => params().get('cosmicScale')).toBe('comoving');
    await expect(far('light')).toHaveText('33.9');
    await button('Today’s spacing').click();
    await expect.poll(() => params().has('cosmicScale')).toBe(false);
  });

  await test.step('And another is followed, the clock waiting for it to leave', async () => {
    await source.selectOption('3c-273');
    await expect.poll(() => params().get('cosmos')).toBe('3c-273');
    await expect.poll(() => params().get('ageGyr')).toBe('11.74');
    const slider = clock.getByRole('slider');
    const prior = Number(await slider.inputValue());
    await slider.press('ArrowRight');
    expect(Number(await slider.inputValue())).toBeGreaterThan(prior);
    // Once refused and once given, whatever was followed.
    expect(requests).toEqual(['manifest.json', 'manifest.json', 'landmarks.json']);
  });

  await test.step('Then Back leaves it, step by step, for Earth as it was', async () => {
    await page.goBack();
    await expect(story.getByRole('heading')).toHaveText('Light from MoM-z14');
    await page.goBack();
    await expect(story).toBeHidden();
    await expect.poll(() => params().get('ma')).toBe('70');
    expect(params().has('cosmos')).toBe(false);
    expect(params().has('ageGyr')).toBe(false);
    expect(params().get('cam')?.split(',').map(Number)).toEqual([1, 2, 5]);
  });
});

test('a link follows its light, the clock plays it on a slower CPU, and × leaves it where it is', async ({
  page,
}) => {
  await page.route(providers.universe.root + '**', async (route) => {
    await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./?cam=-33.9000,151.2000,360000000000000&cosmos=jades-gs-z14-0&ageGyr=7');
  const story = page.getByRole('region', { name: 'Light on its way to us' });
  await expect(story.getByRole('button', { name: 'Try again' })).toBeVisible();
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    const slider = clock.getByRole('slider');
    const start = Number(await slider.inputValue());
    await clock.getByRole('button', { name: 'Play the universe' }).click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(start);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await clock.getByRole('button', { name: 'Pause' }).click();
  } finally {
    await session.detach();
  }
  await story.getByRole('button', { name: 'Stop following this light' }).click();
  await expect(story).toBeHidden();
  const params = () => new URL(page.url()).searchParams;
  await expect.poll(() => params().has('cosmos')).toBe(false);
  expect(Number(params().get('cam')?.split(',')[2])).toBeGreaterThan(1e20);
});
