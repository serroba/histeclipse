import { readFileSync } from 'node:fs';

import type { Locator, Page } from '@playwright/test';

import { serveGround } from './groundRelease';
import {
  collectProblems,
  expect,
  globeCentre,
  globeRendered,
  meanColour,
  showYearControls,
  test,
} from './support';

/** The one clock (#2182): the years' bar, on the industrial era, which runs to 2100. */
const barYear = (page: Page) => page.getByRole('slider', { name: 'Year in the industrial era' });

/** The year's topics (#2404): one is shown at a time, the place's own first. */
type Topic = 'Here' | 'Heat' | 'Water' | 'Food' | 'Sea and ice' | 'Living things' | 'Stories';

/** The row of topics, on the year's page. */
const topics = (page: Page): Locator => page.getByRole('group', { name: 'Topics' });

const topicButton = (page: Page, name: Topic): Locator =>
  topics(page).getByRole('button', { name });

/** Pick a topic, leaving each row shut until the test asks for its evidence (#2182). */
async function openTopic(page: Page, topic: Topic): Promise<void> {
  const pick = topicButton(page, topic);
  await pick.click();
  await expect(pick).toHaveAttribute('aria-pressed', 'true');
}

/** Only the journeys through global warming need the charts under Heat. */
async function openWorldWarming(page: Page): Promise<void> {
  await page.locator('.plan-group:has(.assessed-warming) > summary').click();
}

/** The subjects with a page of their own (#2404): each was a tab, and is a row in its topic. */
type Subject = 'Warming levels' | 'Coasts' | 'AMOC';

/** Open a subject's own page from its row: the panel is its own, under its name. */
async function openSubject(page: Page, topic: Topic, name: Subject): Promise<void> {
  await openTopic(page, topic);
  await openVisibleSubject(page, name);
}

async function openVisibleSubject(page: Page, name: Subject): Promise<void> {
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await panel.getByRole('button', { name: new RegExp(`^${name} · `) }).click();
  await expect(panel.getByRole('heading', { name, exact: true })).toBeVisible();
}

/** Back from a subject's page returns to its topic. The caller chooses where to go next. */
async function yearPage(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Back to / }).click();
}

/** Open one of the stories (#2404): their topic, and then its card on their shelf. */
async function openStory(page: Page, name: string): Promise<void> {
  await openTopic(page, 'Stories');
  await page.locator('.story-shelf .story-card', { hasText: name }).click();
  await expect(page.locator('.plan-group[open] > summary', { hasText: name })).toBeVisible();
}

/**
 * The key to the map on the globe, over the years' track (#2392). On a phone it waits while the
 * panels' sheet is open, and comes with the map when the sheet is put away: the sheet is put
 * away to read it, and brought back.
 */
async function expectMapKey(page: Page, map: string, says: readonly string[]): Promise<void> {
  const key = page.getByTestId('futures-key');
  await expect(key).toHaveAttribute('data-map', map);
  const sheet = page.locator('.globe-panels[data-position]');
  const phone = (await sheet.count()) > 0;
  if (phone) {
    await expect(key).toBeHidden();
    await sheet.locator('.sheet-toggle').click();
  }
  await expect(key).toBeInViewport({ ratio: 1 });
  for (const text of says) await expect(key).toContainText(text);
  // Nothing in the line is cut off at the bar's edge.
  expect(await key.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  if (phone) await sheet.locator('.sheet-toggle').click();
}

/**
 * Pick a map in the bar's row (#2403): a chip beside the globe; on a phone the list, which comes
 * with the key when the panels' sheet is put away.
 */
async function pickMap(page: Page, name: string): Promise<void> {
  const key = page.getByTestId('futures-key');
  const sheet = page.locator('.globe-panels[data-position]');
  if ((await sheet.count()) === 0) {
    await key.getByRole('button', { name, exact: true }).click();
    return;
  }
  await sheet.locator('.sheet-toggle').click();
  await key.getByRole('combobox', { name: 'Map on the globe' }).selectOption({ label: name });
  await sheet.locator('.sheet-toggle').click();
}

/**
 * The control that picks the emissions path (#2390): the bar's beside the globe, and the panel's
 * own on a phone, where the bar's is folded away while a panel is open.
 */
async function pathPicker(page: Page): Promise<Locator> {
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await expect(panel).toBeVisible();
  const phone = (await page.locator('.globe-panels[data-position]').count()) > 0;
  return phone
    ? panel.getByRole('combobox', { name: 'Emissions path', exact: true })
    : page.getByTestId('history-path');
}

/**
 * A story's row, by its name: its card on the shelf says the same (#2394). The row is in the
 * panel only while it is open (#2404).
 */
const storyRow = (panel: Locator, name: string): Locator =>
  panel.locator('.plan-group > summary', { hasText: name });

/** A story's card, on the stories' shelf. */
const storyCard = (panel: Locator, name: string): Locator =>
  panel.locator('.story-shelf .story-card', { hasText: name });

test('the bar names the map on the globe, and picks another (#2403) @acceptance @mobile', async ({
  page,
}) => {
  await page.goto('./?layers=futures&cam=51.5,0.1,3&t=2050-06-01T12:00Z');
  const globe = page.getByTestId('globe');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:1.5/);
  await pickMap(page, 'Rain');
  await expect(globe).toHaveAttribute('data-climate-projection', /^precipitation:1.5/);
  await expectMapKey(page, 'precipitation', ['≤−40%', 'with the world 1.5°C warmer']);
  // A map of another page of the panel: the page comes with it, under its name (#2404).
  await pickMap(page, 'Coasts');
  const coasts = panel.getByRole('heading', { name: 'Coasts', exact: true });
  await expect(coasts).toBeVisible();
  await expectMapKey(page, 'coasts', ['Global +', 'Reference', 'New water']);
  await pickMap(page, 'Warming');
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:1.5/);
  await expect(coasts).toBeHidden();
});

test('the bar marks where the globe’s map changes, and a stop goes to its year (#2403) @acceptance @mobile', async ({
  page,
}) => {
  await page.goto('./?layers=futures&cam=51.5,0.1,3&t=2040-06-01T12:00Z&yw=1750,2100');
  const globe = page.getByTestId('globe');
  const stops = page.getByTestId('map-stops');
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:1.5/);
  // Where the path picked passes each level, in the place of the ages' bands: no taller a bar.
  await expect(stops).toHaveAccessibleName('When the Intermediate path passes each warming level');
  await expect(stops.getByRole('button')).toHaveCount(2);
  await expect(page.locator('.history-lane .period-bands')).toBeHidden();
  expect((await stops.boundingBox())?.height).toBe(22);
  const first = stops.getByRole('button', { name: /^1\.5°C.*around 2031/ });
  const second = stops.getByRole('button', { name: /^2°C.*around 2053/ });
  await expect(first).toHaveAttribute('aria-current', 'true');
  await second.click();
  await expect(barYear(page)).toHaveValue('2053');
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:2/);
  await expect(second).toHaveAttribute('aria-current', 'true');
  // Each stop is found by its own tap, close as they are on a phone.
  await first.click();
  await expect(barYear(page)).toHaveValue('2031');
  // The Coasts' map has a regional map for two years: those are its stops.
  await pickMap(page, 'Coasts');
  await expect(stops).toHaveAccessibleName('Years with a regional map of the sea’s rise');
  await stops.getByRole('button', { name: /^2100/ }).click();
  await expect(barYear(page)).toHaveValue('2100');
});

test('a phone’s panels, put away, say the pinned place’s figure and open the rest (#2403) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Beside the globe the panel is open, with the place’s figures at its top');
  await page.goto('./?layers=futures&cam=51.5,0.1,3&loc=51.5,0.1&t=2050-06-01T12:00Z&yw=1750,2100');
  const sheet = page.locator('.globe-panels[data-position]');
  const strip = sheet.locator('.sheet-toggle');
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    /^temperature:1.5/,
  );
  // Open, the strip puts the panels away. Put away, it says the place, the year and the figure.
  await expect(strip).toHaveText('Show map ↓');
  await strip.click();
  const says = strip.locator('.sheet-says');
  await expect(says).toHaveText('51.5°N 0.1°E in 2050 · +1.5°C warmer');
  await expect(strip).toContainText('More about here');
  expect(await says.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  // It follows the bar's year: past the next crossing, the next level's map.
  await page.getByTestId('map-stops').getByRole('button', { name: /^2°C/ }).click();
  await expect(says).toHaveText(/^51\.5°N 0\.1°E in 2053 · \+\d\.\d°C warmer$/);
  // Map gives at least half the screen to the scene, with a path to change right here (#2460).
  await expect(page.getByTestId('history-path')).toBeInViewport();
  await expect
    .poll(() =>
      sheet.evaluate((node) => {
        const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? innerHeight;
        return (node.getBoundingClientRect().top - top) / innerHeight;
      }),
    )
    .toBeGreaterThanOrEqual(0.5);
  // A tap opens the rest, with the place's figures at the top.
  await strip.click();
  await expect(sheet).toHaveAttribute('data-position', 'half');
  await expect(strip).toHaveText('Show map ↓');
  await expect(sheet.locator('.plan-place')).toContainText('Pinned · 51.5°N 0.1°E');
});

test('compare IPCC warming levels at a place and share the rainfall map @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const displayed = (value: string) =>
    expect(globe).toHaveAttribute('data-climate-projection', value);
  await page.goto('./?t=2016-10-01T12:00Z&cam=-24,134,4');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Explore' }).click();
  const explore = page.getByRole('dialog', { name: 'Explore' });
  await explore.getByRole('tab', { name: 'Climate' }).click();
  await explore.locator('[data-destination="climate-futures"]').click();
  await displayed('temperature:1.5:agreement');
  // It goes on to the years ahead, with the date and the bar in view (#2182).
  await expect(page.locator('.hud-date')).toHaveText('1 October 2050 CE · projected');
  await expect(page.locator('.holocene-bar')).toBeVisible();
  await openSubject(page, 'Heat', 'Warming levels');
  await displayed('temperature:1.5:agreement');
  await panel.getByRole('button', { name: '2°C', exact: true }).click();
  await displayed('temperature:2:agreement');
  await expect(panel).toContainText('24°S 134°E');
  await expect(panel.locator('.climate-values span')).toHaveText([
    '+1.8°C',
    '+2.4°C',
    '+3.7°C',
    '+4.9°C',
  ]);
  await expect(panel.getByRole('status')).toContainText('Models agree');
  await panel.getByRole('button', { name: '4°C', exact: true }).click();
  await displayed('temperature:4:agreement');
  await expect(panel.getByRole('status')).toContainText('Mean of 48 simulations');
  await panel.getByRole('button', { name: 'Rainfall' }).click();
  await displayed('precipitation:4:agreement');
  await expect(panel.getByRole('status')).toContainText('Mean of 47 simulations');
  await expect(panel.locator('.climate-values span')).toHaveText(['+1%', '+2%', '+4%', '−2%']);
  await expect(panel.getByRole('status')).toContainText('Natural variation');
  await panel.getByRole('checkbox', { name: 'Show model agreement' }).uncheck();
  await displayed('precipitation:4:plain');
  const { x, y } = await globeCentre(page);
  await page.mouse.click(x, y - 28);
  await expect(panel.getByRole('button', { name: /Unpin/ })).toBeVisible();
  await expect(page).toHaveURL(/loc=[^&]+.*climate=4:precipitation:plain/);
  const place = await panel.locator('.climate-place').textContent();
  await page.reload();
  await displayed('precipitation:4:plain');
  await expect(panel.locator('.climate-place')).toHaveText(place ?? '');
  await panel.getByRole('button', { name: /Unpin/ }).click();
  await expect(panel).toContainText('24°S 134°E');
  await panel.getByRole('button', { name: 'Close climate futures' }).click();
  await displayed('off');
  await expect(panel).toBeHidden();
  await expect(page.locator('.holocene-bar')).toBeVisible();
  await expect(page.locator('.hud-date')).toHaveText('1 October 2050 CE');
  expect(problems).toEqual([]);
});

test('a place where the rain projections conflict has a distinct explanation', async ({ page }) => {
  await page.goto('./?layers=futures&cam=39,74,4&loc=39,74&climate=2:precipitation:agreement');
  await globeRendered(page);
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await expect(panel.getByRole('status')).toContainText('Models disagree');
  await expect(panel.locator('.climate-values .is-selected')).toHaveText('+6%');
  await panel.getByRole('button', { name: 'IPCC sources and method' }).click();
  const sources = page.getByRole('dialog', { name: 'Climate futures' });
  await expect(sources).toContainText('20 years');
  await expect(sources).toContainText('1850–1900');
});

test('compare the first sustained crossing and explore Atlantic circulation @mobile', async ({
  page,
}) => {
  await page.goto('./?layers=futures&cam=-24,134,4');
  await globeRendered(page);
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const pick = async (name: string) => {
    await panel.getByRole('button', { name, exact: true }).click();
  };
  // When each path passes a level is told under the level's map, on the levels' page (#2403).
  await openSubject(page, 'Heat', 'Warming levels');
  const when = panel.getByText('When each path passes this level');
  await when.click();
  await pick('2°C');
  await expect(panel.locator('.timing-path')).toHaveCount(5);
  await expect(panel.locator('.timing-path[aria-pressed=true]')).toContainText('2043–2062');
  await pick('Low emissions');
  await expect(panel.locator('.timing-detail')).toContainText('2031–2050');
  await pick('4°C');
  await pick('Very high emissions');
  await expect(panel.locator('.timing-path[aria-pressed=true]')).toContainText('2075–2094');
  await expect(page).toHaveURL(/map:SSP5-8[.]5/);
  await page.reload();
  await when.click();
  await expect(panel.locator('.timing-detail')).toContainText('Very high SSP5-8.5 · ');
  // The AMOC is a subject of the sea's: back to the year, and on from there (#2404).
  await panel.getByRole('button', { name: 'Back to Heat' }).click();
  await openSubject(page, 'Sea and ice', 'AMOC');
  await expect(panel.getByRole('checkbox')).toBeHidden();
  await expect(panel.getByRole('button', { name: 'Temperature' })).toBeHidden();
  await expect(panel.getByRole('table')).toContainText('39%');
  await expect(panel.getByRole('link', { name: /Potsdam/ })).toBeVisible();
  await panel.getByRole('button', { name: 'Back to Sea and ice' }).click();
  await openSubject(page, 'Heat', 'Warming levels');
  // The levels open on the one the path has reached by the bar's year, as the year's map is.
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'temperature:2:agreement',
  );
});

test('play an emissions path and share a milestone @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=30,5,4&climate=2:precipitation:agreement:timeline:SSP2-4.5:2029',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const slider = barYear(page);
  await expect(slider).toHaveValue('2029');
  await expect(panel.getByRole('group', { name: 'Climate variable' })).toBeHidden();
  await expect(panel.getByRole('button', { name: /Rainfall/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // The world's warming and emissions are told under Heat (#2404).
  await openTopic(page, 'Heat');
  await openWorldWarming(page);
  await expect(panel).toContainText('No crossing of 1.5°C');
  // The bar plays it: only the story that runs past the bar's end has a Play and a slider
  // (#2061), whichever topic is shown.
  const own = panel.locator('.overshoot');
  for (const control of [
    panel.getByRole('slider', { includeHidden: true }),
    panel.getByRole('button', { name: 'Play', exact: true, includeHidden: true }),
  ]) {
    await expect(control).toHaveCount(1);
    await expect(own.and(control.locator('xpath=ancestor::section[1]'))).toHaveCount(1);
  }
  await (await pathPicker(page)).selectOption('SSP5-8.5');
  await panel.getByRole('button', { name: /4°C.*2075/ }).click();
  await expect(slider).toHaveValue('2085');
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'precipitation:4:agreement',
  );
  await expect(panel.locator('.emissions-chart')).toHaveAttribute('aria-label', /SSP5-8.5 in 2085/);
  await panel.locator('.forcing-chart').scrollIntoViewIfNeeded();
  await expect(slider).toBeInViewport();
  await expect(await pathPicker(page)).toBeInViewport();
  await expect(panel.locator('.concentration-chart')).toHaveAccessibleName(/931 ppm/);
  await expect(panel.locator('.forcing-chart')).toHaveAccessibleName(
    /SSP5-8.5 in 2085, 8\.70 W\/m²/,
  );
  await expect(panel.locator('.climate-emissions')).toContainText('7.51–9.88 W/m²');
  await expect(panel.locator('.climate-emissions')).toContainText('8.48 W/m²');
  await expect(page).toHaveURL(/t=2085-.*timeline:SSP5-8.5:/);
  await page.reload();
  await expect(slider).toHaveValue('2085');
  await expect(topicButton(page, 'Heat')).toHaveAttribute('aria-pressed', 'true');
  await openWorldWarming(page);
  await (await pathPicker(page)).selectOption('SSP1-1.9');
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'precipitation:1.5:agreement',
  );
  await expect(panel.locator('.forcing-chart')).toHaveAccessibleName(
    /SSP1-1.9 in 2085, 2\.52 W\/m²/,
  );
  await expect(panel.locator('.climate-crossings button:disabled')).toHaveCount(3);
  await openVisibleSubject(page, 'Warming levels');
  await expect(panel.getByRole('button', { name: '1.5°C', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('pin a place on the timeline and compare local changes at the same date @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-24,134,4&climate=2:temperature:agreement:timeline:SSP5-8.5:2085',
  );
  await globeRendered(page);
  const plan = page.getByRole('region', { name: 'Location outlook' });
  const heat = plan.locator('.heat-outlook');
  await expect(heat).toContainText('+5.0°C');
  await expect(heat).toContainText('≥80% agree');
  const values = plan.locator('.plan-fields strong');
  await expect(values).toHaveText(['+4.9°C', '−2%']);
  await expect(plan.locator('.annual-map')).toContainText('Annual warming at 4°C');
  const { x, y } = await globeCentre(page);
  await page.mouse.click(x, y);
  await expect(plan).toContainText('Pinned');
  // The colours' key is with the map (#2392): warming's, with its hatching, then rainfall's.
  await expectMapKey(page, 'temperature', [
    '≥10',
    'with the world 4°C warmer than 1850–1900',
    'models disagree',
  ]);
  await plan.getByRole('button', { name: /Rainfall/ }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'precipitation:4:agreement',
  );
  await expectMapKey(page, 'precipitation', ['≤−40%', '≥40%', 'warmer than 1850–1900']);
  await (await pathPicker(page)).selectOption('SSP1-1.9');
  await expect(values).toHaveText(['+1.8°C', '+1%']);
  await expect(heat).toContainText('+2.0°C');
  await expect(plan.locator('.annual-map')).toContainText('Annual rainfall at 1.5°C');
  await expect(page).toHaveURL(/t=2085-.*loc=.*timeline:SSP1-1.9:/);
  await page.reload();
  await expect(plan).toContainText('Pinned');
  await expect(values).toHaveText(['+1.8°C', '+1%']);
  await plan.getByRole('button', { name: 'Unpin' }).click();
  await expect(plan).toContainText('Centre');
  await (await pathPicker(page)).selectOption('SSP3-7.0');
  await expect(heat).toContainText('No 3°C map');
  await expect(heat).toContainText('At 2°C global +2.6°C · At 4°C global +5.0°C');
});

test('compare a coastal pin with the global curve and exclude inland padding @mobile', async ({
  page,
}) => {
  const view = './?layers=futures&climate=2:temperature:agreement:timeline:SSP2-4.5:2045';
  await page.goto(view + '&cam=-34,151,4&loc=-33.87,151.21');
  const panel = page.getByRole('region', { name: 'Location outlook' });
  await expect(panel.locator('.sea-outlook')).toContainText('≈ 17 cm');
  await expect(panel.locator('.atlantic-outlook strong')).toHaveText('−3.2 Sv');
  const late = panel.getByRole('button', { name: /2100.*53 cm/ });
  await expect(late).toContainText('74 km away');
  await late.click();
  await expect(barYear(page)).toHaveValue('2100');
  await expect(panel.locator('.sea-outlook')).toContainText('56 cm');
  await expect(panel.locator('.atlantic-outlook strong')).toHaveText('−6.8 Sv');
  await (await pathPicker(page)).selectOption('SSP1-1.9');
  await expect(panel).toContainText('Regional maps cover');
  await expect(panel.locator('.atlantic-outlook strong')).toHaveText('−3.8 Sv');
  await expect(panel.locator('.sea-snapshots')).toBeHidden();
  await page.goto(view + '&cam=40,-4,4&loc=40,-4');
  await expect(panel.locator('.sea-outlook')).toContainText(
    'No sea-level grid point within 125 km',
  );
  await expect(panel.locator('.sea-snapshots')).toBeHidden();
  await page.goto(view + '&loc=-24,134');
  await expect(panel).toContainText('No sea-level grid point within 125 km');
  await expect(panel.locator('.sea-snapshots')).toBeHidden();
});

test('compare two scenarios through time at one pin, swap the globe and reopen the link @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2100',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const table = panel.getByRole('table', { name: 'Scenario comparison' });
  const year = barYear(page);
  const row = (name: string) =>
    table.getByRole('row').filter({ hasText: name }).locator('td strong');
  await panel.getByRole('button', { name: 'Compare two paths' }).click();
  const assessed = panel.locator('.assessed-warming');
  // The pin's readings are the place's own page; the world's warming is told under Heat (#2404).
  await expect(row('Global milestone')).toHaveText(['2°C', '4°C']);
  await expect(row('Nearby sea')).toHaveText(['53 cm', '80 cm']);
  await expect(row('Atlantic')).toHaveText(['−6.8 Sv', '−8.9 Sv']);
  await openTopic(page, 'Heat');
  await openWorldWarming(page);
  await expect(assessed.locator('summary strong')).toHaveText(['+2.7°C', '+4.4°C']);
  await year.fill('2070');
  await expect(assessed.locator('summary strong')).toHaveText(['+2.35°C', '+3.28°C']);
  await expect(assessed.locator('svg')).toHaveAttribute(
    'aria-label',
    /Intermediate SSP2-4\.5 solid · Very high SSP5-8\.5 dashed/,
  );
  await year.fill('2100');
  await openTopic(page, 'Here');
  await table.getByRole('button', { name: 'Swap scenarios' }).click();
  await expect(year).toHaveValue('2100');
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'temperature:4:agreement',
  );
  await expect(page).toHaveURL(/t=2100-.*timeline:SSP5-8.5::SSP2-4.5/);
  await page.reload();
  await expect(row('Nearby sea')).toHaveText(['80 cm', '53 cm']);
  await expect(panel).toContainText('Pinned');
  await openTopic(page, 'Heat');
  await openWorldWarming(page);
  await expect(assessed.locator('summary strong')).toHaveText(['+4.4°C', '+2.7°C']);
  await openTopic(page, 'Here');
  await panel.getByRole('combobox', { name: 'Compare with' }).selectOption('SSP1-1.9');
  await expect(row('Hottest day').first()).toHaveText('+3.6°C');
  await expect(row('Nearby sea')).toHaveText(['80 cm', '—']);
  await table.getByRole('button', { name: 'Rainfall' }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    'precipitation:4:agreement',
  );
  await panel.getByRole('button', { name: '2050', exact: true }).click();
  await expect(year).toHaveValue('2050');
  await expect(row('Global milestone')).toHaveText(['2°C', '1.5°C']);
  await year.fill('2053');
  await expect(row('Nearby sea')).toHaveText(['—', '—']);
  await panel.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(table).toBeHidden();
  await expect(await pathPicker(page)).toHaveValue('SSP5-8.5');
});

test('two paths compared hang a curtain down the globe, a future on each side (#2405) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?layers=futures&cam=30,10,4&t=2090-06-01T12:00Z&climate=2:temperature:agreement:timeline:SSP1-2.6::SSP5-8.5',
  );
  const globe = page.getByTestId('globe');
  const curtain = page.getByTestId('futures-curtain');
  await test.step('Then each side is named with its path and its map', async () => {
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:1.5:agreement');
    await expect(globe).toHaveAttribute('data-climate-beyond', 'temperature:4:agreement');
    await expect(curtain.locator('.curtain-name strong')).toHaveText([
      'Low path',
      'Very high path',
    ]);
    await expect(curtain.locator('.curtain-name span')).toHaveText(['map at 1.5°C', 'map at 4°C']);
  });
  await test.step('And the globe is paler left of the line than right of it', async () => {
    const line = await curtain.locator('.curtain-line').boundingBox();
    if (line === null) throw new Error('no line');
    // Above the grip and its names, a little either side of the line.
    const y = line.y + line.height * 0.4;
    const beside = (x: number) => meanColour(page, { x, y, width: 20, height: 20 });
    await expect
      .poll(async () => (await beside(line.x - 45)).green - (await beside(line.x + 25)).green)
      .toBeGreaterThan(60);
  });
  await test.step('When the grip is moved, Then the line goes with it', async () => {
    const grip = page.getByRole('slider', { name: 'Curtain between the two paths' });
    const line = curtain.locator('.curtain-line');
    const at = async (): Promise<number> => (await line.boundingBox())?.x ?? Number.NaN;
    const middle = await at();
    await grip.focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(at).toBeLessThan(middle);
    // At either end the finger can still take hold, clear of panels and screen edges.
    const knob = curtain.locator('.curtain-knob');
    for (const key of ['Home', 'End']) {
      await page.keyboard.press(key);
      if (key === 'Home') await expect.poll(at).toBeLessThan(middle - 40);
      else await expect.poll(at).toBeGreaterThan(middle + 40);
      await expect(knob).toBeInViewport({ ratio: 1 });
      const held = await knob.evaluate((node) => {
        const { left, top, width, height } = node.getBoundingClientRect();
        return document.elementFromPoint(left + width / 2, top + height / 2)?.className;
      });
      expect(held).toBe('curtain-grip');
    }
  });
  await test.step('When one path is left, Then the globe is whole again', async () => {
    const panel = page.getByRole('region', { name: 'Climate futures' });
    await panel.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(curtain).toBeHidden();
    await expect(globe).toHaveAttribute('data-climate-beyond', 'off');
  });
  expect(problems).toEqual([]);
});

test('the path is picked in one place, and named in the same words (#2390) @acceptance @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=30,10,4&loc=30,10&t=2050-06-01T12:00Z&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP2-4.5:',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const picker = await pathPicker(page);
  const own = panel.getByRole('combobox', { name: 'Emissions path', exact: true });
  const bar = page.getByTestId('history-path');
  const phone = (await page.locator('.globe-panels[data-position]').count()) > 0;
  // Beside the globe the bar's picker is in view, and the panel has none; on a phone the bar's
  // is folded away, and the sheet keeps one.
  await expect(own).toBeVisible({ visible: phone });
  await expect(bar).toBeVisible({ visible: !phone });
  await expect(picker.locator('option:checked')).toHaveText('Intermediate path');
  await picker.selectOption({ label: 'Very high path' });
  await expect(page).toHaveURL(/timeline:SSP5-8\.5:/);
  // The date's own line names it in the same words.
  if (!phone) await expect(page.locator('.hud-detail')).toContainText('Very high path');
  await expect(page.getByTestId('globe')).toHaveAttribute(
    'data-climate-projection',
    /^temperature:2/,
  );
  // Two paths: the first is named beside the second's picker where the bar picks it.
  await panel.getByRole('button', { name: 'Compare two paths' }).click();
  const second = panel.getByRole('combobox', { name: 'Compare with' });
  await expect(second).toHaveValue('SSP1-2.6');
  await expect(second.locator('option:checked')).toHaveText('Low');
  await expect(panel.locator('.path-name')).toBeVisible({ visible: !phone });
  if (!phone) await expect(panel.locator('.path-name')).toHaveText('Very high');
  await expect(own).toBeVisible({ visible: phone });
  await expect(page).toHaveURL(/timeline:SSP5-8\.5::SSP1-2\.6/);
  // The line of controls fits the panel.
  const row = panel.locator('.scenario-choices');
  expect(await row.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await panel.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(second).toBeHidden();
  await expect(picker).toHaveValue('SSP5-8.5');
});

test('explore later sea levels without moving other projections past 2100 @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('-medium-2150.png')) requests.push(request.url());
  });
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const later = panel.locator('.sea-horizon');
  const grid = later.locator('.horizon-grid');
  await openTopic(page, 'Sea and ice');
  // The topic is a short page (#2404): the question it answers, and its subjects as rows.
  const topic = panel.locator('.topic-page:not([hidden])');
  await expect(topic.getByRole('heading', { name: 'How far will the sea rise?' })).toBeVisible();
  await expect(topic.locator(':scope > details > summary')).toHaveCount(3);
  await expect(panel.locator('.plan-fields')).toBeHidden();
  await expect(later.locator(':scope > summary')).toHaveText('How far could seas rise by 2150?');
  expect(requests).toHaveLength(0);
  await topic.locator('.ocean-plan > summary').click();
  await topic.getByRole('button', { name: /Next in Sea and ice.*2150/ }).click();
  await expect(later.locator(':scope > summary')).toBeFocused();
  // Opened by its name, the row starts at the top of the panel, where its name stays (#2388).
  await expect(later.locator(':scope > summary')).toHaveCSS('position', 'sticky');
  await later.getByText('What if ice sheets lose mass faster?').click();
  await expect(later.locator('.horizon-stress strong')).toHaveText(['0.40 m', '1.61 m', '4.83 m']);
  await expect(grid).toContainText('92 cm (61 to 135)');
  await expect(grid).toContainText('139 cm (96 to 198)');
  expect(requests).toHaveLength(3);
  await expect(grid).toContainText('74 km away');
  // It is given as it is in 2150: no year to pick, and the bar stays where it is (#2182).
  await expect(later.getByRole('slider')).toHaveCount(0);
  await expect(barYear(page)).toHaveValue('2050');
  expect(requests).toHaveLength(3);
});

test('past the paths’ last year, say that they have ended and offer the way back', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&yw=1750,2100&t=2126-07-01T12:00Z',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const globe = page.getByTestId('globe');
  await expect(panel).toContainText('The paths end in 2100');
  await expect(page.locator('.hud-date')).toHaveText('1 July 2126 CE');
  const stops = page.locator('.map-stop');
  await expect(stops).toHaveCount(2);
  const current = page.locator('.map-stop[aria-current="true"]');
  await expect(current).toHaveCount(0);
  await expect(barYear(page)).toHaveValue('2100');
  await expect(barYear(page)).toHaveAttribute('aria-valuetext', /2100 CE.*2126 CE/);
  await expect(globe).not.toHaveAttribute('data-climate-projection', /./);
  await panel.getByRole('button', { name: 'Go to 2100' }).click();
  await expect(page.locator('.hud-date')).toHaveText('1 July 2100 CE · projected');
  await expect(current).toHaveText('2°C');
  await expect(barYear(page)).toHaveAttribute('aria-valuetext', '2100 CE');
  await expect(page).toHaveURL(/loc=-33\.8700,151\.2100/);
  await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:2:agreement');
});

test('see the warmth come back but not the sea, past the end of the bar @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/data/overshoot.json')) requests.push(request.url());
  });
  await page.goto('./?layers=futures&cam=-34,151,4&climate=2:temperature:agreement');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await yearPage(page);
  const bar = await barYear(page).inputValue();
  expect(requests).toHaveLength(0);
  await openStory(page, 'Too warm, then back · to 2300');
  const story = panel.getByRole('region', { name: 'Too warm, then back' });
  const said = story.locator('.overshoot-said');
  await expect(said).toContainText('2150: both paths are 1.5 °C warmer');
  await expect(said).toContainText('still 16 cm higher');
  await story.getByRole('slider').fill('2060');
  await expect(said).toContainText('2.5 °C warmer than 1850–1900, the other 1.8 °C');
  await story.getByRole('button', { name: 'Play' }).click();
  await expect(said).toContainText('2300: both paths are', { timeout: 30_000 });
  expect(requests).toHaveLength(1);
  // The slider is the story's own: the bar has not moved.
  await expect(barYear(page)).toHaveValue(bar);
  // Nothing sticks out sideways on a phone.
  expect(await story.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test('see what London means to raise by when, and go to a step’s year @mobile', async ({
  page,
}) => {
  await page.goto('./?layers=futures&cam=-34,151,4&climate=2:temperature:agreement');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await yearPage(page);
  await barYear(page).fill('2045');
  await openStory(page, 'One city’s plan · London');
  const plan = panel.getByRole('region', { name: 'London’s plan for a rising sea' });
  // Opened by its card, the plan starts at the top of the panel (#2388).
  await expect(plan.locator('p').first()).toBeInViewport({ ratio: 1 });
  await expect(plan.locator('[data-standing="next"]')).toContainText('2050');
  await expect(plan).toContainText('If nothing were raised, by 2045');
  // The plan beside the three paths the regional maps cover.
  await expect(plan.locator('.thames-rises li')).toHaveCount(4);
  await plan.getByRole('button', { name: /^2070/ }).click();
  await expect(barYear(page)).toHaveValue('2070');
  await expect(plan.locator('[data-standing="next"]')).toContainText('2090');
  await expect(plan).toContainText('the Thames Barrier itself falls short');
  // Nothing sticks out sideways on a phone.
  expect(await plan.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  // Far down the plan, its name is still in view, and shuts it (#2388): under the path's picker
  // where that stays over the evidence, and at the very top of what scrolls where the bar
  // picks the path and the panel has no picker to keep (#2390). The year's topics have
  // scrolled away with what was read (#2404).
  const name = panel.locator('.plan-group[open] > summary');
  const controls = panel.locator('.timeline-controls');
  const kept = (await controls.evaluate((node) => getComputedStyle(node).position)) === 'sticky';
  const under = async () => {
    const top = await name.evaluate((node) => node.getBoundingClientRect().top);
    if (kept) return top - (await controls.evaluate((node) => node.getBoundingClientRect().bottom));
    return name.evaluate((node, at) => {
      let scroller = node.parentElement;
      while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY))
        scroller = scroller.parentElement;
      if (!scroller) throw new Error('Nothing scrolls the plan');
      // Flush with the inside of the panel's border: nothing scrolling by shows above it.
      return at - (scroller.getBoundingClientRect().top + scroller.clientTop);
    }, top);
  };
  await plan.getByText('Is it on track?').scrollIntoViewIfNeeded();
  // All of it, to a pixel: flush with the panel's edge, it shares that edge's rounding, and
  // half a pixel is a sixtieth of a name this tall. Where it sits is measured next.
  await expect(name).toBeInViewport({ ratio: 0.95 });
  expect(Math.abs(await under())).toBeLessThan(1);
  await expect(panel.getByRole('group', { name: 'Topics' })).not.toBeInViewport();
  // Shut by its name, the row is put away, and its card on the shelf is where the reader is.
  await name.click();
  await expect(plan).toBeHidden();
  await expect(storyRow(panel, 'One city’s plan · London')).toBeHidden();
  const card = storyCard(panel, 'One city’s plan · London');
  await expect(card).toBeInViewport({ ratio: 1 });
  await expect(card).toBeFocused();
  await expect(panel.getByRole('group', { name: 'Topics' })).toBeInViewport();
});

test('the stories have a shelf, and a place by the Thames offers London’s plan itself (#2394) @acceptance @mobile', async ({
  page,
}, info) => {
  // Beside the globe, the size the card is promised at: a laptop's panel is a few lines tall.
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 1440, height: 900 });
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/thames-areas.json')) requests.push(request.url());
  });
  const at = (place: string) =>
    `./?layers=futures&cam=${place},4&loc=${place}&t=2050-06-01T12:00Z&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP2-4.5:`;
  await page.goto(at('30,10'));
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const shelf = panel.locator('.story-shelf');
  const offer = panel.locator('.story-card.is-offer');
  // The year opens on the place's own topic, of seven (#2404). On a phone they are one line
  // that scrolls sideways; beside the globe, where a mouse does not, they wrap.
  const topics = panel.getByRole('group', { name: 'Topics' });
  await expect(topics.getByRole('button')).toHaveText([
    'Here',
    'Heat',
    'Water',
    'Food',
    'Sea and ice',
    'Living things',
    'Stories',
  ]);
  await expect(topics.getByRole('button', { name: 'Here' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const phone = info.project.name !== 'desktop';
  expect(await topics.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(phone);
  // Away from London the place offers none of the stories as its own.
  await expect(panel.locator('.plan-place')).toBeVisible();
  await expect(offer).toBeHidden();
  // The place's page ends in the questions the other topics answer. The last leads to the
  // stories: their topic is marked, and in view in its row. Their page is the shelf, with the
  // four on it: the plan among them, each with what it answers.
  await panel
    .getByRole('group', { name: 'More about this place' })
    .getByRole('button', { name: /^What does it mean for people\?/ })
    .click();
  const marked = topics.getByRole('button', { name: 'Stories' });
  await expect(marked).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/climateTopic=stories/);
  await expect(marked).toBeFocused();
  // The last in its row: a row scrolls by whole pixels, so in some fonts a fraction of one is cut.
  await expect(marked).toBeInViewport({ ratio: 0.98 });
  await expect(panel.locator('.plan-place')).toBeHidden();
  const cards = shelf.getByRole('button');
  await expect(cards).toHaveText([
    /^Heat and work.*How much work does the heat take\?$/,
    /^One city’s plan · London.*How will one city keep the sea out\?$/,
    /^What could it cost\?.*Why is there no one figure for the harm\?$/,
    /^Too warm, then back · to 2300.*If it cools again, what comes back\?$/,
  ]);
  expect(requests).toHaveLength(0);
  // The shelf is the page: under the question it answers, with no story's row until a card
  // opens one.
  await expect(panel.locator('.topic-page:not([hidden]) .topic-asks')).toHaveText(
    'What does it mean for people?',
  );
  await expect(panel.locator('.topic-page:not([hidden]) > .plan-group:visible')).toHaveCount(0);
  // No card is cut off sideways, on a phone either.
  expect(await shelf.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  // A card opens what its row opens, with the row's name at the top of what is read.
  await cards.filter({ hasText: 'What could it cost?' }).click();
  await expect(panel.locator('.damage-costs')).toContainText('No single figure is given here');
  await expect(storyRow(panel, 'What could it cost?')).toBeInViewport({ ratio: 0.95 });

  // With the pin at London, the plan's card is in view as the panel opens, with the plan's
  // areas as its picture, and says that it is one city's.
  await page.goto(at('51.5,0.1'));
  await expect(offer).toBeInViewport({ ratio: 0.99 });
  await expect(offer).toContainText('One city’s plan · London');
  await expect(offer).toContainText('where one city has planned for a rising sea');
  await expect(offer.locator('.thames-picture path')).toHaveCount(23);
  await expect(offer.locator('.thames-picture')).toBeInViewport({ ratio: 0.99 });
  // The shelf, on its own page, keeps all four.
  await expect(shelf.locator('.story-card')).toHaveCount(4);
  // The picture's areas are fetched once, and the globe keeps the climate's own map.
  expect(requests).toHaveLength(1);
  await expect(page.locator('[data-thames-areas="on"]')).toHaveCount(0);
  // There the estuary is at hand: the card says that it plays the plan on it (#2395).
  await expect(offer).toContainText('Play its 6 steps on the estuary');
});

/** London's plan followed on the estuary (#2395): the step view, and what it is checked by. */
function planSteps(page: Page) {
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const steps = panel.getByRole('region', { name: 'London’s plan, one step at a time' });
  const link = (rest: string, paths: string) =>
    `./?layers=futures&loc=51.5,0.1&yw=1750,2100&climate=2:temperature:agreement:timeline:${paths}&${rest}`;
  return {
    panel,
    steps,
    at: steps.locator('.plan-step-at'),
    /** The sea's rise by 2100 under the step (#2398): the plan's row, then each path's. */
    rises: steps
      .getByRole('list', { name: 'Sea rise by 2100 at the river’s mouth' })
      .getByRole('listitem'),
    next: steps.getByRole('button', { name: 'Next', exact: true }),
    areas: page.locator('[data-thames-areas="on"]'),
    /** On the map: the barrier, what the step does to walls, and the fainter areas' names. */
    barrier: page.locator('.thames-barrier'),
    says: page.locator('.thames-says'),
    fainter: page.locator('.thames-name.is-dim'),
    /** The plan's dates on the years' track (#2397). */
    stops: page.getByRole('group', { name: 'London’s plan: its dates' }),
    /** How many of the stops' years are written, and the least room between two, in pixels. */
    years: () =>
      page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.plan-stop:not([hidden]) .plan-stop-year')]
          .map((year) => year.getBoundingClientRect())
          .filter(({ width }) => width > 0)
          .sort((a, b) => a.left - b.left);
        const rooms = boxes.slice(1).map((box, index) => box.left - (boxes[index]?.right ?? 0));
        return { written: boxes.length, clear: Math.min(...rooms) > 0 };
      }),
    /** Open a pin by the Thames: from afar in a year, or on the estuary at a step of the plan. */
    open: async (rest: string, paths = 'SSP2-4.5:') => {
      // Close up, the ground's finer levels are Histeclipse Earth's: the tests ask nothing of it.
      await serveGround(page, true);
      await page.goto(link(rest, paths));
    },
    /** On a phone: whether the sheet leaves the globe half the screen, with nothing in it to scroll. */
    room: () =>
      page.evaluate(() => {
        const sheet = document.querySelector('.globe-panels');
        if (sheet === null) throw new Error('No sheet');
        const inside = [sheet, ...sheet.querySelectorAll('.globe-panels-list, .climate-panel')];
        return {
          half: sheet.getBoundingClientRect().top >= window.innerHeight / 2,
          scrolls: inside.some((node) => node.scrollHeight > node.clientHeight + 1),
        };
      }),
  };
}

test('play London’s plan on the estuary, a step at a time (#2395) @acceptance @mobile', async ({
  page,
}, info) => {
  // Some 20 s on CI's usual machine, and past the usual 30 on its slower ones.
  test.slow();
  const problems = collectProblems(page);
  const phone = info.project.name === 'mobile';
  const { panel, steps, at, rises, next, areas, barrier, says, fainter, stops, years, open, room } =
    planSteps(page);
  await open('cam=51.5,0.1,4&t=2028-06-01T12:00Z');
  // By the Thames the place's card for the plan plays it: the globe goes to the estuary, the
  // bar to the first step still to come, and the link has the step.
  await panel.locator('.story-card.is-offer').click();
  await expect(at).toHaveText('2030Step 1 of 6');
  await expect(steps.locator('.plan-step-what')).toHaveText(
    'Every option for the barrier is weighed again.',
  );
  await expect(barYear(page)).toHaveValue('2030');
  await expect(page).toHaveURL(/plan=london:1/);
  await expect(areas).toHaveCount(1);
  // The map shows where the step applies (#2396): this one at the barrier, lit, and at no walls.
  await expect(barrier).toHaveText('Thames Barrier');
  await expect(barrier).toHaveClass(/is-lit/);
  await expect(barrier).toBeInViewport();
  await expect(says).toHaveCount(0);
  await expect(fainter).toHaveCount(0);
  await expect(steps.locator('.plan-step-lit')).toBeHidden();
  // The bar tells the plan's time (#2397): its dates are stops on the track, this step's own
  // marked, and the end of the track says that 2120 follows.
  await expect(stops.getByRole('button')).toHaveCount(6);
  await expect(stops.locator('[aria-current="step"]')).toHaveText('2030');
  await expect(stops.getByRole('button', { name: /^2120: step 6 of 6, after/ })).toBeVisible();
  // The panel is the plan's: its heading with Leave, and the year's evidence out of the way.
  await expect(steps.getByRole('heading', { name: 'London’s plan' })).toBeVisible();
  await expect(steps.getByRole('button', { name: 'Leave London’s plan' })).toBeVisible();
  await expect(panel.getByRole('heading', { name: 'Climate futures' })).toBeHidden();
  await expect(panel.locator('.climate-ahead-years')).toBeHidden();
  // The areas' colours are named: in the step on a phone, with the map beside the globe.
  if (phone) await expect(steps.locator('.plan-step-key')).toContainText('tide risk than today');
  else await expect(page.getByTestId('futures-key')).toContainText('London’s plan');
  // What the plan allows for and what the bar's path brings stay on screen together (#2398).
  await expect(rises).toHaveText([
    'Sea rise the plan allows for115 cmby 2100',
    'Intermediate path, here61 cmlikely 41 to 84',
  ]);
  await expect(rises.first()).toBeInViewport({ ratio: 1 });
  await expect(rises.last()).toBeInViewport({ ratio: 1 });
  // On a phone the estuary keeps half the screen, and Next is there without scrolling.
  if (phone) expect(await room()).toEqual({ half: true, scrolls: false });
  // The step starts from its own top, wherever the panel was scrolled to for the card (#2404):
  // its heading is in view with Next, in a laptop's few lines too.
  await expect(steps.getByRole('heading', { name: 'London’s plan' })).toBeInViewport({ ratio: 1 });
  await expect(next).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(at).toHaveText('2040Step 2 of 6');
  await expect(barYear(page)).toHaveValue('2040');
  // 2040 is about the walls downstream: said beside their areas, and the ten others go fainter.
  // Beside the globe the panel says what brighter means; a phone's sheet leaves it to the map.
  await expect(says).toHaveText('Some walls here stand 30 to 60 cm higher');
  await expect(says).toBeInViewport();
  await expect(fainter).toHaveCount(10);
  if (!phone) await expect(steps.locator('.plan-step-lit')).toBeVisible();
  await expect(rises.last()).toBeInViewport({ ratio: 1 });
  if (phone) expect(await room()).toEqual({ half: true, scrolls: false });
  // A tap on a stop goes to its step. Dragged along the bar, the plan is at the last step due.
  await stops.getByRole('button', { name: '2070: step 4 of 6' }).click();
  await expect(at).toHaveText('2070Step 4 of 6');
  await barYear(page).fill('2035');
  await expect(at).toHaveText('2030Step 1 of 6');
  await barYear(page).fill('2045');
  await expect(at).toHaveText('2040Step 2 of 6');
  await expect(stops.locator('[aria-current="step"]')).toHaveText('2040');
  await expect(page).toHaveURL(/plan=london:2/);
  // Every year has room whole beside the globe. On a phone 390 px wide the five on the track
  // are written short but the step's own, clear of one another, and the sheet is no higher.
  if (phone) await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(years).toEqual({ written: phone ? 5 : 6, clear: true });
  if (phone) expect(await room()).toEqual({ half: true, scrolls: false });
  expect(problems).toEqual([]);
});

test('a link opens London’s plan on its step, which goes on to the last, and to the whole plan (#2395) @mobile', async ({
  page,
}, info) => {
  const phone = info.project.name === 'mobile';
  // With less motion asked for, the view cuts to the estuary: no flight to wait for.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { panel, steps, at, rises, next, areas, open, room } = planSteps(page);
  // The link has Compare on: the plan's rise has both paths' beside it (#2398).
  await open('cam=51.49,0.2,1.045&t=2070-06-01T12:00Z&plan=london:4', 'SSP2-4.5::SSP5-8.5');
  await expect(at).toHaveText('2070Step 4 of 6');
  await expect(areas).toHaveCount(1);
  await expect(rises).toHaveText([
    /^Sea rise the plan allows for115 cm/,
    /^Intermediate path, here61 cm/,
    'Very high path, here80 cmlikely 57 to 112',
  ]);
  await expect(rises.last()).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(at).toHaveText('2090Step 5 of 6');
  await expect(barYear(page)).toHaveValue('2090');
  // The last step is past the bar's end: it is told, and the bar stays.
  await next.click();
  await expect(at).toHaveText('2120Step 6 of 6');
  await expect(steps.locator('.plan-step-what')).toContainText('The bar stays at 2100.');
  await expect(barYear(page)).toHaveValue('2100');
  await expect(next).toBeDisabled();
  if (phone) expect(await room()).toEqual({ half: true, scrolls: false });
  await steps.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(at).toHaveText('2090Step 5 of 6');
  // The whole plan: the year's evidence is back, with the plan's row open at its name, and
  // the estuary still on the globe.
  await steps.getByRole('button', { name: 'The whole plan' }).click();
  await expect(steps).toBeHidden();
  const plan = panel.getByRole('region', { name: 'London’s plan for a rising sea' });
  await expect(storyRow(panel, 'One city’s plan · London')).toBeInViewport({ ratio: 0.95 });
  await expect(plan).toContainText('Tap a year to go there.');
  await expect(barYear(page)).toHaveValue('2090');
  await expect(page).not.toHaveURL(/plan=/);
  await expect(areas).toHaveCount(1);
  // From the row the plan is played on from the bar's year, and left for it.
  await plan.getByRole('button', { name: 'Play the plan’s 6 steps on the estuary' }).click();
  await expect(at).toHaveText('2120Step 6 of 6');
  await steps.getByRole('button', { name: 'Leave London’s plan' }).click();
  await expect(steps).toBeHidden();
  await expect(barYear(page)).toHaveValue('2090');
  await expect(plan).toBeVisible();
});

test('a tap on the estuary names the area and says its aim, with the plan’s other questions below (#2398) @acceptance @mobile', async ({
  page,
}, info) => {
  // Some 20 s on CI's usual machine, and past the usual 30 on its slower ones.
  test.slow();
  const phone = info.project.name === 'mobile';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { steps, at, areas, open, room } = planSteps(page);
  await open('cam=51.49,0.2,1.045&t=2040-06-01T12:00Z&plan=london:2');
  await expect(at).toHaveText('2040Step 2 of 6');
  await expect(areas).toHaveCount(1);
  // The pin the plan was opened with is a place, not a question: nothing is asked yet.
  const asked = steps.locator('.plan-step-asked');
  const key = steps.locator('.plan-step-key');
  await expect(asked).toBeHidden();
  // A tap puts the pin, and the link has its place: two taps tell where the map is on screen.
  const tap = async (x: number, y: number) => {
    const before = page.url();
    await page.mouse.click(x, y);
    await expect(page).not.toHaveURL(before);
    const [latitude = 0, longitude = 0] = (/loc=([-\d.]+),([-\d.]+)/.exec(page.url()) ?? [])
      .slice(1)
      .map(Number);
    return { x, y, latitude, longitude };
  };
  const centre = await globeCentre(page);
  const here = await tap(centre.x, centre.y);
  const there = await tap(centre.x + 60, centre.y - 30);
  const east = 60 / (there.longitude - here.longitude);
  const north = -30 / (there.latitude - here.latitude);
  const spot = (latitude: number, longitude: number) =>
    [
      here.x + (longitude - here.longitude) * east,
      here.y + (latitude - here.latitude) * north,
    ] as const;
  // Canvey Island: named beside the pin, and under the step with what the plan aims for there.
  await tap(...spot(51.524, 0.567));
  await expect(asked).toHaveText('Canvey Island · The same risk as today');
  await expect(page.locator('.thames-asked')).toHaveText('Canvey Island');
  await expect(page.locator('.thames-asked')).toBeInViewport();
  // On a phone the answer has the key's line: the estuary keeps its half, and nothing scrolls.
  if (phone) {
    await expect(key).toBeHidden();
    expect(await room()).toEqual({ half: true, scrolls: false });
  }
  // A tap off the plan's areas asks nothing.
  await tap(...spot(51.3, 0.2));
  await expect(asked).toBeHidden();
  if (phone) await expect(key).toBeVisible();
  // One level down, the plan's other questions: beside the globe under the step, and on a
  // phone once the sheet is opened whole.
  const more = steps.locator('.plan-step-more summary');
  if (phone) {
    await expect(more.first()).toBeHidden();
    await page.getByRole('button', { name: 'Expand', exact: true }).click();
  }
  await expect(more).toHaveText([
    'What could replace the barrier?',
    'What stays at risk?',
    'What does it cost?',
    'Is it on track?',
  ]);
  await more.nth(2).click();
  await expect(steps.locator('.plan-step-more')).toContainText('£16.2 billion');
});

test('leaving London’s plan, by Leave or the browser’s Back, puts back the year and the view (#2395) @mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { panel, steps, at, areas, open } = planSteps(page);
  await open('cam=51.5,0.1,4&t=2035-06-01T12:00Z');
  await panel.locator('.story-card.is-offer').click();
  // 2030's step has come by 2035: the first still to come is 2040's.
  await expect(at).toHaveText('2040Step 2 of 6');
  await expect(areas).toHaveCount(1);
  // The bar shows the years ahead alone, so the plan's dates have room on its track (#2397).
  await expect(barYear(page)).not.toHaveAttribute('min', '1750');
  // The link takes the estuary within half a second (urlSync.ts): the reader's pause, here.
  await expect(page).toHaveURL(/cam=51\.4900,0\.2000,1\.0\d+.*plan=london:2/);
  // Going there was one step in the browser's history: Back leaves, and Forward returns.
  await page.goBack();
  await expect(steps).toBeHidden();
  await expect(barYear(page)).toHaveValue('2035');
  await expect(barYear(page)).toHaveAttribute('min', '1750');
  await expect(areas).toHaveCount(0);
  await page.goForward();
  await expect(at).toHaveText('2040Step 2 of 6');
  await expect(areas).toHaveCount(1);
  // Leave: the year, the years shown and the view from before Play, and the panel as it was.
  await steps.getByRole('button', { name: 'Leave London’s plan' }).click();
  await expect(steps).toBeHidden();
  await expect(barYear(page)).toHaveValue('2035');
  await expect(barYear(page)).toHaveAttribute('min', '1750');
  await expect(page).toHaveURL(/cam=51\.5000,0\.1000,4\.00/);
  await expect(page).not.toHaveURL(/plan=/);
  await expect(areas).toHaveCount(0);
  await expect(panel.getByRole('heading', { name: 'Climate futures' })).toBeVisible();
  await expect(panel.locator('.story-card.is-offer')).toBeVisible();
});

test('fly to the areas London protects more or less, and see where the pin is @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/thames-areas.json')) requests.push(request.url());
  });
  await serveGround(page, true);
  await page.goto('./?layers=futures&cam=51,0,4&loc=51.522,0.58&climate=2:temperature:agreement');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await yearPage(page);
  await openTopic(page, 'Here');
  // The pin is in the plan's areas: the place offers the plan, with the areas as its picture
  // (#2394). They are fetched for that, once, and the globe keeps the climate's own map.
  await expect(panel.locator('.story-card.is-offer .thames-picture')).toBeVisible();
  expect(requests).toHaveLength(1);
  await openStory(page, 'One city’s plan · London');
  const plan = panel.getByRole('region', { name: 'London’s plan for a rising sea' });
  await expect(plan).toContainText('Your pin is in Canvey Island: the same risk as today.');
  await expect(page.locator('[data-thames-areas="on"]')).toHaveCount(0);
  // The way to the map is in view as the plan opens, with nothing to scroll past (#2391).
  const see = plan.getByRole('button', { name: 'See the plan’s 23 areas from above' });
  await expect(see).toBeInViewport({ ratio: 1 });
  await see.click();
  await expect(page.locator('[data-thames-areas="on"]')).toHaveCount(1);
  await expect(page.locator('.thames-name:visible').first()).toBeVisible();
  // The areas' three colours are keyed with the map (#2392).
  await expectMapKey(page, 'areas', ['London’s plan', 'less risk', 'the same', 'more risk']);
  await plan.getByText('Less risk than today').click();
  await plan.getByRole('button', { name: 'Greenwich' }).click();
  await expect(page.locator('.thames-name', { hasText: 'Greenwich' })).toBeVisible();
  // Shut, and the climate's own map is back.
  await storyRow(panel, 'One city’s plan · London').click();
  await expect(page.locator('[data-thames-areas="on"]')).toHaveCount(0);
  expect(requests).toHaveLength(1);
});

test('see the hours of work heat takes at the pin, on the map of the level passed (#2060) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // Histeclipse Earth's own files, as published: the tests ask nothing of the live site.
  const { levels } = JSON.parse(readFileSync('e2e/fixtures/heat-work/heat-work.json', 'utf8')) as {
    levels: { picture: [number, number, string] }[];
  };
  const requests: string[] = [];
  await page.route(/histeclipse-earth\/releases\//, async (route) => {
    const path = new URL(route.request().url()).pathname;
    requests.push(path);
    const level = levels.find(({ picture }) => path.endsWith(picture[2] + '.webp'));
    const name = level ? `${String(level.picture[0])}.webp` : path.slice(path.lastIndexOf('/') + 1);
    await route.fulfill({
      contentType: name.endsWith('.webp') ? 'image/webp' : 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/heat-work/' + name),
    });
  });
  await page.goto('./?layers=futures&cam=20,80,4&loc=28.6,77.2&climate=2:temperature:agreement');
  const globe = page.getByTestId('globe');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await yearPage(page);
  await barYear(page).fill('2045');
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:1.5/);
  expect(requests).toHaveLength(0);
  await openStory(page, 'Heat and work');
  const story = panel.getByRole('region', { name: 'Heat and work' });
  await expect(story.locator('.heat-bars strong')).toHaveText([
    '256 hours',
    '381 hours',
    '544 hours',
    '745 hours',
  ]);
  await expect(globe).toHaveAttribute('data-heat-work', 'on');
  await expect(globe).toHaveAttribute('data-climate-projection', 'off');
  // The hours' colours and their ends are keyed with the map (#2392).
  await expectMapKey(page, 'hours', ['Hours of heavy work lost to heat a year', '1,500']);
  // The bar's row puts another map in its place, and the hours' row shuts and opens with it (#2403).
  const open = panel.locator('.plan-group[open] > summary', { hasText: 'Heat and work' });
  await pickMap(page, 'Warming');
  await expect(globe).toHaveAttribute('data-heat-work', 'off');
  await expect(open).toHaveCount(0);
  // Picked on the bar from another topic, the hours are told on the stories' page (#2404).
  await openTopic(page, 'Water');
  await pickMap(page, 'Work hours');
  await expect(globe).toHaveAttribute('data-heat-work', 'on');
  await expect(open).toBeVisible();
  await expect(
    panel.getByRole('group', { name: 'Topics' }).getByRole('button', { name: 'Stories' }),
  ).toHaveAttribute('aria-pressed', 'true');
  // No map for 1.5°C: the study's present stays until 2°C is passed.
  await expect(story.locator('.is-shown')).toContainText('2001–2020');
  await barYear(page).fill('2075');
  await expect(story.locator('.is-shown')).toContainText('2°C');
  expect(await story.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  // Shut, and the climate's own map is back.
  await storyRow(panel, 'Heat and work').click();
  await expect(globe).toHaveAttribute('data-heat-work', 'off');
  await expect(globe).toHaveAttribute('data-climate-projection', /^temperature:2/);
  expect(requests).toHaveLength(6);
  expect(problems).toEqual([]);
});

test('follow 20-year warming through the gap between fixed periods @mobile', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/warming-series.json')) requests.push(request.url());
  });
  await page.goto('./?layers=futures&cam=-34,151,4&climate=2:temperature:agreement');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  // A link with no page opens on the levels, as it always has: a subject of Heat's now (#2404).
  const back = panel.getByRole('button', { name: 'Back to Heat' });
  await expect(back).toBeVisible();
  await expect(panel.getByRole('heading', { name: 'Warming levels', exact: true })).toBeVisible();
  expect(requests).toHaveLength(0);
  await back.click();
  await expect(topicButton(page, 'Heat')).toHaveAttribute('aria-pressed', 'true');
  await openWorldWarming(page);
  const year = barYear(page);
  await year.fill('2070');
  const summary = panel.locator('.assessed-warming summary');
  await expect(summary).toContainText('+2.35°C');
  await summary.click();
  const graph = panel.locator('.warming-trend');
  await expect(graph.locator('svg')).toBeVisible();
  await expect(graph.locator('svg')).toHaveAttribute('aria-label', /SSP2-4.5 solid/);
  await year.fill('2099');
  await expect(summary).toContainText('+2.75°C');
  await year.fill('2100');
  await expect(summary).toContainText('2081–2100');
  await expect(graph).toContainText('Curves end in 2099');
  expect(requests).toHaveLength(1);
});

test('compare seasonal changes for a coastal pin without reloading its region @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/climate-regions/')) requests.push(path);
  });
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Water');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const region = panel.locator('.regional-plan');
  const toggle = region.locator('summary').first();
  await expect(toggle).toBeVisible();
  expect(requests).toHaveLength(0);
  await toggle.click();
  await expect(region).toContainText('Eastern Australia');
  await expect(region).toContainText('−11.1 mm');
  await region
    .getByRole('combobox', { name: 'Months for regional comparison' })
    .selectOption('Dec–Feb');
  await expect(region.locator('.regional-grid strong')).toHaveText([
    'Intermediate SSP2-4.5',
    '+1.2°C',
    '−6.3 mm',
    'Very high SSP5-8.5',
    '+1.6°C',
    '+12.9 mm',
  ]);
  await expect(region).toContainText('15/32 wetter');
  await expect(region).toContainText('18/33 wetter');
  await panel.getByRole('combobox', { name: 'Compare with' }).selectOption('SSP1-1.9');
  await expect(region).toContainText('Unavailable');
  await expect(region).toContainText('−6.3 mm');
  const year = barYear(page);
  await year.fill('2070');
  await expect(region).toContainText('outside the three windows');
  await region.getByRole('button', { name: '2081–2100' }).click();
  await expect(year).toHaveValue('2090');
  await toggle.click();
  await toggle.click();
  await expect(region.locator('.regional-grid')).toBeVisible();
  expect(requests).toEqual([
    '/data/climate-regions/index.json',
    '/data/climate-regions/series/EAU.json',
  ]);
});

test('compare historical and projected heat at a land pin, only on demand @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path.includes('/heat-exposure/') || path.includes('/heat-population/')) requests.push(path);
  });
  await page.goto(
    './?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Heat');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const heat = panel.locator('.heat-exposure');
  const toggle = heat.locator('summary').first();
  await expect(toggle).toBeVisible();
  expect(requests).toHaveLength(0);
  await toggle.click();
  const table = heat.getByRole('table', { name: 'Heat exposure' });
  const values = (name: string) =>
    table.getByRole('row').filter({ hasText: name }).locator('strong');
  await expect(heat).toContainText('23°N 90°E · 2040–2059');
  await expect(values('Days ≥35°C')).toHaveText(['28.6', '42.2', '55.2']);
  await expect(values('Days ≥40°C')).toHaveText(['0.1', '0.4', '0.6']);
  await expect(values('Nights >20°C')).toHaveText(['240.0', '255.6', '261.0']);
  await expect(values('Heat index')).toHaveText(['89.1', '165.0', '178.9']);
  await expect(values('Heatwaves')).toHaveText(['2.2', '6.1', '6.6']);
  await expect(values('Days per wave')).toHaveText(['2.5', '5.3', '6.4']);
  const health = heat.locator('.heat-health');
  expect(requests).toHaveLength(2);
  await health.locator('summary').click();
  await expect(health.locator('.population-count').first()).toHaveText('Unavailable');
  await expect(health.locator('strong').last()).toHaveText('2.88B person-days');
  const group = health.getByLabel('Population assumption');
  await group.selectOption('fixed');
  await expect(health.locator('.population-count').last()).toHaveText('14.8M residents');
  await expect(health.locator('strong').last()).toHaveText('2.64B person-days');
  await group.selectOption('1000');
  await expect(health.locator('strong')).toHaveText(['165K person-days', '179K person-days']);
  await group.selectOption('10000');
  await expect(health.locator('strong')).toHaveText(['1.65M person-days', '1.79M person-days']);
  const year = barYear(page);
  await year.fill('2100');
  await expect(table).toBeHidden();
  await expect(health).toBeHidden();
  await heat.getByRole('button', { name: 'Show 2080–2099' }).click();
  await expect(group).toHaveValue('10000');
  await expect(year).toHaveValue('2090');
  await expect(values('Days per wave').last()).toHaveText('23.6');
  await panel.getByRole('combobox', { name: 'Compare with' }).selectOption('SSP1-1.9');
  await expect(table).toContainText('Very low SSP1-1.9');
  await expect(page).toHaveURL(/t=2090-.*loc=23.*timeline:SSP2-4.5::SSP1-1.9/);
  expect(requests).toEqual([
    '/data/heat-exposure/index.json',
    '/data/heat-exposure/tiles/5-13.bin',
    '/data/heat-population/index.json',
    '/data/heat-population/tiles/3-9.bin',
  ]);
});

test('keep the region and historical rainfall deficits while changing years and pathways @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-33.87,151.21,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Water');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const drought = panel.locator('.rain-deficits');
  const toggle = drought.locator('summary').first();
  await toggle.click();
  const table = drought.getByRole('table', { name: 'Regional rainfall deficits' });
  const rate = table.getByRole('row').filter({ hasText: 'Events per decade' });
  await expect(drought).toContainText('Eastern Australia · 2040–2059');
  await expect(rate.locator('strong')).toHaveText(['4.5', '6.5', '6.5']);
  await barYear(page).fill('2090');
  await expect(rate.locator('strong').last()).toHaveText('7.5');
  await panel.getByRole('combobox', { name: 'Compare with' }).selectOption('SSP1-1.9');
  await expect(table.locator('[aria-label="Unavailable"]')).toHaveCount(3);
  await expect(drought).toContainText('Eastern Australia · 2080–2099');
  await toggle.click();
  await expect(table).toBeHidden();
  await expect(page).toHaveURL(/t=2090-.*loc=-33.*timeline:SSP2-4.5::SSP1-1.9/);
});

test('compare intense rain and long dry spells on one timeline @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Water');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const rain = panel.locator('.rain-extremes');
  await rain.locator('summary').first().click();
  const values = (label: string) =>
    rain.getByRole('row').filter({ hasText: label }).locator('strong');
  await expect(values('Wettest day')).toHaveText(['62.8', '65.3', '67.6']);
  await expect(values('Wettest 5 days')).toHaveText(['173.7', '185.3', '192.5']);
  await expect(values('Days ≥20 mm')).toHaveText(['21.6', '23.1', '23.5']);
  await expect(values('Longest dry spell')).toHaveText(['47.0', '49.9', '47.5']);
  await barYear(page).fill('2090');
  await expect(values('Wettest day').last()).toHaveText('74.3');
  await expect(values('Longest dry spell').last()).toHaveText('48.7');
  await rain.locator('summary').last().click();
  await expect(rain).toContainText('10% chance');
});

test('explore fire weather without changing the pin or the IPCC assessment period @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname;
    if (path.includes('/fire-weather/')) requests.push(path);
  });
  await page.goto(
    './?layers=futures&cam=-33.87,151.21,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const fire = panel.locator('.fire-weather');
  const summary = fire.locator('summary').first();
  await expect(summary).toBeVisible();
  expect(requests).toHaveLength(0);
  await summary.click();
  await expect(fire).toContainText('Eastern Australia · Fire weather · increase (high confidence)');
  await expect(fire).toContainText('33.75°S 151.25°E · 2040–2059');
  const values = fire.locator('td strong');
  await expect(values).toHaveText(['23.0', '28.4', '25.5', '4.6', '7.3', '8.5']);
  await barYear(page).fill('2090');
  await expect(values.last()).toHaveText('12.8');
  await expect(fire).toContainText('mid-century');
  await summary.click();
  await openTopic(page, 'Water');
  await panel.locator('.rain-deficits summary').first().click();
  await expect(panel.locator('.rain-deficits')).toContainText(
    'Hydrological drought · low confidence',
  );
  await expect(page).toHaveURL(/t=2090-.*loc=-33.*timeline:SSP2-4.5::SSP5-8.5/);
  expect(requests).toEqual(['/data/fire-weather/index.json', '/data/fire-weather/tiles/4-11.bin']);
});

test('distinguish Caribbean storms from basin totals and global warming milestones @mobile', async ({
  page,
}) => {
  const files: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/climate-regions/')) files.push(path);
  });
  await page.goto(
    './?layers=futures&cam=18,-66,4&loc=18,-66&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Water');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const storms = panel.locator('.storm-plan');
  const toggle = storms.locator('summary').first();
  await expect(toggle).toBeVisible();
  expect(files).toHaveLength(0);
  await toggle.click();
  await expect(storms).toContainText('Caribbean · 2041–2060');
  await expect(storms).toContainText('Fewer cyclones overall');
  await expect(storms).toContainText('North Atlantic · Low confidence');
  const world = storms.locator('.global-cyclones');
  await world.locator('summary').click();
  await expect(world.locator('strong')).toHaveText([
    'Intermediate SSP2-4.5 · 1.5°C',
    'Very high SSP5-8.5 · 2°C',
  ]);
  const year = barYear(page);
  await year.fill('2070');
  await expect(world).toContainText('No 3°C estimate');
  await year.fill('2090');
  await expect(world.locator('strong')).toHaveText([
    'Intermediate SSP2-4.5 · 2°C',
    'Very high SSP5-8.5 · 4°C',
  ]);
  await storms.getByRole('button', { name: 'Show 2050' }).click();
  await expect(year).toHaveValue('2050');
  await expect(page).toHaveURL(/t=2050-.*loc=18.*timeline:SSP2-4.5::SSP5-8.5/);
  await toggle.click();
  await expect(world).toBeHidden();
  expect(files).toEqual(['/data/climate-regions/index.json']);
});

test('connect coastal storms with nearby sea levels and keep inland gaps explicit @mobile', async ({
  page,
}) => {
  const view = './?layers=futures&climate=2:temperature:agreement:timeline:SSP2-4.5:2045:SSP1-1.9';
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const storms = panel.locator('.storm-plan');
  const coast = storms.locator('.storm-flood');
  await page.goto(view + '&cam=-34,151,4&loc=-33.87,151.21');
  await openTopic(page, 'Water');
  await storms.locator('summary').first().click();
  await expect(storms).toContainText('Eastern Australia');
  await expect(storms).toContainText('Low confidence in the direction');
  await coast.locator(':scope > summary').click();
  await expect(coast).toContainText('Nearby maps cover 2050 and 2100');
  await coast.getByRole('button', { name: 'View 2100' }).click();
  await expect(coast).toContainText('53 cm');
  const worldwide = coast.locator('.coast-frequency');
  await expect(worldwide).toContainText('325×');
  await expect(worldwide).toContainText('Pathway unavailable');
  await worldwide.locator('summary').click();
  await expect(worldwide).toContainText('land elevation datum');
  await expect(coast).toContainText('34°S 152°E · 74 km away');
  await expect(coast).toContainText('No nearby map for this pathway');
  await expect(page).toHaveURL(/t=2100-.*loc=-33.*timeline:SSP2-4.5::SSP1-1.9/);
  await page.goto(view.replace('2045', '2050') + '&cam=-24,134,4&loc=-24,134');
  await openTopic(page, 'Water');
  await storms.locator('summary').first().click();
  await expect(storms).toContainText('Central Australia');
  await expect(storms).toContainText('Regional cyclone projection unavailable');
  await coast.locator(':scope > summary').click();
  await expect(coast).toContainText('No sea-level grid point within 125 km');
  await expect(coast).not.toContainText('53 cm');
  await expect(worldwide).toContainText('Worldwide tide gauges · 2050');
  await expect(worldwide).toContainText('22×');
  await expect(worldwide).not.toContainText('325×');
});

test('follow regional flood studies without switching the pinned scenarios @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=48,2,4&loc=48,2&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Water');
  const river = page.locator('.river-evidence');
  await river.locator('summary').click();
  await expect(river).toContainText('West & Central Europe');
  await expect(river).toContainText('RCP8.5');
  await expect(river).toContainText('+10% in 2041–2060');
  await river.getByRole('button', { name: '2081–2100' }).click();
  await expect(river).toContainText('+18% in 2081–2100');
  await expect(page).toHaveURL(/t=2090-.*loc=48\.0000,2\.0000.*timeline:SSP2-4\.5::SSP5-8\.5/);
  await river.getByRole('button', { name: '2041–2060' }).click();
  await expect(river).toContainText('+10% in 2041–2060');
  await river.locator('summary').click();
  await expect(barYear(page)).toHaveValue('2050');
});

test('explore Mediterranean seasonal water supply at one inland pin @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=40,-4,4&loc=40,-4&climate=2:temperature:agreement:timeline:SSP3-7.0:2050:SSP1-2.6',
  );
  await openTopic(page, 'Water');
  const region = page.locator('.regional-plan');
  await region.locator('summary').first().click();
  const water = region.locator('.water-supply');
  await water.locator('summary').click();
  await expect(water).toContainText('less in the Mediterranean');
  await water.getByRole('button', { name: 'View 2090' }).click();
  await expect(water).toContainText('40–60%');
  const season = region.getByRole('combobox', { name: 'Months for regional comparison' });
  await season.selectOption('Dec–Feb');
  await expect(water).toContainText('October–March runoff falls by over 20%');
  await expect(water).toContainText('Less runoff in both half-years');
  await region.getByRole('button', { name: '2041–2060' }).click();
  await expect(water).not.toContainText('40–60%');
  await expect(season).toHaveValue('Dec–Feb');
  await expect(page).toHaveURL(/t=2050-.*loc=40\.0000,-4\.0000.*timeline:SSP3-7\.0::SSP1-2\.6/);
});

test('keep the gauge distinct from the ocean grid at Sydney and clear estimates inland @mobile', async ({
  page,
}) => {
  const view = './?layers=futures&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP3-7.0';
  const calls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/coast-gauges/')) calls.push(r.url());
  });
  await page.goto(view + '&cam=-34,151,4&loc=-33.87,151.21');
  await openTopic(page, 'Sea and ice');
  const panel = page.locator('.gauge-plan');
  await expect(panel).toBeVisible();
  expect(calls).toHaveLength(0);
  await panel.locator('summary').click();
  await expect(panel).toContainText('Fort Denison');
  await expect(panel).toContainText('+19.6 cm');
  await expect(panel).toContainText('98.8×');
  await expect(panel).toContainText('Pathway unavailable');
  await panel.getByRole('button', { name: '2100' }).click();
  await expect(panel).toContainText('47.2 per year');
  await expect(page).toHaveURL(/t=2100-.*loc=-33.*timeline:SSP2-4.5::SSP3-7.0/);
  expect(calls).toHaveLength(1);
  await page.goto(view + '&cam=-24,134,4&loc=-24,134');
  await openTopic(page, 'Sea and ice');
  await panel.locator('summary').click();
  await expect(panel).toContainText('No tide gauge within 50 km');
  await expect(panel).not.toContainText('Fort Denison');
});

test('compare Niger basin water and annual peaks without refetching the tile @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/watergap/')) requests.push(r.url());
  });
  const view = './?layers=futures&climate=2:temperature:agreement:timeline:SSP1-2.6:2050:SSP3-7.0';
  await page.goto(view + '&cam=13,2,4&loc=13.51,2.12');
  await openTopic(page, 'Water');
  const water = page.locator('.inland-plan');
  await expect(water).toBeVisible();
  expect(requests).toHaveLength(0);
  await water.locator('summary').first().click();
  await expect(water).toContainText('13.25°N 2.25°E');
  const seasonal = water.getByRole('table', { name: 'Seasonal water' });
  await expect(seasonal).toContainText('743');
  await expect(water.getByRole('table', { name: 'Annual peaks' })).toBeVisible();
  await water.getByRole('combobox').selectOption('Jun–Aug');
  await expect(seasonal).toContainText('1850');
  await water.getByRole('button', { name: '2070' }).click();
  await expect(water).toContainText('Peak comparisons cover');
  await expect(water).toContainText('Jun–Aug · 2061–2080');
  await water.getByRole('button', { name: '2090' }).click();
  await expect(water).toContainText('Annual river peaks · 2081–2100');
  await expect(page).toHaveURL(/t=2090-.*loc=13\.5100,2\.1200.*timeline:SSP1-2\.6::SSP3-7\.0/);
  expect(requests).toHaveLength(2);
  await page.goto(view + '&cam=0,-154,4&loc=0,-154');
  await openTopic(page, 'Water');
  await water.locator('summary').first().click();
  await expect(water).toContainText('No land sample here');
  await expect(water.locator('table')).toHaveCount(0);
});

test('a path with no estimate says so first, and one tap goes to a path that has one (#2393) @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=13,2,4&loc=13.51,2.12&climate=2:temperature:agreement:timeline:SSP2-4.5:2050',
  );
  await openTopic(page, 'Water');
  const water = page.locator('.inland-plan');
  await water.locator('summary').first().click();
  const note = water.locator('.other-paths');
  await expect(note).toContainText('No estimate on the Intermediate path. See it on:');
  // It is the first thing in the row, before the place, the years and the tables.
  expect(await note.evaluate((node) => node.previousElementSibling?.tagName)).toBe('SUMMARY');
  // The path has no column of dashes: only the reference years are given.
  const columns = water.getByRole('table', { name: 'Seasonal water' }).locator('thead th');
  await expect(columns).toHaveText(['Metric', '1995–2014']);
  await note.getByRole('button', { name: 'High path', exact: true }).click();
  await expect(page).toHaveURL(/t=2050-.*timeline:SSP3-7\.0:/);
  await expect(note).toBeHidden();
  await expect(columns).toHaveText(['Metric', '1995–2014', 'High SSP3-7.0']);
  // The bar's picker went with it: there is one path on the page.
  await expect(page.locator('.timeline-controls select').first()).toHaveValue('SSP3-7.0');
});

test('try a rise and compare warming outcomes at the same coast, then resume the path @mobile', async ({
  page,
}) => {
  // Two globe loads, a history traversal and several full resolution coastal redraws.
  test.slow();
  const problems = collectProblems(page);
  await page.goto(
    './?layers=futures&cam=10,106,1.3&loc=10,106&t=2075-06-01T12:00Z&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP2-4.5::SSP5-8.5',
  );
  await openSubject(page, 'Sea and ice', 'Coasts');
  const view = page.getByRole('region', { name: 'Projected coastlines' });
  const button = (name: string) => view.getByRole('button', { name, exact: true });
  await button('Try a rise').click();
  const slider = view.getByRole('slider', { name: 'Global sea-level rise' });
  await expect(slider).toHaveValue('50');
  await button('200').click();
  await expectMapKey(page, 'coasts', ['What if +200 cm', 'Reference', 'New water']);
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(page).toHaveURL(/coasts:SSP2-4.5::SSP5-8.5:201cm/);
  await page.reload();
  await expect(slider).toHaveValue('201');
  await expectMapKey(page, 'coasts', ['What if +201 cm']);
  await button('By warming').click();
  await button('3°C').click();
  await expectMapKey(page, 'coasts', ['3°C · 2100 · +61 cm (50–81)']);
  await button('2050').click();
  await expect(view).toContainText('Global median 21 cm · likely 18 to 27 cm');
  await expect(page).toHaveURL(/3C-2050/);
  await expect(barYear(page)).toHaveValue('2075');
  await page.goBack();
  await expect(slider).toHaveValue('201');
  await button('Projection').click();
  await expect(view).toContainText('2075 · Intermediate path');
  await button('Try a rise').click();
  await barYear(page).fill('2050');
  await expect(view).toContainText('2050 · Intermediate path');
  await page.getByRole('button', { name: 'Back to Sea and ice' }).click();
  await expect(topics(page).getByRole('button', { name: 'Sea and ice' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page).toHaveURL(/timeline:SSP2-4.5::SSP5-8.5/);
  const returned = new URL(page.url()).searchParams;
  expect(returned.get('loc')?.split(',').map(Number)).toEqual([10, 106]);
  expect(returned.get('cam')?.split(',').map(Number)).toEqual([10, 106, 1.3]);
  expect(problems).toEqual([]);
});

test('trace the projected coastline and return to the pinned timeline @mobile', async ({
  page,
}) => {
  const files: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('shelf/today.webp')) files.push(r.url());
  });
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&climate=2:temperature:agreement:timeline:SSP2-4.5:2100:SSP5-8.5',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const view = panel.getByRole('region', { name: 'Projected coastlines' });
  // The coasts are a subject of the sea's, and have the panel while they are open (#2404).
  await openTopic(page, 'Sea and ice');
  const coasts = panel.getByRole('button', { name: /^Coasts · / });
  await expect(coasts).toBeVisible();
  expect(files).toHaveLength(0);
  await coasts.click();
  await expect(panel.getByRole('heading', { name: 'Coasts', exact: true })).toBeVisible();
  await expect(topics(page)).toBeHidden();
  await expect(view).toContainText('2100 · Intermediate path');
  await expect(view).toContainText('Turquoise · 2100');
  await expect(view).toContainText('Global median 56 cm');
  await expect(view).toContainText('34°S 152°E · 74 km away');
  await expect(view).toContainText('53 cm · likely 41 to 76 cm');
  // The coast follows the bar (#2182), here to 2050 and back.
  await barYear(page).fill('2050');
  await expect(view).toContainText('Turquoise · 2050');
  await view.getByRole('button', { name: '2100' }).click();
  await expect(barYear(page)).toHaveValue('2100');
  await view.getByLabel('Test a high-impact loss of ice').check();
  await expect(view).toContainText('+1.61 m');
  await view.getByLabel('Test a high-impact loss of ice').uncheck();
  await view.getByLabel('Use regional changes').check();
  await expect(view).toContainText('Turquoise · 2100 vs 1995–2014 · Regional');
  await barYear(page).fill('2075');
  await expect(view).toContainText('Regional maps cover 2050 and 2100');
  await expect(view).toContainText('No outline available');
  await barYear(page).fill('2100');
  await view.getByLabel('Show reference coast').check();
  await expect(view).toContainText('White · Reference coast');
  // Back is to the topic the row is in, with the row there to open again.
  await panel.getByRole('button', { name: 'Back to Sea and ice' }).click();
  await expect(view).toBeHidden();
  await expect(topicButton(page, 'Sea and ice')).toHaveAttribute('aria-pressed', 'true');
  await expect(coasts).toBeVisible();
  await expect(page).toHaveURL(/t=2100-.*loc=-33.*timeline:SSP2-4.5::SSP5-8.5/);
  expect(files).toHaveLength(1);
});

test('compare Arctic ice and global surface pH without extending the series @mobile', async ({
  page,
}) => {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('oceanSeries')) urls.push(r.url());
  });
  await page.goto(
    './?layers=futures&cam=82,20,4&loc=82,20&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Sea and ice');
  const panel = page.locator('.ocean-plan');
  await expect(panel).toBeVisible();
  expect(urls).toHaveLength(0);
  await panel.locator('summary').first().click();
  await expect(panel.locator('.regional-grid strong')).toHaveText([
    '1.617',
    '7.964',
    '1.206',
    '7.931',
  ]);
  await barYear(page).fill('2100');
  await expect(panel).toContainText('unavailable in 2100');
  await panel.getByRole('button', { name: 'See 2099' }).click();
  await expect(panel.locator('.regional-grid strong')).toHaveText([
    '0.746',
    '7.891',
    '0.246',
    '7.659',
  ]);
  await expect(page).toHaveURL(/t=2099-.*loc=82.*timeline:SSP2-4.5::SSP5-8.5/);
  expect(urls).toHaveLength(1);
});

test('keep snow and glacier studies distinct from the pinned scenarios @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=48,9,4&loc=48,9&climate=2:temperature:agreement:timeline:SSP1-2.6:2050:SSP5-8.5',
  );
  await openTopic(page, 'Sea and ice');
  const panel = page.locator('.ocean-plan');
  await panel.locator('summary').first().click();
  const land = panel.locator('.frozen-land');
  await expect(land).toContainText('5–10% vs 1986–2005');
  await land.getByRole('button', { name: 'Ice and snow · 2100' }).click();
  await expect(panel.getByRole('button', { name: 'See 2081–2100' })).toBeHidden();
  await expect(land).toContainText('European Alps');
  await expect(land).toContainText('RCP8.5');
  await expect(land).toContainText('69 ± 20%');
  await expect(panel).toContainText('3–34 cm');
  await expect(page).toHaveURL(/t=2100-.*loc=48.*timeline:SSP1-2.6::SSP5-8.5/);
  await land.getByRole('button', { name: 'Snow · 2031–2050' }).click();
  await expect(land).not.toContainText('69 ± 20%');
  await expect(panel).not.toContainText('3–34 cm');
});

test('read AMOC effects and return to the same timeline comparison @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=13,2,4&loc=13,2&climate=2:temperature:agreement:timeline:SSP2-4.5:2070:SSP5-8.5',
  );
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await openSubject(page, 'Sea and ice', 'AMOC');
  const effects = panel.getByRole('region', { name: 'Regional AMOC effects' });
  await expect(effects).toContainText('Pin · 13°N 2°E');
  await expect(effects).toContainText('Sahel');
  await expect(effects).toContainText('No local estimate');
  await expect(effects.getByText(/−29%/)).toBeHidden();
  await effects.locator('summary').click();
  await expect(effects.getByText(/−29%/)).toBeVisible();
  await expect(effects).toContainText('pre-industrial controls');
  await expect(effects).toContainText('no date or probability');
  await effects.locator('summary').click();
  const ice = panel.locator('.amoc-outlook .ice-links');
  await ice.locator('summary').click();
  await expect(ice.getByText(/Up to 7 m/)).toBeVisible();
  await ice.getByRole('button', { name: 'West Antarctica' }).click();
  await expect(ice.getByText(/About 3 m/)).toBeVisible();
  await panel.getByRole('button', { name: 'Back to Sea and ice' }).click();
  await expect(effects).toBeHidden();
  await expect(page).toHaveURL(/t=2070-.*loc=13.*timeline:SSP2-4.5::SSP5-8.5/);
});

test('compare millennial sea levels without moving the selected coast or year @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-34,151,4&loc=-33.87,151.21&climate=2:temperature:agreement:coasts:SSP2-4.5:2050:SSP5-8.5',
  );
  const coast = page.locator('.coast-map');
  const long = coast.locator('.ice-commitment');
  await long.locator('summary').click();
  await expect(long).toContainText('2–6 m');
  await long.getByRole('button', { name: '10,000 years' }).click();
  await long.getByRole('button', { name: 'West Antarctica' }).click();
  await expect(long.getByText(/About 3 m/)).toBeVisible();
  await expect(long).toContainText('8–13 m');
  await expect(coast).toContainText('Turquoise · 2050');
  // A link that named the coasts' tab opens the coasts, and leads back to the year (#2404).
  await expect(page.getByRole('heading', { name: 'Coasts', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Sea and ice' }).click();
  await expect(page).toHaveURL(/t=2050-.*loc=-33.*timeline:SSP2-4.5::SSP5-8.5/);
});

test('explore thaw processes without moving the pin or timeline @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=65,-148,4&loc=65,-148&climate=2:temperature:agreement:timeline:SSP1-2.6:2070:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const ice = page.locator('.permafrost');
  await ice.locator('summary').click();
  await expect(ice.getByText(/years to decades/)).toBeVisible();
  await ice.getByRole('button', { name: 'Abrupt thaw' }).click();
  await expect(ice.getByText(/months to years/)).toBeVisible();
  await ice.getByRole('button', { name: '2300' }).click();
  await expect(ice.getByRole('table')).toHaveAccessibleName('Extra global warming in 2300 (°C)');
  await expect(ice.getByText('0.16–0.39')).toBeVisible();
  await expect(barYear(page)).toHaveValue('2070');
  await ice.locator('summary').click();
  await expect(ice.getByText(/months to years/)).toBeHidden();
  await expect(page).toHaveURL(/t=2070-.*loc=65.*timeline:SSP1-2.6::SSP5-8.5/);
});

test('compare Amazon feedbacks and return to the same pinned timeline @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=-3,-60,4&loc=-3,-60&climate=2:temperature:agreement:timeline:SSP2-4.5:2070:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const forest = page.locator('.amazon');
  await forest.locator('summary').click();
  await expect(forest.getByText('up to 0.2°C')).toBeVisible();
  await forest.getByRole('button', { name: 'Regional rainfall' }).click();
  await expect(forest.getByText(/fell 8–11%/)).toBeVisible();
  await forest.getByRole('button', { name: '2050' }).click();
  await expect(forest.getByText(/10–47%/)).toBeVisible();
  await forest.getByRole('button', { name: '2090–2099' }).click();
  await expect(forest.getByText('4.9°C', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/t=2090-.*loc=-3.*timeline:SSP2-4.5::SSP5-8.5/);
  await barYear(page).fill('2070');
  await expect(forest.getByText('4.9°C', { exact: true })).toBeHidden();
  await expect(forest.getByRole('button', { name: 'Regional rainfall' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await forest.locator('summary').click();
  await expect(forest.getByText(/fell 8–11%/)).toBeHidden();
  await expect(page).toHaveURL(/t=2070-.*loc=-3.*timeline:SSP2-4.5::SSP5-8.5/);
});

test('compare boreal edges and keep the pinned scenario year @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=65,-148,4&loc=65,-148&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const forest = page.locator('.boreal');
  await forest.locator('summary').click();
  await expect(forest.getByText(/1.4–5°C/)).toBeVisible();
  await forest.getByRole('button', { name: 'Northern spread' }).click();
  await expect(forest.getByText(/1.5–7.2°C/)).toBeVisible();
  await forest.getByRole('button', { name: 'Exclude thaw' }).click();
  await expect(forest.getByText('−1.05 ± 4.60')).toBeVisible();
  await forest.getByRole('button', { name: 'Fire weather here' }).click();
  const fire = page.locator('.fire-weather');
  await expect(fire).toContainText('2040–2059');
  await fire.getByRole('button', { name: 'Back to boreal forests' }).click();
  await forest.getByRole('button', { name: 'Permafrost', exact: true }).click();
  await page.locator('.permafrost').getByRole('button', { name: 'Back to boreal forests' }).click();
  await expect(forest.getByRole('button', { name: 'Exclude thaw' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(forest.getByRole('button', { name: 'Northern spread' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await forest.locator('summary').click();
  await expect(forest.getByText(/1.5–7.2°C/)).toBeHidden();
  await expect(page).toHaveURL(/t=2050-.*loc=65.*timeline:SSP2-4.5::SSP5-8.5/);
});

test('compare coral loss without moving the pin or timeline @mobile', async ({
  page,
  isMobile,
}) => {
  async function expectPinnedYear(year: number) {
    await expect(page).toHaveURL(({ searchParams }) => {
      const [lat, lon] = (searchParams.get('loc') ?? '').split(',').map(Number);
      return (
        lat === -18 &&
        lon === 147 &&
        searchParams.get('t')?.startsWith(String(year) + '-') === true &&
        searchParams.get('climate')?.endsWith('timeline:SSP2-4.5::SSP5-8.5') === true
      );
    });
    if (!isMobile) return;
    await expect(page.locator('.globe-panels')).toHaveAttribute('data-position', 'half');
    // The pin must fit between the header and the sheet, and a tap must reach the globe.
    await expect
      .poll(() =>
        page.locator('.place-ring').evaluate((node) => {
          const pin = node.getBoundingClientRect();
          const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? innerHeight;
          const bottom = document.querySelector('.globe-panels')?.getBoundingClientRect().top ?? 0;
          return (
            pin.width > 0 &&
            pin.top > top &&
            pin.bottom < bottom &&
            document.elementFromPoint(pin.x + pin.width / 2, pin.y + pin.height / 2) instanceof
              HTMLCanvasElement
          );
        }),
      )
      .toBe(true);
  }

  await page.goto(
    './?layers=futures&cam=-18,147,4&loc=-18,147&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const reef = page.locator('.coral');
  await reef.locator('summary').first().click();
  await expect(reef.getByText('70–90% further decline')).toBeVisible();
  await reef.getByRole('button', { name: '2°C', exact: true }).click();
  await expect(reef.getByText('More than 99% further decline')).toBeVisible();
  await reef.getByText('How certain are the percentages?').click();
  await expect(reef.getByText('Corrected reef label')).toBeVisible();
  await expectPinnedYear(2050);
  await expect(reef.getByText('Surface pH · 2050')).toBeVisible();
  await expect(reef.locator('.ocean-values strong')).toHaveText(['7.964', '7.931']);
  await reef.getByRole('button', { name: 'Compare warming in 2081–2100' }).click();
  await expect(reef.locator('.ocean-values strong')).toHaveText([
    '7.896',
    '7.707',
    '+1.51 (1.02–2.19)',
    '+2.89 (2.01–4.07)',
  ]);
  await expect(reef.getByText('More than 99% further decline')).toBeVisible();
  await expectPinnedYear(2090);
  await reef.getByRole('button', { name: 'Back to 2050' }).click();
  await expect(reef.getByText('Surface pH · 2050')).toBeVisible();
  await expect(reef.locator('.ocean-values strong')).toHaveText(['7.964', '7.931']);
  await expectPinnedYear(2050);
});

test('read regional disease seasons and return to the pinned year @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Heat');
  const panel = page.locator('.disease-seasons');
  await panel.locator('summary').click();
  await panel.getByRole('button', { name: 'See 2070–2099' }).click();
  await expect(panel).toContainText('Southern Asia');
  await expect(panel).toContainText('Dengue · Shorter');
  await panel.getByRole('button', { name: 'Back to 2050' }).click();
  await expect(panel).not.toContainText('Indian subcontinent');
  await expect(page).toHaveURL(/t=2050-.*loc=23.*timeline:SSP2-4.5::SSP5-8.5/);
});

test('compare crop yields at a pin across growing seasons on demand @mobile', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/crop-yields/')) requests.push(path);
  });
  await page.goto(
    './?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP2-4.5:2050:SSP5-8.5',
  );
  await openTopic(page, 'Food');
  const panel = page.locator('.crop-yields');
  const toggle = panel.locator('summary').first();
  await expect(toggle).toBeVisible();
  expect(requests).toHaveLength(0);
  await toggle.click();
  await expect(panel).toContainText('No estimate on the Intermediate path');
  await panel.getByRole('button', { name: 'Compare the Low and Very high paths' }).click();
  const table = panel.getByRole('table');
  await expect(table.locator('strong')).toHaveText([
    '2.20',
    '1.89',
    '1.90',
    '5.68',
    '5.62',
    '5.38',
  ]);
  await panel.getByRole('combobox', { name: 'Crop' }).selectOption('ri1');
  await panel.getByRole('button', { name: '2090' }).click();
  await expect(panel).toContainText('2080–2099 · 0.5° cell at 22.75°N 90.25°E');
  await expect(table.locator('strong')).toHaveText([
    '2.43',
    '2.49',
    '2.73',
    '3.67',
    '3.76',
    '3.97',
  ]);
  await expect(barYear(page)).toHaveValue('2090');
  await panel.getByText('Land use, irrigation and adaptation', { exact: true }).click();
  await expect(panel.getByText(/Management stays at 2015/)).toBeVisible();
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  expect(requests).toEqual(['/data/crop-yields/index.json', '/data/crop-yields/tiles/6-27.bin']);
});

test('compare marine catches on the same timeline and reuse one tile @mobile', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/fish-catch/')) requests.push(path);
  });
  await page.goto(
    './?layers=futures&cam=54.5,2.5,4&loc=54.5,2.5&climate=2:temperature:agreement:timeline:SSP1-2.6:2050:SSP5-8.5',
  );
  await openTopic(page, 'Food');
  const panel = page.locator('.marine-fisheries');
  const toggle = panel.locator('summary').first();
  await expect(toggle).toBeVisible();
  expect(requests).toHaveLength(0);
  await toggle.click();
  const table = panel.getByRole('table', { name: 'Change in marine catch' });
  await expect(panel).toContainText('2040–2059 · 1° cell at 54.5°N 2.5°E');
  await expect(table.locator('td')).toHaveText([
    '-44.5%',
    '-44%',
    '-43.2%',
    '-34.8%',
    'Both fall',
    'Both fall',
  ]);
  await panel.getByRole('button', { name: '2090' }).click();
  await expect(barYear(page)).toHaveValue('2090');
  await expect(panel).toContainText('2080–2099');
  await expect(table.locator('td')).toHaveText([
    '-49.7%',
    '-62.8%',
    '-47.7%',
    '-42.4%',
    'Both fall',
    'Both fall',
  ]);
  await panel.getByText('Fishing effort and model agreement', { exact: true }).click();
  await expect(panel.getByText(/BOATS models wild/)).toBeVisible();
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  expect(requests).toEqual(['/data/fish-catch/index.json', '/data/fish-catch/tiles/1-9.bin']);
});

test('impact assumptions follow selected years and distinguish matching paths @mobile', async ({
  page,
}) => {
  await page.goto(
    './?layers=futures&cam=23,90,4&loc=23,90&climate=2:temperature:agreement:timeline:SSP3-7.0:2050:SSP5-8.5',
  );
  await openTopic(page, 'Heat');
  const guide = page.locator('.impact-guide');
  await guide.locator('summary').click();
  await expect(guide).toContainText('2040–2059');
  await expect(guide).toContainText('Heat with population · The High and Very high paths');
  await expect(guide).toContainText('Crops and catch · The Very high path');
  await expect(guide).toContainText('Regional examples');
  await barYear(page).fill('2100');
  await expect(guide).toContainText('Choose a year');
  await expect(guide.getByText(/Heat with population/)).toBeHidden();
  expect(await guide.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await guide.locator('summary').click();
  await expect(page.locator('.plan-place')).toContainText('Pinned');
});

test('biodiversity separates the pin from worldwide species risk @mobile', async ({ page }) => {
  await page.goto(
    './?layers=futures&cam=-25,135,4&loc=-25,135&climate=2:temperature:agreement:timeline:SSP1-2.6:2100:SSP5-8.5',
  );
  await openTopic(page, 'Living things');
  const panel = page.locator('.biodiversity');
  await panel.locator('summary').first().click();
  await expect(panel).toContainText('much of Australia');
  await expect(panel).toContainText('Central Australia · Atlas region');
  await expect(panel.getByText('IPCC chapter 2')).toHaveAttribute('href', /chapter-2\/$/);
  await expect(panel).toContainText('Worldwide · 9%');
  await expect(panel).toContainText('Worldwide · 13%');
  await expect(panel).not.toContainText('Air temperature —');
  await expect(panel).not.toContainText('Rainfall —');
  await barYear(page).fill('2029');
  await expect(panel).toContainText('Before the first');
  await expect(panel).not.toContainText('13%');
  await expect(page.locator('.plan-place')).toContainText('Pinned');
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
});

test('past today Temperature colours the globe by the bar’s year and path, and names the level (#2181) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const key = page.getByRole('region', { name: 'Temperature on the globe' });
  const chip = page.locator('.active-chip[data-layer="temperature"]').first();
  const year = page.getByRole('slider', { name: 'Year in the industrial era' });
  const kept = /loc=48\.8500,2\.3500&cam=30\.0000,10\.0000,4\.50/;
  await test.step('Given Temperature on in 2000, a place pinned, on the industrial era’s bar', async () => {
    await page.goto(
      './?t=2000-06-01T12:00Z&yw=1750,2100&layers=temperature&loc=48.85,2.35&cam=30,10,4.5',
    );
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-measured-warming', '1996-2000');
    await expect(key).toContainText('Measured, 1996–2000');
    await expect(key.locator('.climate-key')).toBeHidden();
  });
  await test.step('When they go on to 2070, Then the globe is the 2°C map with its hatching, named in its key, on the chip and in the date', async () => {
    await year.fill('2070');
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:2:agreement');
    await expect(globe).toHaveAttribute('data-measured-warming', 'off');
    await expect(key).toContainText('Projected at 2°C of global warming');
    await expect(key.locator('.climate-key')).toHaveText('AgreeWeak signalDisagree');
    await expect(page.locator('.hud-date')).toHaveText('1 June 2070 CE · projected');
    await expect(chip).toContainText('past the record');
  });
  await test.step('And the bar, the place and the camera are as they were', async () => {
    await expect(page.locator('.holocene-bar')).toBeVisible();
    await expect(page).toHaveURL(kept);
  });
  await test.step('When they pick the Very high path, Then the map is the 3°C one that path has passed by 2070', async () => {
    await showYearControls(page);
    await page.getByTestId('history-path').selectOption({ label: 'Very high path' });
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:3:agreement');
    await expect(key).toContainText('Projected at 3°C of global warming');
  });
  await test.step('When they go back to 2000, Then the measured map is back, and nothing of the projection stays', async () => {
    await year.fill('2000');
    await expect(globe).toHaveAttribute('data-climate-projection', 'off');
    await expect(globe).toHaveAttribute('data-measured-warming', '1996-2000');
    await expect(key).toContainText('Measured, 1996–2000');
    await expect(chip).not.toContainText('past the record');
    await expect(page).toHaveURL(kept);
  });
  await test.step('When, ahead again, they ask for the sources, Then the projections’ are shown', async () => {
    await year.fill('2070');
    await key.getByRole('button', { name: 'IPCC sources' }).click();
    await expect(page.getByRole('dialog', { name: 'Climate futures' })).toContainText('20 years');
  });
  expect(problems).toEqual([]);
});

test('open a place, play from 2000 to 2100, read the evidence and come back (#2182) @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const date = page.locator('.hud-date');
  await test.step('Given Climate futures at Sydney in 2000, a measured year', async () => {
    await page.goto(
      './?t=2000-06-01T12:00Z&yw=1750,2100&layers=futures&loc=-33.87,151.21&cam=-34,151,4.5',
    );
    await globeRendered(page);
    await expect(panel).toContainText('1996–2000 average with 1850–1900');
    // What was measured is Temperature's to show (#2286).
    await expect(globe).not.toHaveAttribute('data-measured-warming', /^\d/);
  });
  await test.step('When the bar plays past today, Then the projected map comes, with no borders brought over it', async () => {
    const play = page
      .locator('.holocene-bar')
      .getByRole('button', { name: 'Travel through the years' });
    await play.click();
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:1.5:agreement', {
      timeout: 60_000,
    });
    await expect(date).toContainText('projected');
    await expect(page.locator('.active-chip[data-layer="empires"]')).toHaveCount(0);
    await page.locator('.holocene-bar').getByRole('button', { name: 'Stop travelling' }).click();
  });
  await test.step('Then the panel is the evidence for that year, short until a subject is opened', async () => {
    // The year's page, on the place's own topic. No tab says so: there are none (#2404).
    await expect(topicButton(page, 'Here')).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.getByRole('button', { name: /^Back to / })).toBeHidden();
    await expect(panel.locator('.climate-timeline details[open]')).toHaveCount(0);
    await openTopic(page, 'Heat');
    await expect(panel.locator('.heat-exposure').first()).toBeVisible();
    await expect(panel.locator('.climate-timeline details[open]')).toHaveCount(0);
  });
  await test.step('When they close it, Then the place, the date and the bar are as they were', async () => {
    const at = await date.textContent();
    await panel.getByRole('button', { name: 'Close climate futures' }).click();
    await expect(panel).toBeHidden();
    await expect(globe).toHaveAttribute('data-climate-projection', 'off');
    await expect(date).toHaveText(at?.replace(' · projected', '') ?? '');
    await expect(page.locator('.holocene-bar')).toBeVisible();
    await expect(page).toHaveURL(/loc=-33\.8700,151\.2100/);
  });
  expect(problems).toEqual([]);
});

test('ask what it could cost: no single figure, and a later harm counted for less by the bar’s year (#2060) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'Climate futures' });
  await page.goto('./?t=2060-07-01T12:00Z&yw=1750,2100&layers=futures&loc=37.4,-6&cam=37,-6,4');
  await globeRendered(page);
  await openStory(page, 'What could it cost?');
  const story = panel.locator('.damage-costs');
  await expect(story).toContainText('No single figure is given here');
  await expect(story.getByRole('heading', { name: /^£100 of harm in 2060/ })).toBeVisible();
  const counted = Number.parseInt(
    ((await story.locator('.cost-rates strong').first().textContent()) ?? '').slice(1),
    10,
  );
  // Later on the bar, the same harm counts for less today.
  await barYear(page).fill('2090');
  await expect(story.getByRole('heading', { name: /^£100 of harm in 2090/ })).toBeVisible();
  const later = Number.parseInt(
    ((await story.locator('.cost-rates strong').first().textContent()) ?? '').slice(1),
    10,
  );
  expect(later).toBeLessThan(counted);
  expect(problems).toEqual([]);
});

test('go on to 2050 from the bar, ask what it could bring here, and close it again (#2286) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const date = page.locator('.hud-date');
  const ask = page.getByRole('button', { name: /^What could \d{4} bring here\?/ });
  await test.step('Given 1950 at Seville, Then the bar offers to go on, and asks nothing yet', async () => {
    await page.goto('./?t=1950-07-01T12:00Z&yw=1750,2100&layers=&loc=37.4,-6&cam=37,-6,4');
    await globeRendered(page);
    await expect(ask).toBeHidden();
  });
  await test.step('When they go to 2050, Then the bar moves and nothing opens by itself', async () => {
    await showYearControls(page);
    await page.getByRole('button', { name: 'Go to 2050' }).click();
    await expect(date).toHaveText('1 July 2050 CE');
    await expect(panel).toBeHidden();
    await expect(page.getByTestId('history-path')).toBeHidden();
    await expect(ask).toBeInViewport({ ratio: 1 });
  });
  await test.step('When they ask, Then the evidence opens there; closed, the button is back', async () => {
    await barYear(page).fill('2060');
    await page.getByRole('button', { name: 'What could 2060 bring here?' }).click();
    await expect(panel).toBeVisible();
    await expect(ask).toBeHidden();
    await expect(date).toHaveText('1 July 2060 CE · projected');
    // Opening from the bar leaves Year and speed open. Only one picker chooses the path.
    await expect(page.getByRole('combobox', { name: /^Emissions path/ })).toHaveCount(1);
    await panel.getByRole('button', { name: 'Close climate futures' }).click();
    await expect(ask).toBeVisible();
    await expect(date).toHaveText('1 July 2060 CE');
  });
  await test.step('Given 1950 again, When they follow the signpost in Layers, Then it says it goes to 2050, and does', async () => {
    await barYear(page).fill('1950');
    await page
      .getByRole('button', { name: /^Layers/ })
      .first()
      .click();
    const layers = page.getByRole('dialog', { name: 'Layers' });
    await layers.getByRole('searchbox', { name: 'Find a layer' }).fill('future');
    await expect(layers.getByRole('checkbox', { name: 'Climate futures' })).toHaveCount(0);
    await layers.getByRole('button', { name: /^Climate futures.*Go to 2050/ }).click();
    await expect(layers).toBeHidden();
    await expect(date).toHaveText('1 July 2050 CE · projected');
    await expect(panel).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('from how warm it is now to what 2°C could mean here in one tap, and back (#2183) @mobile', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const scale = page.getByTestId('warming-scale');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const date = page.locator('.hud-date');
  await test.step('Given Temperature on in 2020 at Sydney', async () => {
    await page.goto(
      './?t=2020-06-01T12:00Z&yw=1750,2100&layers=temperature&loc=-33.87,151.21&cam=-34,151,4.5',
    );
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-measured-warming', '2016-2020');
  });
  await test.step('Then the levels run from those behind us, through now, to those ahead, none over another', async () => {
    await expect(scale.getByRole('button')).toHaveText([
      /^0\.5°1993$/,
      /^1°2014$/,
      /^\+1\.\d°now$/,
      /^1\.5°~2031$/,
      /^2°~2053$/,
      /^3°—$/,
      /^4°—$/,
    ]);
    for (const mark of await scale.getByRole('button').all())
      expect(await mark.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  });
  await test.step('When they tap 2°, Then its map and what it could mean here show, with when each path passes it', async () => {
    await scale.getByRole('button', { name: /^2°C, as a 20-year average/ }).click();
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:2:agreement');
    await expect(date).toHaveText('1 June 2053 CE · projected');
    await expect(panel.locator('.climate-values .is-selected')).toHaveText('+1.9°C');
    await expect(panel).toContainText('First passed around 2053 (Intermediate)');
    if (isMobile) {
      await expect(
        page.getByRole('button', { name: 'Global temperature', exact: true }),
      ).toHaveAttribute('aria-expanded', 'false');
      await expect(scale).toBeHidden();
      // Check the real pin, which need not be at the camera's centre.
      await expect
        .poll(() =>
          page.locator('.place-ring').evaluate((node) => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return (
              width > 0 &&
              document.elementFromPoint(x + width / 2, y + height / 2) instanceof HTMLCanvasElement
            );
          }),
        )
        .toBe(true);
    }
  });
  await test.step('When they go Back, Then it is 2020 again, measured', async () => {
    await page.goBack();
    await expect(date).toHaveText('1 June 2020 CE');
    await expect(globe).toHaveAttribute('data-measured-warming', '2016-2020');
    await expect(panel).toBeHidden();
  });
  await test.step('When they tap a level behind us, Then the measured map of its years shows', async () => {
    await scale.getByRole('button', { name: /^0\.5°C is behind us/ }).click();
    await expect(date).toHaveText('1 June 1993 CE');
    await expect(globe).toHaveAttribute('data-measured-warming', '1991-1995');
  });
  await test.step('Rewind from the 2°C map, see the measurements here and return to the same path (#2461)', async () => {
    await scale.getByRole('button', { name: /^2°C, as a 20-year average/ }).click();
    await expect(panel).toBeVisible();
    await barYear(page).fill('2020');
    await expect(panel).toContainText('2016–2020 average with 1850–1900');
    await panel.getByRole('button', { name: 'Show measured temperatures' }).click();
    await expect(globe).toHaveAttribute('data-measured-warming', '2016-2020');
    await expect(date).toHaveText('1 June 2020 CE');
    const back = page.getByRole('button', { name: 'Back to 2053 · Intermediate path' });
    await expect(back).toBeFocused();
    await back.press('Enter');
    await expect(date).toHaveText('1 June 2053 CE · projected');
    await expect(globe).toHaveAttribute('data-climate-projection', 'temperature:2:agreement');
    await expect(panel.getByRole('button', { name: 'Close climate futures' })).toBeFocused();
  });
  expect(problems).toEqual([]);
});

test('on a wide screen the panel runs down beside the years’ bar, and never over it (#2389)', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'a wide screen');
  const edges = async (of: Locator) => {
    const box = await of.boundingBox();
    if (box === null) throw new Error('not drawn');
    return { top: box.y, right: box.x + box.width, bottom: box.y + box.height, left: box.x };
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?layers=futures&cam=51,0,4&loc=51.5,0&climate=2:temperature:agreement');
  const panel = page.getByRole('region', { name: 'Climate futures' });
  const bar = page.locator('.holocene-bar');
  await yearPage(page);
  await openTopic(page, 'Here');
  // The bar stops short of the panel's columns, so the panel takes the room beside it.
  await expect
    .poll(async () => {
      const at = await edges(panel);
      return at.bottom - at.top;
    })
    .toBeGreaterThanOrEqual(600);
  expect((await edges(panel)).right).toBeLessThan((await edges(bar)).left);
  expect((await edges(panel)).top).toBeGreaterThanOrEqual(
    (await edges(page.locator('.hud'))).bottom,
  );
  // Moved over the bar by its grip, it stands on the bar: it never covers it.
  const overBar = async () => (await edges(bar)).top - (await edges(panel)).bottom;
  await page.locator('.globe-panels-grip').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect.poll(overBar).toBeGreaterThanOrEqual(0);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(overBar).toBeLessThan(0);
  // Narrower, the bar reaches under the panel, which stops over it.
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(overBar).toBeGreaterThanOrEqual(0);
  expect((await edges(panel)).right).toBeGreaterThan((await edges(bar)).left);
});

test('on a phone an open panel leaves the date one line: the year, projected and the path (#2406) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'the phone’s date panel');
  const problems = collectProblems(page);
  const hud = page.locator('.hud');
  const fold = hud.locator('.hud-fold');
  const day = hud.locator('.hud-day');
  const time = hud.locator('.hud-time');
  const path = hud.locator('.hud-path');
  const aside = hud.locator('.hud-aside');
  /** Where the path and the fold's button are, by this machine's own font. */
  const shape = () =>
    page.evaluate(() => {
      const panel = document.querySelector('.hud');
      const box = (part: string) => panel?.querySelector(part)?.getBoundingClientRect();
      const [date, name, button] = [box('.hud-when'), box('.hud-path'), box('.hud-fold')];
      if (!panel || !date || !name || !button) throw new Error('not laid out');
      const whole = panel.getBoundingClientRect();
      return {
        // Room on the date's line, with some to spare for the space between the two.
        fits: date.right + name.width + 16 <= button.left,
        beside: name.top < date.bottom && name.bottom > date.top,
        under: name.top >= date.bottom - 1 && name.height < 24,
        clear: name.right <= button.left || name.top >= button.bottom,
        inside: button.top >= whole.top && button.bottom <= whole.bottom,
        height: whole.height,
      };
    });
  await test.step('Given Climate futures in 2050 on the intermediate path', async () => {
    await page.goto(
      './?layers=futures&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP2-4.5:&t=2050-06-01T12:00Z',
    );
    await globeRendered(page);
    await expect(page.getByRole('region', { name: 'Climate futures' })).toBeVisible();
    await expect(fold).toHaveAttribute('aria-expanded', 'false');
  });
  let folded = 0;
  await test.step('Then the date keeps the year, projected and the path, clear of the fold’s button', async () => {
    await expect(hud.locator('.hud-date')).toHaveText('1 June 2050 CE · projected');
    await expect(day).toBeHidden();
    await expect(time).toBeHidden();
    await expect(aside).toBeHidden();
    await expect(path).toBeVisible();
    await expect(path).toHaveText('Intermediate path');
    const now = await shape();
    // Beside the year where there is room; whole on a line under it where there is not.
    if (now.fits) expect(now.beside).toBe(true);
    expect(now.beside || now.under).toBe(true);
    expect(now).toMatchObject({ clear: true, inside: true });
    folded = now.height;
  });
  await test.step('When they ask for more controls, Then the day, the time and ΔT are back', async () => {
    await fold.tap();
    await expect(fold).toHaveAttribute('aria-expanded', 'true');
    await expect(day).toBeVisible();
    await expect(time).toBeVisible();
    await expect(aside).toContainText('ΔT');
    await expect(aside).toBeVisible();
    expect((await shape()).height).toBeGreaterThan(folded);
    await fold.tap();
    await expect(time).toBeHidden();
  });
  await test.step('And in a measured year the date and its time have the line', async () => {
    await page.goto(
      './?layers=futures&yw=1750,2100&climate=2:temperature:agreement:timeline:SSP2-4.5:&t=1990-06-01T12:00Z',
    );
    await globeRendered(page);
    await expect(page.getByRole('region', { name: 'Climate futures' })).toBeVisible();
    await expect(hud.locator('.hud-date')).toHaveText('1 June 1990 CE');
    await expect(day).toBeVisible();
    await expect(time).toHaveText('12:00 UT');
    await expect(time).toBeVisible();
    await expect(hud.locator('.hud-detail')).toBeHidden();
  });
  expect(problems).toEqual([]);
});
