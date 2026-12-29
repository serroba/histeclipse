import { test, expect, globeRendered } from './support';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('the outflow paper opens the Milky Way comparison @mobile', async ({ page, isMobile }) => {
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
  const comparison = page.getByRole('dialog', { name: 'Black hole winds' });
  await expect(comparison).toBeVisible();
  await comparison.getByRole('button', { name: 'Close black hole winds' }).click();
  // The comparison is a line at the top of Black holes: in the Galaxy's drawer on a phone, and in
  // its side panel on a wide screen (#2333).
  const layer = isMobile ? '' : '&layers=milkyWay';
  await page.goto(`./?t=2024-05-08T12:00&cam=20,0,360000000000000&topic=black-holes${layer}`);
  await globeRendered(page);
  await page.locator('[data-pick="galaxy:winds"]:visible').click();
  await expect(comparison).toBeVisible();
});

test('compare black hole winds and visit a host even without the survey @mobile', async ({
  page,
}) => {
  await page.route(providers.universe.root + '**', (route) =>
    route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.goto('./?explore=black-hole-winds');
  const params = () => new URL(page.url()).searchParams;
  const comparison = page.getByRole('dialog', { name: 'Black hole winds' });
  await expect(comparison).toBeVisible();
  await expect(comparison.locator('.wind-intro')).not.toContainText('Smethurst');
  await expect(
    comparison.getByRole('link', { name: 'Smethurst et al. 2021', exact: true }),
  ).toHaveAttribute('href', 'https://doi.org/10.1093/mnras/stab2340');
  await expect(comparison.getByRole('img')).toHaveAccessibleName(/Padma.*7,800 light-years/);
  await comparison.getByRole('button', { name: /Neville/ }).click();
  await expect(comparison.getByRole('img')).toHaveAccessibleName(/Neville.*6,800 light-years/);
  await expect.poll(() => params().get('outflow')).toBe('neville');
  await page.reload();
  await expect(comparison.getByRole('button', { name: /Neville/, pressed: true })).toBeVisible();
  await comparison.getByRole('button', { name: /Find Neville in 3D/ }).click();
  await expect(comparison).toBeHidden();
  await expect(page.locator('.famous-card')).toContainText('J1034+3938');
  await expect(page.locator('.famous-pin[title="Neville"]')).toBeVisible();
  await expect.poll(() => params().get('cosmos')).toBe('famous-smethurst-neville');
  const compare = page.getByRole('button', { name: 'Compare winds' });
  await expect(compare).toBeInViewport();
  await compare.click();
  await expect(comparison).toContainText('1,316 ± 29 km/s');
  await page.keyboard.press('Escape');
  await expect(comparison).toBeHidden();
  await expect(page.locator('.famous-card')).toContainText('J1034+3938');
});
