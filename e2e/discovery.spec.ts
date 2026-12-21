import { expect, test } from './support';

test.use({ javaScriptEnabled: false });

test('the sitemap and public pages agree without JavaScript @acceptance', async ({
  page,
  request,
}) => {
  const site = 'https://histeclipse.limits.world/';
  expect(await (await request.get('./robots.txt')).text()).toContain(
    'Sitemap: ' + site + 'sitemap.xml',
  );
  const xml = await (await request.get('./sitemap.xml')).text();
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  const paths = [
    '',
    'explore/',
    'data/',
    'eclipses/',
    'science/delta-t/',
    'eclipses/ugarit-1223-bce/',
  ];
  expect(urls).toEqual(expect.arrayContaining(paths.map((path) => site + path)));
  const titles = new Set<string>();
  for (const path of paths) {
    const response = await page.goto('./' + path + '?utm_source=guide');
    expect(response?.status()).toBe(200);
    const title = await page.title();
    titles.add(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site + path);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', site + path);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      site + 'earth-and-sky.png',
    );
  }
  expect(titles.size).toBe(paths.length);
  expect((await request.get('./earth-and-sky.png')).headers()['content-type']).toContain(
    'image/png',
  );
});

test('a reader can follow the field guide to the evidence without scripts @mobile', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: /explore Earth and sky/i }).click();
  await expect(page.locator('section')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const targets = await page
    .locator('section a[href*="#"]')
    .evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).hash));
  expect(targets).toHaveLength(6);
  await page.getByRole('link', { name: 'Data catalogue' }).click();
  for (const hash of targets) await expect(page.locator('tr' + hash)).toHaveCount(1);
});

test('read an eclipse, check its source and compare paths without scripts @acceptance @mobile', async ({
  page,
}) => {
  await page.goto('./explore/');
  await page.getByRole('link', { name: /Browse eclipse records/ }).click();
  await page.getByRole('link', { name: /Ugarit eclipse/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Ugarit eclipse');
  await expect(page.getByRole('link', { name: /de Jong/ })).toHaveAttribute(
    'href',
    'https://doi.org/10.1038/338238a0',
  );
  await expect(page.getByRole('link', { name: /Explore this eclipse/ })).toHaveAttribute(
    'href',
    /sel=solar:-1222-03-05/,
  );
  await page.getByRole('link', { name: /How ΔT changes/ }).click();
  await page.getByRole('link', { name: /Odyssey/ }).click();
  await expect(page.locator('.samples dd')).toHaveText([/Partial/, /Partial/, 'Total']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('link', { name: 'Eclipse catalogue', exact: true }).click();
  await expect(page.locator('tr#solar')).toBeVisible();
});

test('follow a topic to its paper and back to a story without scripts @mobile', async ({
  page,
}) => {
  await page.goto('./explore/');
  await page.getByRole('link', { name: /Browse the library/ }).click();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await page.getByRole('link', { name: 'Gravitational waves', exact: true }).click();
  await page
    .locator('.citations')
    .getByRole('link', { name: /Abbott et al. 2016/ })
    .click();
  const ref = page.locator('article:target');
  await expect(ref).toContainText('Physical Review Letters');
  await ref.getByRole('link', { name: /GW150914: LIGO/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('GW150914');
  await expect(page.getByRole('link', { name: /Open in 3D/ })).toHaveAttribute(
    'href',
    /wave=gw150914/,
  );
});

test('browse themes, inspect a lens and reach its paper without JavaScript @mobile', async ({
  page,
}) => {
  await page.goto('./explore/');
  await page.getByRole('link', { name: 'Space and astronomy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Space and astronomy');
  await page.getByRole('link', { name: 'Gravitational lenses', exact: true }).click();
  await expect(page.locator('.launch')).toHaveAttribute('href', /cosmos=famous-einstein-cross/);
  await page.getByRole('link', { name: /Kelly et al. 2015, SN Refsdal/ }).click();
  const paper = page.locator('article:target');
  await expect(paper.locator('h2 a')).toHaveAttribute(
    'href',
    'https://doi.org/10.1126/science.aaa3350',
  );
  await paper.getByRole('link', { name: 'Gravitational lenses' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gravitational lenses');
});
