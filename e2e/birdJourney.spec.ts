import { expect, test, openLifeCatalogue, globeRendered, collectProblems } from './support';

// Keep the phone viewport and touch input. The checks read the page, and at a phone's pixel
// density software WebGL draws deep time's Earth on four times the pixels, about a second a
// frame on CI: the newcomer's two stops ran out of their 30 s.
test.use({ reducedMotion: 'reduce', deviceScaleFactor: 1 });

// Each stop, its counter, its address, the loading message, Back and Forward and My journey
// are in src/features/birdJourneyRoute.dom.test.ts, in under a second (#1922). Here only
// what needs a browser: the catalogue's button reaching the guide, a real record loading on the
// flat map, and a page without problems.
test('the bird journey starts from the Life catalogue and loads its first find @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./?ma=10&scale=all&layers=&projection=map');
  await globeRendered(page);
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'Birds are living dinosaurs' }).click();
  const guide = page.getByRole('navigation', { name: 'Birds are living dinosaurs' });
  const card = page.getByTestId('marker-card');
  await expect(guide).toContainText('1 of 6');
  await guide.getByText(/Follow the evidence/).click();
  await expect(card).toContainText('Berlin specimen');
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-flat', '1.000');
  expect(problems).toEqual([]);
});

// The whole route, against the live site each night: with no tag, CI leaves it to the DOM test;
// on the phone only.
test('follow the evidence for living dinosaurs across specimens and living birds', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the journey is walked on the phone');
  // Six records plus two history restores each redraw Earth on CI's software renderer.
  test.setTimeout(180_000);
  const problems = collectProblems(page);
  await page.goto('./?ma=10&scale=all&layers=&projection=map');
  await globeRendered(page);
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'Birds are living dinosaurs' }).click();
  const guide = page.getByRole('navigation', { name: 'Birds are living dinosaurs' });
  const card = page.getByTestId('marker-card');
  await expect(guide).toContainText('1 of 6');
  await guide.getByText(/Follow the evidence/).click();
  await expect(card).toContainText('Berlin specimen');
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await card.evaluate((dialog) => {
    dialog.addEventListener(
      'close',
      () => {
        dialog.setAttribute('data-closed', 'yes');
      },
      {
        once: true,
      },
    );
  });
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/data/flight.json*', async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await guide.getByText(/Could it fly/).click();
    await expect(card.locator('.journey-loading')).toBeVisible();
    await expect(guide).toContainText('3 of 6');
  } finally {
    release();
  }
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await expect(card).toContainText('wing bones built for flapping');
  await expect(card).not.toHaveAttribute('data-closed', 'yes');
  await page.goBack();
  await expect(card).toContainText('Berlin specimen');
  await page.goForward();
  await expect(guide).toContainText('3 of 6');
  await guide.getByText(/impact site/).click();
  await expect(card).toContainText('Tanis');
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await guide.getByText(/Look for birds/).click();
  await expect(guide).toContainText('5 of 6');
  await expect(page).toHaveURL(/ma=60/);
  await guide.getByText(/Meet the emu/).click();
  await expect(guide).toContainText('6 of 6');
  await expect(guide).toContainText('share a common ancestor');
  await expect(page).toHaveURL(/life=birds:39286:173845/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-flat', '1.000');
  await guide.getByRole('button', { name: 'My journey' }).click();
  const journey = page.getByRole('dialog', { name: 'My journey' });
  await expect(journey).toContainText('Gallus');
  await expect(journey).toContainText('Dromaius');
  expect(problems).toEqual([]);
});

test('a newcomer can follow the first clue without opening the controls @mobile', async ({
  page,
}) => {
  await page.goto('./');
  await globeRendered(page);
  await expect(page.getByTestId('tour')).toBeHidden();
  await page.getByRole('button', { name: /Is a chicken a dinosaur/ }).click();
  const guide = page.getByRole('navigation', { name: 'Birds are living dinosaurs' });
  await expect(guide.getByText(/Chickens are living dinosaurs/)).toBeVisible();
  await guide.getByRole('button', { name: /Follow the evidence/ }).click();
  await expect(page.getByTestId('marker-card')).toContainText('Berlin specimen');
  await expect(guide.getByRole('button', { name: /Could it fly/ })).toBeVisible();
});

test('compare a bat and resume the bird journey on the map @mobile', async ({ page }) => {
  test.slow();
  await page.goto('./?ma=147.1&scale=all&layers=feathers&projection=map');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  const card = page.getByTestId('marker-card');
  const birds = card.getByRole('navigation', { name: 'Birds are living dinosaurs' });
  await birds.getByText('Could it fly?', { exact: false }).click();
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await birds.getByRole('button', { name: /Compare a bat/ }).click();
  const bat = card.getByRole('navigation', { name: 'Bird and bat' });
  await expect(bat.getByRole('link', { name: 'powered flight independently' })).toHaveAttribute(
    'href',
    /^https:/,
  );
  await expect(card).toContainText('Icaronycteris gunnelli');
  await expect(card.locator('.journey-loading')).toHaveCount(0);
  await expect(page).toHaveURL(/ma=51\.98/);
  await expect(page).toHaveURL(/projection=map/);
  await bat.getByRole('button', { name: /Resume the bird journey/ }).click();
  await expect(birds).toContainText('3 of 6');
  await expect(page).toHaveURL(/ma=147\.1/);
  await expect(page).toHaveURL(/projection=map/);
  await birds.getByText(/Visit the impact site/).click();
  await expect(card).toContainText('Tanis');
  await expect(card.locator('.journey-loading')).toHaveCount(0);
});
