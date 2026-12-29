import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { collectProblems, expect, globeRendered, test } from './support';

const coasts =
  './?layers=futures&cam=10,106,4&loc=10,106&t=2075-06-01T12:00Z&yw=1750,2100&climateTopic=sea&climate=2:temperature:agreement:coasts:SSP2-4.5::SSP5-8.5:200cm';

/** Keep the wide globe in view. Only opening the inset should ask Earth for anything. */
async function openCoasts(page: Page, damageFirst = false) {
  const problems = collectProblems(page);
  const requests: string[] = [];
  const { root, release } = providers.mekong;
  const base = root + 'releases/';
  const fixture = 'e2e/fixtures/mekong/';
  const image = readFileSync(fixture + 'classes.png');
  const object = 'objects/' + createHash('sha256').update(image).digest('hex') + '.png';
  await page.route(base + '**', async (route) => {
    const path = route.request().url().slice(base.length);
    requests.push(path);
    const png = path === object;
    if (!png && path !== release + '/manifest.json' && path !== release + '/mekong.json')
      throw new Error('Unexpected Earth request ' + path);
    const body = png ? Buffer.from(image) : readFileSync(fixture + path.slice(release.length + 1));
    if (png && damageFirst) {
      // The size is right, but the checksum at the end of the PNG is wrong.
      body.writeUInt32BE(0, body.length - 4);
      damageFirst = false;
    }
    await route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: png ? 'image/png' : 'application/json',
      body,
    });
  });
  await page.goto(coasts);
  await globeRendered(page);
  const view = page.getByRole('region', { name: 'Projected coastlines' });
  await expect(view).toContainText('Turquoise · +200 cm');
  const open = view.getByRole('button', { name: 'Mekong Delta · 30 m' });
  await expect(open).toBeVisible();
  expect(requests).toEqual([]);
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Mekong Delta' });
  await expect(dialog).toBeVisible();
  const back = dialog.getByRole('button', { name: 'Back to Coasts' });
  await expect(back).toBeFocused();
  return { view, open, dialog, back, requests, object, release, problems };
}

/** Read the actual colours in the rendered grid, independent of zoom and device density. */
function classes(canvas: Locator) {
  return canvas.evaluate((node: HTMLCanvasElement) => {
    const context = node.getContext('2d');
    if (!context) throw new Error('No Mekong map');
    const { data } = context.getImageData(0, 0, node.width, node.height);
    let connected = 0;
    let water = 0;
    let dry = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255) continue;
      const rgb = ((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0);
      if (rgb === 0x42ddd0) connected++;
      if (rgb === 0x123953) water++;
      if (rgb === 0xe6d8ab) dry++;
    }
    return { connected, water, dry };
  });
}

const options = (control: Locator) =>
  control.evaluate((node: HTMLSelectElement) => [...node.options].map((option) => option.value));

test('Mekong Delta changes the mapped shore at six heights and returns to the same Coasts view @mobile', async ({
  page,
}) => {
  test.slow();
  const { view, open, dialog, back, requests, release, object, problems } = await openCoasts(page);
  const canvas = dialog.locator('canvas');
  const rise = dialog.getByRole('combobox', { name: 'Hypothetical rise' });
  const zoom = dialog.getByRole('combobox', { name: 'View' });
  const status = dialog.getByRole('status');
  await expect(status).toContainText('At the pin');
  await expect(canvas).toHaveAttribute('width', '1800');
  await expect(canvas).toHaveAttribute('height', '1800');
  await expect(canvas).toBeVisible();
  const heights = ['0', '20', '50', '100', '200', '500'];
  expect(await options(rise)).toEqual(heights);
  await expect(rise).toHaveValue('200');
  await rise.selectOption('0');
  const initial = await classes(canvas);
  expect(initial.water).toBeGreaterThan(0);
  expect(initial.dry).toBeGreaterThan(0);
  expect(initial.connected).toBe(0);
  let previous = 0;
  for (const cm of heights.slice(1)) {
    await rise.selectOption(cm);
    // The centre of the pinned grid first connects at 100 cm. Its text must match the map.
    await expect(status).toContainText(Number(cm) < 100 ? 'no connection' : 'connects to the sea');
    const shown = await classes(canvas);
    expect(shown.water).toBe(initial.water);
    expect(shown.connected).toBeGreaterThan(previous);
    expect(shown.dry + shown.connected).toBe(initial.dry);
    previous = shown.connected;
  }
  expect(await options(zoom)).toEqual(['1', '2', '4']);
  const width = () => canvas.evaluate((node) => node.getBoundingClientRect().width);
  const full = await width();
  for (const [scale, distance] of [
    ['2', '5 km'],
    ['4', '2 km'],
    ['1', '10 km'],
  ] as const) {
    await zoom.selectOption(scale);
    await expect.poll(width).toBeCloseTo(full * Number(scale), 0);
    await expect(dialog).toContainText(distance);
    await expect(rise).toHaveValue('500');
  }
  expect(requests).toEqual([release + '/manifest.json', release + '/mekong.json', object]);
  await back.click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(view.getByRole('slider', { name: 'Global sea-level rise' })).toHaveValue('200');
  const returned = new URL(page.url()).searchParams;
  expect(returned.get('t')).toMatch(/^2075-06-01T12:00/);
  expect(returned.get('climate')).toBe('2:temperature:agreement:coasts:SSP2-4.5::SSP5-8.5:200cm');
  expect(returned.get('loc')?.split(',').map(Number)).toEqual([10, 106]);
  expect(returned.get('cam')?.split(',').map(Number)).toEqual([10, 106, 4]);
  expect(problems).toEqual([]);
});

test('Mekong Delta rejects corrupt terrain and retries the image on request @mobile', async ({
  page,
}) => {
  const { open, dialog, requests, object, problems } = await openCoasts(page, true);
  const retry = dialog.getByRole('button', { name: 'Retry' });
  await expect(dialog).toContainText('Terrain unavailable.');
  await expect(dialog.locator('canvas')).toBeHidden();
  expect(requests.filter((path) => path === object)).toHaveLength(1);
  await retry.click();
  await expect(dialog).toContainText('At the pin');
  await expect(dialog.locator('canvas')).toBeVisible();
  await expect(retry).toBeHidden();
  expect(requests.filter((path) => path === object)).toHaveLength(2);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  expect(problems).toEqual([]);
});
