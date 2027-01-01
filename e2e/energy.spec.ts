import { readFileSync } from 'node:fs';
import {
  collectProblems,
  expect,
  globeCentre,
  globeRendered,
  openLayers,
  test,
  turnOnLayer,
} from './support';

test('follow energy on the globe, visit a gap and return to the same year @mobile @acceptance', async ({
  page,
}, info) => {
  // The complete trip through the charts and back to Layers exceeded 60 s on CI (#2807).
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  const asked: string[] = [];
  page.on('request', (r) => {
    if (/energy|wood-fuels|downloads\/(food|labour)|histeclipse-earth/.test(r.url()))
      asked.push(r.url());
  });
  await page.goto('./?t=2026-06-01T12:00Z&layers=');
  await globeRendered(page);
  expect(asked).toEqual([]);
  const panel = page.getByTestId('energy-panel');
  await turnOnLayer(page, 'Energy metabolism');
  await expect(
    panel.getByRole('button', { name: 'Go to World primary energy · 2025 · 3D' }),
  ).toBeVisible();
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
  expect(asked.some((url) => url.includes('world-energy'))).toBe(false);
  await panel.getByRole('button', { name: /World supply/ }).click();
  const world = page.getByTestId('world-energy');
  await expect(world).toContainText('World primary energy · 2023');
  await world.getByRole('button', { name: 'Latest world rate · 2025' }).click();
  await expect(world).toContainText('19.04 TW');
  await world.getByLabel('Year on the world supply chart').press('ArrowLeft');
  await expect(world).toContainText('18.73 TW');
  await world.getByLabel('Year on the world supply chart').press('ArrowLeft');
  await expect(world).toContainText('World primary energy · 2023');
  await expect(world).toContainText('W/person');
  await expect(panel).toBeHidden();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-energy', 'off');
  const year = world.getByLabel('Year on the world supply chart');
  expect(asked.some((url) => url.includes('energy-society/'))).toBe(false);
  await world.getByText('EU27 · From final to useful energy').click();
  const useful = world.getByLabel('Useful per 100 final units year');
  await expect(useful).toHaveAttribute('aria-valuetext', '2021, 81.2');
  await useful.press('Home');
  await world.getByLabel('EU27 end use').selectOption({ label: 'Households · Space cooling' });
  await expect(useful).toHaveValue('2000');
  await world.getByText('World · Energy return on fossil fuels').click();
  await expect(world.getByLabel('Final energy return year')).toHaveAttribute(
    'aria-valuetext',
    '2020, 8.47×',
  );
  await expect(year).toHaveValue('2023');
  await year.press('ArrowLeft');
  await expect(year).toHaveValue('2022');
  await expect(world.locator('.world-mix tbody tr')).toHaveCount(9);
  await expect(world).toContainText('126.4 TWh above');
  await world.getByRole('button', { name: '1800', exact: true }).click();
  await expect(page).toHaveURL(/1800-06-01/);
  await expect(world).toContainText('About 20 exajoules');
  await expect(world).toContainText('including traditional biomass');
  await expect(year).toBeHidden();
  await world.getByText('How much per person in 1800?').click();
  await expect(world.getByText('660 W/person')).toBeVisible();
  await world.getByText('How much per person in 1800?').click();
  expect(asked.some((url) => url.includes('wood-fuels/world.csv'))).toBe(false);
  expect(asked.some((url) => url.includes('downloads/food/'))).toBe(false);
  await world.getByRole('button', { name: 'Food supply' }).click();
  await expect(page).toHaveURL(/energyView=food/);
  await expect(world).toContainText('No world food estimate for 1800');
  await world.getByText('World · Food available and dietary needs').click();
  await expect(world.getByLabel('Daily supply per person year')).toHaveAttribute(
    'aria-valuetext',
    '2024, 3,026 kcal',
  );
  await world.getByText('US food supply · 1909–1999').click();
  await expect(world.getByText(/The first covers eleven years/)).toBeVisible();
  await expect(page).toHaveURL(/1800-06-01/);
  await world.getByRole('button', { name: 'Go to 1961' }).click();
  const food = world.getByLabel('Food supply year');
  await expect(food).toHaveValue('1961');
  await expect(world).toContainText('2,196.09');
  await world.getByRole('button', { name: '2010', exact: true }).click();
  await expect(food).toHaveAttribute('aria-valuetext', /Earlier 2,849.82 · Current 2,829.01/);
  await food.press('End');
  await expect(food).toHaveValue('2024');
  await expect(world).toContainText('3,024.16');
  await world.getByText(/From harvest to food/).click();
  await expect(world.getByRole('link', { name: /All five tables/ })).toHaveAttribute(
    'href',
    /food-world-1961-2024\.zip$/,
  );
  expect(
    asked.filter((url) => url.includes('downloads/food/')).map((url) => new URL(url).pathname),
  ).toEqual(['/downloads/food/availability.csv']);
  expect(asked.some((url) => url.includes('downloads/labour/'))).toBe(false);
  await world.getByRole('button', { name: 'Labour', exact: true }).click();
  await expect(page).toHaveURL(/energyView=labour/);
  const hours = world.getByLabel('Weekly hours year');
  await expect(hours).toHaveValue('2024');
  await expect(world).toContainText('145.75 billion hours');
  await expect(world).toContainText('40.91 hours per week');
  await hours.press('Home');
  await expect(world).toContainText('120.06 billion hours');
  await world.getByText(/Working oxen · US farms/).click();
  await expect(world.getByText(/The census counted/)).toBeVisible();
  await expect(world.getByRole('link', { name: /Five US census counts/ })).toHaveAttribute(
    'href',
    /labour\/oxen.csv$/,
  );
  expect(
    asked.filter((url) => url.includes('downloads/labour/')).map((url) => new URL(url).pathname),
  ).toEqual(['/downloads/labour/world.csv']);
  await world.getByText(/Building the White House/).click();
  await expect(world.getByText(/wages went to their enslavers/)).toBeVisible();
  await world.getByText(/Building the White House/).click();
  await world.getByText(/Pulling a plough/).click();
  await expect(world.getByText(/977 kilojoules/)).toBeVisible();
  await world.getByText(/Pulling a plough/).click();
  await world.getByText('Farm work · 1925–2012', { exact: true }).click();
  const machines = world.getByLabel('Machine share year');
  await expect(machines).toHaveValue('1968');
  await expect(world).toContainText('51.3%');
  await machines.press('End');
  await expect(world).toContainText('85.2%');
  await world.getByText('Hours in 24 economies · 1950–2023', { exact: true }).click();
  const sample = world.getByLabel('Annual hours per worker year');
  await expect(sample).toHaveValue('1950');
  await sample.press('End');
  await expect(world).toContainText('1,734.6 h');
  await expect(hours).toHaveValue('2005');
  await expect(machines).toHaveValue('2012');
  await world.getByRole('button', { name: 'Primary supply' }).click();
  await world.getByRole('button', { name: '1800', exact: true }).click();
  await world.getByRole('button', { name: 'Wood fuels' }).click();
  await expect(page).toHaveURL(/energyView=biomass/);
  await expect(world).toContainText('No world figure for 1800');
  await world.getByText('Fuel in the Roman period · 100 CE').click();
  await expect(world.getByText(/three daily amounts/)).toBeVisible();
  await expect(world).toContainText('clearing farmland');
  await world.getByText(/How much cleared wood/).click();
  await expect(world.getByText(/Acres alone/)).toBeVisible();
  await expect(world.getByText(/60% of the charcoal sold/)).toBeVisible();
  await world.getByText(/How much cleared wood/).click();
  await world.getByText(/How much heat could/).click();
  await expect(world.getByText(/10.7–13.4 GJ/)).toBeVisible();
  await world.getByText(/How much heat could/).click();
  await world.getByRole('button', { name: 'Go to 1961' }).click();
  const wood = world.getByLabel('Wood removed for fuel year');
  const charcoal = world.getByLabel('Charcoal produced year');
  await expect(wood).toHaveValue('1961');
  await expect(world).toContainText('1.499 billion m³');
  await charcoal.press('End');
  await expect(wood).toHaveValue('2025');
  await expect(world).toContainText('58.6 million t');
  await expect(world).toContainText('already in the first figure');
  await expect(page).toHaveURL(/2025-06-01/);
  await world.getByText('National biomass · 1990–2024').click();
  await expect(world.getByText(/Provisional data/)).toBeVisible();
  await expect(world.getByRole('link', { name: /National biomass/ })).toHaveAttribute(
    'href',
    /national-biomass-1\.0\.0\/biomass\.csv$/,
  );
  await world.getByText('National biomass · 1990–2024').click();
  await world.getByRole('button', { name: 'Primary supply' }).click();
  await expect(year).toHaveValue('2025');
  await world.getByRole('button', { name: '1900', exact: true }).click();
  await expect(world).toContainText('Nearly 45 EJ');
  await expect(year).toBeHidden();
  expect(asked.some((url) => url.includes('world-electricity.json'))).toBe(false);
  await world.getByRole('button', { name: 'Electricity output' }).click();
  await expect(page).toHaveURL(/energyView=electricity/);
  await expect(world).toContainText('6.359 TWh');
  const generation = world.getByLabel('Generation year · reconstruction');
  await generation.press('End');
  await expect(generation).toHaveValue('1959');
  await expect(world).toContainText('2,095 TWh');
  await world.getByRole('button', { name: '1985' }).click();
  await expect(world).toContainText('9,886 TWh');
  await world.getByRole('button', { name: 'Primary supply' }).click();
  await expect(year).toHaveValue('1985');
  await world.getByRole('button', { name: '1950', exact: true }).click();
  await expect(world).toContainText('About 100 EJ');
  await world.getByText('World production · 1900–1964').click();
  await expect(world.getByRole('link', { name: 'Production (CSV)' })).toHaveAttribute(
    'href',
    /energy-production\/production.csv$/,
  );
  await world.getByText('Energy per person · US and Sweden').click();
  await expect(world.getByRole('link', { name: 'Watts per person (CSV)' })).toHaveAttribute(
    'href',
    /energy-rates-1.0.0\/energy-rates.csv$/,
  );
  await world.getByText('US energy history · 1635–2025').click();
  await expect(world.getByRole('link', { name: 'US history (CSV)' })).toHaveAttribute(
    'href',
    /us-history-1.0.0\/us-history.csv$/,
  );
  await expect(world).toContainText('There is no national total');
  await world.getByRole('button', { name: /Country map/ }).click();
  await expect(chart).toHaveValue('2023');
  await expect(country).toHaveValue('DNK');
  await expect(page).toHaveURL(/energyBy=total/);
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
  expect(asked.filter((url) => url.includes('histeclipse-earth'))).toEqual([]);
  await panel.getByRole('button', { name: 'Power (GW)' }).click();
  await expect(page).toHaveURL(/energyBy=power/);
  await expect(panel.locator('.energy-history')).toContainText('since 1990');
  await panel.getByText('Compare on Earth').click();
  await panel.getByRole('button', { name: 'States and empires' }).click();
  const comparison = page.getByRole('region', { name: 'Energy comparison' });
  await expect(comparison).toContainText('GW');
  await expect(comparison).toContainText('2024 outlines');
  await comparison.getByRole('button', { name: 'Back to Denmark · 2023' }).click();
  await expect(country).toHaveValue('DNK');
  await expect(chart).toHaveValue('2023');
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
  await turnOnLayer(page, 'Energy metabolism', false);
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/2023-06-01/);
  await turnOnLayer(page, 'States and empires');
  await openLayers(page);
  const layers = page.getByRole('dialog', { name: 'Layers' });
  await layers.getByRole('button', { name: 'Explore energy use · 2024 outlines' }).click();
  await layers.getByRole('button', { name: 'Close' }).click();
  await expect(panel.getByRole('button', { name: 'Power (GW)' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page).toHaveURL(/2023-06-01/);
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/empires/);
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
  await group.selectOption({ label: 'Electricity supply' });
  await expect(history.locator('table')).toContainText('2,091.686');
  await expect(history.locator('table')).toContainText('3,050.197');
  await panel.getByLabel('Year on the energy chart').press('ArrowLeft');
  await expect(history.locator('table')).toContainText('1,713.048');
  await group.selectOption({ label: 'Supply and trade' });
  await expect(history.locator('table')).toContainText('27,963.416');
  await expect(history).toContainText('Only reported flows');
  await expect(group.locator('option')).not.toContainText(['Heat balance']);
  await expect(page).toHaveURL(/energyArea=LSO/);
  await area.selectOption('JPN');
  await toggle.click();
  await group.selectOption({ label: 'Power sources' });
  await expect(history.locator('table')).toContainText('Nuclear');
  await expect(history).toContainText('No calendar-year rate');
  await expect(history).toContainText('The reporting year starts in April.');
  await group.selectOption({ label: 'Electricity balance' });
  await expect(history.locator('table')).toContainText('3,150,169.506');
  await group.selectOption({ label: 'Heat balance' });
  await expect(history.locator('table')).toContainText('Net plant heat-90,970.419');
  await area.selectOption('GEO');
  await toggle.click();
  await group.selectOption({ label: 'Heat balance' });
  const slider = panel.getByLabel('Year on the energy chart');
  await slider.fill('1998');
  await expect(history.locator('table')).toContainText('Delivered heatNo figure');
  await slider.press('ArrowRight');
  await expect(history).toContainText('All available figures are zero');
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect(history.locator('table')).toContainText('Delivered heat-17');
  await expect(history.locator('.energy-detail svg')).toBeVisible();
  expect(asked.slice(2)).toEqual(['426.json', '392.json', '268.json']);
});

test('tap Brazil and pause annual energy playback @mobile', async ({ page }, info) => {
  await page.goto('./?layers=energy&t=2000-06-01T12:00Z&cam=-10,-52,3');
  await globeRendered(page);
  const panel = page.getByTestId('energy-panel');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-energy', /^\d+$/);
  const phone = info.project.name === 'mobile';
  const sheet = page.locator('.globe-panels');
  if (phone) {
    await sheet.locator('.sheet-toggle').tap();
    await expect(sheet).toHaveAttribute('data-position', 'map');
    // The sheet changes position before the globe has centred in the space it frees.
    await expect.poll(async () => (await globeCentre(page)).y).toBeGreaterThan(300);
  }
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

test('follow the two sides of final use and the electricity gap on one clock @mobile', async ({
  page,
}, info) => {
  const asked: string[] = [];
  await page.route(/histeclipse-earth\/releases\/energy-/, async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    asked.push(name);
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/energy/' + name),
    });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?layers=energy&t=2023-06-01T12:00Z&energyArea=DNK&cam=56,10,2.2');
  await globeRendered(page);
  const panel = page.getByTestId('energy-panel');
  const sheet = page.locator('.globe-panels');
  const history = panel.locator('.energy-history');
  const slider = panel.getByLabel('Year on the energy chart');
  const toggle = panel.getByRole('button', { name: 'Electricity, heat and fuels' });
  const group = panel.getByLabel('Compare energy');
  const mode = async (label: string) => {
    await group.selectOption({ label });
  };
  await expect(history).toContainText('Denmark · 2023');
  const fixed = panel.locator('.energy-comparison');
  await fixed.locator('summary').click();
  await expect(fixed).toContainText('147 areas');
  await fixed.locator('summary').click();
  await toggle.click();
  await mode('Where does the energy go?');
  const diagram = history.locator('.energy-detail svg');
  await expect(diagram).toBeVisible();
  await expect(history.getByRole('table')).toHaveCount(2);
  await expect(history).toContainText('530,655.861 TJ');
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram).toBeInViewport({ ratio: 0.9 });
  await slider.press('ArrowRight');
  await expect(history).toContainText('Final energy · 2024');
  await slider.press('ArrowLeft');
  await mode('Electricity supply');
  await expect(history).toContainText('9,029.427 TJ');
  await expect(history).toContainText('Heat plants used 7,296.08 TJ');
  await expect(history).toContainText('subtracts 1,733.346 TJ');
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram).toBeInViewport({ ratio: 0.9 });
  for (const [label, figure] of [
    ['Supply and trade', '627,832.336'],
    ['Conversion and losses', '538,536.588'],
    ['Final and non-energy use', '530,655.861'],
    ['Heat balance', '107,021.994'],
    ['Combined heat and power', '84,889.861'],
  ] as const) {
    await mode(label);
    await expect(history.getByRole('table')).toContainText(figure);
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).toBeInViewport({ ratio: 0.9 });
  }
  await slider.press('ArrowRight');
  await expect(group).toHaveValue('Combined heat and power');
  await expect(history).toContainText('2024');
  await slider.press('ArrowLeft');
  await toggle.click();
  if (info.project.name === 'mobile') {
    await sheet.locator('.sheet-toggle').tap();
    await expect(sheet).toHaveAttribute('data-position', 'map');
    await expect(sheet.locator('.sheet-toggle')).toContainText('Denmark');
    await sheet.locator('.sheet-toggle').tap();
  }
  await expect(slider).toHaveValue('2023');
  await expect(page).toHaveURL(/energyArea=DNK/);
  expect(asked).toEqual(['manifest.json', '208.json']);
});
test('compare Denmark with night lights and return, including the 1990 gap @mobile', async ({
  page,
}) => {
  const asked: string[] = [];
  let offline = false;
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const name = path.endsWith('.webp') ? '2024.webp' : path.slice(path.lastIndexOf('/') + 1);
    asked.push(name);
    await route.fulfill({
      status: offline ? 503 : 200,
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: offline ? '{}' : readFileSync('e2e/fixtures/night-lights/' + name),
    });
  });
  const panel = page.getByTestId('energy-panel');
  const back = page.getByRole('region', { name: 'Energy comparison' });
  const globe = page.getByTestId('globe');
  for (const year of ['2024', '1990']) {
    offline = year === '1990';
    asked.length = 0;
    await page.goto('./?t=' + year + '-06-01T12:00Z&layers=energy&energyArea=DNK&cam=56,10,2.75');
    await globeRendered(page);
    await panel.getByText('Compare on Earth').click();
    if (offline) await expect(panel).toContainText('first night map is from 1992');
    expect(asked).toEqual([]);
    const camera = new URL(page.url()).searchParams.get('cam');
    const lights = panel.getByRole('button', { name: /Night lights/ });
    await lights.click();
    await expect(back).toContainText('Denmark · ' + (offline ? '1992' : year));
    await expect(page).toHaveURL(offline ? /1992-06-01/ : /2024-06-01/);
    expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
    if (offline) await expect.poll(() => asked.length).toBe(2);
    else await expect(globe).toHaveAttribute('data-night-lights', 'on');
    const restore = back.getByRole('button', { name: 'Back to Denmark · ' + year });
    await restore.click();
    await expect(panel.getByLabel('Energy reporting area')).toHaveValue('DNK');
    await expect(panel.getByLabel('Year on the energy chart')).toHaveValue(year);
    await expect(page).toHaveURL(new RegExp(year + '-06-01'));
    expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
    if (!offline) {
      const first = [...asked];
      await lights.click();
      await expect(globe).toHaveAttribute('data-night-lights', 'on');
      await restore.click();
      await panel.getByRole('button', { name: 'Territorial CO₂' }).click();
      await expect(page.getByTestId('budget-panel').locator('.budget-tapped')).toContainText(
        'Denmark emitted',
      );
      await restore.click();
      await panel.getByRole('button', { name: 'Fuel extraction' }).click();
      await expect(page).toHaveURL(/fuel=dug/);
      await expect(back).toContainText('primary energy');
      await restore.click();
      await expect(panel.getByLabel('Year on the energy chart')).toHaveValue(year);
      expect(new URL(page.url()).searchParams.get('cam')).toBe(camera);
      expect(asked).toEqual(first);
    }
  }
});

test('explore the societal accounts and their evidence limits @mobile', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/downloads/accounts/')) requested.push(r.url().split('/').pop() ?? '');
  });
  await page.goto('./accounts/#energy');
  const value = page.locator('#value');
  const year = page.getByRole('slider', { name: 'Account year' });
  const choice = page.getByRole('combobox');
  const tab = (name: string) => page.getByRole('link', { name, exact: true }).click();
  await expect(value).toHaveText('81.47 EJ');
  expect(requested).toEqual(['energy.csv']);
  await choice.selectOption({ label: 'Watts per resident' });
  await year.press('Home');
  await expect(value).toHaveText('6,372 W per resident');
  await tab('US wheat');
  await expect(value).toHaveText('8.217 million tonnes');
  await expect(page.locator('#reading')).toContainText('8.833');
  await tab('UK coal');
  await expect(value).toHaveText('4.08 tons');
  await year.press('Home');
  await expect(value).toHaveText('1.91 tons');
  await tab('World materials');
  await expect(value).toHaveText('1,094.00 Gt');
  await year.press('Home');
  await expect(page.locator('#reading')).toContainText('No previous stock');
  await tab('Food needs');
  await expect(value).toContainText('43.8 kcal');
  await page.getByRole('slider', { name: 'Hypothetical reduction' }).press('End');
  await expect(value).toContainText('-864.0 kcal');
  await tab('Five societies');
  await expect(page.locator('#profiles-grid .tile')).toHaveCount(8);
  await choice.selectOption({ label: 'Western Han' });
  await expect(page.locator('#profiles-grid')).toContainText('Around 2 CE');
  await expect(page).toHaveURL(/#profiles\/western-han$/);
  await choice.selectOption({ label: 'Eastern Han' });
  await expect(page.locator('#profiles-grid')).toContainText('57–146 CE');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await tab('Historical records');
  const evidence = page.locator('#records');
  await expect(evidence).toContainText('33 contexts');
  await expect(evidence).toContainText('At most');
  await expect(evidence.getByRole('link', { name: /line 38/ })).toHaveAttribute(
    'href',
    /TabVindol180/,
  );
  await choice.selectOption({ label: 'Maintenance' });
  await expect(evidence).toContainText('36 days');
  await expect(evidence).toContainText('No quantity');
  await choice.selectOption({ label: 'Institutions' });
  await expect(evidence).toContainText('265 people');
  await expect(evidence).toContainText('Mines inspectors and assistants');
  await tab('Five societies');
  await page.getByRole('link', { name: 'Compare outcomes' }).click();
  await expect(choice).toHaveValue('Outcomes');
  await expect(evidence).toContainText('1,012 deaths');
  await expect(evidence).toContainText('4.3 µg/g');
  await expect(evidence).toContainText('drinking water exposure');
  await expect(evidence.locator('h3')).toHaveCount(6);
  await choice.selectOption('Energy');
  await expect(evidence).toContainText('Water drove bellows');
  await choice.selectOption('Institutions');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await tab('Five societies');
  await expect(choice).toHaveValue('Eastern Han');
  await tab('Historical records');
  await expect(choice).toHaveValue('Institutions');
  await tab('US energy');
  await expect(year).toHaveValue('1949');
  await tab('Five societies');
  await choice.selectOption('Western Han');
  await page.reload();
  await expect(choice).toHaveValue('Western Han');
  await tab('World shares');
  await expect(value).toHaveText('27.018%');
  await expect(page.locator('#facts')).toContainText('19.04 TW');
  await choice.selectOption('United States');
  await expect(value).toHaveText('15.630%');
  await page.reload();
  await expect(choice).toHaveValue('United States');
  await year.press('Home');
  await expect(year).toHaveValue('2015');
  await tab('Why totals differ');
  await expect(value).toHaveText('-30.341 EJ');
  await choice.selectOption({ index: 1 });
  await expect(value).toHaveText('-47.227 EJ');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await tab('Changing borders');
  await expect(value).toHaveText('108.53 GW');
  await expect(page.locator('#reading')).toContainText('estimated');
  await year.press('ArrowLeft');
  await expect(page.locator('#reading')).toContainText('single balance');
  await choice.selectOption('Population');
  await expect(value).toHaveText('219.91 million people');
  await tab('US power and wheat');
  await expect(value).toContainText('18.97%');
  await expect(page.locator('#reading')).toContainText(
    'power changed by +6.40%, population by +9.90% and power per resident by -3.19%',
  );
  await choice.selectOption('Watts per resident');
  await expect(value).toHaveText('7,399 W per resident');
  await tab('Timber growth');
  await expect(evidence).toContainText('11.968 billion');
  await choice.selectOption('Rocky Mountain');
  await expect(evidence).toContainText('-0.106 billion');
  await expect(evidence.locator('.record')).toHaveCount(4);
  await page.goBack();
  await expect(value).toHaveText('7,399 W per resident');
  await page.getByRole('link', { name: 'Which measurements are missing?' }).click();
  const gaps = page.locator('#evidence-list');
  await expect(gaps).toContainText('0 thousand tonnes');
  await expect(gaps).toContainText('four years are blank');
  await expect(gaps.getByRole('link', { name: 'Annual checks (CSV)' })).toHaveAttribute(
    'href',
    /wheat-uses\.csv$/,
  );
  await choice.selectOption('Legacy wheat');
  await expect(gaps).toContainText('53 incomplete calculations');
  await choice.selectOption('England and Wales');
  await expect(gaps).toContainText('28.2 million hundredweight');
  await choice.selectOption('Rome');
  await expect(gaps).toContainText('392 quinariae');
  await expect(gaps).toContainText('missing intake');
  await choice.selectOption('Western Han');
  await expect(gaps.locator('section')).toHaveCount(2);
  await expect(gaps).toContainText('199,630 hu per month');
  await expect(gaps).toContainText('Proposed grain requirement');
  await choice.selectOption('Eastern Han');
  await page.reload();
  await expect(gaps).toContainText('900,000 hu');
  await expect(gaps).toContainText('no separate receipt');
  await expect(page.locator('#limit')).toContainText('explicit zero');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await tab('Historical records');
  await expect(evidence).toBeVisible();
  await page.goBack();
  await expect(choice).toHaveValue('Eastern Han');
});

test('compare societal rates, align years and inspect historical scenarios @mobile', async ({
  page,
}) => {
  await page.goto('./?t=2023-06-01T12:00Z&layers=energy&energyArea=DNK&cam=56,10,2.2&yw=1990,2024');
  await globeRendered(page);
  const open = page.getByRole('link', { name: 'Compare two societies' });
  await expect(open).toHaveAttribute('href', /a=DNK&year=2023/);
  const original = page.url();
  const requested: string[] = [];
  await page.route(/histeclipse-earth\/releases\/energy-/, async (route) => {
    const file = new URL(route.request().url()).pathname.split('/').at(-1) ?? '';
    requested.push(file);
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/energy/' + file),
    });
  });
  const path = await open.getAttribute('href');
  if (path === null) throw new Error('Missing comparison link');
  await page.goto(path);
  await expect(page.locator('article').first()).toContainText('Denmark · 2023');
  await page.getByRole('combobox', { name: 'Measure' }).selectOption('person');
  await page.getByRole('button', { name: 'Next year' }).click();
  await expect(page.locator('article').first()).toContainText('2,731 W/person');
  expect(requested).toEqual([]);
  const denmark = page.locator('article').first();
  await denmark.getByText('Energy imports and fuel mix').click();
  await expect(denmark).toContainText('69.4% imported');
  await expect(denmark).toContainText('Shares of final energy');
  expect(requested).toEqual(['manifest.json', '208.json']);
  const axis = page.getByLabel('Align by');
  await axis.selectOption('peak');
  await expect(page.getByLabel('Comparison year')).toHaveAttribute(
    'aria-valuetext',
    /Years from observed peak.*Denmark · \d{4}/,
  );
  await expect(page.locator('article').first()).toContainText('Highest observed');
  await page.goBack();
  await expect(page).toHaveURL(original);
  await expect(open).toBeVisible();
  await page.goto('./compare/?a=CZE&b=SSD&axis=formation&year=1');
  await expect(page.getByLabel('Comparison year')).toHaveAttribute(
    'aria-valuetext',
    /Czechia · 1994.*South Sudan · 2012/,
  );
  await expect(page.locator('article').first()).toContainText('Czechia · 1994');
  await expect(page.locator('article').last()).toContainText('South Sudan · 2012');
  await page.getByRole('link', { name: 'US wheat and energy' }).click();
  await expect(page.locator('summary').last()).toContainText('US wheat · 2024');
  await page.getByRole('link', { name: 'World supply' }).click();
  await expect(page.locator('strong')).toHaveText('19.04 TW');
  await expect(page.locator('meter')).toHaveCount(9);
  await page.getByRole('link', { name: '1800–1914' }).click();
  await expect(page.locator('article').first()).toContainText('5,024 W/person');
  const yearControl = page.getByLabel('Comparison year');
  await yearControl.press('Home');
  await expect(page.locator('article').first()).toContainText('1,646 W/person');
  await expect(page.locator('article').last()).toContainText('1,500 W/person');
  await page.getByLabel('Energy inputs').selectOption('coal');
  await page.reload();
  await expect(page.locator('article').first()).toContainText('1,275 W/person');
  await expect(page.locator('article').last()).toContainText('3.17 W/person');
  await page.getByRole('link', { name: 'Historical cases' }).click();
  await expect(page.locator('article').first()).toContainText('1,662–1,908 W/person');
  await page.getByLabel('First observation').selectOption('1900');
  await page.getByLabel('Second society').selectOption('rome');
  await page.reload();
  await expect(page.getByLabel('First observation')).toHaveValue('1900');
  await expect(page.locator('article').last()).toContainText('330 W/person');
  await page.getByLabel('First society').selectOption('eastern-han');
  await page.getByLabel('First observation').selectOption('138 CE · Rinan plan');
  await expect(page.locator('article').first()).toContainText('600,000 hu');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});

test('compare rates in 3D, change the globe year and return to the same place @mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  await page.goto('./?layers=energy&energyArea=DNK&cam=56,10,2.2&t=2023-06-01T12:00Z');
  await globeRendered(page);
  const countries = page.getByTestId('energy-panel');
  await countries.getByText('Compare on the 3D globe').click();
  const panel = page.getByTestId('society-globe');
  const explore = panel.getByLabel('Explore metabolism');
  await expect(panel.getByLabel('Metabolism year')).toHaveCount(0);
  await panel.getByText('Measure, display and areas').click();
  await expect(panel.getByLabel('First area')).toHaveValue('DNK');
  const display = panel.getByLabel('3D display');
  await display.selectOption('clear');
  await expect(page.locator('.metabolism-pin')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Fit globe' }).click();
  await display.selectOption('pair');
  await expect(page).toHaveURL(/energyDisplay=pair/);
  await expect(panel).toContainText('2 areas mapped');
  await panel.getByText('Follow this pair through time').click();
  await panel.locator('[data-year="1990"]').click();
  await expect(panel).toContainText('Final energy · 1990');
  await panel.locator('[data-year="2024"]').click();
  await expect(panel).toContainText('Final energy · 2024');
  const firstArea = panel.getByLabel('First area');
  await firstArea.selectOption('AUS');
  await expect(panel).toContainText('Australia · ≈3,800 W/person');
  await expect(panel).toContainText('Dashed spikes · 1 estimate');
  await panel.locator('.metabolism-reading summary').filter({ hasText: 'Estimate' }).click();
  await expect(panel.getByText(/Population interpolated/)).toBeVisible();
  await display.selectOption('coverage');
  await expect(page).toHaveURL(/energyDisplay=coverage/);
  await expect(panel).toContainText('186 matched');
  await firstArea.selectOption('LIE');
  await expect(panel).toContainText('Local proxy ≈3,130 W/resident');
  await firstArea.selectOption('MHL');
  await expect(panel).toContainText('Marshall Islands · ≈2,370 W/person');
  await panel.getByRole('button', { name: 'View fuels · 2010' }).click();
  await expect(panel).toContainText('786.22 t of kerosene');
  await firstArea.selectOption('MAF');
  await panel.getByRole('button', { name: /View Guadeloupe/ }).click();
  await expect(firstArea).toHaveValue('GLP');
  await expect(panel).toContainText('≈1,310 W/person');
  await firstArea.selectOption('SSD');
  await panel.getByRole('button', { name: /View Former Sudan/ }).click();
  await expect(firstArea).toHaveValue('XSD');
  await expect(panel).toContainText('One combined rate');
  await page.getByRole('slider', { name: 'Year in the industrial era' }).fill('2024');
  await expect(panel).toContainText('This combined account ended');
  await firstArea.selectOption('TWN');
  await expect(panel).toContainText('Taiwan · ≈2,730 W/person');
  await expect(page).toHaveURL(/energyArea=TWN/);
  await expect(panel.getByText('Taiwan national series ↗')).toHaveAttribute('href', /11158/);
  await firstArea.selectOption('COK');
  await expect(panel).toContainText('Cook Islands · ≈2,060 W/person');
  await expect(panel).toContainText('medium projection');
  await firstArea.selectOption('HKG');
  await expect(panel).toContainText('Hong Kong SAR · 1,252 W/person');
  await firstArea.selectOption('DNK');
  await display.selectOption('columns');
  await expect(panel.locator('.spike-scale')).toHaveCount(0);
  await display.selectOption('spikes');
  await panel.getByLabel('Second area').selectOption('SWE');
  await expect(page).toHaveURL(/energyPeer=SWE/);
  await expect(panel.getByText('Charts and methods ↗')).toHaveAttribute('href', /a=DNK&b=SWE/);
  await explore.selectOption('1850');
  await expect(page.locator('.metabolism-pin').filter({ hasText: '3,010 W/person' })).toBeVisible();
  await expect(panel).toContainText('Sweden · 1,123 W/person');
  const slider = page.getByRole('slider', { name: 'Year in the industrial era' });
  await slider.press('ArrowRight');
  await expect(page).toHaveURL(/1851-06/);
  await expect(panel).toContainText('No comparable decade');
  await slider.press('Home');
  await expect(panel).toContainText('1,646 W/person');
  await panel.getByLabel('Energy inputs').selectOption('coal');
  await expect(page).toHaveURL(/energyBasis=coal/);
  const dates = page.getByTestId('energy-stops');
  const marker = dates.locator('.energy-date').filter({ hasText: '1914' });
  const tick = (year: string) =>
    dates
      .locator('.energy-date')
      .filter({ hasText: year })
      .evaluate((el) => getComputedStyle(el, '::before').backgroundColor);
  expect(await tick('1800')).toBe('rgb(140, 227, 226)');
  expect(await tick('1914')).toBe('rgb(255, 188, 99)');
  await marker.press('Enter');
  await dates
    .locator('.energy-date-list:popover-open button')
    .filter({ hasText: 'Last shared year' })
    .click();
  await expect(marker).toBeFocused();
  await expect(slider).toHaveValue('1914');
  const sweden = panel.locator('.metabolism-reading button').filter({ hasText: 'Sweden' });
  const colour = await sweden.evaluate((el) => getComputedStyle(el).color);
  await slider.press('ArrowRight');
  await expect(sweden).toHaveCSS('color', colour);
  await panel.getByRole('button', { name: 'Return to 1914' }).click();
  await expect(slider).toHaveValue('1914');
  await explore.selectOption('100');
  await expect(page.locator('.metabolism-pin').filter({ hasText: 'Rome' })).toBeVisible();
  await expect(panel).toContainText('crosses imperial borders');
  expect(await tick('100 CE')).toBe('rgb(211, 181, 255)');
  await page.getByRole('slider', { name: 'Year in the Holocene' }).press('ArrowLeft');
  await panel.getByRole('button', { name: 'Return to 100 CE' }).click();
  await expect(page.getByTestId('history-changes')).not.toContainText('1915');
  await explore.selectOption('2025');
  await expect(panel).toContainText('19.04 TW');
  await expect(page.locator('.metabolism-pin')).toHaveCount(0);
  await panel.getByText('Back to energy').click();
  await expect(countries).toBeVisible();
  await expect(page).toHaveURL(/2023-06/);
  await expect(page).toHaveURL(/cam=56.0000,10.0000,2.20/);
  expect(problems).toEqual([]);
});

test('follow port records, registers and national accounts on Earth @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  await page.goto(
    './?layers=empires,energy&energyView=societies&t=1700-06-01T12:00Z&cam=53.3,-1,1.52',
  );
  await globeRendered(page);
  const panel = page.getByTestId('society-globe');
  const explore = panel.getByLabel('Explore metabolism');
  const pins = page.locator('.metabolism-pin');
  await expect(pins.filter({ hasText: 'Newcastle' })).toBeVisible();
  await expect(panel).toContainText('428,100 tons');
  await explore.selectOption('125');
  await expect(pins.filter({ hasText: '14.26 mu/person' })).toBeVisible();
  await explore.selectOption('850');
  await expect(pins.filter({ hasText: 'Palace Reservoir' })).toBeVisible();
  await explore.selectOption('1915');
  await expect(panel).toContainText('Annual inputs');
  await explore.selectOption('1949');
  await expect(pins.filter({ hasText: '6,916 W/person' })).toBeVisible();
  await expect(page).toHaveURL(/energyView=accounts/);
  await explore.selectOption('1970');
  await expect(panel).toContainText('Includes international aviation');
  await page.getByRole('slider', { name: 'Year in the industrial era' }).press('End');
  await expect(panel).toContainText('National accounts · 2025');
  await expect(panel).toContainText('Excludes international aviation');
  await expect(pins.filter({ hasText: 'Sweden' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('discover energy through Explore and Search and go back to the pin @mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  await page.goto('./?layers=empires&cam=56,10,2.2&loc=56,10&t=2023-06-01T12:00Z&yw=2000,2024');
  await globeRendered(page);
  const before = new URL(page.url()).searchParams;
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const explore = page.getByRole('dialog', { name: 'Explore' });
  await explore.getByRole('tab', { name: /People/ }).click();
  await explore.getByRole('button', { name: /How did coal change/ }).click();
  const panel = page.getByTestId('society-globe');
  await expect(panel).toContainText('England and Wales');
  await expect(page).toHaveURL(/yw=1800,1969/);
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/yw=2000,2024/);
  if (await explore.isVisible()) await explore.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('compare countries');
  await search.getByRole('button', { name: /Denmark and Sweden’s energy use/ }).click();
  await expect(panel).toContainText('3,778');
  await expect(panel.getByLabel('3D display')).toHaveValue('pair');
  await page.goBack();
  await expect(search).toBeVisible();
  await expect(panel).toBeHidden();
  const after = new URL(page.url()).searchParams;
  for (const key of ['cam', 'loc', 't', 'yw']) expect(after.get(key)).toBe(before.get(key));
  expect(problems).toEqual([]);
});

test('use the calendar chart on Earth without losing the pair or the camera @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('histeclipse-earth/releases/energy-')) requests.push(r.url());
  });
  await page.goto(
    './?layers=energy&energyView=societies&energyBy=power&energyArea=DNK&energyPeer=SWE&energyDisplay=pair&cam=56,12,2.2&t=2023-06-01T12:00Z&yw=1990,2024',
  );
  await globeRendered(page);
  const panel = page.getByTestId('society-globe');
  const before = page.url();
  const summary = panel.getByText('Compare over time', { exact: true });
  await summary.click();
  const chart = panel.getByRole('slider', { name: 'Calendar year on Earth' });
  await expect(chart).toHaveAttribute('aria-valuetext', /2023.*GW.*Denmark.*Sweden/);
  await expect(chart.locator('.cursor')).toHaveCount(1);
  await chart.press('ArrowLeft');
  await expect(page).toHaveURL(/2022-06/);
  await expect(chart).toBeFocused();
  await expect(panel.getByText('Charts and methods ↗')).toHaveAttribute(
    'href',
    /year=2022&metric=power&a=DNK&b=SWE/,
  );
  await chart.click();
  await expect(chart).toHaveAttribute('aria-valuenow', '2005');
  const bar = page.getByRole('slider', { name: 'Year in the industrial era' });
  await expect(bar).toHaveValue('2005');
  await bar.fill('2023');
  await expect(chart).toHaveAttribute('aria-valuenow', '2023');
  await panel.getByRole('button', { name: 'Close chart' }).click();
  await expect(summary).toBeFocused();
  await expect(page).toHaveURL(before);
  expect(requests).toEqual([]);
});

test('follow Sweden between energy chapters and restore the 1850 view @mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let offline = true;
  const asked: string[] = [];
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const name = path.endsWith('.webp') ? '2024.webp' : path.slice(path.lastIndexOf('/') + 1);
    asked.push(path);
    if (offline && name.endsWith('.webp')) {
      await route.fulfill({
        status: 503,
        headers: { 'access-control-allow-origin': '*' },
        body: '',
      });
      return;
    }
    await route.fulfill({
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/night-lights/' + name),
    });
  });
  await page.goto(
    './?layers=empires,energy&energyView=societies&energyBasis=coal&energyBy=power&cam=52,-2,2.2&t=1850-06-01T12:00Z&yw=1840,1890',
  );
  await globeRendered(page);
  const panel = page.getByTestId('society-globe');
  await expect(panel).toContainText('Coal only');
  const initial = page.url();
  const menu = page.locator('.energy-chapters:visible');
  async function follow(question: RegExp, preview: RegExp) {
    await menu.locator('summary').click();
    const link = menu.getByRole('link', { name: question });
    await expect(link).toContainText(preview);
    const href = await link.getAttribute('href');
    await link.click();
    const title = menu.locator('..').locator(':scope > strong');
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport({ ratio: 0.9 });
    return href;
  }
  await follow(/What continues/, /1915.*W\/person/);
  await expect(panel).toContainText('Ends in 1914');
  await follow(/national balance/, /1970.*US primary/);
  await expect(panel).toContainText('National accounts · 1970');
  await follow(/Denmark compare/, /2023.*Final use/);
  await expect(panel).toContainText('Denmark · 2,830 W/person');
  await expect(panel).toContainText('2 areas mapped');
  expect(asked).toEqual([]);
  await follow(/fuels extracted/, /2023.*PJ/);
  await expect(page).toHaveURL(/fuel=dug/);
  const copied = await follow(/light at night/, /2023.*brightness/);
  await expect.poll(() => asked.some((path) => path.endsWith('.webp'))).toBe(true);
  await expect(page.getByTestId('globe')).not.toHaveAttribute('data-night-lights', 'on');
  await follow(/electricity did the world/, /2023.*TWh/);
  await expect(page.getByTestId('world-energy')).toContainText('World electricity · 2023');
  await menu.getByRole('button', { name: /Back to 1850/ }).click();
  await expect(panel).toContainText('Coal only');
  await expect(page).toHaveURL(initial);
  await follow(/fuel might Rome/, /100 CE.*scenarios/);
  await expect(panel).toContainText('crosses imperial borders');
  await page.goBack();
  await expect(page).toHaveURL(initial);
  if (copied === null) throw new Error('Missing night lights chapter link');
  offline = false;
  await page.goto('./' + copied.replace('2023-06', '2024-06'));
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-night-lights', 'on');
  await menu.getByRole('button', { name: /Return to 1850/ }).click();
  await expect(panel).toContainText('England and Wales · 3,010 W/person');
  expect(errors).toEqual([]);
});
