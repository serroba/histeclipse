import { expect, globeRendered, showLayerRail, test } from './support';

test('tap a name in the Milky Way to fly there and return to the same view @mobile', async ({
  page,
}) => {
  test.slow();
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('galaxy-labels');
  await page.goto('./?t=2024-05-08T12:00&cam=0,-115,360000000000000');
  await globeRendered(page);
  const overview = async () => {
    await expect(globe).toHaveAttribute('data-framed', 'earth');
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
    await expect(globe).toHaveAttribute('data-target', '0.0,-115.0');
  };
  await names.getByText('Outer arm', { exact: true }).click();
  await expect(globe).toHaveAttribute('data-framed', 'galactic:outer');
  expect(Number(await globe.getAttribute('data-distance'))).toBeLessThan(3.6e14);
  await expect(page).toHaveURL(/galactic=outer/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'About Outer arm' }).click();
  await expect(page.getByRole('dialog', { name: 'Outer arm' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await overview();

  await names.getByText('Sagittarius A*', { exact: true }).click();
  await expect(globe).toHaveAttribute('data-framed', 'centre');
  await expect(page.getByTestId('centre-labels').getByText('S2', { exact: true })).toBeAttached();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await overview();

  await names.getByText('Sun', { exact: true }).click();
  await expect(globe).toHaveAttribute('data-framed', 'sun');
  await expect(globe).toHaveAttribute('data-distance', '4.00');
  await page.goBack();
  await overview();
});

test('the arm picker and map support a round trip from the Galaxy through an arm to the Sun @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const globe = page.getByTestId('globe');
  await page.goto('./?cam=27.13,122.87,360000000000000&t=2026-06-01T12:00Z&layers=milkyWay');
  await globeRendered(page);
  const menu = page.getByRole('combobox', { name: 'Pick an arm' });
  await menu.selectOption('perseus');
  await expect(globe).toHaveAttribute('data-framed', 'galactic:perseus');
  const armDistance = await globe.getAttribute('data-distance');
  if (isMobile) await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.locator('.galaxy-map .galaxy-label.is-sun').click();
  await expect(globe).toHaveAttribute('data-framed', 'sun');
  const back = page.getByRole('button', { name: '← Back', exact: true });
  await back.click();
  await expect(globe).toHaveAttribute('data-framed', 'galactic:perseus');
  expect(await globe.getAttribute('data-distance')).toEqual(armDistance);
  await expect(menu).toHaveValue('perseus');
  await back.click();
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(globe).toHaveAttribute('data-target', '27.1,122.9');
  await expect(menu).toHaveValue('');
  await menu.selectOption('outer');
  await expect(globe).toHaveAttribute('data-framed', 'galactic:outer');
  await showLayerRail(page);
  await page.getByRole('slider', { name: 'Distance', exact: true }).fill('1000');
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(globe).toHaveAttribute('data-distance', '2.60e+20');
  await expect(page).not.toHaveURL(/galactic=/);
});

test('tapping a nearby galaxy flies to it in one step and browser Back restores the view @mobile', async ({
  page,
}) => {
  const globe = page.getByTestId('globe');
  await page.goto('./?t=2024-05-08T12:00&cam=-33.9,151.2,9000000000000000');
  await globeRendered(page);
  const marker = page.getByRole('button', { name: /Andromeda \(M31\)/ });
  await marker.click({ timeout: 12000 });
  await expect(globe).toHaveAttribute('data-framed', 'close');
  await expect.poll(() => new URL(page.url()).searchParams.get('close')).toBe('galaxy:m31');
  await page.goBack();
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(globe).toHaveAttribute('data-distance', '9.00e+15');
  await expect(globe).toHaveAttribute('data-target', '-33.9,151.2');
});

test('a Magellanic Cloud fills more of the view while still orbiting Earth @mobile', async ({
  page,
}) => {
  await page.goto('./?t=2024-05-08T12:00&cam=-33.9,151.2,16000000000000000');
  await globeRendered(page);
  await page
    .getByRole('button', { name: /Magellanic Cloud/ })
    .first()
    .click({ timeout: 12000 });
  const globe = page.getByTestId('globe');
  await expect
    .poll(() => new URL(page.url()).searchParams.get('cosmos'))
    .toMatch(/^galaxy-[ls]mc$/);
  await expect
    .poll(async () => Number(await globe.getAttribute('data-distance')))
    .toBeLessThan(1e15);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await page.goBack();
  await expect(globe).toHaveAttribute('data-distance', '1.60e+16');
});
