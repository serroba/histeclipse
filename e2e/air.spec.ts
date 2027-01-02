/**
 * Feature: The air in the ice ages. Carbon dioxide and methane from Antarctic ice, each with
 * its level at the moment shown against 1750's, and a small chart along the slider.
 */

import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import type { Page } from '@playwright/test';

import {
  collectProblems,
  expect,
  globeRendered,
  showDeepDetails,
  showYearControls,
  turnOnCurve,
  turnOnLayer,
  test,
} from './support';

/** The year field reaches beyond a layer's slider, e.g. before the first built-up land map. */
async function showYear(page: Page, year: string): Promise<void> {
  await showYearControls(page);
  const field = page.getByLabel('Year', { exact: true });
  await field.fill(year);
  await field.press('Enter');
  await expect(page).toHaveURL(new RegExp(`[?&]t=${year}-`));
}

test('the Air layer gives carbon dioxide and methane at the moment, against 1750 @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the Last Glacial Maximum, 21,000 years ago', async () => {
    await page.goto('./?ma=0.021&scale=ice');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they turn on Air', async () => {
    await turnOnCurve(page, 'Air');
  });
  await test.step('Then each gas says its level then and how it compares, with its source', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*air/);
    await expect(page.getByTestId('gas-co2')).toHaveText(
      /^Carbon dioxide \(CO₂\): 1[89]\d ppm \(±\d+\), 6\d% of the 1750 level \(278 ppm\)\. Bereiter et al\. 2015/,
    );
    await expect(page.getByTestId('gas-ch4')).toHaveText(/^Methane \(CH₄\): \d+ ppb/);
    await expect(page.locator('.gas-chart')).toHaveCount(2);
  });
  await test.step('When they go back 1.5 million years, before the cores', async () => {
    await page.getByRole('slider', { name: 'Thousands of years ago' }).fill('-1500');
    await expect(page).toHaveURL(/ma=1\.5(&|$)/);
  });
  await test.step('Then it says how far the ice cores reach', async () => {
    await expect(page.getByTestId('gas-co2')).toContainText(
      'the ice cores reach 805,669 years back, not this far.',
    );
  });
  expect(problems).toEqual([]);
});

test('over 540 million years, Air gives CO₂ and O₂ with their ranges, and nitrogen in words', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const note = page.getByTestId('air-note');
  await test.step('Given 300 million years ago, in the late Paleozoic ice age', async () => {
    await page.goto('./?ma=300');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they turn on Air', async () => {
    await turnOnCurve(page, 'Air');
  });
  await test.step('Then CO₂ is given with its ranges and the estimates near then', async () => {
    await expect(page.getByTestId('deep-co2')).toContainText(
      /^Carbon dioxide \(CO₂\): about \d+ ppm/,
    );
    await expect(page.getByTestId('deep-co2')).toContainText('Estimates within 5 million years:');
    await expect(note.getByRole('link', { name: 'Foster, Royer & Lunt 2017' })).toBeVisible();
    await expect(page.getByTestId('deep-co2-chart')).toBeVisible();
  });
  await test.step('And O₂ with its range, and nitrogen in words with its sources', async () => {
    await expect(page.getByTestId('deep-o2')).toContainText(
      /^Oxygen \(O₂\): about \d+% of the air/,
    );
    await expect(note.getByRole('link', { name: 'Mills et al. 2023' })).toBeVisible();
    await expect(page.getByTestId('deep-n2')).toContainText('no record is firm enough to chart');
    await expect(note.getByRole('link', { name: 'Berner 2006' })).toBeVisible();
  });
  await test.step('When they pick the Paleo-CO₂ Data Archive, by method', async () => {
    await page.getByLabel('CO₂ estimates from').selectOption('archive');
    await expect(page.getByTestId('co2-archive')).toContainText(
      /^The Paleo-CO₂ Data Archive: [\d,]+ estimates within 5 million years of then/,
    );
    await expect(page.getByTestId('co2-archive')).toContainText('By method:');
    await page.getByLabel('CO₂ method').selectOption({ label: 'Paleosols' });
    await expect(page.getByTestId('co2-archive')).toContainText('estimates by Paleosols');
    await expect(
      page.getByTestId('co2-archive').getByRole('link', { name: 'Paleo-CO₂ Data Archive' }),
    ).toBeVisible();
  });
  await test.step('When they go back past the CO₂ fit, it says how far it reaches', async () => {
    await page.goto('./?ma=500&layers=air');
    await globeRendered(page);
    await showDeepDetails(page);
    await expect(page.getByTestId('deep-co2')).toContainText('reaches 419 million years back');
    await expect(page.getByTestId('deep-o2')).toContainText('Oxygen (O₂): about');
  });
  expect(problems).toEqual([]);
});

test('over the years, Sea level draws its records under the slider, then the paths (#528) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const strip = page.getByTestId('sea-level-strip').filter({ visible: true });
  const label = strip.getByTestId('sea-level-label');
  await test.step('Given 1900 with Sea level on, Then the strip says the tide gauges’ level', async () => {
    await page.goto('./?t=1900-06-01T00:00&layers=sealevel');
    await globeRendered(page);
    await expect(label).toHaveText(
      'Sea level in 1900 CE: −16 cm against 1995–2014 (tide gauges, IPCC AR6, ±3)',
    );
    await expect(strip.locator('.sea-level-line')).toHaveCount(4);
  });
  await test.step('Given 2100, Then the level is the path’s, said to be projected', async () => {
    await showYear(page, '2100');
    await expect(strip.locator('.sea-level-path')).toHaveCount(5);
    await expect(label).toHaveText(/^Sea level in 2100 CE, .+ \(likely \d+–\d+\) · projected$/);
  });
  await test.step('Given 1900 without Sea level, Then no strip', async () => {
    await showYear(page, '1900');
    await turnOnCurve(page, 'Sea level', false);
    await expect(page.getByTestId('sea-level-strip')).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('over the years, Ice and snow charts its records beside the globe (#529) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('frozen-panel');
  await test.step('Given 2023 with Ice and snow on, Then four charts, with each line’s value', async () => {
    await page.goto('./?t=2023-06-01T00:00&layers=frozen');
    await globeRendered(page);
    await expect(panel.locator('.frozen-figure:visible')).toHaveCount(4);
    await expect(panel.locator('[data-chart="land"] .frozen-key .is-greenland')).toHaveText(
      /Greenland −5,342$/,
    );
    await expect(panel.locator('.frozen-said')).toHaveText(/^In 2023: Greenland lost 175 ± 74 Gt/);
  });
  await test.step('The original records show both bands without changing the 1999 comparison', async () => {
    const control = panel.getByText('How sure are the ice losses?');
    await control.click();
    const original = panel.locator('[data-chart="sheets"]');
    await expect(original.locator('.frozen-band')).toHaveCount(2);
    await expect(original).toContainText('−6,196 ± 467 (2023)');
    await expect(panel.locator('[data-chart="land"]')).toContainText('−5,342');
    await control.click();
    await expect(original).toBeHidden();
  });
  await test.step('When a region of glaciers is tapped, Then the view goes there, and its story gives what it lost', async () => {
    await page.goto('./?t=2023-06-21T18:00&layers=frozen&cam=62,-140,3.2');
    await globeRendered(page);
    await expect(page.locator('[data-frozen-ground="2019–2023"]')).toBeAttached();
    await expect(page.locator('.borehole-mark:visible').first()).toBeVisible();
    await page.locator('[data-pick="frozen:glacier-alaska"]').click();
    const told = page.getByTestId('thing');
    await expect(told.getByRole('heading')).toHaveText('Glaciers: Alaska');
    await expect(told).toContainText('lost 1,474 Gt');
    await expect(page).toHaveURL(/cam=[\d.]+,-[\d.]+,1\.5/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  await test.step('And its panel waits under the story, and is back clear of its name once it is put away', async () => {
    const told = page.getByTestId('thing');
    await expect(panel).toBeHidden();
    await told.getByRole('button', { name: 'Put away' }).click();
    await expect(panel).toBeVisible();
    const [name, column] = await Promise.all([
      told.boundingBox(),
      page.locator('.globe-panels').boundingBox(),
    ]);
    if (name === null || column === null) throw new Error('nothing to measure');
    // One above the other, either way up: a phone has the panel as a sheet at its foot.
    expect(
      Math.max(column.y - (name.y + name.height), name.y - (column.y + column.height)),
    ).toBeGreaterThanOrEqual(0);
  });
  await test.step('Given 2023 without it, Then no panel', async () => {
    await turnOnLayer(page, 'Ice and snow', false);
    await expect(panel).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('over the years, Ancient mining draws the lead in Greenland’s ice under the slider (#2079) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const strip = page.getByTestId('lead-strip').filter({ visible: true });
  const label = strip.getByTestId('lead-label');
  await test.step('Given 100 CE with Ancient mining on, Then the strip says Rome’s lead, and whose ice says it', async () => {
    await page.goto('./?t=0110-06-01T00:00&layers=ancientMining&yw=-1099,2026');
    await globeRendered(page);
    await expect(label).toHaveText(
      'Lead in Greenland’s ice, 101–125 CE: 2.5 times natural (Renland core) · Rome at its height',
    );
    await expect(strip.locator('[data-series="renland"]')).toHaveCount(1);
    await expect(strip.locator('.lead-name').first()).toHaveText('Rome');
  });
  await test.step('Given 1960, Then the other core says it', async () => {
    await showYear(page, '1960');
    await expect(label).toHaveText(
      'Lead in Greenland’s ice, 1951–1975 CE: 32 times natural (Hans Tausen core) · fossil fuels and industry',
    );
  });
  await test.step('Given 1960 without Ancient mining, Then no strip', async () => {
    await turnOnLayer(page, 'Ancient mining', false);
    await expect(page.getByTestId('lead-strip')).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('in Roman years, Ancient mining lights Rome’s mines, and a named one says whose dates it has (#2079) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const mine = page.getByRole('button', { name: 'Riotinto, a Roman mine: details' });
  await test.step('Given 150 CE over Spain with Ancient mining on, Then the known mines are named', async () => {
    await page.goto('./?t=0150-06-01T00:00&layers=ancientMining&cam=35,-8,1.8');
    await globeRendered(page);
    await expect(mine).toBeVisible();
  });
  await test.step('When Riotinto is tapped, Then the view goes there, and its story gives its metals, its years and Oxford', async () => {
    await mine.click();
    const told = page.getByTestId('thing');
    await expect(told.getByRole('heading')).toHaveText('Riotinto');
    await expect(told).toContainText('silver, copper and iron');
    await expect(told).toContainText('not before 100 BCE');
    await expect(page).toHaveURL(/cam=37\.\d+,-6\.\d+,1\.05/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await told.getByText('More about it').click();
    await expect(
      told.getByRole('link', { name: /Oxford’s database of Roman mines/ }),
    ).toBeVisible();
  });
  await test.step('Given 1500, the story put away, Then no Roman mine shows', async () => {
    await page.getByTestId('thing').getByRole('button', { name: 'Put away' }).click();
    await expect(mine).toBeVisible();
    await showYear(page, '1500');
    await expect(mine).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('over the years, Dams lights each from the year it was built, names the largest, and draws the room behind them all (#2081) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own file, as published: the tests ask nothing of the live site.
  await page.route(/histeclipse-earth\/releases\/dams-/, async (route) => {
    const manifest = route.request().url().endsWith('/manifest.json');
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: manifest
        ? readFileSync('e2e/fixtures/dams/manifest.json')
        : gunzipSync(readFileSync('e2e/fixtures/dams/dams.json.gz')),
    });
  });
  const label = page.getByTestId('dams-label');
  const kariba = page.getByRole('button', { name: 'Kariba, a dam: details' });
  await test.step('Given 1950 over southern Africa with Dams on, Then Kariba is not there yet', async () => {
    await page.goto('./?t=1950-06-01T10:00Z&layers=dams&cam=-10,30,3');
    await globeRendered(page);
    await expect(label).toHaveText('Room for water behind dams, 1950: 536 km³, 8% of 2023’s');
    await expect(page.locator('.dam-pin').first()).toBeAttached();
    await expect(kariba).toHaveCount(0);
  });
  await test.step('Given 1970, Then it is, and there is six times the room', async () => {
    await showYear(page, '1970');
    await expect(label).toHaveText('Room for water behind dams, 1970: 3,311 km³, 47% of 2023’s');
    await expect(kariba).toBeVisible();
  });
  await test.step('When Kariba is tapped, Then the view goes there, and its story gives its river, its year and its room', async () => {
    await kariba.click();
    const told = page.getByTestId('thing');
    await expect(told.getByRole('heading')).toHaveText('Kariba');
    await expect(told).toContainText('A dam in Zimbabwe and Zambia');
    await expect(told).toContainText('Zambezi');
    await expect(told).toContainText('1959 CE');
    await expect(told).toContainText('185 km³');
    await expect(page).toHaveURL(/cam=-16\.\d+,28\.\d+,1\.08/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

test('over the years, Night lights turns the globe to night and says how much of it is lit (#2081) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const name = path.endsWith('.webp') ? '2024.webp' : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/night-lights/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  await test.step('Given 1950 with Night lights on, Then it says its maps start in 1992', async () => {
    await page.goto('./?t=1950-06-01T10:00Z&layers=nightLights&cam=35,20,3');
    await globeRendered(page);
    await expect(chip).toContainText('none before 1992 CE');
    await expect(world).not.toHaveAttribute('data-night-lights', 'on');
  });
  await test.step('Given 2024, Then its lights are painted, and the lit land is said', async () => {
    await showYear(page, '2024');
    await expect(world).toHaveAttribute('data-night-lights', 'on');
    await expect(chip).toContainText('3.6 million km² brightly lit');
  });
  await test.step('When a later year is shown, Then the lights stay as they were in 2024', async () => {
    await showYear(page, '2026');
    await expect(world).toHaveAttribute('data-night-lights', 'on');
    await expect(chip).toContainText('lights as in 2024');
  });
  expect(problems).toEqual([]);
});

test('over the years, Fertiliser maps what goes on the fields, one nutrient at a time (#2081) @acceptance @mobile', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  const list = JSON.parse(readFileSync('e2e/fixtures/fertiliser/fertiliser.json', 'utf8')) as {
    nutrients: { phosphorus: { years: [number, number, string][] } };
  };
  const phosphorus = list.nutrients.phosphorus.years.at(-1)?.[2] ?? '';
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const picture = `${path.includes(phosphorus) ? 'phosphorus' : 'nitrogen'}-2013.webp`;
    const name = path.endsWith('.webp') ? picture : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/fertiliser/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('fertiliser-key');
  await test.step('Given 2013 with Fertiliser on, Then nitrogen is mapped, keyed and added up', async () => {
    await page.goto('./?t=2013-06-01T10:00Z&layers=fertiliser&cam=30,105,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-fertiliser', 'on');
    await expect(chip).toContainText('106.9 million t of nitrogen');
    await expect(key.getByRole('button', { name: 'Nitrogen' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('fertiliser-strip')).toBeVisible();
    await expect(page.getByTestId('fertiliser-label')).toContainText('2013: 106.9 million tonnes');
  });
  await test.step('When phosphorus is picked, Then its map and total take nitrogen’s place, and the link says so', async () => {
    const phosphorusButton = key.getByRole('button', { name: 'Phosphorus' });
    if (isMobile) await phosphorusButton.tap();
    else await phosphorusButton.click();
    await expect(page).toHaveURL(/nutrient=phosphorus/);
    await expect(world).toHaveAttribute('data-fertiliser', 'on');
    await expect(chip).toContainText('19.3 million t of phosphorus');
    await expect(page.getByTestId('fertiliser-label')).toContainText('19.3 million tonnes');
  });
  await test.step('Opening the phosphorus link in a later year restores the nutrient and holds the map', async () => {
    const later = new URL(page.url());
    later.searchParams.set('t', '2024-06-01T10:00Z');
    await page.goto(later.href);
    await globeRendered(page);
    await expect(key.getByRole('button', { name: 'Phosphorus' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(world).toHaveAttribute('data-fertiliser', 'on');
    await expect(chip).toContainText('phosphorus, map as in 2013');
    await expect(page.getByTestId('fertiliser-label')).toContainText('19.2 million tonnes');
  });
  await test.step('When nitrogen is picked again, Then its map stays and the total goes on', async () => {
    await key.getByRole('button', { name: 'Nitrogen' }).click();
    await expect(world).toHaveAttribute('data-fertiliser', 'on');
    await expect(chip).toContainText('nitrogen, map as in 2013');
    await expect(page.getByTestId('fertiliser-label')).toContainText('115.2 million tonnes');
  });
  expect(problems).toEqual([]);
});

test('over the years, Built-up land maps the ground under buildings and roads (#2349) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    const name = path.endsWith('.webp') ? '2020.webp' : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/built-up/' + name),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('built-up-key');
  const total = page.getByTestId('built-up-label');
  await test.step('Given 2020 with Built-up land on, Then it is mapped, keyed and added up', async () => {
    await page.goto('./?t=2020-06-01T10:00Z&layers=builtUp&cam=30,105,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-built-up', 'on');
    await expect(chip).toContainText('million km²');
    await expect(key).toContainText('by 2020');
    await expect(page.getByTestId('built-up-strip')).toBeVisible();
    await expect(total).toContainText('by 2020: 1.');
  });
  await test.step('When a later year is shown, Then the last map stays, and says so', async () => {
    await showYear(page, '2026');
    await expect(world).toHaveAttribute('data-built-up', 'on');
    await expect(chip).toContainText('map as in 2020');
  });
  await test.step('When a year before the maps is shown, Then the ground is as it was', async () => {
    await showYear(page, '1960');
    await expect(world).not.toHaveAttribute('data-built-up', 'on');
    await expect(key).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('over the years, Fishing colours each part of the sea by what is landed from it (#2081) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('fishing-key');
  await test.step('Given 1950 with Fishing on, Then the year’s catch is drawn and said, on the globe and the strip', async () => {
    await page.goto('./?t=1950-06-01T10:00Z&layers=fishing&cam=45,-40,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-fishing', '1950');
    await expect(chip).toContainText('16.8 million tonnes');
    await expect(key).toContainText('kg of fish a year');
    await expect(page.getByTestId('fishing-label')).toContainText('1950: 18.7 million tonnes');
    await expect(page.getByTestId('fishing-beside')).toHaveText('farmed: 0.6 million');
  });
  await test.step('Given a year past the record, Then its last year stays, and says so', async () => {
    await showYear(page, '2026');
    await expect(world).toHaveAttribute('data-fishing', '2024');
    await expect(key).toContainText('as in 2024');
    await expect(chip).toContainText('in 2024');
    await expect(page.getByTestId('fishing-beside')).toHaveText('farmed: 102.7 million');
  });
  expect(problems).toEqual([]);
});

test('over the years, Groundwater shows where it drops, by aquifer and year by year (#2081) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own file, as published: the tests ask nothing of the live site.
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const folder = 'e2e/fixtures/groundwater/';
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: route.request().url().endsWith('/manifest.json')
        ? readFileSync(folder + 'manifest.json')
        : gunzipSync(readFileSync(folder + 'groundwater.json.gz')),
    });
  });
  const world = page.getByTestId('globe');
  const chip = page.locator('.active-layers').first();
  const key = page.getByTestId('groundwater-key');
  await test.step('Given 1960 with Groundwater on, Then it says that the trends start in 2000', async () => {
    await page.goto('./?t=1960-06-01T10:00Z&layers=groundwater&cam=38,-98,3');
    await globeRendered(page);
    await expect(chip).toContainText('trends start in 2000');
    await expect(key).toContainText('trends start in 2000');
    await expect(world).toHaveAttribute('data-groundwater', 'off');
  });
  await test.step('When Year by year is picked, Then that year’s squares are drawn, and the link says so', async () => {
    await key.getByRole('button', { name: 'Year by year' }).click();
    await expect(page).toHaveURL(/groundwater=years/);
    await expect(world).toHaveAttribute('data-groundwater', '1960');
    await expect(chip).toContainText('against 2000');
  });
  await test.step('Given a recent year, Then each aquifer is drawn by its trend', async () => {
    await page.goto('./?t=2024-06-01T10:00Z&layers=groundwater&cam=38,-98,3');
    await globeRendered(page);
    await expect(world).toHaveAttribute('data-groundwater', 'trend');
    await expect(chip).toContainText('trends since 2000');
    await expect(key.getByRole('button', { name: 'Since 2000' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  expect(problems).toEqual([]);
});

test('over the years, the Carbon budget charts what is emitted and where it goes (#535) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('budget-panel');
  await test.step('Given 2023 with it on, Then the year in words, and each part’s value', async () => {
    await page.goto('./?t=2023-06-01T00:00&layers=carbonBudget');
    await globeRendered(page);
    await expect(panel.locator('.budget-said')).toHaveText(
      /^In 2023: people emitted 42\.6 billion/,
    );
    await expect(panel.locator('.budget-key .is-ocean')).toHaveText(/Ocean11\.1 ± 2\.2$/);
    await expect(panel.locator('.budget-bars')).toHaveCount(6);
  });
  await test.step('Then the globe has the countries’ colours, and a place in one says its number', async () => {
    await expect(page.locator('[data-nations]')).toHaveAttribute('data-nations', /^[12]\d\d$/);
    await page.goto('./?t=2023-06-01T00:00&loc=39.9,116.4&layers=carbonBudget');
    await expect(panel.locator('.budget-tapped')).toHaveText(
      /^China emitted 1\d,\d+ million tonnes of CO₂ in 2023/,
    );
  });
  await test.step('When the warming is picked, Then the numbers change, and the link says so', async () => {
    await panel.getByRole('button', { name: 'Warming caused' }).click();
    await expect(panel.locator('.budget-tapped')).toContainText('had warmed the world by');
    await expect(page).toHaveURL(/carbon=warming/);
  });
  expect(problems).toEqual([]);
});

// Its own test: four loads of the page in one ran to the 30 s limit on CI (#2196).
test('in years to come, the Carbon budget draws each path’s glass, and off, it has no panel (#2062) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('budget-panel');
  await test.step('Given 2060, Then four glasses, and the one tapped says when it reaches net zero', async () => {
    await page.goto('./?t=2060-06-01T00:00&layers=carbonBudget');
    await globeRendered(page);
    await expect(panel.locator('.budget-said')).toHaveText(/^By 2060: 2,990 to 4,110 billion/);
    await expect(panel.locator('button.glass-one')).toHaveCount(4);
    await panel.getByRole('button', { name: 'and back' }).click();
    await expect(panel.locator('.glass-about')).toContainText('Net zero in about 2058');
    await expect(panel.locator('.glass-about')).toBeInViewport();
  });
  await test.step('Given 2023 without it, Then no panel', async () => {
    await showYear(page, '2023');
    await turnOnLayer(page, 'Carbon budget', false);
    await expect(panel).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('over the years, Air draws carbon dioxide under the slider: the ice, then Mauna Loa (#1445) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const strip = page.getByTestId('co2-strip').filter({ visible: true });
  const label = strip.getByTestId('co2-label');
  await test.step('Given the industrial era with Air on, Then the strip says the latest measured mean against 1750', async () => {
    await page.goto('./?layers=air');
    await globeRendered(page);
    await expect(strip).toBeVisible();
    await expect(label).toHaveText(
      /^CO₂: 4\d\d ppm, Mauna Loa’s 20\d\d mean, ±0\.\d · 1\d\d% of 1750 \(278 ppm\)$/,
    );
    await expect(strip.locator('.co2-join')).toBeVisible();
  });
  await test.step('Given 1500, Then the level is the Antarctic ice’s', async () => {
    await showYear(page, '1500');
    await expect(label).toHaveText(
      /^CO₂: 2[78]\d ppm, in the Antarctic ice, ±\d+ · (9\d|10\d)% of 1750/,
    );
  });
  await test.step('Given 1500 without Air, Then no strip', async () => {
    await turnOnCurve(page, 'Air', false);
    await expect(page.getByTestId('co2-strip')).toBeHidden();
  });
  expect(problems).toEqual([]);
});
