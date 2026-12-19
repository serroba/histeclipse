import { readFileSync } from 'node:fs';
import { test, expect } from './support';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('cosmic expansion works offline and recovers without changing Earth @mobile @acceptance', async ({
  page,
}) => {
  const { root, release } = providers.universe;
  const base = root + 'releases/' + release + '/';
  const requests: string[] = [];
  let available = false;
  await page.route(root + '**', async (route) => {
    const url = route.request().url();
    requests.push(url);
    const file = url === base + 'manifest.json' ? 'manifest.json' : 'landmarks.json';
    await route.fulfill({
      status: available ? 200 : 404,
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body: available ? readFileSync('e2e/fixtures/universe/' + file) : '{}',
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

  const viewer = page.getByRole('dialog', { name: 'Cosmic expansion' });
  const button = (name: string) => viewer.getByRole('button', { name, exact: true });
  const slider = viewer.getByRole('slider', { name: 'Cosmic age' });
  const emitter = viewer.getByRole('combobox', { name: 'Source of the light' });
  await expect(button('Retry catalogue')).toBeVisible();
  await expect(emitter).toHaveValue('cmb');
  await button('CMB').click();
  await expect(slider).toHaveAttribute('aria-valuetext', /thousand years/);

  available = true;
  await button('Retry catalogue').click();
  await expect(emitter).toHaveValue('jades-gs-z14-0');
  await expect(viewer).toContainText('14.1793');
  await button('Emission').click();
  await expect(slider).toHaveAttribute('aria-valuetext', '290 million years');
  await expect.poll(() => params().get('ageGyr')).toBe('0.29');
  await button('Comoving').click();
  await expect(button('Comoving')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => params().get('cosmicScale')).toBe('comoving');
  await button('Physical').click();
  await expect.poll(() => params().has('cosmicScale')).toBe(false);
  await button('Today').click();
  await expect(slider).toHaveAttribute('aria-valuetext', '13.79 billion years');

  await emitter.selectOption('3c-273');
  await expect.poll(() => params().get('cosmos')).toBe('3c-273');
  await expect.poll(() => params().get('ageGyr')).toBe('11.744');
  const prior = Number(await slider.inputValue());
  await slider.press('ArrowRight');
  expect(Number(await slider.inputValue())).toBeGreaterThan(prior);
  await button('Step').click();
  expect(Number(await slider.inputValue())).toBeGreaterThan(prior + 1);
  await expect(button('Step')).toBeVisible();
  expect(requests).toEqual([
    base + 'manifest.json',
    base + 'manifest.json',
    base + 'landmarks.json',
  ]);

  await button('Close').click();
  await expect(viewer).toBeHidden();
  await expect.poll(() => params().has('cosmos')).toBe(false);
  expect(params().has('ageGyr')).toBe(false);
  expect(Number(params().get('ma'))).toBe(70);
  expect(params().get('cam')?.split(',').map(Number)).toEqual([1, 2, 5]);
});

test('from beyond the Milky Way, the clock runs on a slower CPU and Escape restores the galaxy', async ({
  page,
}) => {
  await page.route(providers.universe.root + '**', async (route) => {
    await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./?cam=-33.9000,151.2000,360000000000000');
  const beyond = page.getByRole('button', { name: 'Beyond the Milky Way' });
  await beyond.click();
  const viewer = page.getByRole('dialog', { name: 'Cosmic expansion' });
  await expect(viewer.getByRole('button', { name: 'Retry catalogue' })).toBeVisible();
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    const slider = viewer.getByRole('slider');
    const start = Number(await slider.inputValue());
    await viewer.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(start);
    await viewer.getByRole('button', { name: 'Pause' }).click();
  } finally {
    await session.detach();
  }
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(beyond).toBeVisible();
});
