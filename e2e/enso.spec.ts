/**
 * El Niño and La Niña (#886): NOAA's two indices side by side, where they disagree, and the sea;
 * and what El Niño usually does to rain, by either index (#891, #892).
 */

import { readFileSync } from 'node:fs';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { collectProblems, expect, globeRendered, test } from './support';

const release = providers.earth.root + 'releases/';

// Use the exact pinned release bytes on CI. The live smoke test crosses the real origin.
test.beforeEach(async ({ page }, info) => {
  if (
    (info.tags.includes('@live') && process.env['BASE_URL'] !== undefined) ||
    process.env['ENSO_LIVE'] === '1'
  )
    return;
  await page.route(release + '**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    if (!/^[a-z0-9-]+\.(json|png)$/.test(name)) throw new Error('Unexpected Earth file');
    await route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      contentType: name.endsWith('.png') ? 'image/png' : 'application/json',
      body: readFileSync('e2e/fixtures/earth/' + name),
    });
  });
});

test('Earth maps load only with ENSO and can retry a failed manifest @acceptance @mobile', async ({
  page,
}) => {
  let attempts = 0;
  await page.route(release + '*/manifest.json', async (route) => {
    attempts += 1;
    if (attempts === 1)
      await route.fulfill({
        status: 404,
        headers: { 'access-control-allow-origin': '*' },
        body: 'offline',
      });
    else await route.fallback();
  });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  expect(attempts).toBe(0);
  await page.goto('./?t=2025-01-15T12:00Z&layers=enso&cam=10,-150,3');
  await globeRendered(page);
  await expect(page.getByRole('region', { name: 'El Niño and La Niña' })).toContainText(
    'the indices disagree',
  );
  if ((page.viewportSize()?.width ?? 1000) < 600)
    await page.getByRole('button', { name: 'Layers', exact: true }).click();
  const chip = page.getByRole('group', { name: 'Layers on' }).locator('[data-layer="enso"]');
  await expect(chip).toHaveAttribute('data-coverage', 'failed');
  expect(attempts).toBe(1);
  await chip.getByRole('button', { name: /try again/ }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-enso-sst', 'on');
  expect(attempts).toBe(2);
});

test('both Earth grids reach the globe across September 1981 @live', async ({ page }) => {
  const seen: string[] = [];
  page.on('response', (res) => {
    if (res.url().startsWith(release) && res.ok()) seen.push(res.url());
  });
  for (const [month, series] of [
    ['08', 'enso-ersst'],
    ['09', 'enso-sst'],
  ] as const) {
    await page.goto('./?t=1981-' + month + '-15T12:00Z&layers=enso&cam=10,-150,3');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-enso-sst', 'on', {
      timeout: 15000,
    });
    expect(seen).toContain(release + providers.earth.release + '/' + series + '-1980.json');
  }
});

test('the El Niño indices are charted side by side, and a month where they disagree is said @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'El Niño and La Niña' });
  await test.step('Given January 2025 with El Niño and La Niña on', async () => {
    await page.goto('./?t=2025-01-15T12:00Z&layers=enso&cam=10,-150,3');
    await globeRendered(page);
  });
  await test.step('Then both indices are charted, each with its own strip of episodes', async () => {
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('list', { name: 'The indices' }).getByRole('listitem')).toHaveText(
      ['Relative Oceanic Niño Index (RONI)', 'Oceanic Niño Index (ONI)'],
    );
  });
  await test.step('And the month’s sea surface temperature is painted, with its scale', async () => {
    await expect(page.getByTestId('globe')).toHaveAttribute('data-enso-sst', 'on');
    await expect(panel).toContainText('blue colder, red warmer, to ±4 °C');
  });
  await test.step('When they fold the panel, Then it is one line with its name, and unfolds again', async () => {
    await panel.getByRole('button', { name: 'Fold El Niño and La Niña' }).click();
    await expect(panel.getByRole('list', { name: 'The indices' })).toBeHidden();
    await panel.getByRole('button', { name: 'Unfold El Niño and La Niña' }).click();
    await expect(panel.getByRole('list', { name: 'The indices' })).toBeVisible();
  });
  await test.step('And the month is said with each index’s call, since they disagree', async () => {
    await expect(panel).toContainText('January 2025: the indices disagree. RONI: La Niña');
    await expect(panel).toContainText('ONI: neither');
  });
  await test.step('When they pick El Niño’s rain in December–February, by ONI, Then it is painted on its own scale, its seasons said', async () => {
    await panel
      .getByRole('combobox', { name: 'On the globe' })
      .selectOption({ label: 'Rain, El Niño, December–February' });
    await panel.getByRole('combobox', { name: 'By which index' }).selectOption({ label: 'by ONI' });
    await expect(panel).toContainText(
      /On the globe: Rain in El Niño’s December–February, by ONI: the mean of \d+ seasons/,
    );
    await expect(panel).toContainText('mm a day');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-enso-sst', 'on');
  });
  expect(problems).toEqual([]);
});

test('why here: in the equatorial Pacific, the sea that month and what El Niño and La Niña usually bring (#893)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const here = page.getByRole('dialog', { name: /^Here: / });
  await test.step('Given a link to the equatorial Pacific in December 1997, with El Niño and La Niña on', async () => {
    // The month's map comes last, as on the live site: "Here" is said again when it does (#1293).
    await page.route(
      release + 'objects/ee722505516d2bbb15555afdd184bebd6a2536e90a5908343936d7769c134ac9.png',
      async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.fallback();
      },
    );
    await page.goto('./?t=1997-12-15T12:00Z&loc=0,-120&layers=enso&cam=0,-120,3&why=here');
    await globeRendered(page);
  });
  await test.step('Then "Here" gives the sea that month, warm, and the usual signal by each index', async () => {
    await expect(here).toContainText(/The sea’s surface here in December 1997: \+\d\.\d °C/);
    await expect(here).toContainText(
      'What El Niño and La Niña have usually brought here in December–February',
    );
    await expect(here).toContainText(/El Niño by RONI, rain [^,]+, temperature \+\d\.\d\d °C/);
    await expect(here).toContainText('by ONI');
  });
  expect(problems).toEqual([]);
});

test('before 1950, El Niño and La Niña by two reconstructions, said to be ours, and the sea from ERSST (#894)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'El Niño and La Niña' });
  await test.step('Given December 1877, the great El Niño, with the layer on', async () => {
    await page.goto('./?t=1877-12-15T12:00Z&layers=enso&cam=0,-120,3');
    await globeRendered(page);
  });
  await test.step('Then both reconstructions are charted, and both call it El Niño', async () => {
    await expect(panel.getByRole('list', { name: 'The indices' }).getByRole('listitem')).toHaveText(
      ['Relative Niño 3.4 from ERSST v6 (ours)', 'Relative Niño 3.4 from HadISST (ours)'],
    );
    await expect(panel).toContainText('December 1877: El Niño by both indices');
    await expect(panel).toContainText('Before 1950 NOAA publishes no index');
  });
  await test.step('And the sea is painted from ERSST, on its 2° grid', async () => {
    await expect(page.getByTestId('globe')).toHaveAttribute('data-enso-sst', 'on');
    await expect(panel).toContainText('(NOAA ERSST v6, on its 2° grid)');
  });
  expect(problems).toEqual([]);
});

test('the El Niño panel shows the equatorial Pacific from below, the warm water east in December 1997 (#895)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'El Niño and La Niña' });
  await test.step('Given December 1997 with El Niño and La Niña on', async () => {
    await page.goto('./?t=1997-12-15T12:00Z&layers=enso&cam=0,-140,3');
    await globeRendered(page);
  });
  await test.step('Then the panel draws the section under the equator for the month', async () => {
    await expect(panel).toContainText(
      'Under the equator, December 1997: °C from normal (IAP v4.2)',
    );
    await expect(panel.locator('.enso-section-canvas')).toBeVisible();
    await expect(panel).toContainText('0–400 m');
  });
  expect(problems).toEqual([]);
});
