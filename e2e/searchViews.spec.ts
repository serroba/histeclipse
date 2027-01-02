import { showLayerRail, collectProblems, expect, globeRendered, readMore, test } from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('find dinosaurs by name and return to choose general extinctions @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  const input = search.getByRole('searchbox');
  const views = search.getByRole('region', { name: 'Explore' });
  await input.fill('dinosaurs');
  const fossil = views.getByRole('button', { name: /From T. rex to the impact/ });
  await fossil.click();
  await expect(page).toHaveURL(/finds=dinosaurs:38613/);
  await expect(page.getByRole('button', { name: /Chicxulub impact · 66 Ma/ })).toBeVisible();
  await page.goBack();
  await expect(fossil).toBeFocused();
  await input.fill('Mass extinctions');
  await views.getByRole('button', { name: /Mass extinctions/ }).click();
  await expect(page).toHaveURL(/[?&]ma=251\.9(&|$)/);
  await showLayerRail(page);
  await expect(page.getByRole('button', { name: 'Mass extinctions', pressed: true })).toBeVisible();
  await expect(page.locator('.dinosaur-journey')).toBeHidden();
  expect(problems).toEqual([]);
});

test('find both Herod views alongside the historical records @acceptance @mobile', async ({
  page,
}) => {
  test.slow(); // Two WebGL skies and a second trip from the same search.
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  const search = page.getByRole('dialog', { name: 'Search' });
  const input = search.getByRole('searchbox');
  const views = search.getByRole('region', { name: 'Explore' });
  await page.keyboard.press('/');
  await input.fill('Herod');
  await expect(views.getByRole('button')).toHaveCount(2);
  await expect(search.locator('.search-hit').first()).toContainText('Herod');
  await search.getByRole('button', { name: /^Papers/ }).click();
  await expect(views).toBeHidden();
  await search.getByRole('button', { name: 'Views & texts' }).click();
  const compare = views.getByRole('button', { name: /Compare Herod/ });
  await input.press('ArrowDown');
  await expect(compare).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(search).toBeHidden();
  const nights = page.getByRole('region', { name: 'Compare nights' });
  await expect(nights).toContainText('13 Mar 4 BCE');
  await expect(nights).toContainText('10 Jan 1 BCE');
  await expect(page.locator('.study-bar').getByRole('slider')).toHaveValue('180');
  await expect(page).toHaveURL(/investigation=herod:compare/);
  await page.goBack();
  await expect(nights).toBeHidden();
  await expect(page).not.toHaveURL(/investigation=/);
  await expect(compare).toBeFocused();
  await expect(input).toHaveValue('Herod');
  await page.goForward();
  await expect(search).toBeHidden();
  await expect(nights).toBeVisible();
  await page.goBack();
  await expect(compare).toBeFocused();
  await views.getByRole('button', { name: /Passover/ }).click();
  await expect(page.locator('.day-tracks .day-lane')).toHaveCount(2);
  await expect(page).toHaveURL(/investigation=herod:days/);
  await expect(page).not.toHaveURL(/Herod|Passover/);
  expect(problems).toEqual([]);
});

test('a tablet number leads to both Babylon skies without opening a record @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('VAT 4956');
  await expect(search.getByRole('button', { name: /Read the Babylonian/ })).toBeVisible();
  await search.getByRole('button', { name: /Compare the skies over Babylon/ }).click();
  const nights = page.getByRole('region', { name: 'Compare nights' });
  await expect(nights).toContainText('30 Apr 568 BCE');
  await expect(nights).toContainText('10 May 588 BCE');
  await expect(page).toHaveURL(/investigation=jerusalem:compare/);
  await expect(page).not.toHaveURL(/VAT|4956/);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('find the impact by name while the texts are offline @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  await page.route('**/data/passages.json', (route) => route.abort());
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.keyboard.press('/');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Chicxulub');
  await expect(search.getByRole('status')).toContainText('Could not load the texts');
  await search.getByRole('button', { name: /Chicxulub impact.*66 million years ago/ }).click();
  await expect(page).toHaveURL(/explore=chicxulub/);
  await expect(page).toHaveURL(/[?&]ma=66(&|$)/);
  await expect(page.getByRole('button', { name: 'Play impact' })).toBeVisible();
  await expect(page.locator('.strike-clock')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Start with T. rex' })).toBeVisible();
});

test('an author’s name leads to the find they described, told of in the corner @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.keyboard.press('/');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Tim White');
  const herto = search.locator('[data-passage="human:herto"] .search-hit');
  await expect(search.locator('.search-hit').first()).toContainText('Herto: Homo sapiens');
  await herto.click();
  await expect(search).toBeHidden();
  await expect(page).toHaveURL(/layers=[^&]*humans/);
  // Told of in the corner, with nothing over the view.
  await expect(page.getByTestId('thing').getByRole('heading')).toContainText('Herto');
  await expect(await readMore(page)).toContainText('Tim White and colleagues');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a co-author’s name finds the person, their papers and what they describe @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/data/papers.json')) asked.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  expect(asked, 'the authors are not part of startup').toEqual([]);
  await page.keyboard.press('/');
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Berhane Asfaw');
  await search.getByRole('button', { name: /^Berhane Asfaw · \d+ papers$/ }).click();
  const paper = search
    .locator('.search-paper')
    .filter({ has: page.locator('a[href="https://doi.org/10.1038/nature01669"]') });
  await expect(paper).toContainText('Pleistocene Homo sapiens from Middle Awash, Ethiopia');
  await paper.locator('.search-anchor').first().click();
  await expect(search).toBeHidden();
  await expect(page).toHaveURL(/layers=[^&]*humans/);
  // Told of in the corner, with nothing over the view.
  await expect(page.getByTestId('thing').getByRole('heading')).toContainText('Herto');
  await expect(await readMore(page)).toContainText('Tim White and colleagues');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  expect(asked).toHaveLength(1);
  expect(problems).toEqual([]);
});
