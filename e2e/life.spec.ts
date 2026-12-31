/**
 * Feature: an animal's story. Find an animal by the name a reader knows, and its lineage's
 * fossil finds are told on the globe through deep time: where its kinds were found as the
 * continents moved, how warm it was there, and whether land joined the continents it reached.
 */

import type { Page } from '@playwright/test';

import { capturePreview } from './capturePreview';
import {
  blockTelemetry,
  collectProblems,
  expect,
  globeRendered,
  openLifeCatalogue,
  test,
  headerTool,
} from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

// A one-pixel image, for PhyloPic's and Wikimedia's pictures: the suite reaches out to neither.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

async function stubPictures(page: Page): Promise<void> {
  await page.route(
    /^https:\/\/(images\.phylopic\.org|api\.gbif\.org|(upload|thumb)\.wikimedia\.org)\//,
    (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
}

test('Life opens the 3D fossil tree from a retired classification link @acceptance @mobile', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/data/tree-of-life.json')) requests.push(request.url());
  });
  await page.goto('./?ma=90&tree=ott770315');
  await globeRendered(page);
  await expect(page).toHaveURL(/[?&]ma=90(?:&|$)/);
  await openLifeCatalogue(page);
  await expect(page.getByRole('button', { name: 'Tree of life' })).toHaveCount(0);
  await page.getByRole('button', { name: '3D fossil tree' }).click();
  await expect(page.getByTestId('depth-canvas')).toBeVisible();
  await expect(page.getByTestId('lineages-focus').getByRole('heading')).toHaveText('Tyrannosaurus');
  expect(requests).toEqual([]);
});

test('finding the lion opens the oldest cats on the globe @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByTestId('life-panel');
  await stubPictures(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await openLifeCatalogue(page);
    await capturePreview(page, 'life-catalogue');
  });
  await test.step('When they type "lion" and pick it', async () => {
    await page.getByRole('searchbox', { name: 'Find an animal' }).fill('lion');
    const lion = page.locator('.life-found .famous-item').first();
    await expect(lion).toContainText('Panthera, a kind (genus)');
    await lion.click();
  });
  await test.step('Then deep time opens at the oldest cats, the globe coloured by warmth', async () => {
    await expect(page).toHaveURL(/life=mammals:41045:41066/);
    await expect(page).toHaveURL(/layers=[a-z,]*temperature/);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('heading', { name: 'Lion' })).toBeVisible();
    await expect(globe).toHaveAttribute('data-life-marks', /^[1-9]\d*$/);
  });
  expect(problems).toEqual([]);
});

test('a lion story link shows the cats’ crossings and opens a fossil site card @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByTestId('life-panel');
  const card = page.getByTestId('life-card');
  await stubPictures(page);
  await test.step('Given the cats’ story 10 million years ago, where it names Panthera', async () => {
    await page.goto('./?ma=10&life=mammals:41045:41066&cam=30,80,3.4');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-life-marks', /^[1-9]\d*$/);
    // On a phone the panel starts folded to its heading, clear of the globe.
    const show = panel.getByRole('button', { name: 'Show the story' });
    if (await show.isVisible()) await show.click();
  });
  await test.step('Then the panel charts the continents and their doors, and says the moments', async () => {
    await expect(panel.locator('.life-row-name').first()).toBeVisible();
    await expect(panel.locator('.life-row.is-door').first()).toBeAttached();
    await expect(panel.locator('.life-chapter-title').first()).toHaveText('The oldest finds');
    await expect(panel.locator('.life-chapters').first()).toContainText(
      'First found in South America',
    );
    await expect(panel.locator('.life-chapters').first()).toContainText(
      'Land joined it to North America',
    );
    // Beside the maps' doors, what published studies date of the doors the cats crossed.
    await expect(
      panel
        .locator('.life-door-told[data-door="panama"]')
        .getByRole('link', { name: 'O’Dea et al. 2016' }),
    ).toBeVisible();
    await expect(page.locator('.life-callout:visible').first()).toBeVisible();
    // Beside the fossils, when DNA dates the lion's genus: each of the study's two datings.
    await expect(panel.locator('.life-dated-view')).toHaveCount(2);
    await expect(panel.locator('.life-dated-view').first()).toContainText('Panthera split from');
  });
  await test.step('When they tap a picture of a kind beside the globe', async () => {
    const fold = panel.getByRole('button', { name: 'Fold the story' });
    await fold.click();
    await page.locator('.life-callout:visible').first().click();
  });
  await test.step('Then its site’s card says the finds, the place then and today, and the ways on', async () => {
    await expect(card).toBeVisible();
    await expect(card).toContainText('This site');
    await expect(card).toContainText('million years ago');
    await expect(card).toContainText('today');
    await expect(card.getByRole('button', { name: 'Tell its story' })).toBeVisible();
    await expect(card.getByRole('link', { name: /in the Paleobiology Database/ })).toBeVisible();
    await card.getByRole('button', { name: 'Close' }).click();
    await expect(card).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('finding the megalodon tells a story of the sea: its coasts, and no doors of land @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const panel = page.getByTestId('life-panel');
  await stubPictures(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await (await headerTool(page, 'Life · Browse stories and animals')).click();
  });
  await test.step('When they type "megalodon" and pick it', async () => {
    await page.getByRole('searchbox', { name: 'Find an animal' }).fill('megalodon');
    const found = page.locator('.life-found .famous-item').first();
    await expect(found).toContainText('Otodus, a kind (genus)');
    await found.click();
  });
  await test.step('Then its family’s story is told, with rows for the coasts and none for doors', async () => {
    await expect(page).toHaveURL(/life=sharks:154379:34621/);
    await expect(panel.getByRole('heading', { name: 'Megalodon' })).toBeVisible();
    // On a phone the panel starts folded to its heading: its chart is there, not yet shown.
    await expect(panel.locator('.life-row-name').first()).toBeAttached();
    await expect(panel.locator('.life-row.is-door')).toHaveCount(0);
    await expect(panel.locator('.life-note').last()).toContainText('These lived in water');
  });
  await test.step('When they go Back, Then the view before the story returns, in one step (#1634)', async () => {
    // Deep time at the story's start joins the story's step, so one Back undoes both.
    await expect(page).toHaveURL(/[?&]ma=/);
    await page.goBack();
    await expect(page).not.toHaveURL(/life=/);
    await expect(page).not.toHaveURL(/[?&]ma=/);
    await expect(panel).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('the songbirds’ story tells what DNA says beside the fossils, and draws the way out of Australia @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByTestId('life-panel');
  await stubPictures(page);
  await test.step('Given the songbirds’ story 25 million years ago', async () => {
    await page.goto('./?ma=25&life=birds:99138&cam=-5,115,3.6');
    await globeRendered(page);
  });
  await test.step('Then the panel says what each study found, apart', async () => {
    // On a phone the panel starts folded to its heading: the rest is there, not yet shown.
    await expect(panel.locator('.life-title')).toHaveText('Songbirds');
    await expect(panel.locator('.life-spread h3')).toHaveText('What DNA says');
    // Within what DNA says: the doors in the literature are told in a section of their own.
    const studies = panel.locator('.life-spread .life-spread-view h4');
    await expect(studies).toHaveCount(2);
    // Folded on a phone, the links are hidden, so they are looked for among hidden ones too.
    await expect(
      studies.nth(0).getByRole('link', { name: 'Oliveros et al. 2019', includeHidden: true }),
    ).toBeAttached();
    await expect(
      studies.nth(1).getByRole('link', { name: 'Moyle et al. 2016', includeHidden: true }),
    ).toBeAttached();
    // Each study's name links to its DOI (#1646).
    await expect(panel.locator('.life-spread .life-spread-view h4 a').first()).toHaveAttribute(
      'href',
      /^https:\/\/doi\.org\//,
    );
    await expect(panel.locator('.life-spread .life-spread-moments > li.is-now')).toHaveCount(3);
  });
  await test.step('And the globe draws the one way they left by then, from Australia to Asia', async () => {
    await expect(globe).toHaveAttribute('data-life-routes', '1');
    await expect(page.locator('.life-route-name')).toHaveText('Asia, by DNA');
  });
  expect(problems).toEqual([]);
});

test('the emu’s story ends on where it is recorded today, across Australia @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByTestId('life-panel');
  await stubPictures(page);
  await test.step('Given the emu’s story 10 million years ago', async () => {
    await page.goto('./?ma=10&life=birds:39286:173845&cam=-25,134,2.4');
    await globeRendered(page);
    await expect(panel.locator('.life-title')).toHaveText('Emu');
  });
  await test.step('Then nothing of today is shaded, nor asked for', async () => {
    await expect(globe).toHaveAttribute('data-life-living', 'off');
  });
  await test.step('When they go to today', async () => {
    await page.goto('./?ma=0&life=birds:39286:173845&cam=-25,134,2.4');
    await globeRendered(page);
  });
  await test.step('Then the globe is shaded where it is recorded, and the panel says whose records', async () => {
    // Hundreds of cells, where its fossils are a handful of sites.
    await expect(globe).toHaveAttribute('data-life-living', /^[1-9]\d{2,}$/);
    await expect(panel.locator('.life-living')).toContainText('Records, not ranges');
    // Cited as GBIF asks: by the DOI of the snapshot the records were counted in.
    await expect(panel.locator('.life-living a')).toHaveAttribute(
      'href',
      /^https:\/\/doi\.org\/10\./,
    );
    await expect(panel.locator('.life-living')).toContainText('GBIF Occurrence Download doi:');
  });
  expect(problems).toEqual([]);
});

test('Life keeps the story shelf in place and opens a plant story by age @mobile', async ({
  page,
}) => {
  await page.goto('./?ma=120');
  await globeRendered(page);
  const openLife = async (): Promise<void> => {
    await (await headerTool(page, 'Life · Browse stories and animals')).click();
  };
  await openLife();
  const catalogue = page.getByRole('dialog', { name: 'Life through time' });
  await catalogue.getByRole('button', { name: 'By age' }).click();
  const stories = catalogue.locator('.life-story');
  await expect(stories.first()).toContainText('First life');
  const grasses = catalogue.locator('[data-story="grasslands"]');
  await grasses.scrollIntoViewIfNeeded();
  await expect(grasses).toBeInViewport();
  await catalogue.getByRole('button', { name: 'Close' }).click();
  await openLife();
  await expect(catalogue.getByRole('button', { name: 'By age' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(grasses).toBeInViewport();
  await grasses.click();
  await expect(catalogue).toBeHidden();
  await expect(page).toHaveURL(/layers=[^&]*grasslands/);
});

test('Australian museums link a fossil to its source and a genus to the globe @mobile', async ({
  page,
}) => {
  await page.goto('./');
  await globeRendered(page);
  await openLifeCatalogue(page);
  await expect(page.getByRole('button', { name: 'Australian museums', exact: true })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Marsupials', exact: true }).click();
  await expect(page.locator('.life-found')).toContainText('Diprotodon');
  const skull = page.locator('.life-collection').first();
  await expect(skull).toContainText('John Fields · © Australian Museum');
  await expect(skull.locator('.source-direct')).toHaveAttribute(
    'href',
    'https://australian.museum/learn/australia-over-time/extinct-animals/diprotodon-optatum/',
  );
  await page.getByRole('button', { name: 'Search fossil collections', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Fossil collections' });
  await expect
    .poll(() => dialog.evaluate((node) => node.scrollWidth - node.clientWidth))
    .toBeLessThanOrEqual(1);
  const search = dialog.getByRole('searchbox');
  await expect(dialog.getByLabel('Collection country')).toHaveValue('');
  await dialog.getByRole('button', { name: 'Patagonia' }).click();
  await expect(dialog.locator('.au-grid')).toContainText('Patagotitan');
  await expect(dialog.locator('.au-grid')).toContainText('Stegouros');
  await dialog.getByLabel('Museum city').selectOption('Sydney');
  await search.fill('AM F.145093');
  await expect(dialog.getByRole('article')).toHaveCount(2);
  await expect(dialog.getByRole('article').first()).toContainText('Sawfly');
  await expect(dialog.locator('.source-direct').first()).toHaveAttribute(
    'href',
    /PMC8741189\/#F4$/,
  );
  await dialog.getByLabel('Museum city').selectOption('Melbourne');
  await search.fill('P250624');
  const photo = dialog.locator('figure').first();
  await expect(photo).toContainText('Martin Kundrat');
  await expect(photo.locator('img')).toHaveJSProperty('complete', true);
  await photo.locator('img').click();
  const zoom = page.getByRole('dialog', { name: 'Enlarged image' });
  await expect(zoom.getByText('Museum record ↗')).toHaveAttribute(
    'href',
    'https://collections.museumsvictoria.com.au/specimens/2086969',
  );
  await expect(zoom.getByText('Full size ↗')).toHaveAttribute('href', /1295604-large.jpg$/);
  await page.keyboard.press('Escape');
  await dialog.getByLabel('Records to show').selectOption('all');
  await search.fill('P319522');
  const unillustrated = dialog.getByRole('article').filter({ hasText: 'P 319522' });
  await expect(unillustrated.getByRole('link').first()).toHaveAttribute(
    'href',
    'https://collections.museumsvictoria.com.au/specimens/1988677',
  );
  await expect(unillustrated.locator('img')).toHaveCount(0);
  await search.clear();
  await dialog.getByLabel('Museum city').selectOption('Perth');
  await expect(dialog.getByRole('status')).toContainText('453');
  await expect(dialog.getByRole('article').first()).toContainText('Western Australian Museum');
  await dialog.getByLabel('Museum city').selectOption('Melbourne');
  await search.fill('Smilodon');
  await dialog.getByRole('button', { name: 'Explore genus Smilodon on globe' }).first().click();
  await expect(page).toHaveURL(/life=mammals/);
  await expect(dialog).toHaveCount(0);
});

test('two readers check the sawfly pollen and keep the specimen plate distinct @mobile', async ({
  page,
  context,
  browser,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./?v=1&loc=12,34');
  await globeRendered(page);
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'Search fossil collections', exact: true }).click();
  const gallery = page.getByRole('dialog', { name: 'Fossil collections' });
  await gallery.getByLabel('Museum city').selectOption('Sydney');
  await gallery.getByRole('searchbox').fill('AM F.145093');
  const hits = gallery.getByRole('button', { name: /Did this sawfly/ });
  await expect(hits).toHaveCount(2);
  const question = 'Did this sawfly visit flowers?';
  const reader = page.getByRole('dialog', { name: question });
  await hits.first().press('Enter');
  await expect(reader.getByRole('heading', { level: 3 })).toContainText('Fig. 4E');
  const copy = async (label: string) => {
    await reader.getByRole('button', { name: label }).click();
    await expect(reader.getByRole('button', { name: label })).toHaveCount(0);
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const specimen = await copy('Copy evidence link');
  await reader.getByRole('button', { name: '5E–F · Pollen' }).click();
  await expect(reader.getByRole('heading', { level: 3 })).toContainText('Fig. 5E–F');
  await page.keyboard.press('Escape');
  await expect(hits.first()).toBeFocused();
  await expect(gallery.getByRole('searchbox')).toHaveValue('AM F.145093');
  await hits.last().click();
  const citation = await copy('Copy citation');
  expect(citation).toContain('Fig. 5E–F');
  expect(citation).toContain('AM F.145093');
  expect(citation).toContain('https://doi.org/10.1126/sciadv.abm1406');
  const pollen = await copy('Copy evidence link');
  expect(pollen).toBe(new URL('?v=1#life-evidence=am-f145093-5ef', page.url()).href);
  expect(specimen).toBe(new URL('?v=1#life-evidence=am-f145093-4e', page.url()).href);

  const fresh = await browser.newPage({ viewport: page.viewportSize(), reducedMotion: 'reduce' });
  await page.goto('about:blank');
  await blockTelemetry(fresh);
  try {
    await fresh.goto(pollen);
    const evidence = fresh.getByRole('dialog', { name: question });
    await expect(evidence).toContainText('AM F.145093');
    await expect(evidence).toContainText('Observed in 5E–F');
    await expect(evidence).toContainText('likely visited flowers');
    await expect(evidence).toContainText('cannot prove pollination');
    await expect(evidence.getByRole('button', { pressed: true })).toHaveText('5E–F · Pollen');
    expect(
      await evidence.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBeLessThanOrEqual(1);
    const image = evidence.getByRole('link', { name: /Enlarge image/ });
    await image.press('Enter');
    const zoom = fresh.getByRole('dialog', { name: 'Enlarged image' });
    await expect(zoom.getByRole('link', { name: /Published Fig/ })).toHaveAttribute(
      'href',
      /PMC8741189\/#F5$/,
    );
    await expect
      .poll(() => zoom.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await fresh.keyboard.press('Escape');
    await expect(image).toBeFocused();
    await fresh.goto('about:blank');
    await fresh.goto(specimen);
    await expect(evidence.getByRole('button', { pressed: true })).toHaveText('4E · Sawfly');
    await expect(evidence.getByRole('link', { name: /Published Fig/ })).toHaveAttribute(
      'href',
      /PMC8741189\/#F4$/,
    );
    await fresh.goto('about:blank');
    await fresh.goto(pollen.replace('5ef', '5z'));
    await expect(evidence).toContainText('unavailable');
    await expect(evidence.getByRole('link')).toHaveCount(0);
  } finally {
    await fresh.close();
  }
});
