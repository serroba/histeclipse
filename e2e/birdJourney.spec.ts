import { expect, test, openLifeCatalogue, globeRendered, collectProblems } from './support';

test.use({ reducedMotion: 'reduce' });

test('follow chicken to emu across specimens and living birds @mobile', async ({ page }) => {
  // Six records plus two history restores each redraw Earth on CI's software renderer.
  test.setTimeout(180_000);
  const problems = collectProblems(page);
  await page.goto('./?ma=10&scale=all&layers=&projection=map');
  await globeRendered(page);
  await openLifeCatalogue(page);
  await page.getByRole('button', { name: 'Chicken to emu' }).click();
  const guide = page.getByRole('navigation', { name: 'Chicken to emu' });
  const card = page.getByTestId('marker-card');
  await expect(guide).toContainText('1 of 6');
  await guide.getByText(/Feathers/).click();
  await expect(card).toContainText('Berlin specimen');
  await guide.getByText(/Wings/).click();
  await expect(card).toContainText('wing bones built for flapping');
  await page.goBack();
  await expect(card).toContainText('Berlin specimen');
  await page.goForward();
  await expect(guide).toContainText('3 of 6');
  await guide.getByText(/Impact/).click();
  await expect(card).toContainText('Tanis');
  await guide.getByText(/Penguin/).click();
  await expect(guide).toContainText('5 of 6');
  await expect(page).toHaveURL(/ma=60/);
  await guide.getByText(/Emu/).click();
  await expect(guide).toContainText('6 of 6');
  await expect(page).toHaveURL(/life=birds:39286:173845/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-flat', '1.000');
  await guide.getByRole('button', { name: 'My journey' }).click();
  const journey = page.getByRole('dialog', { name: 'My journey' });
  await expect(journey).toContainText('Gallus');
  await expect(journey).toContainText('Dromaius');
  expect(problems).toEqual([]);
});
