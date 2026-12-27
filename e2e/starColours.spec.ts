import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy with Stars open, as a link has it. */
const STARS = './?t=2024-05-08T12:00&cam=45,143.5,360000000000000&topic=stars';

test('a phone’s Stars topic has a switch to colour by how we know it (#2339) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The drawer is a phone’s: a wide screen has the Galaxy’s side panel.');
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
  const colours = drawer.getByRole('group', { name: 'What the colours say' });
  const light = colours.getByRole('button', { name: 'True colours', exact: true });
  const known = colours.getByRole('button', { name: 'How we know it', exact: true });
  const key = drawer.locator('.galaxy-drawer-key li');
  await test.step('Given Stars open over the whole Galaxy, Then colour is starlight', async () => {
    await page.goto(STARS);
    await globeRendered(page);
    await expect(light).toHaveAttribute('aria-pressed', 'true');
    await expect(known).toHaveAttribute('aria-pressed', 'false');
    await expect(key).toHaveCount(4);
    await expect(page.locator('[data-known]')).toHaveCount(0);
  });
  await test.step('When “How we know it” is tapped, Then the model is grey, the key is two lines, and nothing moves', async () => {
    await known.tap();
    await expect(known).toHaveAttribute('aria-pressed', 'true');
    await expect(light).toHaveAttribute('aria-pressed', 'false');
    await expect(key).toHaveText([
      'Seen: stars measured one by one',
      'Modelled: placed by measured shapes',
    ]);
    await expect(drawer).toContainText('about 130,000 points');
    // The picture is told: the model in grey, the measured stars’ mark filled.
    await expect(page.locator('[data-known]')).toHaveCount(1);
    await expect(page).toHaveURL(/colour=known/);
    await expect(page).toHaveURL(/topic=stars/);
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
    await expect(drawer).toHaveAttribute('data-position', 'half');
  });
  await test.step('When the drawer is closed, Then the choice stays, in the picture and in the link', async () => {
    await drawer.getByRole('button', { name: 'Close', exact: true }).tap();
    await expect(drawer).toHaveAttribute('data-position', 'map');
    await expect(page).toHaveURL(/colour=known/);
    await expect(page.locator('[data-known]')).toHaveCount(1);
    await expect(page.getByTestId('measured-part')).toContainText('Measured star by star');
  });
  await test.step('When the link is opened again, Then it is as it was; “True colours” takes it back', async () => {
    await page.goto(`${STARS}&colour=known`);
    await globeRendered(page);
    await expect(known).toHaveAttribute('aria-pressed', 'true');
    await expect(key).toHaveCount(2);
    await light.tap();
    await expect(light).toHaveAttribute('aria-pressed', 'true');
    await expect(key).toHaveCount(4);
    await expect(page.locator('[data-known]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/colour=/);
  });
  expect(problems).toEqual([]);
});

test('on a wide screen the side panel’s Stars has the same switch (#2339)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has the same in its drawer.');
  const problems = collectProblems(page);
  const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
  const colours = panel.getByRole('group', { name: 'What the colours say' });
  const known = colours.getByRole('button', { name: 'How we know it', exact: true });
  await page.goto(`${STARS}&layers=milkyWay`);
  await globeRendered(page);
  await expect(colours.getByRole('button', { name: 'True colours', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // By keyboard, as every list of the panel is.
  await known.focus();
  await page.keyboard.press('Enter');
  await expect(known).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('.galaxy-drawer-key li')).toHaveCount(2);
  await expect(page.locator('[data-known]')).toHaveCount(1);
  await expect(page).toHaveURL(/colour=known/);
  // Another topic has no switch; the choice is kept for when Stars is opened again.
  await panel.getByRole('button', { name: 'Arms', exact: true }).click();
  await expect(colours).toBeHidden();
  await expect(page).toHaveURL(/colour=known/);
  expect(problems).toEqual([]);
});
