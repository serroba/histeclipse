import { expect, globeRendered, test } from './support';

// Keep the phone viewport and touch input. The checks read the page, and at a phone's pixel
// density software WebGL draws deep time's Earth on four times the pixels, about a second a
// frame on CI: a click waited on the page and :57 ran out of its 30 s, as the bird journey's
// newcomer did (#1956).
test.use({ deviceScaleFactor: 1 });

test('Follow Archaeopteryx across specimens and retrace both questions @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?ma=147.1&scale=all&layers=feathers&cam=42,13,2.2');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  const card = page.getByTestId('marker-card');
  await expect(card).toContainText('three other Archaeopteryx specimens');
  await card.getByRole('button', { name: /Could Archaeopteryx/ }).click();
  await expect(card).toContainText('wing bones built for flapping');
  await expect(page).toHaveURL(/ma=147\.1/);
  await expect(card.getByRole('link', { name: /Voeten/ }).first()).toBeVisible();
  await card.getByRole('button', { name: /Who left/ }).click();
  await expect(card.getByRole('link', { name: /Kaye/ }).first()).toBeVisible();
  await expect(card.getByRole('link', { name: /Carney/ }).first()).toBeVisible();
  await page.goBack();
  await expect(card).toContainText('wing bones built for flapping');
  await page.goBack();
  await expect(card).toContainText('Berlin specimen');
  await expect(card.getByAltText(/The Berlin Archaeopteryx fossil/)).toBeVisible();
});

test('Compare limbs across ages and return to the original cursor @mobile', async ({ page }) => {
  test.slow();
  await page.goto('./?ma=370&scale=all&layers=tetrapods');
  await globeRendered(page);
  const dot = page.getByTestId('tetrapod-figure').locator('[data-find="acanthostega"]');
  if (test.info().project.name === 'mobile') {
    // Tap the actual chart position even when a different find is painted on top.
    await dot.scrollIntoViewIfNeeded();
    const box = await dot.boundingBox();
    if (!box) throw new Error('Missing Acanthostega dot');
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    const choices = page.getByRole('dialog', { name: 'Choose a find' });
    await expect(choices.getByRole('button', { name: /Strud jaw/ })).toBeVisible();
    await choices.getByRole('button', { name: /Acanthostega.*361.1 Ma/ }).tap();
    await expect(choices).toBeHidden();
  } else {
    await dot.press('Enter');
  }
  const card = page.getByTestId('marker-card');
  await expect(card).toContainText('Go to 49 Ma');
  await card.getByRole('button', { name: /How did an early whale/ }).click();
  await expect(card).toContainText('Ambulocetus, the walking');
  await expect(card).toContainText('Go to 361.1 Ma');
  await page.goBack();
  await expect(page).toHaveURL(/ma=370/);
  await expect(card).toContainText('Eight digits');
});

test('The reader restores the feather evidence when wing data is unavailable @mobile', async ({
  page,
}) => {
  await page.route('**/data/flight.json', (route) =>
    route.fulfill({ status: 404, body: 'missing' }),
  );
  await page.goto('./?ma=150&scale=all&layers=feathers');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  const card = page.getByTestId('marker-card');
  const failed = page.waitForResponse('**/data/flight.json');
  await card.getByRole('button', { name: /Could Archaeopteryx/ }).click();
  await failed;
  await expect(card.getByRole('status')).toContainText('Could not load Flight');
  await card.getByRole('button', { name: 'Return to previous fossil' }).click();
  await expect(card).toContainText('Berlin specimen');
});

test('A landing elsewhere in the Tithonian keeps the cursor and a way back @mobile @acceptance', async ({
  page,
  isMobile,
}) => {
  test.slow(isMobile, 'The flight to Crayssac and return reach 30 s with software WebGL on CI.');
  await page.goto('./?ma=147.1&scale=all&layers=feathers');
  await globeRendered(page);
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  const card = page.getByTestId('marker-card');
  await card.getByRole('button', { name: /Meanwhile in France/ }).click();
  await expect(card).toContainText('Crayssac: a pterosaur lands');
  await expect(page).toHaveURL(/ma=147\.1/);
  await expect(card.getByRole('link', { name: /Mazin/ }).first()).toBeVisible();
  await page.goBack();
  await expect(card).toContainText('Berlin specimen');
});

test('A dated visit to Blue Beach and Back within the same story @mobile @acceptance', async ({
  page,
}) => {
  await page.goto('./?ma=361.1&scale=all&layers=tetrapods');
  await globeRendered(page);
  await page.getByTestId('tetrapod-figure').locator('[data-find="acanthostega"]').press('Enter');
  const card = page.getByTestId('marker-card');
  await expect(card).toContainText('Go to 352.8 Ma');
  await card.getByRole('button', { name: /What survives in Romer/ }).click();
  await expect(card).toContainText('Limb bones, but no digits counted');
  await expect(page).toHaveURL(/ma=352\.8/);
  await page.goBack();
  await expect(page).toHaveURL(/ma=361\.1/);
  await expect(card).toContainText('Eight digits');
});

test('follow the impact boundary into Hell Creek and resume the bird journey @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?ma=66&scale=all&layers=dinosaurs&projection=map');
  await globeRendered(page);
  await page.getByTestId('dinosaur-figure').locator('[data-find="tanis-spring"]').press('Enter');
  const card = page.getByTestId('marker-card');
  const follow = async (name: RegExp) => {
    await card.getByRole('button', { name: 'Related', exact: true }).click();
    await card.getByRole('button', { name }).click();
  };
  await expect(card).toContainText('4 of 6');
  await card.getByRole('button', { name: 'Expand evidence' }).click();
  await card.evaluate((dialog) => {
    dialog.addEventListener('close', () => {
      dialog.setAttribute('data-closed', 'yes');
    });
  });
  await follow(/How close to the impact/);
  await expect(card).toContainText('A horn 13 cm');
  await expect(card.getByRole('link', { name: /Lyson/ }).first()).toBeVisible();
  await expect(page).toHaveURL(/ma=66(&|$)/);
  await follow(/whole skull/);
  await expect(card).toContainText('Triceratops through');
  await expect(page).toHaveURL(/ma=69\.1/);
  await follow(/A young dinosaur/);
  await expect(card).toContainText('Growing up Tyrannosaurus');
  await expect(card).toContainText('Nanotyrannus');
  await expect(card).not.toHaveAttribute('data-closed', 'yes');
  await expect(card.getByRole('button', { name: 'Collapse' })).toBeVisible();
  await expect(card.getByRole('heading', { name: 'Growing up Tyrannosaurus' })).toBeFocused();
  await expect(page).toHaveURL(/projection=map/);
  await expect(page).toHaveURL(/ma=69\.1/);
  await page.goBack();
  await expect(card).toContainText('Triceratops through');
  await expect(card).not.toHaveAttribute('data-closed', 'yes');
  await expect(card.getByRole('button', { name: 'Collapse' })).toBeVisible();
  await follow(/How late do horned/);
  await follow(/season of the impact/);
  await expect(card).toContainText('4 of 6');
  await expect(page).toHaveURL(/ma=66(&|$)/);
  await expect(card.getByRole('button', { name: /Look for birds/ })).toBeVisible();
});

test('closing while a related fossil loads prevents a late reopening @mobile', async ({ page }) => {
  test.slow();
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/data/flight.json*', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('./?ma=147.1&scale=all&layers=feathers');
  await globeRendered(page);
  const card = page.getByTestId('marker-card');
  await page
    .getByTestId('feather-figure')
    .locator('[data-find="archaeopteryx-berlin"]')
    .press('Enter');
  try {
    await card.getByRole('button', { name: /Could Archaeopteryx/ }).click();
    await expect(card.getByRole('status')).toContainText('Loading evidence');
    await expect(card).toContainText('three other Archaeopteryx specimens');
    await card.getByRole('button', { name: 'Resume' }).click();
    await expect(card).toBeHidden();
  } finally {
    release();
  }
  await expect(
    page.getByTestId('flight-figure').locator('[data-find="archaeopteryx-flight"]'),
  ).toBeAttached();
  await expect(card).toBeHidden();
});
