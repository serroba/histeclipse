import { expect, test, openLifeCatalogue, globeRendered, collectProblems } from './support';

test.use({ reducedMotion: 'reduce' });

test('follow the evidence for living dinosaurs across specimens and living birds @mobile', async ({
  page,
}) => {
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
