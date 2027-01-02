/**
 * Feature: Feathered animals (#1575). Fossils with feathers, marked in deep time where the plates
 * had them; a find's story says what its paper says of its feathers, and what is argued.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  openLifeCatalogue,
  readMore,
  test,
} from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('the Berlin Archaeopteryx has a credited photograph and an optional museum cast @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=150&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  // This dot can start below the chart's scrollport on a phone.
  const berlin = page.getByTestId('feather-figure').locator('[data-find="archaeopteryx-berlin"]');
  await berlin.scrollIntoViewIfNeeded();
  await berlin.click();
  const card = page.getByTestId('thing');
  await expect(card).toBeVisible();
  const photo = card.getByAltText(/The Berlin Archaeopteryx fossil/);
  await expect(photo).toBeVisible();
  await expect(photo).toHaveJSProperty('naturalWidth', 740);
  await expect(card.getByRole('link', { name: 'CC BY-SA 3.0' })).toBeVisible();
  await expect(card).toContainText('not a scan of the original');
  const model = card.getByRole('link', { name: 'Explore cast in 3D (opens a new tab)' });
  await expect(model).toHaveAttribute(
    'href',
    'https://sketchfab.com/3d-models/archaeopteryx-fossil-cast-eea4d66eaad34adb80969d9939835d05',
  );
  await expect(model).toHaveAttribute('target', '_blank');
  await expect(model).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(card.locator('iframe')).toHaveCount(0);
  await expect.poll(() => card.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await card.getByRole('button', { name: 'Put away' }).click();
  await expect(card).toBeHidden();
  expect(problems).toEqual([]);
});

test('the Feathered animals layer marks the Jehol finds, and a find’s story quotes the paper @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  await test.step('Given deep time 124 million years ago, with the feathered animals on', async () => {
    await page.goto('./?ma=124&scale=all&layers=feathers&cam=43,122,2.2');
    await globeRendered(page);
  });
  await test.step('Then the Jehol finds are marked, Confuciusornis among them', async () => {
    await expect(globe).not.toHaveAttribute('data-feathers', 'off');
    await expect(page.locator('[data-pick="feather:confuciusornis"]')).toBeAttached();
  });
  await test.step('When they open Confuciusornis, Then its story gives its feathers in its paper’s words', async () => {
    await page.locator('[data-pick="feather:confuciusornis"]').click({ force: true });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Confuciusornis sanctus');
    await expect(card).toContainText('Asymmetric vanes (stage V)');
    await expect(card).toContainText('a thin outer vane and a much wider inner vane');
    await readMore(page);
    await expect(card.getByRole('link', { name: 'Chiappe et al. 1999' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  await test.step('And “How feathers evolved” shows above the slider, its key and a note that opens', async () => {
    await card.getByRole('button', { name: 'Put away' }).click();
    const figure = page.getByTestId('feather-figure');
    await expect(figure).toBeVisible();
    await expect(figure.getByTestId('feather-key')).toContainText('Asymmetric vanes (stage V)');
    await expect(figure.locator('[data-find="confuciusornis"]')).toBeAttached();
    const note = figure.locator('details[data-note="colour"]');
    await note.locator('summary').click();
    await expect(note).toHaveAttribute('open', '');
    // Named in the note's words and listed after them, each a link (#1625).
    const lindgren = note.getByRole('link', { name: 'Lindgren et al. 2015' });
    await expect(lindgren).toHaveCount(2);
    await expect(note.locator('a.cite').and(lindgren)).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the Life catalogue opens the Feathered animals story: the layer on, played from the Jurassic', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the site, and the Life catalogue open', async () => {
    await page.goto('./');
    await globeRendered(page);
    await openLifeCatalogue(page);
  });
  await test.step('When they choose “Feathered animals” among the stories', async () => {
    const story = page.locator('.life-stories [data-story="feathers"]');
    await expect(story).toContainText('How feathers evolved');
    await story.click();
  });
  await test.step('Then the feathered animals are on in deep time', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-feathers', 'off');
    await expect(page.getByTestId('feather-figure')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('one story at a time: the feathers end the eclipse of Thales, and fitting Thales brings its eclipse back (#1612) @mobile', async ({
  page,
}) => {
  // Two arrivals and a trip to deep time: 20–33 s on CI's phones, past the default 30 s.
  test.slow();
  const problems = collectProblems(page);
  await test.step('Given the eclipse of Thales arrived at from Explore', async () => {
    await page.goto('./?explore=eclipse-of-thales');
    await globeRendered(page);
    await expect(page.locator('.explore-context')).toContainText('The eclipse of Thales');
  });
  await test.step('When they open the Feathered animals story', async () => {
    await openLifeCatalogue(page);
    await page.locator('.life-stories [data-story="feathers"]').click();
  });
  await test.step('Then the header no longer names Thales', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page).not.toHaveURL(/explore=/);
    await expect(page.locator('.explore-context')).toBeHidden();
  });
  await test.step('When they go Back, Then Thales is shown again, the feathers gone (#1634)', async () => {
    await page.goBack();
    await expect(page).toHaveURL(/explore=eclipse-of-thales/);
    await expect(page).not.toHaveURL(/layers=[a-z,]*feathers/);
    await expect(page.locator('.explore-context')).toContainText('The eclipse of Thales');
  });
  await test.step('When they go to deep time and fit Thales, Then its eclipse is picked again', async () => {
    await page.locator('.hud-date-button').click();
    await page.getByRole('textbox', { name: 'A year or an age' }).fill('250 Ma');
    await page.getByRole('button', { name: 'Go', exact: true }).click();
    await expect(page.locator('.hud-date')).toHaveText('250 million years ago');
    await page.getByRole('button', { name: /^Fit this topic/ }).click();
    await expect(page).toHaveURL(/sel=solar:-0584-05-28/);
    await expect(page.locator('.hud-date')).toContainText('585 BCE');
  });
  expect(problems).toEqual([]);
});

// Each specimen starts from a separate globe and has its own image and credit.
for (const specimen of [
  {
    id: 'koonwarra',
    ma: 118,
    credit: 'Martin Kundrat',
    imageWidth: 878,
    collection: 'Museums Victoria',
  },
  {
    id: 'mcgraths-flat',
    ma: 13.5,
    credit: 'CC BY 4.0; cropped',
    imageWidth: 750,
    collection: 'Australian Museum, Sydney',
  },
]) {
  test(`Australian museum feathers have credited images and collection references (${specimen.id}) @acceptance @mobile`, async ({
    page,
  }) => {
    const problems = collectProblems(page);
    await page.goto(`./?ma=${String(specimen.ma)}&scale=all&layers=feathers`);
    await globeRendered(page);
    await page
      .getByTestId('feather-figure')
      .locator(`[data-find="${specimen.id}"]`)
      .click({ force: true });
    const card = page.getByTestId('thing');
    await expect(card).toBeVisible();
    await expect(card).toContainText(specimen.collection);
    const source =
      specimen.id === 'koonwarra'
        ? 'https://collections.museumsvictoria.com.au/specimens/2086969'
        : 'https://doi.org/10.1126/sciadv.abm1406';
    await expect(card.locator('.marker-card-image .source-direct')).toHaveAttribute('href', source);
    const picture = card.locator('.marker-card-image');
    const image = picture.locator('img');
    const width = async () => (await image.boundingBox())?.width ?? 0;
    await image.scrollIntoViewIfNeeded();
    const small = await width();
    const left = await card.evaluate((node) => node.scrollTop);
    await image.click();
    // It grows where it is, and nothing opens over the globe.
    await expect.poll(width).toBeGreaterThan(small * 1.5);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(picture.locator('a:has(img)')).toHaveAttribute('href', source);
    await expect(image).toHaveJSProperty('naturalWidth', specimen.imageWidth);
    await expect(picture.getByRole('link', { name: 'Image source ↗' })).toHaveAttribute(
      'href',
      source,
    );
    await expect(picture.getByRole('button', { name: 'Make smaller' })).toBeInViewport();
    await expect(picture).toContainText(specimen.credit);
    await expect
      .poll(() => card.evaluate((node) => node.scrollWidth <= node.clientWidth))
      .toBe(true);
    // Escape makes it small again, and the story is where it was left.
    await page.keyboard.press('Escape');
    await expect.poll(width).toBeCloseTo(small, 0);
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-open');
    expect(await card.evaluate((node) => node.scrollTop)).toBe(left);
    await expect(card).toContainText(specimen.credit);
    await expect(card).toContainText('CC BY 4.0');
    await expect(card.locator('.marker-card-image img')).toHaveJSProperty(
      'naturalWidth',
      specimen.imageWidth,
    );
    await expect
      .poll(() => card.evaluate((node) => node.scrollWidth <= node.clientWidth))
      .toBe(true);
    expect(problems).toEqual([]);
  });
}

test('Kulindadromeus grows to the original where it is and links to the exact Commons file @mobile', async ({
  page,
}) => {
  const original =
    'https://upload.wikimedia.org/wikipedia/commons/8/85/Kulindadromeus_elements.jpg';
  const source = 'https://commons.wikimedia.org/wiki/File:Kulindadromeus_elements.jpg';
  const requests: string[] = [];
  await page.route(/^https:\/\/(thumb|upload)\.wikimedia\.org\//, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"/>',
    });
  });
  await page.goto('./?ma=167.2&scale=all&layers=feathers');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="kulindadromeus"]')
    .click({ force: true });
  const card = page.getByTestId('thing');
  await expect(card.locator('.marker-card-image .source-direct')).toHaveAttribute('href', source);
  expect(requests).not.toContain(original);
  const picture = card.locator('.marker-card-image');
  await picture.locator('img').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(picture.locator('img')).toHaveAttribute('src', original);
  await expect(picture.locator('img')).toHaveJSProperty('naturalWidth', 1200);
  await expect(picture.locator('a:has(img)')).toHaveAttribute('href', source);
  await expect(picture.getByRole('link', { name: 'Full size ↗' })).toHaveAttribute(
    'href',
    original,
  );
  await picture.getByRole('button', { name: 'Make smaller' }).click();
  await expect(picture.locator('img')).not.toHaveAttribute('src', original);
  await expect(card).toBeVisible();
});

test('crowded feather finds have separate labels at both Liaoning ages (#1597) @mobile', async ({
  page,
}) => {
  for (const [age, count] of [
    [124, 7],
    [160, 8],
  ] as const) {
    await page.goto('./?ma=' + String(age) + '&scale=all&layers=feathers&cam=43,122,2.2');
    await globeRendered(page);
    const marks = page.locator('.feather-mark:visible');
    await expect(marks).toHaveCount(count);
    const obscured = await marks.evaluateAll((buttons) => {
      const marks = buttons.map((button) => ({ button, box: button.getBoundingClientRect() }));
      return marks
        .filter(({ button, box: a }, i) => {
          const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2);
          return (
            !button.contains(hit) ||
            a.left < 0 ||
            a.right > innerWidth ||
            marks
              .slice(i + 1)
              .some(
                ({ box: b }) =>
                  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
              )
          );
        })
        .map(({ button }) => button.textContent);
    });
    expect(obscured).toEqual([]);
  }
  await page.getByRole('button', { name: 'Pterosaur · Mutoudeng: details' }).click();
  await expect(page.getByTestId('thing')).toContainText('NJU–57003');
});
