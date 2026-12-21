import { expect, test, globeRendered } from './support';

test('search the library on demand and open a fossil site in the globe @mobile', async ({
  page,
}) => {
  let loads = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/library/search.json')) loads++;
  });
  await page.goto('./library/');
  const box = page.getByRole('searchbox');
  await expect(box).toBeVisible();
  expect(loads).toBe(0);
  await box.fill('mammal');
  await page.getByRole('button', { name: 'Show more results' }).click();
  await expect(page.locator('.lookup li')).toHaveCount(24);
  await box.fill('Kulindadromeus');
  await page
    .locator('.lookup')
    .getByRole('link', { name: /Kulindadromeus zabaikalicus/ })
    .click();
  expect(loads).toBe(1);
  const item = page.locator('article:target');
  await expect(item).toContainText('Kulinda');
  await item.getByRole('link', { name: /Open in 3D/ }).click();
  await globeRendered(page);
  await expect(page).toHaveURL(/ma=167.2/);
  await expect(page).toHaveURL(/layers=feathers/);
});

test('find a paper by DOI, a planet by name and an eclipse by its ancient source @mobile', async ({
  page,
}) => {
  await page.goto('./references/');
  const box = page.getByRole('searchbox');
  const results = page.locator('.lookup');
  await box.fill('10.1103/PhysRevLett.116.061102');
  await expect(results.getByRole('link', { name: /Abbott et al. 2016/ })).toHaveAttribute(
    'href',
    /references\/a\/#abbott2016/,
  );
  await box.fill('Almagest');
  await expect(results.locator('a[href$="babylon-621-bce/"]')).toHaveText('Ptolemy, Almagest V.14');
  await box.fill('51 Peg b');
  await results.getByRole('link', { name: 'Mayor & Queloz 1995' }).click();
  await expect(
    page.locator('article:target').getByRole('link', { name: '51 Peg b · discovery' }),
  ).toHaveAttribute('href', /exo=/);
});

test('a failed search download leaves the subject links usable', async ({ page }) => {
  await page.route('**/library/search.json', (route) => route.abort());
  await page.goto('./library/');
  await page.getByRole('searchbox').fill('climate');
  await expect(page.getByRole('status')).toContainText('Browse the lists below');
  await page.getByRole('link', { name: 'Geological time', exact: true }).click();
  await expect(page.locator('#Jurassic')).toContainText('Jurassic');
});

test('find ancient Australia and open the human evidence on the globe @mobile', async ({
  page,
}) => {
  await page.goto('./library/');
  await page.getByRole('searchbox').fill('Ancient Australia');
  await page.locator('.lookup').getByRole('link', { name: 'Ancient Australia' }).click();
  await expect(page.getByRole('link', { name: /Australia in the Cretaceous/ })).toHaveAttribute(
    'href',
    /ma=100/,
  );
  await page.getByRole('link', { name: /Visit Madjedbebe/ }).click();
  await globeRendered(page);
  await expect(page.locator('.human-site', { hasText: 'Madjedbebe' })).toBeVisible();
});
