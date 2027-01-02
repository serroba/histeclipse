/**
 * Feature: Time. One switch at the top says how far back time reaches: the Holocene's years
 * (the calendar, states and eclipses), the ice ages, 540 million years, or all of Earth's
 * history. Going deeper is zooming out, to the same moment; famous eclipses belong to the years.
 */

import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import type { Locator } from '@playwright/test';

import { serveGround } from './groundRelease';
import {
  showPeriodBands,
  showDeepDetails,
  collectProblems,
  globeRendered,
  expect,
  pickSpan,
  showYearControls,
  test,
  spanPreset,
} from './support';

/**
 * The band the moment is in has its full name on screen (#1742): in the band, where it fits;
 * else in the chapter over the thumb, as a phone has no hover for the band's tooltip. Says
 * whether the band showed a short form.
 */
async function bandNamedInFull(axis: Locator): Promise<boolean> {
  const band = axis.locator('.period-band[aria-current="true"]');
  const chapter = axis.getByTestId('scale-chapter');
  const name = ((await band.getAttribute('aria-label')) ?? '').split(',')[0] ?? '';
  expect(name).not.toBe('');
  if ((await band.textContent()) === name) {
    await expect(band).toBeInViewport();
    return false;
  }
  await expect(chapter).toBeInViewport();
  await expect(chapter).toHaveText(new RegExp(`^${name} · `));
  return true;
}

test('the top row picks how far back time reaches; famous eclipses sit with the years', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given a reader in 2024', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=eclipses');
    await globeRendered(page);
  });
  await test.step('Then the time bar’s scale row offers five presets, with Holocene on for a link’s date (#1116, #1440)', async () => {
    const shown = page.locator('.time-scale').filter({ visible: true });
    await expect(shown.locator('.time-option')).toHaveText([
      'Industrial era',
      'Holocene',
      'Ice ages',
      '540 Myr',
      '4.6 Gyr',
    ]);
    await expect(spanPreset(page, 'Holocene')).toHaveAttribute('aria-pressed', 'true');
  });
  await test.step('And Famous eclipses is in the year bar, not the top row', async () => {
    const bar = page.getByRole('navigation', { name: 'Year and eclipses' });
    await expect(bar.getByRole('button', { name: 'Famous eclipses' })).toBeVisible();
    await expect(page.locator('.hud').getByRole('button', { name: 'Famous eclipses' })).toHaveCount(
      0,
    );
  });
  await test.step('When they pick Holocene again, nothing changes', async () => {
    const before = page.url();
    await pickSpan(page, 'Holocene');
    expect(page.url()).toBe(before);
  });
  expect(problems).toEqual([]);
});

test('a deeper span opens at its oldest moment, and coming back returns to the date and eclipse left @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given a reader at the 2024 eclipse', async () => {
    await page.goto('./?t=2024-04-08T18:17&sel=solar:2024-04-08');
    await globeRendered(page);
  });
  await test.step('When they pick 540 Myr', async () => {
    await pickSpan(page, '540 Myr');
  });
  await test.step('Then deep time opens 540 million years ago, ready to play forward, with no famous eclipses', async () => {
    await expect(page).toHaveURL(/&ma=540(&|$)/);
    await expect(page.locator('.hud-date')).toHaveText('540 million years ago');
    await expect(spanPreset(page, '540 Myr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Famous eclipses' })).toBeHidden();
  });
  await test.step('When they pick Holocene', async () => {
    await pickSpan(page, 'Holocene');
  });
  await test.step('Then the date and eclipse they left come back', async () => {
    await expect(page).not.toHaveURL(/ma=/);
    await expect(page.locator('.hud-date')).toHaveText('8 April 2024 CE');
    await expect(page).toHaveURL(/sel=solar:2024-04-08/);
    await expect(page.getByLabel('Year', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Famous eclipses' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('each deeper span opens at its own oldest moment', async ({ page }) => {
  for (const [span, ma, said] of [
    ['Ice ages', '2.6', '2,600,000 years ago'],
    ['540 Myr', '540', '540 million years ago'],
    ['4.6 Gyr', '4568', '4,568 million years ago'],
  ] as const) {
    await test.step(`Given 6000 BCE, when they pick ${span}`, async () => {
      await page.goto('./?t=-5999-06-01T12:00');
      await globeRendered(page);
      await pickSpan(page, span);
    });
    await test.step(`Then it opens ${said}`, async () => {
      await expect(page).toHaveURL(new RegExp(`&ma=${ma.replace('.', '\\.')}(&|$)`));
      await expect(page.locator('.hud-date')).toHaveText(said);
    });
  }
  await test.step('And from one deep span to another, the same', async () => {
    await pickSpan(page, 'Ice ages');
    await expect(page).toHaveURL(/&ma=2\.6&scale=ice/);
  });
});

test('a link in the Holocene’s reach comes back to the years as its year', async ({ page }) => {
  await test.step('Given a link to 10,000 years ago, on the ice ages', async () => {
    await page.goto('./?ma=0.01&scale=ice');
    await globeRendered(page);
  });
  await test.step('When they pick Holocene, the year is 8051 BCE', async () => {
    await pickSpan(page, 'Holocene');
    await expect(page.getByLabel('Year', { exact: true })).toHaveValue('8051');
  });
});

test('a link to deep time opens with its span picked', async ({ page }) => {
  await test.step('Given a link 985,000 years back', async () => {
    await page.goto('./?ma=0.985&scale=ice');
    await globeRendered(page);
  });
  await test.step('Then Ice ages is the span shown', async () => {
    await expect(spanPreset(page, 'Ice ages')).toHaveAttribute('aria-pressed', 'true');
    await expect(spanPreset(page, 'Holocene')).toHaveAttribute('aria-pressed', 'false');
  });
});

test('each time bar names its two ends, reads the moment under the pointer, and brackets the chapter shown', async ({
  page,
}, info) => {
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  await test.step('Given 250 million years ago, on the 540 Myr span', async () => {
    await page.goto('./?ma=250&scale=all');
    await globeRendered(page);
    await showPeriodBands(page);
  });
  await test.step('Then the bar’s ends are named', async () => {
    await expect(bar.getByTestId('scale-start')).toHaveText('540 Ma');
    await expect(bar.getByTestId('scale-start')).toHaveAttribute('title', '540 million years ago');
    await expect(bar.getByTestId('scale-end')).toHaveText('now');
  });
  await test.step('And the chapter shown, the Triassic, is bracketed over its length', async () => {
    const triassic = bar.getByRole('button', { name: /^Triassic, / });
    const bracket = bar.locator('.period-bracket');
    await expect(bracket).toBeVisible();
    const [band, mark] = [await triassic.boundingBox(), await bracket.boundingBox()];
    if (band === null || mark === null) throw new Error('no layout');
    expect(Math.abs(mark.x - band.x)).toBeLessThan(2);
    expect(Math.abs(mark.width - band.width)).toBeLessThan(3);
  });
  await test.step('When the pointer rests a third of the way along', async () => {
    test.skip(info.project.name === 'mobile', 'no pointer to rest on a phone');
    const row = await bar.getByRole('group', { name: 'Geological periods' }).boundingBox();
    if (row === null) throw new Error('no bands');
    await page.mouse.move(row.x + row.width / 3, row.y - 20);
    await test.step('Then it reads the moment there and its chapter', async () => {
      await expect(bar.getByTestId('scale-reading')).toHaveText(
        /^3\d\d(\.\d)? million years ago · (Devonian|Carboniferous)$/,
      );
    });
  });
});

test('the years’ bar runs from 9700 BCE to 2100, and marks the age shown even after 1950', async ({
  page,
}) => {
  const bar = page.getByRole('group', { name: 'Holocene' });
  await test.step('Given 2000 CE', async () => {
    await page.goto('./?t=2000-06-01T12:00');
    await globeRendered(page);
  });
  await test.step('Then its ends are 9700 BCE and 2100, the paths’ last year (#2179), and the Meghalayan is the age shown', async () => {
    await expect(bar.getByTestId('scale-start')).toHaveText('9700 BCE');
    await expect(bar.getByTestId('scale-end')).toHaveText('2100');
    await expect(bar.getByTestId('scale-end')).toHaveAttribute('title', '2100 CE');
    await expect(bar.getByRole('button', { name: /^Meghalayan, / })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
});

test('the industrial era runs on past today, along a path the reader picks (#2179)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const bar = page.getByRole('group', { name: 'Holocene' });
  const date = page.locator('.hud-date');
  const detail = page.locator('.hud-detail');
  await test.step('Given a link to the air’s CO₂ in 2050, on the industrial era’s bar', async () => {
    await page.goto('./?t=2050-06-01T12:00Z&yw=1750,2100&layers=air');
    await globeRendered(page);
  });
  await test.step('Then the date says projected and names the path, and the years ahead are drawn apart from the phases', async () => {
    await expect(date).toHaveText('1 June 2050 CE · projected');
    await expect(detail).toContainText('Intermediate path');
    const ahead = bar.getByRole('button', { name: /^Paths to 2100, / });
    await expect(ahead).toHaveAttribute('aria-current', 'true');
    await expect(ahead).toHaveClass(/is-ahead/);
    // The phase that runs to the present stops there, not at the bar's end.
    await expect(
      bar.getByRole('button', { name: 'Great Acceleration, 1950 CE to today' }),
    ).not.toHaveAttribute('aria-current', 'true');
  });
  await test.step('When they pick the Low path beside the speed, Then the date names it and the link keeps it', async () => {
    await showYearControls(page);
    await page.getByTestId('history-path').selectOption({ label: 'Low path' });
    await expect(detail).toContainText('Low path');
    await expect(page).toHaveURL(/climate=[^&]*SSP1-2\.6/);
  });
  await test.step('When they go back to 2000, Then the date is the record’s, and the phases’ note is back in the picker’s place', async () => {
    await page.getByRole('slider', { name: 'Year in the industrial era' }).fill('2000');
    await expect(date).toHaveText('1 June 2000 CE');
    await expect(detail).not.toContainText('path');
    await expect(page.getByTestId('history-path')).toBeHidden();
    await expect(page.getByTestId('history-era')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('past today the halo follows the path picked on the bar, and names it with the year’s figure (#2189)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const now = page.locator('.extraction-name.is-now');
  const chip = page.locator('.active-chip[data-layer="extraction"]').first();
  await test.step('Given a link to 2050 with Extraction on', async () => {
    await page.goto('./?t=2050-06-01T12:00Z&yw=1750,2100&layers=extraction&cam=48,5,4.5&loc=48,5');
    await globeRendered(page);
  });
  await test.step('Then the halo’s figure is the Intermediate path’s for 2050, said to be a scenario, and the lights are said to be held', async () => {
    await expect(now).toHaveText(
      /^2050 · Intermediate path\n[\d.]+ Gt of CO₂ a year\na scenario, not a forecast$/,
    );
    await expect(now).toHaveClass(/is-ahead/);
    await expect(chip).toContainText('lights as in 2025');
    const evidence = page.locator('.halo-evidence:visible');
    await expect(evidence).toContainText('Fossil CO₂ scenario 2050');
    await expect(evidence).toContainText('fuel burned 2025');
    if ((page.viewportSize()?.width ?? 0) <= 600) {
      await expect(page.locator('.extraction-name.is-path:visible')).toHaveCount(5);
      await expect
        .poll(() =>
          page.locator('.place-ring').evaluate((pin) => {
            const { x, y, width, height } = pin.getBoundingClientRect();
            const top =
              document.querySelector('.hud')?.getBoundingClientRect().bottom ?? innerHeight;
            const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? 0;
            return (
              width > 0 &&
              bottom - top >= innerHeight / 2 &&
              document.elementFromPoint(x + width / 2, y + height / 2) instanceof HTMLCanvasElement
            );
          }),
        )
        .toBe(true);
    }
  });
  await test.step('When they pick the Very high path, Then the halo names that one, with a larger figure', async () => {
    const before = Number.parseFloat((await now.textContent())?.split('\n')[1] ?? '');
    await showYearControls(page);
    await page.getByTestId('history-path').selectOption({ label: 'Very high path' });
    await expect(now).toHaveText(/^2050 · Very high path\n/);
    const after = Number.parseFloat((await now.textContent())?.split('\n')[1] ?? '');
    expect(after).toBeGreaterThan(before);
  });
  await test.step('When they go back to 2000, Then the figure is the record’s again, with no path named', async () => {
    await page.getByRole('slider', { name: 'Year in the industrial era' }).fill('2000');
    await expect(now).toHaveText(/^2000: [\d.]+ Gt of CO₂ a year\n\d+% of all emitted to 2025$/);
    await expect(now).not.toHaveClass(/is-ahead/);
    await expect(chip).not.toContainText('lights as in');
  });
  expect(problems).toEqual([]);
});

test('the halo carries another curve when picked, on its paths past today, with its sources a tap away (#2184)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const now = page.locator('.extraction-name.is-now');
  const phone = (page.viewportSize()?.width ?? 0) <= 760;
  const picker = page.getByTestId(phone ? 'halo-chips' : 'halo-list');
  await test.step('Given a link to 2050 with Extraction on', async () => {
    await page.goto('./?t=2050-06-01T12:00Z&yw=1750,2100&layers=extraction');
    await globeRendered(page);
    await expect(picker.locator('[data-curve][aria-pressed="true"]')).toContainText('Fossil CO₂');
  });
  await test.step('When they pick People, Then the halo’s figure is people on the Intermediate path, and the link says so', async () => {
    await picker.getByRole('button', { name: /^People/ }).click();
    await expect(now).toHaveText(
      /^2050 · Intermediate path\n[\d.]+ billion people\na scenario, not a forecast$/,
    );
    await expect(now).toBeVisible();
    await expect(page).toHaveURL(/halo=population/);
  });
  await test.step('When they pick Gases and aerosols, Then it says what warms, what cools and what is left, and names the colours (#2062)', async () => {
    await picker.getByRole('button', { name: /^Gases and aerosols/ }).click();
    await expect(now).toHaveText(
      /^2050 · Intermediate path\n\+[\d.]+ W\/m² of extra heat\ngases \+[\d.]+, aerosols −[\d.]+\na scenario, not a forecast$/,
    );
    await expect(now).toBeVisible();
    await expect(page).toHaveURL(/halo=forcing/);
    const key = page.locator(phone ? '.halo-bands' : '.halo-list .halo-key');
    for (const name of ['CO₂', 'Methane', 'Other gases', 'Aerosols'])
      await expect(key.getByText(name, { exact: true })).toBeVisible();
    await picker.getByRole('button', { name: /^People/ }).click();
  });
  await test.step('When they pick All we take, Then it stays at its last year, for each person too, and names the four bands (#2080)', async () => {
    await picker.getByRole('button', { name: /^All we take/ }).click();
    await expect(now).toHaveText(/^2015: 89 billion tonnes taken\n12 tonnes for each person$/);
    await expect(page).toHaveURL(/halo=taken/);
    await expect(page.locator('.halo-evidence:visible')).toContainText('All we take through 2015');
    await expect(page.locator('.hud-when')).not.toContainText('projected');
    const key = page.locator(phone ? '.halo-bands' : '.halo-list .halo-key');
    for (const name of ['Crops, wood, grazing', 'Fossil fuels', 'Ores'])
      await expect(key.getByText(name, { exact: true })).toBeVisible();
  });
  await test.step('When they pick All we’ve made, Then it is weighed against all life, says when it passed it, and lights where it stands (#2080)', async () => {
    await picker.getByRole('button', { name: /^All we’ve made/ }).click();
    await expect(now).toHaveText(
      /^2037: [\d.]+ trillion tonnes, projected\n\d+% of all life’s dry weight$/,
    );
    await expect(page.locator('.extraction-name.is-half')).toHaveText(
      /^Heavier than all life\nsince about 2020 \(±6 years\)$/,
    );
    await expect(page.locator('.extraction-name.is-line')).toBeVisible();
    await expect(page).toHaveURL(/halo=made/);
    const chip = page.locator('.active-chip[data-layer="extraction"]').first();
    await expect(chip).toContainText('lights as in 2016');
    await picker.getByRole('button', { name: /^People/ }).click();
  });
  await test.step('When they ask for its sources, Then they are told in the corner, with nothing over the globe', async () => {
    await picker.getByRole('button', { name: 'Sources' }).click();
    const card = page.getByTestId('thing');
    await expect(card).toContainText('People: sources');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(
      card.getByRole('link', { name: /UN World Population Prospects 2024/ }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await expect(picker.getByRole('button', { name: 'Sources' })).toBeFocused();
  });
  expect(problems).toEqual([]);
});

test('the lights turn from who burns the fuel to who digs it up, to the wells, to today’s fields and mines, then to the gas fires, and name them (#2077)', async ({
  page,
}, { project }) => {
  const phone = project.name === 'mobile';
  const named = page.locator('.is-producers .extraction-name');
  // Histeclipse Earth's own file, as published: the tests ask nothing of the live site.
  for (const kind of ['flares', 'wells']) {
    await page.route(new RegExp(`histeclipse-earth/releases/${kind}-`), async (route) => {
      const manifest = route.request().url().endsWith('/manifest.json');
      await route.fulfill({
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: manifest
          ? readFileSync(`e2e/fixtures/${kind}/manifest.json`)
          : gunzipSync(readFileSync(`e2e/fixtures/${kind}/${kind}.json.gz`)),
      });
    });
  }
  await test.step('Given fossil CO₂ round the Earth in 1900, over Europe', async () => {
    await page.goto('./?t=1900-06-01T12:00Z&yw=1750,2100&layers=extraction&cam=48,5,4.5');
    await expect(page.locator('.extraction-name.is-now')).toHaveText(/^1900: /);
    await expect(named).toHaveCount(0);
  });
  await test.step('When they turn the lights, Then Britain is named with its share, and the link says so', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: fuel burned' }).tap();
    else await page.getByRole('button', { name: 'Dug up' }).click();
    await expect(named.filter({ hasText: 'United Kingdom 28%' })).toBeVisible();
    await expect(page).toHaveURL(/fuel=dug/);
  });
  await test.step('When they turn them to the wells, Then it says how many had been drilled, and Russia’s are said to be missing', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: fuel dug up' }).tap();
    else {
      await page.getByRole('button', { name: 'Wells' }).click();
      await expect(page.locator('.halo-note')).toContainText(
        'Lights: 1,912 oil and gas wells with a known date',
      );
    }
    await expect(page).toHaveURL(/fuel=wells/);
    await expect(named.filter({ hasText: 'Russia: wells not listed' })).toBeAttached();
  });
  await test.step('When they turn them to the fields and mines, Then it says those are today’s, and that most years are not known in the USA', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: oil and gas wells' }).tap();
    else await page.getByRole('button', { name: 'Fields and mines' }).click();
    await expect(page).toHaveURL(/fuel=fields/);
    await expect(page.getByText('today’s fields and mines').first()).toBeAttached();
    await expect(named.filter({ hasText: 'USA: most fields’ years not known' })).toHaveCount(1);
  });
  await test.step('When they turn them to the gas fires, Then it says they were first seen from space in 2012', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: fields and mines' }).tap();
    else await page.getByRole('button', { name: 'Gas fires' }).click();
    await expect(page).toHaveURL(/fuel=places/);
    await expect(page.getByText('fires from 2012').first()).toBeAttached();
    await expect(named).toHaveCount(0);
  });
  await test.step('When they go to the Gulf in 1960, Then its largest fields are named with the year each opened', async () => {
    await page.goto(
      './?t=1960-06-15T21:00Z&yw=1750,2100&layers=extraction&fuel=fields&cam=28,48,4.5',
    );
    await expect(named.filter({ hasText: 'Ghawar, from 1951' })).toBeVisible();
    await expect(named.filter({ hasText: 'South Pars' })).toHaveCount(0);
  });
  await test.step('When they go to 2024, Then Russia is named with its share of the gas burned off', async () => {
    await page.goto(
      './?t=2024-06-15T21:00Z&yw=1750,2100&layers=extraction&fuel=places&cam=45,60,4.5',
    );
    await expect(named.filter({ hasText: 'Russia 18%' })).toBeVisible();
  });
  await test.step('When they turn them back, Then the names go, and the link is as it was', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: gas fires' }).tap();
    else await page.getByRole('button', { name: 'Burned' }).click();
    await expect(named).toHaveCount(0);
    await expect(page).not.toHaveURL(/fuel=/);
  });
});

test('Metals shows one metal at a time, when and where it was mined, in Extraction’s place (#2075)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const now = page.locator('.extraction-name.is-now');
  const phone = (page.viewportSize()?.width ?? 0) <= 760;
  const picker = page.getByTestId(phone ? 'metals-chips' : 'metals-list');
  await test.step('Given a link to 1975 with Metals on, over the Andes', async () => {
    await page.goto('./?t=1975-06-01T12:00Z&yw=1750,2100&layers=metals&cam=-20,-70,4.5');
    await globeRendered(page);
  });
  await test.step('Then the halo’s figure is copper’s that year, and Chile is named with its share', async () => {
    await expect(now).toHaveText(/^Copper in 1975\n6\.7 million tonnes\n21% of all mined to 2025$/);
    await expect(now).toBeVisible();
    await expect(page.locator('.extraction-name.is-producer', { hasText: 'Chile' })).toBeVisible();
  });
  await test.step('When they pick Gold, Then the halo is gold’s, and the link says so', async () => {
    await picker.getByRole('button', { name: /^Gold/ }).click();
    await expect(now).toHaveText(/^Gold in 1975\n1,200 tonnes\n/);
    await expect(page).toHaveURL(/metal=gold/);
  });
  await test.step('When they ask for its sources, Then they are told in the corner, with nothing over the globe', async () => {
    await picker.getByRole('button', { name: 'Sources' }).click();
    const card = page.getByTestId('thing');
    await expect(card).toContainText('Gold: sources');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(card.getByRole('link', { name: /USGS Data Series 140/ })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the metals’ lights turn to the land mines took, every five years since 1985 (#2078)', async ({
  page,
}, { project }) => {
  const phone = project.name === 'mobile';
  const problems = collectProblems(page);
  const named = page.locator('.is-producers .extraction-name');
  await serveGround(page, true);
  // Histeclipse Earth's own file, as published: the test asks nothing of the live site.
  await page.route(/histeclipse-earth\/releases\/mines-/, async (route) => {
    const manifest = route.request().url().endsWith('/manifest.json');
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: manifest
        ? readFileSync('e2e/fixtures/mines/manifest.json')
        : gunzipSync(readFileSync('e2e/fixtures/mines/mined-land.json.gz')),
    });
  });
  await test.step('Given copper’s countries lit in 2008, over the Andes', async () => {
    await page.goto('./?t=2008-06-01T12:00Z&yw=1750,2100&layers=metals&cam=-20,-70,4.5');
    await expect(named.filter({ hasText: 'Chile' })).toBeAttached();
    // And the mines that reported the most ore, by name alone.
    await expect(named.filter({ hasText: /^Collahuasi$/ })).toBeVisible();
  });
  await test.step('When they turn the lights, Then the countries with the most land cleared by 2005 are named, and the link says so', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: countries' }).tap();
    else {
      await page.getByRole('button', { name: 'Mined land' }).click();
      await expect(page.locator('.halo-note')).toContainText(
        'Lights: 13,400 km² cleared for mines of every kind, 1985 to 2005.',
      );
    }
    await expect(page).toHaveURL(/metalLights=land/);
    await expect(named.filter({ hasText: 'China 18%' })).toBeAttached();
    await expect(page.getByText('land every five years').first()).toBeAttached();
  });
  await test.step('When they go to 2025, Then the land with no known year is lit too, and Chile is named', async () => {
    await page.goto(
      './?t=2025-06-01T12:00Z&yw=1750,2100&layers=metals&metalLights=land&cam=-20,-70,4.5',
    );
    await expect(named.filter({ hasText: 'Chile' })).toBeAttached();
    await expect(page.getByText('land as in 2022').first()).toBeAttached();
    const evidence = page.locator('.halo-evidence:visible');
    await expect(evidence).toContainText('All mined land 2022');
    const year = page.getByRole('slider', { name: 'Year in the industrial era' });
    await year.fill('2050');
    await expect(evidence).toContainText('Copper record ends 2025');
    await expect(page.locator('.hud-when')).not.toContainText('projected');
    await expect(page.getByTestId('history-path')).toBeHidden();
    await evidence.getByRole('button', { name: 'Go to 2025' }).click();
    await expect(year).toHaveValue('2025');
    await expect(evidence).toContainText('All mined land 2022');
  });
  await test.step('When they come close to the Atacama, Then the outlines of its mines are fetched, and no others', async () => {
    const asked: string[] = [];
    await page.route(/histeclipse-earth\/releases\/mine-outlines-/, async (route) => {
      const file = route.request().url().split('/').at(-1) ?? '';
      asked.push(file);
      await route.fulfill({
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: file.endsWith('manifest.json')
          ? readFileSync('e2e/fixtures/mine-outlines/manifest.json')
          : gunzipSync(readFileSync(`e2e/fixtures/mine-outlines/${file}.gz`)),
      });
    });
    await page.goto(
      './?t=2025-06-01T15:00Z&yw=1750,2100&layers=metals&metalLights=land&cam=-24.2,-69.1,1.02',
    );
    await expect.poll(() => asked).toEqual(['manifest.json', 's40w080.json']);
    if (!phone)
      await expect(page.locator('.halo-note')).toContainText('Outlines: the largest mines');
  });
  await test.step('When they turn them back, Then the link is as it was', async () => {
    if (phone) await page.getByRole('button', { name: 'Lights: mined land' }).tap();
    else await page.getByRole('button', { name: 'Countries', exact: true }).click();
    await expect(page).not.toHaveURL(/metalLights=/);
  });
  expect(problems).toEqual([]);
});

test('Metals steps down to each metal as one cube at true size, and back up to the globe (#2075)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const cubes = page.getByTestId('cube-view');
  const now = cubes.locator('.extraction-name.is-now');
  const back = page.getByTestId('cubes-back');
  const phone = (page.viewportSize()?.width ?? 0) <= 760;
  const picker = page.getByTestId(phone ? 'metals-chips' : 'metals-list');
  await test.step('Given Metals on the globe in 2025', async () => {
    await page.goto('./?t=2025-06-01T12:00Z&yw=1750,2100&layers=metals&cam=-20,-70,4.5');
    await globeRendered(page);
    await expect(cubes).toBeHidden();
  });
  await test.step('When they ask to see all of it as one cube, Then copper’s stands there, 460 m a side', async () => {
    await page.getByRole('button', { name: 'See all of it as one cube' }).click();
    await expect(now).toHaveText(/^Copper: 460 m a side\nall mined 1900–2025$/);
    await expect(now).toBeVisible();
    await expect(cubes).toContainText('A made-up plain. The sizes are true.');
    await expect(page).toHaveURL(/metalsAs=cubes/);
    await expect(back).toBeFocused();
  });
  await test.step('When they pick Gold, Then they are before its cube, 21 m a side, its sources told beside it', async () => {
    await picker.getByRole('button', { name: /^Gold/ }).click();
    await expect(now).toHaveText(/^Gold: 21 m a side\n/);
    await expect(page).toHaveURL(/metal=gold/);
    await picker.getByRole('button', { name: 'Sources' }).click();
    await expect(page.getByTestId('thing').getByRole('heading')).toBeVisible();
    // Escape puts them away first, and only then leaves the cubes.
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('thing')).toBeHidden();
    await expect(cubes).toBeVisible();
  });
  await test.step('When they go back up, Then gold’s halo is round the globe', async () => {
    await back.click();
    await expect(cubes).toBeHidden();
    await expect(page.locator('.extraction-name.is-now')).toHaveText(/^Gold in 2025\n/);
    await expect(page).not.toHaveURL(/metalsAs/);
  });
  expect(problems).toEqual([]);
});

for (const [width, height] of [
  [656, 800],
  [1024, 768],
] as const) {
  test(`in a ${String(width)}×${String(height)} window the halo’s five paths and the year’s figure stand clear of the panels (#2186)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a window’s size, not a phone’s');
    const chip = page.locator('.active-chip[data-layer="extraction"]').first();
    await page.setViewportSize({ width, height });
    await test.step('Given Extraction on at the usual zoom', async () => {
      await page.goto('./?t=2024-06-01T12:00Z&yw=1750,2100&layers=extraction');
      await globeRendered(page);
      // The camera steps back, as far as the halo needs.
      await expect(page).toHaveURL(/cam=[^&]*,([5-9]\.\d\d)/);
    });
    await test.step('Then every path is named, the highest first down the stack, none under a panel', async () => {
      const names = page.locator('.extraction-name.is-path');
      await expect(names).toHaveCount(5);
      for (const name of await names.all()) await expect(name).toBeVisible();
      // Once the camera has settled: the names move, and are laid again, as it steps back.
      await expect(async () => {
        const [bar, hud] = await Promise.all([
          page.locator('.bottom').boundingBox(),
          page.locator('.hud').boundingBox(),
        ]);
        const boxes = await Promise.all(
          [...(await names.all()), page.locator('.extraction-name.is-now')].map((name) =>
            name.boundingBox(),
          ),
        );
        for (const box of boxes) {
          expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
          const beside = (box?.x ?? 0) >= (hud?.x ?? 0) + (hud?.width ?? 0);
          expect(beside || (box?.y ?? 0) >= (hud?.y ?? 0) + (hud?.height ?? 0)).toBe(true);
        }
        const tops = boxes.slice(0, 5).map((box) => box?.y ?? 0);
        const down = [...tops].sort((a, b) => a - b);
        expect(tops).toEqual(width > height ? down : down.reverse());
      }).toPass();
    });
    await test.step('When Extraction goes off, Then the camera is where it was', async () => {
      await chip.getByRole('button').last().click();
      await expect(page).toHaveURL(/cam=[^&]*,4\.50/);
    });
  });
}

test('past today the temperature and CO₂ strips carry on as the paths, with a second one to compare (#2180)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const temperature = page.getByTestId('temperature-label');
  const co2 = page.getByTestId('co2-label');
  const strip = page.getByTestId('temperature-strip');
  await test.step('Given a link to 2050 with Temperature and Air on', async () => {
    await page.goto('./?t=2050-06-01T12:00Z&yw=1750,2100&layers=temperature,air');
    await globeRendered(page);
  });
  await test.step('Then each strip draws the five paths, and its caption names the Intermediate path and says it is projected', async () => {
    await expect(temperature).toHaveText(
      /^Global temperature in 2050 CE, Intermediate path: \+\d\.\d °C \(very likely \d\.\d–\d\.\d\) · projected 20-year mean$/,
    );
    await expect(co2).toHaveText(
      /^CO₂ in 2050 CE, Intermediate path: \d+ ppm, \d+% of 1750 · projected$/,
    );
    await expect(strip.locator('.temperature-path')).toHaveCount(5);
    await expect(strip.locator('.temperature-range')).toHaveCount(1);
    await expect(strip.locator('.temperature-path.is-picked')).toHaveAttribute(
      'data-path',
      'SSP2-4.5',
    );
    await expect(page.getByTestId('co2-strip').locator('.co2-path')).toHaveCount(5);
  });
  await test.step('When they compare with the Very high path, Then both strips draw it beside the first and say its figure too', async () => {
    await showYearControls(page);
    await page.getByTestId('history-compare').selectOption({ label: 'vs Very high' });
    await expect(strip.locator('.temperature-range')).toHaveCount(2);
    await expect(strip.locator('.temperature-range[data-path="SSP5-8.5"]')).toHaveCount(1);
    await expect(strip.locator('.temperature-path.is-compare')).toHaveAttribute(
      'data-path',
      'SSP5-8.5',
    );
    await expect(temperature).toHaveText(
      / · Very high path: \+\d\.\d °C \(\d\.\d–\d\.\d\) · projected 20-year means$/,
    );
    await expect(co2).toHaveText(/ · Very high path: \d+ ppm, \d+% · projected$/);
    await expect(page).toHaveURL(/climate=[^&]*SSP5-8\.5/);
  });
  await test.step('When they go back to 2000, Then the captions are the records’ again, and there is no second path to pick', async () => {
    await page.getByRole('slider', { name: 'Year in the industrial era' }).fill('2000');
    await expect(temperature).toHaveText(
      /^Global temperature in 2000 CE: .*\(measured, HadCRUT5\)$/,
    );
    await expect(co2).toHaveText(/^CO₂: \d+ ppm, Mauna Loa’s 2000 mean/);
    await expect(page.getByTestId('history-compare')).toBeHidden();
    // The paths stay drawn past today, for the reader to go on to.
    await expect(strip.locator('.temperature-path')).toHaveCount(5);
  });
  expect(problems).toEqual([]);
});

test('playing, the chapter rides over the thumb with how long it lasted; at rest, round marks show', async ({
  page,
}) => {
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  const chapter = bar.getByTestId('scale-chapter');
  await test.step('Given 500 million years ago, at rest', async () => {
    await page.goto('./?ma=500&scale=all');
    await globeRendered(page);
    await showPeriodBands(page);
  });
  await test.step('Then round marks stand between the ends, and the chapter rides the thumb only where its band’s name is cut short (#1742)', async () => {
    await expect(bar.locator('.period-round')).toHaveCount(2);
    if (!(await bandNamedInFull(bar))) await expect(chapter).toBeHidden();
  });
  await test.step('When they play', async () => {
    await bar.getByRole('button', { name: 'Play', exact: true }).click();
  });
  await test.step('Then the chapter shown rides over the thumb, named with its length', async () => {
    await expect(chapter).toBeVisible();
    await expect(chapter).toHaveText(/^[A-Z][a-z]+ · [\d.,]+ Myr$/);
  });
  await test.step('When they pause, it goes, unless the band’s name is cut short (#1742)', async () => {
    await bar.getByRole('button', { name: 'Pause', exact: true }).click();
    if (!(await bandNamedInFull(bar))) await expect(chapter).toBeHidden();
  });
});

test('a band cut short under the bar is named in full above it, on a phone too (#1742) @acceptance @mobile', async ({
  page,
}, info) => {
  const problems = collectProblems(page);
  const years = page.getByRole('group', { name: 'Holocene' });
  const deep = page.getByRole('navigation', { name: 'Deep time' });
  // Pixel 7 and a small phone on the mobile project, a laptop's screen on the desktop one.
  const sizes =
    info.project.name === 'mobile'
      ? [
          { width: 412, height: 915 },
          { width: 360, height: 780 },
        ]
      : [{ width: 1440, height: 900 }];
  await test.step('Given the industrial era’s years, in 2000, in the Great Acceleration', async () => {
    await page.goto('./?t=2000-06-01T12:00Z&yw=1750,2026&layers=');
    await globeRendered(page);
  });
  await test.step('Then at each size its band’s full name is on screen, its short form GA explained on a small phone', async () => {
    for (const size of sizes) {
      await page.setViewportSize(size);
      const short = await bandNamedInFull(years);
      if (size.width === 360) expect(short).toBe(true);
    }
  });
  await test.step('Given all of Earth’s history, 3,000 million years ago, in the Mesoarchean', async () => {
    await page.goto('./?ma=3000&scale=eons');
    await globeRendered(page);
    await showPeriodBands(page);
  });
  await test.step('Then at each size its band’s full name is on screen, its short form Me explained on a phone', async () => {
    for (const size of sizes) {
      await page.setViewportSize(size);
      const short = await bandNamedInFull(deep);
      if (size.width <= 412) expect(short).toBe(true);
    }
  });
  expect(problems).toEqual([]);
});

test('at a span’s oldest moment, the thumb covers no label', async ({ page }) => {
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  await test.step('Given the 540 Myr span at its oldest moment, where the thumb rests on its end', async () => {
    await page.goto('./?ma=540&scale=all');
    await globeRendered(page);
    await showPeriodBands(page);
  });
  await test.step('Then the oldest end’s name steps aside, and the newest stays', async () => {
    await expect(bar.getByTestId('scale-start')).toHaveCSS('opacity', '0');
    await expect(bar.getByTestId('scale-end')).toHaveCSS('opacity', '1');
  });
  await test.step('When the moment moves to the middle, the name comes back', async () => {
    // On a phone the chapter chip rides near the middle too: at 250 Ma it ends a few pixels from
    // the oldest end's name, so a wider system font (Linux's) counts the name covered. At 200 Ma
    // there is room to spare on any font.
    await page.goto('./?ma=200&scale=all');
    await globeRendered(page);
    await expect(bar.getByTestId('scale-start')).toHaveCSS('opacity', '1');
  });
});

test('the year turns on a wheel kept to the era, and can still be typed @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const year = page.getByLabel('Year', { exact: true });
  const wheel = page.getByRole('group', { name: 'Turn to a year' });
  await test.step('Given a reader in 587 CE', async () => {
    await page.goto('./?t=0587-06-01T12:00');
    await globeRendered(page);
    await expect(year).toHaveValue('587');
  });
  await test.step('When they open the wheel beside the year', async () => {
    await page.getByRole('button', { name: 'Turn to a year' }).click();
    await expect(wheel).toBeVisible();
    // The wheel stays on screen, above the bar, on a phone too.
    const box = await wheel.boundingBox();
    const viewport = page.viewportSize();
    expect(box !== null && viewport !== null && box.x >= 0).toBe(true);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
  });
  await test.step('Then its columns read 5 | 87, and turn a year or a hundred at a time', async () => {
    const hundreds = wheel.getByRole('spinbutton', { name: 'Hundreds of years' });
    const years = wheel.getByRole('spinbutton', { name: 'Years', exact: true });
    await expect(hundreds).toHaveAttribute('aria-valuenow', '5');
    await expect(years).toHaveAttribute('aria-valuenow', '87');
    await years.press('ArrowDown');
    await expect(year).toHaveValue('588');
    await hundreds.press('ArrowDown');
    await expect(year).toHaveValue('688');
  });
  await test.step('And in BCE it goes no further back than 9700', async () => {
    await page.getByRole('combobox', { name: 'Era', exact: true }).selectOption('BCE');
    await expect(year).toHaveValue('688');
    const hundreds = wheel.getByRole('spinbutton', { name: 'Hundreds of years' });
    await expect(hundreds).toHaveAttribute('aria-valuemax', '97');
    await hundreds.evaluate((column) => {
      column.scrollTop = column.scrollHeight;
    });
    await expect(year).toHaveValue('9700');
  });
  await test.step('And Escape closes it; typing a year still works', async () => {
    await page.keyboard.press('Escape');
    await expect(wheel).toBeHidden();
    await year.fill('753');
    await year.press('Enter');
    await expect(year).toHaveValue('753');
    await expect(page.getByRole('combobox', { name: 'Era', exact: true })).toHaveValue('BCE');
  });
  expect(problems).toEqual([]);
});

for (const { width, height } of [
  { width: 360, height: 780 },
  { width: 412, height: 915 },
]) {
  test(`in a ${String(width)}×${String(height)} window with a mouse, every preset is on screen and picking one leaves the page in place (#1823)`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'a mouse, no touch');
    const problems = collectProblems(page);
    await page.setViewportSize({ width, height });
    await page.goto('./?t=2024-04-08T18:17');
    await globeRendered(page);
    const presets = page
      .getByRole('group', { name: 'Time range presets' })
      .filter({ visible: true })
      .getByRole('button');
    const placed = (): Promise<{ scrollLeft: number; off: string[] }> =>
      page.evaluate(() => ({
        scrollLeft: document.scrollingElement?.scrollLeft ?? 0,
        off: [...document.querySelectorAll('.time-scale .time-option')]
          .filter((each) => {
            const box = each.getBoundingClientRect();
            return box.width > 0 && (box.left < 0 || box.right > window.innerWidth);
          })
          .map((each) => each.textContent.trim()),
      }));
    await expect(presets).toHaveCount(5);
    for (let at = 0; at < 5; at += 1) {
      // A short window's chip folds the presets away; it opens them first.
      const chip = page.locator('.time-scale-chip').filter({ visible: true });
      if ((await chip.count()) > 0) await chip.click();
      // Picked by place, not name: at 360 px Industrial era drops its "era" (#1440).
      const preset = presets.nth(at);
      const name = (await preset.textContent()) ?? '';
      await test.step(`When they pick ${name}, the page stays put and every preset is in view`, async () => {
        await preset.click();
        if (await page.locator('.deep-time[data-position=map]').isVisible())
          await showDeepDetails(page);
        await expect(presets.nth(at)).toHaveAttribute('aria-pressed', 'true');
        expect(await placed()).toEqual({ scrollLeft: 0, off: [] });
      });
    }
    expect(problems).toEqual([]);
  });
}
