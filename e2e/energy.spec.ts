import { readFileSync } from 'node:fs';
import { collectProblems, expect, globeCentre, globeRendered, test, turnOnLayer } from './support';

test('follow energy on the globe, visit a gap and return to the same year @mobile @acceptance', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  const asked: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('energy')) asked.push(r.url());
  });
  await page.goto('./?t=2026-06-01T12:00Z&layers=');
  await globeRendered(page);
  expect(asked).toEqual([]);
  const panel = page.getByTestId('energy-panel');
  await turnOnLayer(page, 'Energy metabolism');
  await panel.getByRole('button', { name: /Go to 2024/ }).click();
  await expect(panel).toContainText('186 of 218');
  await expect(panel).toContainText('63.19% of world population');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-energy', /^\d+$/);
  const country = panel.getByRole('combobox', { name: 'Energy reporting area' });
  await country.selectOption('RUS');
  const chart = panel.getByLabel('Year on the energy chart');
  await chart.press('Home');
  await expect(panel).toContainText('No final energy figure this year');
  await panel.getByRole('button', { name: 'Return to 1992' }).click();
  await expect(chart).toHaveValue('1992');
  await chart.press('End');
  await panel.getByRole('button', { name: 'Total (TJ)' }).click();
  await country.selectOption('DNK');
  await expect(page).toHaveURL(/energyArea=DNK/);
  await expect(page).toHaveURL(/energyBy=total/);
  await page.reload();
  await globeRendered(page);
  await expect(chart).toHaveValue('2024');
  await expect(country).toHaveValue('DNK');
  await expect(panel.getByRole('button', { name: 'Total (TJ)' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await chart.press('ArrowLeft');
  await expect(panel).toContainText('Denmark · 2023');
  await panel.getByText('Coverage and source notes').click();
  await expect(panel.getByText(/test message/)).toBeVisible();
  await panel.getByText('Coverage and source notes').click();
  await panel.locator('.energy-title').scrollIntoViewIfNeeded();
  if (info.project.name === 'mobile') {
    const sheet = page.locator('.globe-panels');
    await expect(sheet).toHaveAttribute('data-position', 'half');
    await sheet.locator('.sheet-toggle').click();
    await expect(sheet).toHaveAttribute('data-position', 'map');
    await expect(sheet.locator('.sheet-toggle')).toContainText('Denmark');
    await sheet.locator('.sheet-toggle').click();
  }
  await expect(chart).toHaveValue('2023');
  await expect(page).toHaveURL(/2023-06-01/);
  const camera = new URL(page.url()).searchParams.get('cam');
  await country.selectOption('BRA');
  await expect(page).toHaveURL(/energyArea=BRA/);
  await page.goBack();
  await expect(country).toHaveValue('DNK');
  await expect(chart).toHaveValue('2023');
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
  expect(asked.filter((url) => url.includes('histeclipse-earth'))).toEqual([]);
  await turnOnLayer(page, 'Energy metabolism', false);
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/2023-06-01/);
  expect(problems).toEqual([]);
});

test('one country balance loads on demand and survives an Earth retry @mobile', async ({
  page,
}) => {
  const asked: string[] = [];
  let offline = true;
  await page.route(/histeclipse-earth\/releases\/energy-/, async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    asked.push(name);
    await route.fulfill({
      status: offline ? 503 : 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: offline ? '{}' : readFileSync('e2e/fixtures/energy/' + name),
    });
  });
  await page.goto('./?t=2023-06-01T12:00Z&layers=energy&energyArea=DNK');
  await globeRendered(page);
  const panel = page.getByTestId('energy-panel');
  const history = panel.locator('.energy-history');
  await expect(history).toContainText('Denmark · 2023');
  expect(asked).toEqual([]);
  const toggle = panel.getByRole('button', { name: 'Electricity, heat and fuels' });
  await toggle.click();
  await expect(history).toContainText('Could not load');
  await expect(history).toContainText('Denmark · 2023');
  // The shared request wrapper retries a 503 once before offering a manual retry.
  expect(asked).toEqual(['manifest.json', 'manifest.json']);
  asked.length = 0;
  offline = false;
  await panel.getByRole('button', { name: 'Retry' }).click();
  const group = panel.getByLabel('Compare energy');
  await group.selectOption({ label: 'Heat supply' });
  await expect(history).toContainText('Of which combined plants');
  await panel.getByLabel('Year on the energy chart').press('ArrowRight');
  await expect(history).toContainText('Heat supply · 2024');
  expect(asked).toEqual(['manifest.json', '208.json']);
  const area = panel.getByLabel('Energy reporting area');
  await area.selectOption('LSO');
  await toggle.click();
  await expect(history.locator('table')).toContainText('No figure');
  await area.selectOption('JPN');
  await toggle.click();
  await group.selectOption({ label: 'Power sources' });
  await expect(history.locator('table')).toContainText('Nuclear');
  expect(asked.slice(2)).toEqual(['426.json', '392.json']);
});

test('tap Brazil and pause annual energy playback @mobile', async ({ page }, info) => {
  await page.goto('./?layers=energy&t=2000-06-01T12:00Z&cam=-10,-52,3');
  await globeRendered(page);
  const panel = page.getByTestId('energy-panel');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-energy', /^\d+$/);
  const phone = info.project.name === 'mobile';
  const sheet = page.locator('.globe-panels');
  if (phone) await sheet.locator('.sheet-toggle').tap();
  await expect(panel.locator('.energy-title')).toContainText('2000');
  const { x, y } = await globeCentre(page);
  if (phone) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  if (phone) await sheet.locator('.sheet-toggle').tap();
  await expect(panel.getByLabel('Energy reporting area')).toHaveValue('BRA');
  const track = page.getByRole('group', { name: 'Holocene' });
  if (phone) await sheet.locator('.sheet-toggle').tap();
  await track.getByRole('button', { name: 'Travel through the years' }).click();
  await track.getByRole('button', { name: 'Stop travelling' }).click();
  await track.getByRole('button', { name: 'Leave the travel view' }).click();
  if (phone) await sheet.locator('.sheet-toggle').tap();
  await expect(panel.getByLabel('Energy reporting area')).toHaveValue('BRA');
});
