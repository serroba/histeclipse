import type { Locator } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy with Stars open, as a link has it. */
const WHOLE = './?t=2024-05-08T12:00&cam=45,143.5,360000000000000&topic=stars';
/** About 100 light-years from Earth, among the stars measured one by one, Stars open. */
const AMONG = './?t=2024-05-08T12:00&cam=45,143.5,150000000000&topic=stars';

const KINDS = ['Stars like the Sun', 'Orange giants', 'Hot blue stars', 'Red dwarfs'];

/** Whether two boxes share any of the screen. */
function overlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** The four buttons' boxes, each inside the chart and none on another. */
async function buttonsApart(chart: Locator): Promise<void> {
  const plot = await chart.boundingBox();
  if (plot === null) throw new Error('no chart');
  const boxes = [];
  for (const name of KINDS) {
    const box = await chart.getByRole('button', { name, exact: true }).boundingBox();
    if (box === null) throw new Error(`no button ${name}`);
    expect(box.x).toBeGreaterThanOrEqual(plot.x);
    expect(box.x + box.width).toBeLessThanOrEqual(plot.x + plot.width);
    expect(box.y + box.height).toBeLessThanOrEqual(plot.y + plot.height);
    boxes.push(box);
  }
  for (const [index, a] of boxes.entries())
    for (const b of boxes.slice(index + 1)) expect(overlap(a, b)).toBe(false);
}

test('a phone’s Stars topic has a chart to pick kinds of star from (#2341) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The drawer is a phone’s: a wide screen has the Galaxy’s side panel.');
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
  const chart = drawer.getByRole('group', { name: 'Kinds of star to light' });
  const giants = chart.getByRole('button', { name: 'Orange giants', exact: true });
  const said = drawer.locator('.star-chart-said');
  await test.step('Given Stars open over the whole Galaxy, Then its chart has four kinds, none lit', async () => {
    await page.goto(WHOLE);
    await globeRendered(page);
    await expect(chart.getByRole('button')).toHaveText(KINDS);
    await expect(chart.locator('[aria-pressed="true"]')).toHaveCount(0);
    await expect(said).toContainText('49,454 stars measured one by one');
    await buttonsApart(chart);
  });
  await test.step('When “Orange giants” is tapped, Then its count and its cut are said in words, and nothing moves', async () => {
    await giants.tap();
    await expect(giants).toHaveAttribute('aria-pressed', 'true');
    await expect(said).toContainText('8,530 orange giants');
    await expect(said).toContainText('more than 10 times its light');
    await expect(said).toContainText('Arcturus, Capella, Aldebaran and Pollux');
    await expect(said).toBeInViewport();
    await expect(page).toHaveURL(/lit=orange-giants/);
    await expect(page).toHaveURL(/topic=stars/);
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
  });
  await test.step('When “How we know it” is on, Then the chart is away, and back with true colours', async () => {
    await drawer.getByRole('button', { name: 'How we know it', exact: true }).tap();
    await expect(chart).toBeHidden();
    await drawer.getByRole('button', { name: 'True colours', exact: true }).tap();
    await expect(giants).toHaveAttribute('aria-pressed', 'true');
  });
  await test.step('When it is tapped again, Then none is lit and the link says nothing of it', async () => {
    await giants.tap();
    await expect(giants).toHaveAttribute('aria-pressed', 'false');
    await expect(page).not.toHaveURL(/lit=/);
  });
  expect(problems).toEqual([]);
});

test('among the stars a phone opens Stars beside “Where am I?”, and a pick changes which stars are lit (#2341) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The drawer is a phone’s: a wide screen has the Galaxy’s side panel.');
  test.slow();
  const problems = collectProblems(page);
  const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
  const row = drawer.getByRole('group', { name: 'What to see in the Galaxy' });
  const stars = row.getByRole('button', { name: 'Stars', exact: true });
  const chart = drawer.getByRole('group', { name: 'Kinds of star to light' });
  const dwarfs = chart.getByRole('button', { name: 'Red dwarfs', exact: true });
  const said = drawer.locator('.star-chart-said');
  // The stars above the open drawer, under the header.
  const sky = { x: 0, y: 110, width: 300, height: 280 };
  await page.goto(AMONG);
  await globeRendered(page);
  await test.step('Given the camera among the stars, Then Stars is open beside the key, planets and map', async () => {
    await expect(row.getByRole('button')).toHaveText(
      ['Map key', 'Planetary systems', 'Stars', 'Where am I?'],
      {
        useInnerText: true,
      },
    );
    await expect(stars).toHaveAttribute('aria-pressed', 'true');
    await expect(said).toContainText('49,454 stars');
  });
  const before = await page.screenshot({ clip: sky });
  await test.step('When “Red dwarfs” is picked by keyboard, Then they are lit and the rest dimmed, and the words say Hipparcos saw few', async () => {
    await dwarfs.focus();
    await page.keyboard.press('Enter');
    await expect(dwarfs).toHaveAttribute('aria-pressed', 'true');
    await expect(said).toContainText('661 red dwarfs');
    await expect(said).toContainText('Hipparcos measured few stars this faint');
    await expect(page).toHaveURL(/lit=red-dwarfs/);
    await expect
      .poll(async () => (await page.screenshot({ clip: sky })).equals(before))
      .toBe(false);
  });
  await test.step('When Stars is shut and opened from the row, Then the kind lit is kept', async () => {
    await stars.tap();
    await expect(drawer).toHaveAttribute('data-position', 'map');
    await expect(page).toHaveURL(/lit=red-dwarfs/);
    await stars.tap();
    await expect(dwarfs).toHaveAttribute('aria-pressed', 'true');
  });
  expect(problems).toEqual([]);
});

for (const [width, height] of [
  [360, 640],
  [320, 568],
] as const)
  test(`the chart reads on a ${String(width)} px phone (#2341) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'A phone’s size.');
    test.slow();
    await page.setViewportSize({ width, height });
    const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
    const chart = drawer.getByRole('group', { name: 'Kinds of star to light' });
    await page.goto(`${WHOLE}&lit=sun-like`);
    await globeRendered(page);
    await expect(drawer.locator('.star-chart-said')).toContainText('5,589 stars like the Sun');
    await chart.scrollIntoViewIfNeeded();
    await buttonsApart(chart);
    const plot = await chart.boundingBox();
    expect(plot?.width).toBeGreaterThan(width - 80);
    // Nothing of the drawer is wider than the screen.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });

test('on a wide screen the side panel’s Stars has the same chart (#2341)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has the same in its drawer.');
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
  const chart = panel.getByRole('group', { name: 'Kinds of star to light' });
  const blue = chart.getByRole('button', { name: 'Hot blue stars', exact: true });
  await page.goto(`${AMONG}&layers=milkyWay`);
  await globeRendered(page);
  await expect(chart.getByRole('button')).toHaveText(KINDS);
  await buttonsApart(chart);
  // By keyboard, as every list of the panel is.
  await blue.focus();
  await page.keyboard.press('Enter');
  await expect(blue).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('.star-chart-said')).toContainText('1,997 hot blue stars');
  await expect(page).toHaveURL(/lit=hot-blue/);
  await expect(page).toHaveURL(/cam=45\.0000,143\.5000,150000000000/);
  expect(problems).toEqual([]);
});
