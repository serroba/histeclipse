import { phaseAnnotation, profileViewer, profiling } from './phases';
import { installVirtualDisplay } from './virtualDisplay';
/** Steps shared by the end-to-end features, and the test they run in. */

import {
  devices,
  expect,
  test as base,
  type BrowserContext,
  type CDPSession,
  type Locator,
  type Page,
  type Request,
} from '@playwright/test';

import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { emptyTransfer, observeTransfer, transferAnnotation, type Transfer } from './transfer';

export { expect };

const readings = new WeakMap<BrowserContext, Transfer>();

/**
 * The scenarios run against the live site after each deploy (#348): what production adds to
 * the build CI tested (the host, the domain, the edge's cache and headers, a stale page after a
 * release). Nightly, only these tests need the live host.
 */
export const LIVE = { tag: '@live' };
/**
 * The tests that between them draw every shader once: the globe's, the sky's, the 3D stories'
 * and the 3D charts'. They run on a Mac in every pull request, where a shader can fail to compile
 * that compiles on Linux (#110); the rest of the suite runs there nightly.
 */
export const GPU = { tag: '@gpu' };
export const LIVE_GPU = { tag: ['@live', '@gpu'] };

/**
 * What the live site sends elsewhere, and only the live site: telemetry to Honeycomb (blocked
 * below) and the analytics beacon Cloudflare's edge adds to the page. Nothing a feature needs.
 */
export const LIVE_TELEMETRY_HOSTS: readonly string[] = [
  'api.honeycomb.io',
  'static.cloudflareinsights.com',
];

/**
 * Whether `url` is the live site's telemetry: to Honeycomb, Cloudflare's beacon or its posts, or
 * the edge's trace that names the reader's country (src/telemetry/edge.ts), which a page left
 * mid-request aborts.
 */
function liveTelemetry(url: string): boolean {
  const { host, pathname } = new URL(url);
  return (
    LIVE_TELEMETRY_HOSTS.includes(host) ||
    pathname.startsWith('/cdn-cgi/rum') ||
    pathname === '/cdn-cgi/trace'
  );
}

/** Whether the tests run against a published site, and not a build on this machine. */
export const ON_A_SITE = !/^(?:https?:\/\/(?:localhost|127\.0\.0\.1)\b|$)/.test(
  process.env['BASE_URL'] ?? '',
);

export interface DisplayOptions {
  /** Frames per second the display gives, exactly; null for the browser's own. */
  readonly refreshRate: number | null;
  /** Whether a bare visit opens the first visit's tour; off, but for the tour's own scenarios. */
  readonly firstVisitTour: boolean;
}

/**
 * Keep the Moon's formation clock from fetching its simulated impact, 4.8 MB on Histeclipse
 * Earth: it plays the drawing instead, as when the file fails to load. The simulated one is drawn
 * from a small made-up run in e2e/gpu.
 */
export async function withoutSimulatedImpact(page: Page): Promise<void> {
  await page.route(/histeclipse-earth\/releases\/moon-impact-/, (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '{}',
    }),
  );
}

/** The pixel density of the phone the mobile project emulates (playwright.config.ts). */
const PHONE_DENSITY = devices['Pixel 7'].deviceScaleFactor;

/**
 * The phone at its own pixel density, for a file whose subject is drawing at the screen's density:
 * a canvas sized by devicePixelRatio, read back or tapped by position, where a mix-up of CSS and
 * device pixels can't show at 1. The phone project otherwise draws at 1 (#1963); desktop stays at 1.
 */
export const atPhoneDensity = {
  deviceScaleFactor: async (
    { isMobile }: { isMobile: boolean },
    use: (density: number) => Promise<void>,
  ): Promise<void> => {
    await use(isMobile ? PHONE_DENSITY : 1);
  },
};

// Routing every page disables its HTTP cache. Block telemetry in Chromium,
// leaving Playwright's independent browser contexts and scenario routes intact.
export async function blockTelemetry(page: Page): Promise<void> {
  const network = await page.context().newCDPSession(page);
  const totals = readings.get(page.context());
  if (totals !== undefined) observeTransfer(network, totals);
  await network.send('Network.enable');
  await network.send('Network.setBlockedURLs', { urls: ['https://api.honeycomb.io/*'] });
  if (!ON_A_SITE) await withoutStarFiles(network);
}

/**
 * Answer the page's requests for stars on Histeclipse Universe with nothing. Gaia's are 2 MB, and
 * any local test that goes out to the Galaxy would fetch them: the site draws the Hipparcos stars'
 * mark instead, as when the file fails. Omega Centauri's are half a megabyte: its seven fast stars
 * and its story do without. Asked of Chromium for these addresses alone, since a route would turn
 * off the page's cache. A test on the live site gets the stars.
 */
async function withoutStarFiles(network: CDPSession): Promise<void> {
  network.on('Fetch.requestPaused', ({ requestId }) => {
    network
      .send('Fetch.fulfillRequest', {
        requestId,
        responseCode: 204,
        responseHeaders: [{ name: 'access-control-allow-origin', value: '*' }],
      })
      .catch(() => undefined); // The page has gone.
  });
  await network.send('Fetch.enable', {
    patterns: [providers.milkyWay, providers.clusters].map(({ root, release }) => ({
      urlPattern: `${root}releases/${release}/*`,
    })),
  });
}

/**
 * Playwright's test, with the display's refresh rate as a project option: a 120 Hz project
 * runs the features with frames at that rate, as a fast Mac or phone gives them.
 */
export const test = base.extend<DisplayOptions>({
  refreshRate: [null, { option: true }],
  firstVisitTour: [false, { option: true }],
  page: async ({ page, refreshRate, firstVisitTour }, use, info) => {
    const totals = emptyTransfer();
    const context = page.context();
    let navigations = 0;
    function countDocument(request: Request): void {
      // A popup can request its first document before Playwright has its frame.
      if (request.isNavigationRequest() && request.redirectedFrom() === null) navigations++;
    }
    if (process.env['CI'] !== undefined || profiling) {
      readings.set(context, totals);
      context.on('request', countDocument);
    }
    await blockTelemetry(page);
    const profile = profiling ? await profileViewer(page) : undefined;
    // A bare visit opens the first visit's tour, whose bubble may sit over what a scenario
    // taps; it is marked seen unless a scenario is about the tour (tour.spec.ts).
    if (!firstVisitTour) {
      await page.addInitScript(() => {
        try {
          localStorage.setItem('histeclipse.toured', 'yes');
        } catch {
          // No storage: the tour shows, as for a reader in a private window.
        }
      });
    }
    if (refreshRate !== null) {
      await page.addInitScript(installVirtualDisplay, refreshRate);
    }
    try {
      await use(page);
    } finally {
      if (readings.delete(context)) {
        context.off('request', countDocument);
        info.annotations.push({ type: transferAnnotation, description: JSON.stringify(totals) });
        info.annotations.push({
          type: phaseAnnotation,
          description: JSON.stringify({ navigations, viewer: await profile?.() }),
        });
      }
    }
  },
});

export function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`));
  const loaded = new Set<string>();
  page.on('requestfinished', (request) => loaded.add(request.url()));
  // A test's own page.goto drops what the page it leaves was still fetching: on the live site,
  // slower than a local server, a texture can still be on its way (#1447). Not the page's fault.
  // Counted at each new document's request; the app's own changes of address make none. Until
  // the new document arrives the page being left still runs, and what it asks for then is its
  // own: the deep-time test left as the plate boundaries' index came in, and the frame the old
  // page then asked for was dropped on the new one's arrival, counted as the new page's.
  let documents = 0;
  let leaving = false;
  const askedOn = new WeakMap<Request, number>();
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      documents += 1;
      leaving = true;
      askedOn.set(request, documents);
      return;
    }
    askedOn.set(request, leaving ? documents - 1 : documents);
  });
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) leaving = false;
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    const error = request.failure()?.errorText ?? '';
    if (liveTelemetry(url)) return;
    if (error === 'net::ERR_ABORTED' && (askedOn.get(request) ?? documents) < documents) return;
    // The live site's data may be served stale while revalidated (`stale-while-revalidate`): the
    // page has its copy, and the browser's check behind it can be dropped, so a test failed or
    // passed by how old the edge's copy was. Only one already loaded is let pass.
    if (error === 'net::ERR_ABORTED' && loaded.has(url)) return;
    problems.push(`request failed: ${url} ${error}`.trim());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      problems.push(`HTTP ${String(response.status())}: ${response.url()}`);
    }
  });
  return problems;
}

/**
 * Waits until no request the page made is still out, for a moment. Unlike `networkidle`, a
 * request is let pass once its URL has loaded: the files the page preloads by hand
 * (`boot-preloads` in index.html) are fetched again by the app, served from the preload, and
 * Playwright never hears that second request end, so on the live site `networkidle` never came
 * and the daily run failed (#1295). Call before the page goes anywhere, await `settled` after.
 */
export function watchLoads(page: Page): { settled: () => Promise<void> } {
  const loaded = new Set<string>();
  const out = new Set<Request>();
  page.on('request', (request) => out.add(request));
  page.on('requestfinished', (request) => {
    out.delete(request);
    loaded.add(request.url());
  });
  page.on('requestfailed', (request) => out.delete(request));
  const pending = (): number => [...out].filter((request) => !loaded.has(request.url())).length;
  return {
    settled: async () => {
      let quietSince = Date.now();
      await expect
        .poll(
          () => {
            if (pending() > 0) quietSince = Date.now();
            return Date.now() - quietSince;
          },
          { timeout: 20_000, intervals: [100] },
        )
        .toBeGreaterThanOrEqual(500);
    },
  };
}

/**
 * Wait for the link's camera to come to rest within `within` degrees of a place. A glide can end
 * a hundredth of a degree off its target (37.9691, 23.7410 for Athens on one CI run, #1958), so a
 * check after one doesn't read the coordinates to the digit (#1966).
 */
export async function expectCameraAt(
  page: Page,
  lat: number,
  lon: number,
  within = 0.05,
): Promise<void> {
  await expect
    .poll(
      () => {
        const [at = NaN, along = NaN] = (new URL(page.url()).searchParams.get('cam') ?? '')
          .split(',')
          .map(Number);
        return Math.abs(at - lat) < within && Math.abs(along - lon) < within;
      },
      { message: `the camera within ${String(within)}° of ${String(lat)}, ${String(lon)}` },
    )
    .toBe(true);
}

export async function globeRendered(page: Page): Promise<void> {
  await expect(page.getByTestId('globe')).toHaveAttribute('data-rendered', 'true');
}

/**
 * The viewpoints (#1619): on a phone they fold under one picker, "View: Orbit", opened first
 * here; a wider screen shows them side by side.
 */
export async function viewpoints(page: Page): Promise<Locator> {
  // A phone keeps the views behind More controls while an eclipse is open.
  if ((page.viewportSize()?.width ?? 0) <= 760) await showLayerRail(page);
  const pick = page.locator('.view-pick');
  if ((await pick.isVisible()) && (await pick.getAttribute('aria-expanded')) !== 'true') {
    await pick.click();
  }
  return page.getByRole('group', { name: 'Viewpoint' });
}

/** Pick a viewpoint by its name (Sky, Orbit, Earthrise…), from a phone's picker too. */
export async function pickView(page: Page, name: string): Promise<void> {
  await (await viewpoints(page)).getByRole('button', { name, exact: true }).click();
}

/**
 * A header tool by its name: on a phone Life, Boundaries and Full view fold behind ⋯
 * (#1619), opened first here.
 */
export async function headerTool(page: Page, name: string, exact = true): Promise<Locator> {
  const more = page.getByRole('button', { name: 'More tools' });
  if ((await more.isVisible()) && (await more.getAttribute('aria-expanded')) !== 'true') {
    await more.click();
  }
  return page.getByRole('button', { name, exact });
}

/**
 * Go into the universe's story by one of its ways in: a phone keeps them behind Moments (#2336).
 */
export async function enterStory(page: Page, name: string): Promise<void> {
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const way = clock.getByRole('button', { name, exact: true });
  const moments = clock.getByRole('button', { name: 'Moments and sources' });
  await expect(moments).toBeVisible();
  if (!(await way.isVisible())) await moments.click();
  await way.click();
}

/**
 * Source credits sit under a "Sources" toggle in the date panel: open it. In deep time on a phone
 * the panel is folded to its date, and the toggle waits behind its arrow (#2086).
 */
export async function openSources(page: Page): Promise<void> {
  await showLayerRail(page);
  const sources = page.locator('.credits');
  if ((await sources.getAttribute('open')) === null) await sources.locator('summary').click();
}

/** Open the Layers panel, unless it is open already. */
export async function openLayers(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Layers', exact: true });
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
  await expect(page.getByRole('dialog', { name: 'Layers' })).toBeVisible();
}

/**
 * Turn a layer on (#1137): from Layers, ticked in its panel by its name there (`Impact craters`),
 * which then closes.
 */
export async function turnOnLayer(page: Page, name: string, on = true): Promise<void> {
  await openLayers(page);
  const panel = page.getByRole('dialog', { name: 'Layers' });
  await panel.getByRole('checkbox', { name, exact: true }).setChecked(on);
  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toBeHidden();
  // The button hears of it a moment after: read before that, it would not be tapped to open again.
  const button = page.getByRole('button', { name: 'Layers', exact: true });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
}

/**
 * Turn a curve on (#2245): from Curves on the time bar shown, ticked by its name there, then
 * folded again.
 */
export async function turnOnCurve(page: Page, name: string, on = true): Promise<void> {
  await showYearControls(page);
  const folded = page.locator('.deep-time[data-position=map]:visible .deep-handle');
  if (await folded.isVisible()) await folded.click();
  const toggle = page.locator('.curves-toggle').filter({ visible: true });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  const list = page.getByRole('group', { name: 'Curves along the time bar' });
  await list.getByRole('checkbox', { name, exact: true }).setChecked(on);
  await toggle.click();
  await expect(list).toBeHidden();
}

/** Open the deep-time bar's details (folded until opened), unless they are open already. */
export async function showDeepDetails(page: Page): Promise<void> {
  const handle = page.getByRole('navigation', { name: 'Deep time' }).locator('.deep-handle');
  await expect(handle).toBeVisible();
  if ((await handle.getAttribute('aria-expanded')) !== 'true') await handle.click();
  await expect(page.getByTestId('deep-details')).toBeVisible();
}

/** Unfold the date panel on a phone: the layer rail, Sources and the views come back with it. */
export async function showLayerRail(page: Page): Promise<void> {
  const more = page.locator('.hud[data-fold="folded"] .hud-fold');
  if (await more.isVisible()) await more.click();
}

export async function showPeriodBands(page: Page): Promise<void> {
  await showDeepDetails(page);
  const expand = page.locator('.deep-time[data-position="half"] .sheet-size');
  if (await expand.isVisible()) await expand.click();
}

export async function showYearControls(page: Page): Promise<void> {
  const toggle = page.locator('.holocene-bar[data-fold="folded"] .bar-fold');
  if (await toggle.isVisible()) await toggle.click();
}

/**
 * Pick how far back time reaches, in the time bar's scale row (#1116): Years, Ice ages, 540 Myr,
 * 4.6 Gyr. On a phone a chip opens them first.
 */
export async function pickSpan(page: Page, span: string): Promise<void> {
  await showYearControls(page);
  const folded = page.locator('.deep-time[data-position=map]:visible .deep-handle');
  if (await folded.isVisible()) await folded.click();
  const chip = page.locator('.time-scale-chip').filter({ visible: true });
  if ((await chip.count()) > 0) await chip.click();
  await page
    .getByRole('group', { name: 'Time range presets' })
    .filter({ visible: true })
    .getByRole('button', { name: span, exact: true })
    .click();
}

/**
 * A preset in the time bar shown (#1116), to check whether it is picked: found even while a
 * phone's chip has the presets folded away.
 */
export function spanPreset(page: Page, span: string): Locator {
  return page
    .locator(':is(.deep-time, .holocene-bar):visible .time-scale')
    .getByRole('button', { name: span, exact: true, includeHidden: true });
}

/** Wait until the sky view has drawn. */
export async function skyRendered(page: Page): Promise<void> {
  await expect(page.getByTestId('sky')).toHaveAttribute('data-rendered', 'true');
}

/** The middle of the space the panels leave free, at `x` (by default the middle). */
/**
 * Where the globe's centre is on screen: the middle of the space the panels leave free, as the
 * page measures it (--free-top, --free-bottom, --free-left, #946).
 */
export async function globeCentre(page: Page): Promise<{ x: number; y: number }> {
  return page.evaluate(() => {
    // The page sets them on its root, the element that holds the panels.
    const root = document.querySelector('[style*="--free-bottom"]') ?? document.documentElement;
    const style = getComputedStyle(root);
    const px = (name: string): number => Number.parseFloat(style.getPropertyValue(name)) || 0;
    const [top, bottom, left] = [px('--free-top'), px('--free-bottom'), px('--free-left')];
    return {
      x: (left + window.innerWidth) / 2,
      y: (top + window.innerHeight - bottom) / 2,
    };
  });
}

export async function freeSpot(page: Page, x?: number): Promise<{ x: number; y: number }> {
  const top = (await page.locator('.hud').boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  const bottom = (await page.locator('.bottom').boundingBox()) ?? { y: 0 };
  const viewport = page.viewportSize() ?? { width: 0, height: 0 };
  const narrow = viewport.width <= 600;
  const from = narrow ? top.y + top.height : 0;
  // On wide screens the date panel sits at the left, so aim between it and the right edge.
  const left = narrow ? 0 : top.x + top.width;
  return { x: x ?? (left + viewport.width) / 2, y: (from + bottom.y) / 2 };
}

/** A thing told of in the corner of the view, with the rest of what is known of it opened. */
export async function readMore(page: Page): Promise<Locator> {
  const corner = page.getByTestId('thing');
  await corner.getByText('More about it', { exact: true }).click();
  return corner;
}

/** Follow the visible Life entry on a wide screen, or Explore on a phone. */
export async function openLifeCatalogue(page: Page): Promise<void> {
  const finder = page.getByRole('button', { name: 'Life · Browse stories and animals' });
  if (await finder.isVisible()) {
    await finder.click();
    return;
  }
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'Life' }).click();
  await page.getByRole('button', { name: 'Life through time', exact: true }).click();
}

/** The mean colour of a part of the page as drawn, each channel 0 to 255. */
export async function meanColour(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
): Promise<{ red: number; green: number; blue: number }> {
  const picture = await page.screenshot({ clip });
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('no 2D canvas');
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    const mean = (channel: number): number => {
      let sum = 0;
      for (let at = channel; at < data.length; at += 4) sum += data[at] ?? 0;
      return sum / (data.length / 4);
    };
    return { red: mean(0), green: mean(1), blue: mean(2) };
  }, picture.toString('base64'));
}
