import { test, expect, globeRendered } from './support';
import type { Page } from '@playwright/test';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

const params = (page: Page) => new URL(page.url()).searchParams;

/** The story beside the Galaxy, and how much of the Galaxy it leaves: no dialog over either. */
async function told(page: Page) {
  const story = page.getByRole('region', { name: 'Black hole winds' });
  await expect(story).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  return story;
}

test('the outflow paper opens the winds on the Milky Way @mobile', async ({ page, isMobile }) => {
  test.slow(
    isMobile,
    'Opening the comparison from two page loads can take 30 s with software WebGL.',
  );
  await page.goto('./?cam=0,0,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('Smethurst 2021');
  await search.getByRole('button', { name: /^Papers/ }).click();
  await search.getByRole('button', { name: 'Black hole winds', exact: true }).click();
  await expect(search).toBeHidden();
  const story = await told(page);
  await page.getByRole('button', { name: '← Milky Way' }).click();
  await expect(story).toBeHidden();
  // The comparison is a line at the top of Black holes: in the Galaxy's drawer on a phone, and in
  // its side panel on a wide screen (#2333).
  const layer = isMobile ? '' : '&layers=milkyWay';
  await page.goto(`./?t=2024-05-08T12:00&cam=20,0,360000000000000&topic=black-holes${layer}`);
  await globeRendered(page);
  await page.locator('[data-pick="galaxy:winds"]:visible').click();
  await told(page);
  // The Sun, which the ring is measured against, is clear of the story.
  const sun = page.locator('.galaxy-space-name').filter({ hasText: /^Sun$/ });
  await expect(sun).toBeVisible();
  await expect
    .poll(async () => {
      const [name, corner] = await Promise.all([sun.boundingBox(), story.boundingBox()]);
      if (name === null || corner === null) return false;
      return name.y + name.height < corner.y || name.x > corner.x + corner.width;
    })
    .toBe(true);
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(story).toBeHidden();
  await expect(page.locator('[data-pick="galaxy:winds"]:visible')).toBeVisible();
});

test('compare black hole winds and visit a host even without the survey @mobile', async ({
  page,
}) => {
  await page.route(providers.universe.root + '**', (route) =>
    route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.goto('./?explore=black-hole-winds');
  const story = await told(page);
  await expect(story).toContainText('Padma’s wind would reach 7,800 light-years');
  await story.getByText('How do we know?').click();
  await expect(
    story.getByRole('link', { name: 'Smethurst et al. 2021', exact: true }),
  ).toHaveAttribute('href', 'https://doi.org/10.1093/mnras/stab2340');
  await story.getByRole('button', { name: /^Neville/ }).click();
  await expect(story).toContainText('Neville’s wind would reach 6,800 light-years');
  await expect.poll(() => params(page).get('outflow')).toBe('neville');
  await page.reload();
  await expect(story.getByRole('button', { name: /^Neville/, pressed: true })).toBeVisible();
  await story.getByRole('button', { name: /Find Neville in 3D/ }).click();
  await expect(story).toBeHidden();
  await expect(page.locator('.famous-card')).toContainText('J1034+3938');
  await expect(page.locator('.famous-pin[title="Neville"]')).toBeVisible();
  await expect.poll(() => params(page).get('cosmos')).toBe('famous-smethurst-neville');
  const compare = page.getByRole('button', { name: 'Compare winds' });
  await expect(compare).toBeInViewport();
  await compare.click();
  // Home to our own Galaxy, with Neville's wind on it, and back out the same way.
  await expect(story).toContainText('Neville’s wind would reach');
  await expect(page.locator('.famous-card')).toBeHidden();
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(story).toBeHidden();
  await expect(page.locator('.famous-card')).toContainText('J1034+3938');
});
