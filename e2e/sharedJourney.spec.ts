import { blockTelemetry, collectProblems, expect, globeRendered, test } from './support';

test('return from Jerusalem to the dinosaur map and resume the same eclipse minute @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?explore=age-of-dinosaurs');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Find T. rex · 70 Ma' }).click();
  await page.getByRole('button', { name: 'Temperature', exact: true }).click();
  await page.getByRole('button', { name: /Chicxulub impact · 66 Ma/ }).click();
  await page.keyboard.press('/');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Herod');
  await search.getByRole('button', { name: /Compare Herod/ }).click();
  const bar = page.locator('.study-bar');
  const slider = bar.getByRole('slider');
  await slider.fill('105');
  await slider.fill('165');
  await bar.getByRole('button', { name: 'Days to Passover' }).click();
  await slider.fill('23');
  await bar.getByRole('button', { name: 'My journey' }).click();
  const journey = page.getByRole('dialog', { name: 'My journey' });
  const stops = journey.locator('li button');
  await expect(stops).toHaveCount(6);
  await expect(stops.nth(1)).toContainText('Tyrannosaurus');
  await expect(stops.nth(2)).toContainText('Dinosaur habitat');
  await expect(stops.nth(3)).toContainText('Chicxulub');
  await expect(stops.last()).toContainText('Day 23');
  await stops.first().click();
  await expect(page.getByRole('button', { name: 'Find T. rex · 70 Ma' })).toBeVisible();
  await expect(page).toHaveURL(/explore=age-of-dinosaurs/);
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  const explore = page.getByRole('dialog', { name: 'Explore' });
  await explore.getByRole('button', { name: 'My journey' }).press('Enter');
  await expect(explore).toBeHidden();
  await journey
    .getByRole('button', { name: /Jerusalem.*Compare nights.*15 min before peak/ })
    .click();
  await expect(slider).toHaveValue('165');
  await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Find T. rex · 70 Ma' })).toBeVisible();
  await page.goForward();
  await expect(slider).toHaveValue('165');
  expect(problems).toEqual([]);
});

test('save one Babylon reading, pause on opening My journey and share just that moment @mobile', async ({
  page,
  context,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?investigation=jerusalem:compare:588:90:9:on');
  const bar = page.locator('.study-bar');
  await bar.getByLabel('Nisannu night').selectOption('8');
  await bar.getByLabel('Show tablet overlay').click();
  const slider = bar.getByRole('slider');
  await slider.fill('126');
  const open = bar.getByRole('button', { name: 'My journey' });
  await open.click();
  const journey = page.getByRole('dialog', { name: 'My journey' });
  await journey.getByText('Save current view').click();
  await journey.getByRole('button', { name: /Back to Babylon/ }).click();
  await expect(open).toBeFocused();
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(128);
  await open.click();
  const stops = journey.locator('li');
  await expect(stops).toHaveCount(3);
  await expect(stops.nth(1)).toContainText('588 BCE · Nisannu 8 · 2h 06m after sunset');
  await stops.nth(1).getByRole('checkbox').check();
  await journey.getByText('Create link').click();
  const link = await journey.getByLabel('Journey link').inputValue();
  expect(decodeURIComponent(link)).not.toMatch(/loc=|cam=|:90:9:on/);
  await page.keyboard.press('Escape');
  await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  const fresh = await context.newPage();
  await blockTelemetry(fresh);
  await fresh.goto(link);
  const shared = fresh.getByRole('dialog', { name: 'My journey' });
  await expect(shared.locator('li')).toHaveCount(1);
  await shared.getByRole('button', { name: /Babylon.*Tablet marks off/ }).click();
  const resumed = fresh.locator('.study-bar');
  await expect(resumed.getByRole('slider')).toHaveValue('126');
  await expect(resumed.getByLabel('Show tablet overlay')).toHaveAttribute('aria-pressed', 'false');
  await expect(resumed.getByLabel('Nisannu night')).toHaveValue('8');
  await expect(resumed.getByRole('button', { name: '588 BCE' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await fresh.close();
  expect(problems).toEqual([]);
});

test('a Passover timeline survives a reload and a visit to Babylonian evidence @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const bar = page.locator('.study-bar');
  await page.goto('./?investigation=herod:days:1:135:peak:3:published');
  await page.locator('.day-tracks').getByRole('button', { name: 'Shorter example' }).click();
  await bar.getByRole('slider').fill('27');
  await expect(page).toHaveURL(/herod:days:1:135:peak:27:short/);
  await page.reload();
  await expect(bar.getByRole('slider')).toHaveValue('27');
  await page.goto('./?investigation=jerusalem:evidence:568:90:9:on:tablet');
  await expect(page.getByRole('heading', { name: 'What did the scribe see?' })).toBeVisible();
  await bar.getByRole('button', { name: 'My journey' }).click();
  const journey = page.getByRole('dialog', { name: 'My journey' });
  await expect(journey.locator('li')).toHaveCount(2);
  await journey.getByRole('button', { name: /Jerusalem.*Days to Passover.*Day 27/ }).click();
  await expect(bar.getByRole('slider')).toHaveValue('27');
  await expect(page.locator('.day-tracks')).toContainText('5 days to spare');
  await bar.getByRole('button', { name: 'Compare' }).click();
  await expect(bar.getByRole('slider')).toHaveValue('135');
  await bar.getByRole('button', { name: 'My journey' }).click();
  await journey
    .locator('li')
    .getByRole('button', { name: /Babylon.*The tablet/ })
    .click();
  await expect(page.getByRole('heading', { name: 'What did the scribe see?' })).toBeVisible();
  expect(problems).toEqual([]);
});
