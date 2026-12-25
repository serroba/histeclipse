/**
 * Feature: the planetary boundaries (#434). It opens on the Holocene (#453): temperature over
 * 800,000 years, the stable corridor of the last 10,000 and the climb out of it. Then the nine
 * boundaries round Earth in 3D, from the Planetary Health Check 2026: at pre-industrial levels,
 * then growing to 2026's values, seven of nine crossed, then beside Richardson et al. (2023), with
 * the table of values and its notes.
 */

import { collectProblems, expect, globeRendered, headerTool, openLayers, test } from './support';

// The scene loads with the sheet and plays its chapters; software rendering on CI is slow.
const PLAYED = { timeout: 45_000 };

test('the boundaries open on the Holocene, then grow to 2026 and compare with 2023', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const sheet = page.getByRole('dialog', { name: /Planetary boundaries/ });
  const stage = page.getByTestId('boundary-stage');
  const chart = page.getByTestId('holocene-stage');
  await test.step('Given the globe today', async () => {
    await page.goto('./');
    await globeRendered(page);
  });
  await test.step('When they open the boundaries', async () => {
    await (await headerTool(page, 'Boundaries')).click();
  });
  await test.step('Then the globe follows the chart through the ice ages (#475)', async () => {
    await expect(page).toHaveURL(/boundaries=holocene/);
    await expect(sheet).toBeVisible();
    await expect(chart).toHaveAttribute('data-rendered', 'true', PLAYED);
    await expect(chart.getByTestId('holocene-cursor')).toContainText('years ago');
    // On the ice-age scale, with the sea level and the temperature as the change from today.
    await expect(page).toHaveURL(/scale=ice/);
    await expect(page).toHaveURL(/layers=[^&]*temperature/);
    await expect(page).toHaveURL(/layers=[^&]*sealevel/);
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-temperature-change', 'true', PLAYED);
    await expect(globe).not.toHaveAttribute('data-ice', 'off', PLAYED);
  });
  await test.step('And temperature is drawn into the Holocene corridor, the globe at today', async () => {
    await expect(chart).toHaveAttribute('data-complete', 'true', PLAYED);
    await expect(chart.getByTestId('holocene-corridor')).toBeVisible();
    await expect(chart).toContainText('2025: +1.4 °C');
    await expect(page.getByTestId('boundary-caption')).toContainText('within about a degree');
    // Krapp's maps end before industry: from 1850 the globe shows the measured warming (#485),
    // the Temperature layer still on, so its chip says what colours the globe (#1538).
    await expect(page).toHaveURL(/ma=0(&|$)/);
    await expect(page).toHaveURL(/layers=[^&]*temperature/);
    await expect(page.getByTestId('globe')).toHaveAttribute(
      'data-temperature',
      /warming\/2024\.png/,
    );
    // Deep time counts in thousands of years; the story lends its header and bar the year (#492).
    await expect(page.locator('.hud-date')).toHaveText('2025');
    await expect(page.locator('.hud-detail')).toHaveText(
      'Industrial era · measured warming, 5-year mean',
    );
    await expect(page.getByTestId('deep-when')).toHaveText('2025');
  });
  await test.step('When they drag the chart back into the ice ages', async () => {
    const slider = sheet.getByRole('slider', { name: /Year on a chart of temperature/ });
    const box = await slider.boundingBox();
    if (box === null) throw new Error('the chart has no box');
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
  });
  await test.step('Then the cursor, the globe and the time bar go to that year', async () => {
    await expect(chart).toHaveAttribute('data-chosen', 'true');
    await expect(chart.getByTestId('holocene-cursor')).toContainText('years ago');
    await expect(sheet.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.locator('.hud-date')).toContainText('years ago');
    await expect(page.getByTestId('deep-when')).not.toHaveText('2025');
    await expect(page).toHaveURL(/layers=[^&]*temperature/);
  });
  await test.step('And the End key takes them back to today', async () => {
    await page.keyboard.press('End');
    await expect(chart).toHaveAttribute('data-year', '2025');
    await expect(page.locator('.hud-date')).toHaveText('2025');
  });
  await test.step('When they step back to just before 1850', async () => {
    const year = async (): Promise<number> => Number(await chart.getAttribute('data-year'));
    for (let press = 0; press < 80 && (await year()) >= 1850; press += 1) {
      await page.keyboard.press('ArrowLeft');
    }
    const before = await year();
    expect(before).toBeLessThan(1850);
    // Still within the last thousand years, where deep time's moment reads today.
    expect(before).toBeGreaterThan(1450);
    await expect(page).toHaveURL(/ma=0(&|$)/);
  });
  await test.step("Then the globe shows [Krapp et al.](krapp2021)'s maps, not today's measured warming (#1537)", async () => {
    await expect(page).toHaveURL(/layers=[^&]*temperature/);
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-temperature', /krapp/, PLAYED);
    await expect(globe).not.toHaveAttribute('data-temperature', /warming/);
    await expect(page.locator('.hud-detail')).not.toHaveText(/measured warming/);
  });
  await test.step('When they step on to 1850 or just after', async () => {
    const year = async (): Promise<number> => Number(await chart.getAttribute('data-year'));
    for (let press = 0; press < 20 && (await year()) < 1850; press += 1) {
      await page.keyboard.press('ArrowRight');
    }
    expect(await year()).toBeGreaterThanOrEqual(1850);
    expect(await year()).toBeLessThan(1900);
  });
  await test.step("Then that year's measured warming colours the globe, the Temperature layer on (#1538)", async () => {
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-temperature', /warming\/18\d\d\.png/, PLAYED);
    await expect(page).toHaveURL(/layers=[^&]*temperature/);
    await expect(page.locator('.hud-detail')).toHaveText(
      'Industrial era · measured warming, 5-year mean',
    );
    await page.keyboard.press('End');
    await expect(chart).toHaveAttribute('data-year', '2025');
  });
  await test.step('When they hold the chart in the Holocene and press Play under the globe', async () => {
    const slider = sheet.getByRole('slider', { name: /Year on a chart of temperature/ });
    const box = await slider.boundingBox();
    if (box === null) throw new Error('the chart has no box');
    await page.mouse.click(box.x + box.width * 0.62, box.y + box.height / 2);
    await expect(chart).toHaveAttribute('data-chosen', 'true');
    await expect(chart.getByTestId('holocene-cursor')).toContainText('BCE');
    await page.locator('.deep-play').click();
  });
  await test.step('Then the chart plays on to today, not jumping deep time to 1950 (#1541)', async () => {
    await expect(chart).toHaveAttribute('data-playing', 'true');
    await expect(chart).not.toHaveAttribute('data-chosen', 'true');
    await expect(chart).toHaveAttribute('data-complete', 'true', PLAYED);
    await expect(chart).toHaveAttribute('data-year', '2025');
    await expect(page.locator('.hud-date')).toHaveText('2025');
    await expect(page.locator('.deep-play')).toHaveAccessibleName('Play');
  });
  await test.step('When they turn to the safe space', async () => {
    await sheet.getByRole('button', { name: 'Safe space' }).click();
  });
  await test.step('Then the nine are drawn round Earth, at pre-industrial levels', async () => {
    await expect(page).toHaveURL(/boundaries=safe/);
    // The globe is given back as it was: today, in the years, the date its own again.
    await expect(page.locator('.hud-date')).not.toHaveText('2025');
    await expect(page).not.toHaveURL(/[?&]ma=/);
    await expect(page).not.toHaveURL(/scale=ice/);
    await expect(page).not.toHaveURL(/layers=[^&]*sealevel/);
    await expect(chart).toBeHidden();
    await expect(stage).toHaveAttribute('data-rendered', 'true', PLAYED);
    await expect(stage).toHaveAttribute('data-crossed', '0');
    await expect(page.getByTestId('boundary-caption')).toContainText('Holocene');
  });
  await test.step('When they turn to the pressure', async () => {
    await sheet.getByRole('button', { name: 'Pressure' }).click();
  });
  await test.step('Then the wedges grow until seven of nine are crossed', async () => {
    await expect(page).toHaveURL(/boundaries=pressure/);
    await expect(stage).toHaveAttribute('data-crossed', '7', PLAYED);
    const table = page.getByTestId('boundary-table');
    await expect(table).toContainText('Climate change: strongly transgressed');
    await expect(table).toContainText('Ocean acidification: transgressed');
    await expect(table).toContainText('Stratospheric ozone: within');
    await expect(table.locator('[data-variable="co2"]')).toContainText('426 ppm');
  });
  await test.step('When they compare with 2023, then close it', async () => {
    await sheet.getByRole('button', { name: '2023 vs 2026' }).click();
    await expect(page).toHaveURL(/boundaries=compare/);
    await expect(page.getByTestId('boundary-caption')).toContainText('six of nine');
    await sheet.getByRole('button', { name: 'Close' }).click();
  });
  await test.step('Then the globe is back, and the link no longer names the boundaries', async () => {
    await expect(sheet).toBeHidden();
    await expect(page).not.toHaveURL(/boundaries=/);
  });
  expect(problems).toEqual([]);
});

test('a link opens the comparison complete for less motion, with the report’s own caveats @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await test.step('Given a link to the comparison', async () => {
    await page.goto('./?boundaries=compare');
    await globeRendered(page);
  });
  await test.step('Then it opens complete, without playing', async () => {
    const stage = page.getByTestId('boundary-stage');
    await expect(stage).toHaveAttribute('data-chapter', 'compare', PLAYED);
    await expect(stage).toHaveAttribute('data-playing', 'false');
    await expect(stage).toHaveAttribute('data-crossed', '7');
  });
  await test.step('And the table flags where the 2026 report disagrees with itself', async () => {
    const table = page.getByTestId('boundary-table');
    await expect(table).toContainText('The 2026 table gives 4.4 Tg/yr');
    await expect(table).toContainText('not forest recovering');
  });
  await test.step('And back on the Holocene, the chart is drawn complete', async () => {
    await page.getByTestId('boundaries-sheet').getByRole('button', { name: 'Holocene' }).click();
    const chart = page.getByTestId('holocene-stage');
    await expect(chart).toHaveAttribute('data-complete', 'true');
    await expect(chart).toHaveAttribute('data-playing', 'false');
    // Held still, the chart names its year once, before the warming has loaded: the globe
    // still shows today's measured warming (#591).
    await expect(page.getByTestId('globe')).toHaveAttribute(
      'data-temperature',
      /warming\/2024\.png/,
      PLAYED,
    );
  });
  expect(problems).toEqual([]);
});

test('on a phone the boundaries story lets the reader choose the chart or the globe, which it keeps driving @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone, where the sheet hides the globe');
  // On a runner drawing the phone in software a tap that redraws the globe can take ten
  // seconds: it took 20 of its 30 on passing runs, and a busy shard ran it out of time (#1178).
  test.slow();
  const problems = collectProblems(page);
  const sheet = page.getByTestId('boundaries-sheet');
  await test.step('Given the story open on the Holocene', async () => {
    await page.goto('./?t=2026-01-01T12:00Z');
    await globeRendered(page);
    await (await headerTool(page, 'Boundaries')).click();
    await expect(sheet.getByTestId('holocene-stage')).toBeVisible();
  });
  await test.step('When they choose the globe, Then the sheet folds to its chapters and the globe shows', async () => {
    await sheet.getByRole('button', { name: 'Globe', exact: true }).click();
    await expect(sheet.getByTestId('holocene-stage')).toBeHidden();
    await expect(sheet.getByRole('button', { name: 'Holocene' })).toBeVisible();
    const folded = await sheet.boundingBox();
    expect(folded?.height ?? 900).toBeLessThan(300);
  });
  await test.step('When they choose the chart again, Then it is back', async () => {
    await sheet.getByRole('button', { name: 'Chart', exact: true }).click();
    await expect(sheet.getByTestId('holocene-stage')).toBeVisible();
    // Reopening on the chart is the switch's reset, covered by its unit test (sheetView).
  });
  expect(problems).toEqual([]);
});

test('with the Holocene chapter open, deep time’s bar can be dragged, and the chart follows it (#845) @acceptance @mobile', async ({
  page,
}) => {
  // The chart plays and drives the globe in software on CI: 25–32 s on the phone, at the 30 s
  // timeout, so it failed one run in three; slow, as the story's other drives are.
  test.slow();
  const problems = collectProblems(page);
  const sheet = page.getByTestId('boundaries-sheet');
  const chart = sheet.getByTestId('holocene-stage');
  const bar = page.getByRole('slider', { name: 'Thousands of years ago' });
  await test.step('Given the story open on the Holocene, its chart playing and driving the globe', async () => {
    await page.goto('./?t=2026-01-01T12:00Z');
    await globeRendered(page);
    await (await headerTool(page, 'Boundaries')).click();
    await expect(chart).toHaveAttribute('data-playing', 'true');
    await expect(page).toHaveURL(/ma=0\.\d+/);
  });
  await test.step('When they drag the bar from its middle to a fifth of the way along', async () => {
    const globeButton = sheet.getByRole('button', { name: 'Globe', exact: true });
    if (await globeButton.isVisible()) await globeButton.click();
    await expect(bar).toBeVisible();
    const box = await bar.boundingBox();
    if (box === null) throw new Error('the bar has no box');
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.5, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 12 });
    await page.mouse.up();
  });
  await test.step('Then the bar stays where it was put, the globe goes there, and the chart is held', async () => {
    await expect.poll(async () => Number(await bar.inputValue())).toBeLessThan(-1500);
    await expect
      .poll(() => Number(new URL(page.url()).searchParams.get('ma')))
      .toBeGreaterThan(1.5);
    await expect(chart).toHaveAttribute('data-playing', 'false');
    await expect(chart).toHaveAttribute('data-chosen', 'true');
  });
  expect(problems).toEqual([]);
});

test('the Holocene chart compares reconstructions on demand and keeps its year', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/holocene-stacks/index.json')) requests.push(request.url());
  });
  await page.goto('./?boundaries=holocene');
  const chart = page.getByTestId('holocene-stage');
  await expect(chart).toHaveAttribute('data-rendered', 'true');
  const year = await chart.getAttribute('data-year');
  expect(requests).toEqual([]);
  const sheet = page.getByTestId('boundaries-sheet');
  const toggle = sheet.getByText('Why do Holocene temperature records disagree?');
  await toggle.click();
  const plots = sheet.locator('.record-plot');
  await expect(plots).toHaveCount(2);
  await expect(plots.first()).toContainText('Temp12k');
  await expect(plots.last()).toContainText('Season recorded');
  expect(await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await toggle.click();
  await expect(plots.first()).toBeHidden();
  expect(await chart.getAttribute('data-year')).toBe(year);
  expect(requests).toHaveLength(1);
  expect(problems).toEqual([]);
});

test('natural drivers load on request without changing the Holocene view', async ({ page }) => {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/data/natural-forcing/')) requests.push(request.url());
  });
  await page.goto('./?boundaries=holocene');
  const sheet = page.getByTestId('boundaries-sheet');
  const button = sheet.getByText('How did the Sun and volcanoes affect climate?');
  await expect(button).toBeVisible();
  expect(requests).toEqual([]);
  await button.click();
  const records = sheet.locator('.record-details[open]');
  await expect(records.locator('figure')).toHaveCount(5);
  await expect(records).toContainText('Tambora');
  await expect(records).toContainText('CMIP6');
  await expect(records.locator('.release')).toHaveCount(256);
  expect(await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await button.click();
  await expect(page.getByTestId('holocene-stage')).toBeVisible();
  await expect(page).toHaveURL(/boundaries=holocene/);
  expect(requests).toHaveLength(4);
  expect(problems).toEqual([]);
});

test('the header’s Boundaries leads to the wheel beside the globe, which Layers does not list (#2245) @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sheet = page.getByTestId('boundaries-sheet');
  const wheel = page.getByRole('region', { name: 'Planetary boundaries' });
  await test.step('Given Greece in 2000 BCE, Then Layers has no row for the boundaries', async () => {
    await page.goto('./?t=-1999-06-01T12:00&cam=38,23,3');
    await globeRendered(page);
    await openLayers(page);
    const layers = page.getByRole('dialog', { name: 'Layers' });
    await expect(layers.getByText('The ozone hole', { exact: true })).toBeAttached();
    await expect(layers.getByText('Planetary boundaries', { exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
  await test.step('When they open Boundaries, then the nine beside the globe', async () => {
    await (await headerTool(page, 'Boundaries')).click();
    await expect(page.getByTestId('holocene-stage')).toHaveAttribute(
      'data-complete',
      'true',
      PLAYED,
    );
    await expect(page).toHaveURL(/scale=ice/);
    await sheet.getByRole('button', { name: 'The nine beside the globe' }).click();
  });
  await test.step('Then the wheel shows today, the globe given back as it was', async () => {
    await expect(sheet).toBeHidden();
    await expect(wheel).toBeVisible();
    await expect(wheel).toContainText('7 of 9 boundaries crossed');
    await expect(page).toHaveURL(/layers=[^&]*boundaries/);
    await expect(page).not.toHaveURL(/scale=ice|sealevel|boundaries=/);
    await expect(page).toHaveURL(/cam=38\.0+,23\.0+,3\.00/);
    await wheel.getByRole('button', { name: 'Stratospheric ozone' }).click();
    await expect(page.getByTestId('boundaries-detail')).toContainText('Stratospheric ozone');
  });
  await test.step('When they go Back, Then the year they left is back, without the wheel', async () => {
    await page.goBack();
    await expect(wheel).toBeHidden();
    await expect(page).toHaveURL(/t=-1999-06-01/);
  });
  expect(problems).toEqual([]);
});
