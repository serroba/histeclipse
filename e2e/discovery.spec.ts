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
  expect(urls).toEqual([site, site + 'explore/', site + 'data/']);
  const titles = new Set<string>();
  for (const path of ['', 'explore/', 'data/']) {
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
  expect(titles.size).toBe(urls.length);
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
