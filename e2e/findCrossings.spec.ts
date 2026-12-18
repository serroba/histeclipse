import { expect, globeRendered, test } from './support';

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

test('Back restores the feather evidence when wing data is unavailable @mobile', async ({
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
  await page.goBack();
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
