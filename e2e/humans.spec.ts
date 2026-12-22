/**
 * Feature: Humans in the ice ages. Dated finds of our species and of its relatives, each with
 * its source; where the evidence is argued over, the competing dates are given side by side.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  openLayers,
  pickSpan,
  showDeepDetails,
  turnOnLayer,
  test,
} from './support';

test('the Humans layer marks dated finds, and gives competing dates side by side', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const note = page.getByTestId('humans-note');
  await test.step('Given the ice ages 60,000 years ago', async () => {
    await page.goto('./?ma=0.06&scale=ice&cam=-15,135,3');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they turn on Humans', async () => {
    await turnOnLayer(page, 'Humans');
  });
  await test.step('Then the finds of that time are marked, with their dates', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*humans/);
    await expect(globe).toHaveAttribute('data-humans', /^[1-9]\d*$/);
    await expect(page.locator('.human-site', { hasText: 'Madjedbebe' })).toBeVisible();
  });
  await test.step('And the note gives both dates for reaching Australia, with sources', async () => {
    await expect(note).toContainText('When did people first reach Australia?');
    await expect(note.getByRole('link', { name: /^Clarkson et al\. 2017/ }).first()).toBeVisible();
    await expect(note.getByRole('link', { name: /^O’Connell et al\. 2018/ }).first()).toBeVisible();
  });
  await test.step('When they go back to 100,000 years ago', async () => {
    await page.goto('./?ma=0.1&scale=ice&layers=humans');
    await globeRendered(page);
  });
  await test.step('Then Australia is not yet marked, but the finds before are', async () => {
    await expect(page.locator('.human-site', { hasText: 'Madjedbebe' })).toHaveCount(0);
    await expect(page.locator('.human-site', { hasText: 'Misliya' })).toHaveCount(1);
  });
  expect(problems).toEqual([]);
});

test('Humans rests in the years, greyed in Layers, and comes back with the ice ages', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given the ice ages with Humans on', async () => {
    await page.goto('./?ma=0.06&scale=ice&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they go to the years', async () => {
    await pickSpan(page, 'Holocene');
  });
  await test.step('Then Humans draws nothing, stays on, and says where it does draw', async () => {
    await expect(globe).toHaveAttribute('data-humans', 'off');
    await expect(page).toHaveURL(/layers=[a-z,]*humans/);
    await openLayers(page);
    const panel = page.getByRole('dialog', { name: 'Layers' });
    await expect(panel.getByRole('checkbox', { name: /Humans/ })).toBeChecked();
    await expect(panel.getByTestId('layer-note-humans')).toContainText(
      'Nothing here: drawn on the Ice ages span.',
    );
  });
  await test.step('When they take its way back to the ice ages', async () => {
    await page
      .getByRole('dialog', { name: 'Layers' })
      .getByRole('button', { name: 'Go to the earliest Homo sapiens', exact: true })
      .click();
  });
  await test.step('Then the finds are back on the globe', async () => {
    await expect(page).toHaveURL(/scale=ice/);
    await expect(globe).not.toHaveAttribute('data-humans', 'off');
  });
  expect(problems).toEqual([]);
});

test('a dispersal model shades where it has people settled, scenario by scenario', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const words = page.getByTestId('dispersal-words');
  await test.step('Given the ice ages 60,000 years ago with Humans on', async () => {
    await page.goto('./?ma=0.06&scale=ice&layers=humans');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they pick the early-exit model', async () => {
    await page.getByLabel('Dispersal model').selectOption('a');
  });
  await test.step('Then it shades its settled land, and says whose, how much and on what terms', async () => {
    await expect(page).toHaveURL(/dispersal=a/);
    await expect(globe).toHaveAttribute('data-settled', 'a 60');
    await expect(words).toHaveText(
      /^Shaded: where Timmermann & Friedrich’s \(2016\) model, early exit from Africa \(scenario A\), has people settled by then: \d+% of the land it ever reaches, brightest where they arrived in the last 3,000 years\. One model’s view, not evidence; its data is CC BY-NC 4\.0 \(non-commercial\)\.$/,
    );
  });
  await test.step('When they pick the late-exit model, it shades that one instead', async () => {
    await page.getByLabel('Dispersal model').selectOption('b');
    await expect(globe).toHaveAttribute('data-settled', 'b 60');
  });
  await test.step('And turning the model off clears the shading', async () => {
    await page.getByLabel('Dispersal model').selectOption('off');
    await expect(globe).toHaveAttribute('data-settled', 'off');
    await expect(page).not.toHaveURL(/dispersal=/);
  });
  expect(problems).toEqual([]);
});

// A one-pixel image, for Wikimedia's pictures: the suite does not reach out to Wikimedia.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

test('a find opens its card: its claim, its source, its rivals and a picture @acceptance', async ({
  page,
}) => {
  // Two complete ice-age globe loads and two cards can take over 30 s on CI.
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the finds 60,000 years ago, looking at Australia', async () => {
    await page.goto('./?ma=0.06&scale=ice&cam=-15,135,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they tap Madjedbebe', async () => {
    await page.locator('.human-site', { hasText: 'Madjedbebe' }).click();
  });
  await test.step('Then its card gives the claim with its source, and the rival date', async () => {
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { name: 'Madjedbebe' })).toBeVisible();
    // The paper is linked where the card names it (#1644) and again among its links.
    await expect(
      card.getByRole('link', { name: 'Clarkson et al. 2017, Nature' }).first(),
    ).toHaveAttribute('href', /^https:\/\/doi\.org\/10\./);
    await expect(card).toContainText('One answer to “When did people first reach Australia?”');
    await expect(
      card.getByRole('link', { name: 'O’Connell et al. 2018, PNAS' }).first(),
    ).toBeVisible();
    await expect(card.getByRole('link', { name: 'Wikipedia' })).toBeVisible();
  });
  await test.step('When they open a find with a picture, it shows with its credit', async () => {
    await page.getByRole('button', { name: 'Close' }).last().click();
    await page.goto('./?ma=0.3&scale=ice&cam=30,-5,3&layers=humans');
    await globeRendered(page);
    await page.locator('.human-site', { hasText: 'Jebel Irhoud' }).click();
    await expect(card.locator('.marker-card-image figcaption')).toContainText(
      'via Wikimedia Commons.',
    );
    // Asked for without a referrer: some hosts (the Smithsonian's) refuse other sites' pages.
    await expect(card.locator('.marker-card-image img')).toHaveAttribute(
      'referrerpolicy',
      'no-referrer',
    );
  });
  expect(problems).toEqual([]);
});

test('a find tells what was found, how it was dated and why it matters, and leads to its species', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the finds 300,000 years ago, looking at Morocco', async () => {
    await page.goto('./?ma=0.3&scale=ice&cam=30,-5,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('When they tap Jebel Irhoud', async () => {
    await page.locator('.human-site', { hasText: 'Jebel Irhoud' }).click();
  });
  await test.step('Then its card says what was found, how it was dated, and why it matters', async () => {
    await expect(card).toContainText('Found');
    await expect(card).toContainText('Thermoluminescence of heated flints');
    await expect(card).toContainText('Why it matters');
    await expect(card).toContainText('Other studies');
    await expect(card).toContainText(/Supports \((dating|fossil|genetic|archaeological)\)/);
  });
  await test.step('When they ask how it was dated by thermoluminescence (#1485)', async () => {
    await card.getByRole('button', { name: 'How was this dated? Thermoluminescence' }).click();
  });
  await test.step('Then the method’s card says what it is, in the claim’s words, and leads back', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Thermoluminescence');
    await expect(card).toContainText('As the source puts it');
    await expect(card).toContainText('Thermoluminescence of heated flints');
    await card.getByRole('button', { name: 'Back to Jebel Irhoud' }).click();
    await expect(card.getByRole('heading')).toHaveText('Jebel Irhoud');
    await expect(
      card.getByRole('button', { name: /^How was this dated\? Uranium-series/ }),
    ).toBeVisible();
    await expect(
      card.getByRole('button', { name: 'How was this dated? Electron spin resonance' }),
    ).toBeVisible();
  });
  await test.step('When they go to its species', async () => {
    await card.getByRole('button', { name: 'About Homo sapiens' }).click();
  });
  await test.step('Then the species’ card gives its span, body and tools, with their papers', async () => {
    await expect(card.getByRole('heading', { name: 'Modern humans (Homo sapiens)' })).toBeVisible();
    await expect(card).toContainText('315,000 years ago to today');
    await expect(card).toContainText('Tools and ways');
    await expect(card.getByRole('link', { name: /et al\. \d{4}/ }).first()).toHaveAttribute(
      'href',
      /^https:\/\/doi\.org\/10\./,
    );
  });
  expect(problems).toEqual([]);
});

test('the note lists the species marked, each opening its card', async ({ page }) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given the ice ages 60,000 years ago with Humans on', async () => {
    await page.goto('./?ma=0.06&scale=ice&layers=humans');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they tap Denisovans in the note', async () => {
    await page
      .getByTestId('humans-note')
      .getByRole('button', { name: 'Denisovans', exact: true })
      .click();
  });
  await test.step('Then the Denisovans’ card opens', async () => {
    await expect(card.getByRole('heading', { name: 'Denisovans' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('routes argued for are drawn side by side, each opening its card with its source (#177)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const card = page.getByTestId('marker-card');
  await test.step('Given the ice ages 60,000 years ago, looking at the Indian Ocean', async () => {
    await page.goto('./?ma=0.06&scale=ice&cam=15,60,3&layers=humans');
    await globeRendered(page);
  });
  await test.step('Then both ways out of Africa are drawn, as questions, not facts', async () => {
    await expect(globe).toHaveAttribute('data-human-routes', /southern-route/);
    await expect(globe).toHaveAttribute('data-human-routes', /northern-route/);
    await expect(page.locator('.human-route', { hasText: 'Southern route?' })).toBeVisible();
  });
  await test.step('When they tap the southern route', async () => {
    await page.locator('.human-route', { hasText: 'Southern route?' }).click();
  });
  await test.step('Then its card gives whose argument it is, and the other answer', async () => {
    await expect(card.getByRole('heading', { name: 'Southern route' })).toBeVisible();
    // Linked where the card names it (#1644), in its evidence too, and among its links: the last.
    await expect(
      card.getByRole('link', { name: 'Macaulay et al. 2005, Science' }).last(),
    ).toHaveAttribute('href', 'https://doi.org/10.1126/science.1109792');
    await expect(card).toContainText('Northern route (');
    await expect(
      card.getByRole('link', { name: 'Pagani et al. 2015, AJHG' }).first(),
    ).toBeVisible();
    await expect(card).toContainText('Drawn approximately');
  });
  await test.step('And it gives the studies for it, by kind, and those against it', async () => {
    await expect(card).toContainText('Genetic evidence');
    await expect(card).toContainText('Archaeology');
    await expect(card).toContainText('Against');
    await expect(
      card.getByRole('link', { name: 'Malaspinas et al. 2016, Nature' }).last(),
    ).toBeVisible();
  });
  await test.step('When they go to 5,000 years ago, no route is drawn', async () => {
    await page.goto('./?ma=0.005&scale=ice&layers=humans');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-human-routes', 'none');
  });
  expect(problems).toEqual([]);
});

test('one tap plays the human story from the earliest Homo sapiens (#177)', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given the ice ages 60,000 years ago with Humans on', async () => {
    await page.goto('./?ma=0.06&scale=ice&layers=humans');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('Then its button is big enough to tap on a phone', async () => {
    const box = await page
      .getByTestId('humans-note')
      .getByRole('button', { name: '▶ Play the human story' })
      .boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });
  await test.step('When they tap Play the human story', async () => {
    await page
      .getByTestId('humans-note')
      .getByRole('button', { name: '▶ Play the human story' })
      .click();
  });
  await test.step('Then time goes back to 315,000 years ago, with a dispersal model, and plays on', async () => {
    await expect(page).toHaveURL(/dispersal=a/);
    await expect(page).toHaveURL(/layers=[a-z,]*humans/);
    await expect
      .poll(() => Number(new URL(page.url()).searchParams.get('ma')), { timeout: 15_000 })
      .toBeLessThan(0.315);
    await expect
      .poll(() => Number(new URL(page.url()).searchParams.get('ma')))
      .toBeGreaterThan(0.2);
  });
  expect(problems).toEqual([]);
});

test('Explore offers the human story, and its link plays it once (#177)', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given today on the globe', async () => {
    await page.goto('./?t=2026-01-01T12:00Z&cam=0,0,3');
    await globeRendered(page);
  });
  await test.step('When they open Explore, choose People and The human story', async () => {
    await page.getByRole('button', { name: 'Explore' }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: 'People' }).click();
    await panel.getByRole('button', { name: 'The human story', exact: true }).click();
  });
  await test.step('Then the story plays from 315,000 years ago, and the ask leaves the address', async () => {
    await expect(page).toHaveURL(/explore=human-story/);
    await expect(page).toHaveURL(/dispersal=a/);
    await expect
      .poll(() => Number(new URL(page.url()).searchParams.get('ma')), { timeout: 15_000 })
      .toBeLessThan(0.315);
    await expect(page).not.toHaveURL(/story=humans/);
  });
  expect(problems).toEqual([]);
});

test('the legend shows only one species, and all again, in a link that keeps it (#1047)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const note = page.getByTestId('humans-note');
  await test.step('Given the ice ages 50,000 years ago with Humans on', async () => {
    await page.goto('./?ma=0.05&scale=ice&cam=40,20,3&layers=humans');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they ask for only the Neanderthals', async () => {
    await note
      .locator('li.humans-legend.is-neanderthal')
      .getByRole('button', { name: 'Only these' })
      .click();
  });
  await test.step('Then only Neanderthal finds are marked, and the link says so', async () => {
    await expect(page).toHaveURL(/species=neanderthal/);
    await expect(note).toContainText('Showing only Neanderthals.');
    await expect(page.locator('.human-site.is-neanderthal').first()).toBeAttached();
    await expect(page.locator('.human-site.is-sapiens')).toHaveCount(0);
  });
  await test.step('When they show all species again, the others come back', async () => {
    await note.getByRole('button', { name: 'Show all species' }).click();
    await expect(page).not.toHaveURL(/species=/);
    await expect(page.locator('.human-site.is-sapiens').first()).toBeAttached();
  });
  expect(problems).toEqual([]);
});

test('a Neanderthal site’s card lists the DNA read there, each with its paper and its data (#1047)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await test.step('Given Neanderthals only, 40,000 years ago, looking at Croatia', async () => {
    await page.goto('./?ma=0.04&scale=ice&cam=46,16,1.6&layers=humans&species=neanderthal');
    await globeRendered(page);
  });
  await test.step('When they tap Vindija Cave', async () => {
    await page.locator('.human-site', { hasText: 'Vindija' }).first().click();
  });
  await test.step('Then its card lists the samples read there, with their papers and data', async () => {
    await expect(card).toContainText('Ancient DNA');
    await expect(card).toContainText('DNA: Vindija');
    await expect(card.getByRole('link', { name: /: the data$/ }).first()).toHaveAttribute(
      'href',
      /^https:\/\//,
    );
  });
  expect(problems).toEqual([]);
});

test('interbreeding is told episode by episode, each with its estimates, and leads to its finds (#1047)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given the ice ages 30,000 years ago with Humans on', async () => {
    await page.goto('./?ma=0.03&scale=ice&layers=humans');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they open the first Europeans’ Neanderthal ancestors', async () => {
    await page
      .getByTestId('humans-note')
      .getByRole('button', { name: 'Recent Neanderthal ancestors in the first Europeans' })
      .click();
  });
  await test.step('Then its card gives who, when, the estimates side by side, and a way to Oase', async () => {
    await expect(card).toContainText('From Neanderthals into Homo sapiens');
    await expect(card).toContainText('Estimate');
    await expect(card).toContainText('Inferred from DNA');
    await card.getByRole('button', { name: /Oase/ }).click();
    await expect(card.getByRole('heading', { name: /Oase/ })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('from the years, one tap on Humans goes to the earliest Homo sapiens', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given the years, with the Layers panel open', async () => {
    await page.goto('./?t=-499-06-01T12:00');
    await globeRendered(page);
    await openLayers(page);
  });
  await test.step('When they tap where Humans draws', async () => {
    await page
      .getByRole('dialog', { name: 'Layers' })
      .getByRole('button', { name: 'Show Humans on Ice ages' })
      .click();
  });
  await test.step('Then the ice ages open at the earliest Homo sapiens, with Humans on', async () => {
    await expect(page).toHaveURL(/scale=ice/);
    await expect(page).toHaveURL(/ma=0\.315/);
    await expect(page).toHaveURL(/layers=[a-z,]*humans/);
    await expect(page.locator('.hud-date')).toHaveText('315,000 years ago');
    await expect(page.getByTestId('globe')).not.toHaveAttribute('data-humans', 'off');
  });
  expect(problems).toEqual([]);
});

test('Rising Star and Jebel Irhoud explain tooth dating and return to the same find (#1499)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  for (const [site, camera, evidence] of [
    ['Rising Star Cave', '-26,28,5', 'three teeth'],
    ['Jebel Irhoud', '30,-5,3', 'of a tooth'],
  ] as const) {
    await test.step('Given ' + site + ', open its tooth record and return', async () => {
      await page.goto('./?ma=0.3&scale=ice&cam=' + camera + '&layers=humans');
      await globeRendered(page);
      await page.locator('.human-site', { hasText: site }).click();
      await card
        .getByRole('button', { name: 'How was this dated? Electron spin resonance' })
        .click();
      await expect(card).toContainText(evidence);
      await expect(card).toContainText('286 ± 32 thousand');
      await expect(card).toContainText('Water can carry uranium');
      await card.getByRole('button', { name: 'Back to ' + site }).click();
      await expect(card.getByRole('heading')).toHaveText(site);
    });
  }
  expect(problems).toEqual([]);
});
