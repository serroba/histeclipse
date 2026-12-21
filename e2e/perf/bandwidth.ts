/** Daily cold mobile transfer check. Run with node e2e/perf/bandwidth.ts on Node 24. */
import { appendFileSync } from 'node:fs';
import { chromium, devices, type Page, type Request } from '@playwright/test';
import providers from '../../src/data/scientificProviders.json' with { type: 'json' };

const viewer = 'https://histeclipse.limits.world/';
const sites = { viewer, earth: providers.earth.root, universe: providers.universe.root };
const rows = [
  '## Mobile bandwidth by project',
  'One cold startup followed by Explore → Cosmic web, then a separate cold terrain visit. Encoded bodies of completed responses only. Canceled preloads can transfer partial data and are counted separately. The last column models 1,000 identical interactions.',
  '',
  '| Step | Project | Requests | Canceled | Bytes | GB per 1,000 |',
  '| --- | --- | ---: | ---: | ---: | ---: |',
];
const problems: string[] = [];
const browser = await chromium.launch();

async function phone() {
  const profile = devices['Pixel 7'];
  const page = await browser.newPage({
    ...profile,
    userAgent: profile.userAgent + ' histeclipse-live-test',
  });
  page.setDefaultTimeout(60_000);
  await page.addInitScript(() => {
    localStorage.setItem('histeclipse.toured', 'yes');
  });
  // Playwright routing disables browser caching and can duplicate preloads.
  const network = await page.context().newCDPSession(page);
  await network.send('Network.enable');
  await network.send('Network.setBlockedURLs', { urls: ['https://api.honeycomb.io/*'] });
  return page;
}

async function measure(
  page: Page,
  step: string,
  budgets: Record<keyof typeof sites, number>,
  visit: () => Promise<void>,
) {
  const requests: Request[] = [];
  const collect = (request: Request) => {
    requests.push(request);
  };
  page.on('request', collect);
  let complete = false;
  try {
    console.warn('Measuring ' + step);
    await visit();
    await page.waitForLoadState('networkidle');
    complete = true;
  } catch (error) {
    console.error(error);
    problems.push(step + ' failed to render');
  } finally {
    page.off('request', collect);
  }
  for (const site of Object.keys(sites) as (keyof typeof sites)[]) {
    const matches = requests.filter(
      (request) =>
        request.url().startsWith(sites[site]) && !request.url().startsWith(viewer + 'cdn-cgi/'),
    );
    const limit = budgets[site];
    const label = step + ' / ' + site;
    // Chromium cancels speculative viewer preloads, sometimes after the headers.
    // Their partial byte counts are unavailable. Never suppress a provider failure.
    const finished = matches.filter(
      (request) => request.failure()?.errorText !== 'net::ERR_ABORTED',
    );
    const canceled = matches.length - finished.length;
    const row = `| ${step} | ${site} | ${String(matches.length)} | ${String(canceled)} |`;
    try {
      if (!complete || (site !== 'viewer' && canceled > 0)) throw new Error('incomplete');
      const sizes = await Promise.all(
        finished.map(async (request) => {
          const response = await request.response();
          if (response === null || !response.ok() || request.failure() !== null)
            throw new Error('failed response');
          return (await request.sizes()).responseBodySize;
        }),
      );
      const bytes = sizes.reduce((sum, size) => sum + size, 0);
      rows.push(`${row} ${String(bytes)} | ${(bytes / 1e6).toFixed(4)} |`);
      if (limit > 0 && bytes <= 0) problems.push(label + ' missing expected bytes');
      if (bytes > limit || (limit === 0 && matches.length > 0))
        problems.push(`${label} exceeded ${String(limit)} bytes`);
    } catch {
      rows.push(row + ' unknown | — |');
      problems.push(label + ' incomplete measurement');
    }
  }
}

try {
  const page = await phone();
  await measure(page, 'Startup', { viewer: 3_500_000, earth: 0, universe: 0 }, async () => {
    await page.goto(viewer);
    await page.locator('[data-testid="globe"][data-rendered="true"]').waitFor();
  });
  await measure(
    page,
    'Cosmic web',
    { viewer: 3_500_000, earth: 0, universe: 2_000_000 },
    async () => {
      await page.getByRole('button', { name: 'Explore', exact: true }).click();
      const target = page.locator('[data-destination="cosmic-web"]');
      if (!(await target.isVisible()))
        await page.getByRole('tab', { name: 'Space', exact: true }).click();
      await target.click();
      await page
        .locator('.sky-survey > summary')
        .filter({ hasText: 'Explore survey strip' })
        .waitFor();
      // The survey title precedes the camera's arrival. DESI and 6dF then fetch
      // successive batches as they render. A single idle event can miss whole batches.
      await page.waitForFunction(() =>
        ['.desi-tiles', '.south-tiles'].every(
          (selector) => (document.querySelector(selector)?.textContent.length ?? 0) > 0,
        ),
      );
      await page.waitForTimeout(5_000);
    },
  );
  await page.close();
  const relief = await phone();
  await measure(relief, 'Terrain', { viewer: 7_500_000, earth: 500_000, universe: 0 }, async () => {
    await relief.goto(viewer + '?ma=0.021&scale=ice&cam=5,107,1.015');
    await relief.locator('[data-relief-tiles-level="4"]').waitFor();
  });
} finally {
  await browser.close();
  rows.push(
    '',
    'For real usage and coverage see the [bandwidth guide](https://github.com/serroba/histeclipse/blob/main/docs/scientific-providers.md#bandwidth-monitoring).',
    '',
    ...problems.map((problem) => '- ' + problem),
  );
  const report = rows.join('\n') + '\n';
  process.stdout.write(report);
  const path = process.env['GITHUB_STEP_SUMMARY'];
  if (path !== undefined) appendFileSync(path, report);
}
if (problems.length > 0) throw new Error(problems.join(', '));
