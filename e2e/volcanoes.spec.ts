/**
 * Feature: Volcanic eruptions. Eruptions dated near the year shown, from the Smithsonian's
 * Global Volcanism Program, sized by explosivity. A tap flies to one, and it is told of in the
 * corner of the view, with its photo, summary, eruptions and a link to its page.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  openLayers,
  pickSpan,
  showDeepDetails,
  test,
} from './support';

// A one-pixel image, for the GVP's photos: the suite does not reach out to the Smithsonian.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

test('the eruptions of 1815 include Tambora, and a tap flies to a volcano and tells of it @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const story = page.getByTestId('thing');
  await page.route('https://volcano.si.edu/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given April 1815', async () => {
    await page.goto('./?t=1815-04-10T12:00');
    await globeRendered(page);
  });
  await test.step('When they turn on Volcanic eruptions in Layers', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'Volcanic eruptions' }).check();
  });
  await test.step('Then the eruptions near 1815 are marked, Tambora the largest', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*volcanoes/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-volcanoes', /^[1-9]\d*$/);
    await expect(page.getByTestId('layer-note-volcanoes')).toContainText(
      'within 25 years of 1815 CE',
    );
    await expect(page.getByTestId('layer-note-volcanoes')).toContainText(
      'The largest: Tambora, VEI 7.',
    );
  });
  const before = page.url();
  await test.step('When they tap a volcano', async () => {
    await page.getByRole('button', { name: 'Close' }).first().click();
    await page.locator('.volcano-mark:visible').first().click();
  });
  await test.step('Then the view flies to it, nothing opens over it, and it stands clear of its story', async () => {
    await expect(story).toBeVisible();
    await expect(page).toHaveURL(/cam=-?[\d.]+,-?[\d.]+,1\.06/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const volcano = (await story.getByRole('heading').textContent()) ?? '';
    const marked = page.locator('.volcano-mark', { hasText: volcano });
    await expect(marked).toBeInViewport();
    const [mark, corner] = [await marked.boundingBox(), await story.boundingBox()];
    const clear =
      mark === null ||
      corner === null ||
      mark.y + mark.height <= corner.y ||
      mark.x >= corner.x + corner.width;
    expect(clear).toBe(true);
  });
  await test.step('And its story gives its eruptions, its summary and its page', async () => {
    await expect(story).toContainText('Eruption');
    await story.getByText('More about it').click();
    await expect(story.locator('.heart-credit')).not.toHaveText('Loading its summary…');
    await expect(story.getByRole('link', { name: 'Global Volcanism Program' })).toHaveAttribute(
      'href',
      /^https:\/\/volcano\.si\.edu\/volcano\.cfm\?vn=\d+$/,
    );
  });
  const volcano = (await story.getByRole('heading').textContent()) ?? '';
  await test.step('When they ask how its eruptions were dated (#1485)', async () => {
    await story
      .getByRole('button', { name: /^How was this dated\?/ })
      .first()
      .click();
  });
  await test.step('Then the method’s story says what it dated, as the GVP put it, and leads back', async () => {
    await expect(story.getByRole('heading')).toHaveText(/^How was this dated\? /);
    await expect(story).toContainText('As the source puts it');
    await expect(story).toContainText('Smithsonian Global Volcanism Program');
    await story.getByRole('button', { name: `Back to ${volcano}` }).click();
    await expect(story.getByRole('heading')).toHaveText(volcano);
  });
  await test.step('When they go Back, Then they are where they were, and its story has gone', async () => {
    await page.goBack();
    await expect(page).toHaveURL(before);
    await expect(story).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('in deep time there are no eruptions to show', async ({ page }) => {
  const globe = page.getByTestId('globe');
  await test.step('Given a link straight to 66 million years ago, Then no eruption is marked', async () => {
    // The layer's markers load only when wanted, in historical time (#1324): here they never do.
    await page.goto('./?ma=66&layers=volcanoes');
    await globeRendered(page);
    await expect(page.locator('.volcano-mark')).toHaveCount(0);
    await expect(globe).not.toHaveAttribute('data-volcanoes', /^\d/);
  });
  await test.step('Given 1815 with its eruptions marked, When they go into deep time, Then they go', async () => {
    await page.goto('./?t=1815-04-10T12:00&layers=volcanoes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-volcanoes', /^[1-9]\d*$/);
    await pickSpan(page, 'Ice ages');
    await expect(globe).toHaveAttribute('data-volcanoes', 'off');
    await expect(page.locator('.volcano-mark:visible')).toHaveCount(0);
  });
});

test('“Show only what U–Th dated” leaves La Pasiega among the finds, and the U-series eruptions among the volcanoes (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await page.route('https://volcano.si.edu/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the Neanderthals’ finds 64,000 years ago, looking at Spain', async () => {
    await page.goto('./?ma=0.064&scale=ice&cam=43,-4,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they ask for only what uranium–thorium dated, from La Pasiega’s story', async () => {
    await page.locator('.human-site', { hasText: 'La Pasiega' }).click();
    await card.getByText('Where next?', { exact: true }).click();
    await card.getByRole('button', { name: 'How was this dated? Uranium-series (U–Th)' }).click();
    await expect(card).toContainText('minimum age for the painting');
    await expect(card).toContainText('Researchers dispute the age');
    await expect(card.getByRole('link', { name: 'Pons-Branchu et al. 2020' })).toHaveAttribute(
      'href',
      'https://doi.org/10.1016/j.jas.2020.105120',
    );
    const clock = card.getByRole('group', {
      name: 'Thorium building up in a new layer of calcite',
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await clock.getByRole('button', { name: 'Play' }).click();
    await expect(clock).toContainText('500,000 years · Thorium-230 at 99%');
    await card.getByRole('button', { name: 'Show only what Uranium-series (U–Th) dated' }).click();
  });
  await test.step('Then the finds U–Th dated alone show, La Pasiega among them, and the note says so', async () => {
    await expect(page).toHaveURL(/dated=u-th/);
    await showDeepDetails(page);
    await expect(
      page.getByText(/^Only the finds dated by Uranium-series \(U–Th\): \d+ in all\./),
    ).toBeVisible();
    await expect(page.locator('.human-site', { hasText: 'La Pasiega' })).toBeVisible();
  });
  await test.step('When the link goes to 648 CE with the eruptions on', async () => {
    await page.goto('./?t=0648-06-01T12:00&layers=volcanoes&dated=u-th');
    await globeRendered(page);
    await openLayers(page);
  });
  await test.step('Then only eruptions dated by U-series are marked, said so, with every eruption a step away', async () => {
    const note = page.getByTestId('layer-note-volcanoes');
    await expect(note).toContainText(
      'Only eruptions dated by Uranium-series (U–Th): 31 in the whole record.',
    );
    await expect(page.getByTestId('globe')).toHaveAttribute('data-volcanoes', /^[1-9]$/);
    await page.getByRole('button', { name: 'Show every eruption again' }).click();
    await expect(page).not.toHaveURL(/dated=/);
    await expect(note).not.toContainText('Only eruptions');
  });
  expect(problems).toEqual([]);
});
