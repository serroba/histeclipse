import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { test, expect } from './support';
import { pinch } from './touch';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

test('the cosmic web loads on demand and keeps globe navigation available during a survey outage @mobile @acceptance', async ({
  page,
}) => {
  const { root, release } = providers.universe;
  const manifest = root + 'releases/' + release + '/manifest.json';
  const requests: string[] = [];
  await page.route(root + '**', async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./?ma=70&scale=all&cam=1,2,5');
  const params = () => new URL(page.url()).searchParams;
  const explore = page.getByRole('button', { name: 'Explore', exact: true });
  await explore.click();
  const destination = page.locator('[data-destination="cosmic-web"]');
  if (!(await destination.isVisible()))
    await page.getByRole('tab', { name: 'Space', exact: true }).click();
  expect(requests).toEqual([]);
  await destination.click();

  const viewer = page.locator('.sky-survey');
  await expect(page.locator('.cosmos')).toBeHidden();
  const error = viewer.getByRole('alert');
  await expect(error).toContainText('unavailable');
  await expect.poll(() => params().get('cosmos')).toBe('desi');
  expect(requests).toEqual([manifest]);
  await viewer.getByRole('button', { name: 'Try again' }).click();
  await expect.poll(() => requests).toEqual([manifest, manifest]);
  await expect(error).toContainText('unavailable');

  await page.locator('.outside-name.our-galaxy').click();
  await expect(viewer).toBeHidden();
  await expect(explore).toBeVisible();
  await expect.poll(() => params().has('cosmos')).toBe(false);
  await expect(page.getByRole('button', { name: 'Beyond the Milky Way' })).toBeVisible();
  expect(requests).toEqual([manifest, manifest]);
});

test('the Milky Way zooms out to its neighbours and in again without a modal @mobile @acceptance', async ({
  page,
}) => {
  await page.goto('./?cam=-33.9,151.2,360000000000000');
  const beyond = page.getByRole('button', { name: 'Beyond the Milky Way' });
  await beyond.click();
  const sky = page.locator('.outside-sky');
  await expect(sky).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await sky.locator('.sky-nearby > summary').click();
  await sky.getByLabel('Find a nearby galaxy').selectOption('m31');
  await expect(sky.locator('.neighbour-card')).toContainText('million light-years away');
  await expect(sky.locator('.neighbour-card img')).toBeVisible();
  await expect(sky.locator('.outside-name.selected')).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('cosmos')).toBe('galaxy-m31');
  await page.reload();
  await expect(sky.locator('.neighbour-card')).toContainText('Spiral');
  await sky.getByRole('button', { name: 'Clear selection' }).click();
  await sky.locator('.our-galaxy').click();
  await expect(sky).toBeHidden();
  await expect(beyond).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.has('cosmos')).toBe(false);
});

test('the observable horizon keeps its scale and distant objects if the survey files fail @mobile @acceptance', async ({
  page,
}) => {
  const { root, release } = providers.universe;
  const files: string[] = [];
  await page.route(root + 'releases/' + release + '/**', async (route) => {
    const file = route.request().url().split('/').at(-1) ?? '';
    files.push(file);
    const available = file === 'manifest.json' || file === 'landmarks.json';
    await route.fulfill({
      status: available ? 200 : 404,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: available ? readFileSync('e2e/fixtures/universe/' + file) : '{}',
    });
  });
  await page.goto('./?cam=-33.9,151.2,2.6e20');
  await expect(page.locator('.zoom-reading')).toContainText('92.4');
  await expect(page.locator('.distant-pin')).toHaveCount(16);
  await expect(page.locator('.sky-survey [role=alert]')).toBeVisible();
  await page.locator('.sky-survey > summary').click();
  const guide = page.locator('.sky-coverage');
  await guide.locator('summary').first().click();
  await guide.getByLabel('Distant objects').selectOption('jades-gs-z14-0');
  await expect(guide.locator('.distant-reading')).toContainText('JADES-GS-z14-0');
  await expect(guide.getByRole('link', { name: 'Sky position' })).toHaveAttribute(
    'href',
    /arxiv\.org/,
  );
  await expect(guide).toContainText('46.2 billion light-years');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(guide.locator('.desi-tiles')).toContainText('DESI galaxies unavailable');
  await expect(guide.locator('.south-tiles')).toContainText(
    '6dF Galaxy Survey galaxies unavailable',
  );
  expect(files.sort()).toEqual([
    'context.json',
    'landmarks.json',
    'manifest.json',
    'south-0.json',
    'survey.json',
    'tiles-0.json',
  ]);
});

// A link that names only a selection out among the galaxies, opened on a fresh page, goes out to
// it with its card, for a nearby galaxy and for a famous object alike (#1972).
for (const [cosmos, card, reads] of [
  ['galaxy-m31', '.neighbour-card', 'million light-years away'],
  ['famous-ton-618', '.famous-card', 'TON 618'],
] as const) {
  test(`a fresh link to ${cosmos} goes out to it @mobile`, async ({ page }) => {
    await page.goto(`./?cosmos=${cosmos}`);
    const distance = () => Number(new URL(page.url()).searchParams.get('cam')?.split(',')[2]);
    await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(1e15);
    await expect(page.locator(card).first()).toContainText(reads);
    await expect(page.locator(card).first().locator('.marker-card-image img')).toBeVisible();
    expect(new URL(page.url()).searchParams.get('cosmos')).toBe(cosmos);
  });
}

// "Zoom to it" turns the camera round the object itself (#2036): the link names the close-up,
// the rail offers only the way home, and Back returns to the view before it. It arrives facing
// the object's picture in space, which its marker gives way to (#2037).
test('zooming to a famous object turns round its picture in space, and Back returns @mobile', async ({
  page,
}) => {
  // Without its layers the group is not built in 3D: its flat picture stays.
  await page.route('**/releases/closeup-*/**', (route) => route.abort());
  await page.goto('./?cosmos=famous-stephans-quintet');
  const params = () => new URL(page.url()).searchParams;
  const distance = () => Number(params().get('cam')?.split(',')[2]);
  await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(5e17);
  await page.getByRole('button', { name: 'Zoom to it' }).click();
  await expect.poll(() => params().get('close')).toBe('famous:stephans-quintet');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'close');
  // Its picture, some 570,000 light-years across, under a million off; measured from it now.
  await expect.poll(distance).toBeLessThan(1e16);
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-picture-in-space', 'stephans-quintet');
  await expect(globe).not.toHaveAttribute('data-body-volume');
  await expect(page.getByRole('group', { name: 'Quintet views' })).toBeHidden();
  await expect(page.locator('.famous-pin[aria-pressed="true"]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Back to Earth' })).toBeVisible();
  // The ruler measures from it, and names it, not Earth's Moon and planets.
  await expect(page.getByTestId('zoom-readout')).toHaveText(/light-years$/);
  const nearest = page.locator('.zoom-rail .zoom-stop').first();
  await expect(nearest).toHaveText('Stephan’s Quintet');
  await page.goBack();
  await expect.poll(() => params().has('close')).toBe(false);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(globe).not.toHaveAttribute('data-picture-in-space');
  expect(params().get('cosmos')).toBe('famous-stephans-quintet');
});

// Zooming in goes to what is picked, as "Zoom to it" does, and no nearer than its picture is worth
// seeing. The camera turned about Earth until then: a wheel stuck, and a pinch went home.
test('zooming in with a quasar picked goes to it and stops at its picture, and Back returns @mobile', async ({
  page,
}, { project }) => {
  await page.goto('./?cosmos=famous-s5-0014-81');
  const params = () => new URL(page.url()).searchParams;
  const distance = () => Number(params().get('cam')?.split(',')[2]);
  const globe = page.getByTestId('globe');
  await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(1e19);
  await expect(page.locator('.famous-card').first()).toContainText('S5 0014+81');
  const box = await globe.boundingBox();
  if (box === null) throw new Error('no globe');
  const [x, y] = [box.x + box.width * 0.4, box.y + box.height * 0.3];
  const zoomIn = async () => {
    if (project.name === 'mobile') return pinch(page, x, y, 40, 200);
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -600);
  };
  await zoomIn();
  await expect.poll(() => params().get('close')).toBe('famous:s5-0014-81');
  await expect(globe).toHaveAttribute('data-picture-in-space', 's5-0014-81', { timeout: 20_000 });
  await expect(globe).toHaveAttribute('data-framed', 'close');
  await expect.poll(distance).toBeLessThan(1.7e17);
  await expect(async () => {
    await zoomIn();
    expect(distance()).toBeLessThan(2.7e16);
  }).toPass();
  await zoomIn();
  expect(distance()).toBeGreaterThan(2.5e16);
  expect(params().get('cosmos')).toBe('famous-s5-0014-81');
  await page.goBack();
  await expect.poll(() => params().has('close')).toBe(false);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  expect(params().get('cosmos')).toBe('famous-s5-0014-81');
});

/** The close-ups' pinned release, from its fixtures. */
const serveCloseUps = (page: Page) =>
  page.route(/\/releases\/(closeup-[^/]+|objects)\//, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      body: readFileSync('e2e/fixtures/closeup/' + (route.request().url().split('/').at(-1) ?? '')),
    }),
  );

// Its galaxies are then built in 3D from its picture's layers (#2038), read from a pinned release.
test('Stephan’s Quintet turns in 3D, and shows both sides of a dispute @mobile', async ({
  page,
}) => {
  // Some 20 s on CI's phone: a slower machine there ran out of the usual 30.
  test.slow();
  await serveCloseUps(page);
  await page.goto('./?cosmos=famous-stephans-quintet');
  await page.getByRole('button', { name: 'Zoom to it' }).click();
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-body-volume', 'stephans-quintet', { timeout: 20_000 });
  const views = page.getByRole('group', { name: 'Quintet views' });
  const cam = () => new URL(page.url()).searchParams.get('cam');
  await expect.poll(cam).not.toBeNull();
  const fromEarth = cam();
  await views.getByRole('button', { name: 'From the side' }).click();
  await expect.poll(cam).not.toBe(fromEarth);
  await expect(globe).toHaveAttribute('data-body-volume', 'stephans-quintet');
  await page.getByText('Where is NGC 7318B? Papers disagree').click();
  const front = page.getByRole('button', { name: 'Already in front' });
  await front.click();
  await expect(front).toHaveAttribute('aria-pressed', 'true');
  await views.getByRole('button', { name: 'From Earth' }).click();
  // The same place again, but for rounding: some light-years in a thousand million million.
  const place = (at: string | null) => (at ?? '').split(',').map((n) => Number(n).toPrecision(9));
  await expect.poll(() => place(cam())).toEqual(place(fromEarth));
});

// The one in front is a galaxy of its own, in 3D at its own distance, and leads back (#2038).
test('the Quintet’s card leads to NGC 7320 in 3D, and on to the other four @mobile', async ({
  page,
}) => {
  await serveCloseUps(page);
  await page.goto('./?cosmos=famous-stephans-quintet');
  await page.getByRole('button', { name: 'Go to NGC 7320' }).first().click();
  const close = () => new URL(page.url()).searchParams.get('close');
  await expect.poll(close).toBe('galaxy:ngc7320');
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-body-volume', 'ngc7320', { timeout: 20_000 });
  await page.getByRole('button', { name: 'Go on to the other four' }).click();
  await expect.poll(close).toBe('famous:stephans-quintet');
});

// Andromeda is built from maps of it already turned face on, from the same pinned release (#2038).
test('Andromeda turns in 3D, from Earth’s view to face-on @mobile', async ({ page }) => {
  await serveCloseUps(page);
  await page.goto('./?cosmos=galaxy-m31');
  await page.getByRole('button', { name: 'Zoom to galaxy' }).click();
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-body-volume', 'm31', { timeout: 20_000 });
  const cam = () => new URL(page.url()).searchParams.get('cam');
  await expect.poll(cam).not.toBeNull();
  const fromEarth = cam();
  const views = page.getByRole('group', { name: 'Andromeda views' });
  await views.getByRole('button', { name: 'Face-on' }).click();
  await expect.poll(cam).not.toBe(fromEarth);
  await expect(globe).toHaveAttribute('data-body-volume', 'm31');
  await expect(page.getByRole('button', { name: 'Shape · Modelled' })).toBeVisible();
});

// A nearby galaxy works the same way: "Zoom to galaxy" ends facing its picture in space, the
// Whirlpool's from the sky coordinates its file carries, its card saying how each part of it is
// known (#2037). The Whirlpool's picture is then built into a body in 3D (#2038), drawn in its
// place: its shape is Modelled. At a time of day when the view from over Earth has the galaxy
// right beside it, out of sight: nothing of it may be drawn there either.
test('zooming to a nearby galaxy turns round its picture in space @mobile', async ({ page }) => {
  await page.goto('./?cosmos=galaxy-m51&t=2027-01-02T12:00Z');
  const params = () => new URL(page.url()).searchParams;
  const distance = () => Number(params().get('cam')?.split(',')[2]);
  await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(1e15);
  await page.getByRole('button', { name: 'Zoom to galaxy' }).click();
  await expect.poll(() => params().get('close')).toBe('galaxy:m51');
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-framed', 'close');
  // Its picture is some 78,000 light-years across: about 130,000 off.
  await expect.poll(distance).toBeLessThan(5e14);
  await expect(globe).toHaveAttribute('data-body-volume', 'm51', { timeout: 20_000 });
  // The older fallback also sets data-body-volume. Require the actual prebuilt model.
  const small = await page.evaluate(() => Math.min(innerWidth, innerHeight) <= 740);
  await expect(globe).toHaveAttribute('data-stellar-count', small ? '704364' : '2347880');
  const chips = page.getByRole('region', { name: 'How each part of Whirlpool (M51) is known' });
  await expect(chips).toBeVisible();
  await page.goBack();
  await expect.poll(() => params().has('close')).toBe(false);
  // The body is drawn until the view has flown out of its reach, however slow the frames: read
  // once the flight has landed, when nothing of it may be left (#2432).
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  expect(await globe.getAttribute('data-body-volume')).toBeNull();
  await expect(globe).not.toHaveAttribute('data-picture-in-space');
  await expect(chips).toBeHidden();
});

// M87's close-up goes on in, through what telescopes saw of its jet, to the ring of light round
// its black hole: one zoom, the story told beside it, no dialog over it.
test('M87’s zoom goes on in to its black hole, told on the way, and back out @mobile', async ({
  page,
}) => {
  await page.goto('./?cosmos=galaxy-m87');
  const globe = page.getByTestId('globe');
  const wayIn = page.getByRole('button', { name: 'Zoom in to its black hole' });
  const toGalaxy = page.getByRole('button', { name: 'Zoom to galaxy' });
  await expect(toGalaxy).toBeVisible();
  // From Earth it would only zoom in on Earth: there once the camera turns round the galaxy.
  await expect(wayIn).toBeHidden();
  await toGalaxy.click();
  await expect(globe).toHaveAttribute('data-picture-in-space', 'm87', { timeout: 20_000 });
  await wayIn.click();
  const story = page.getByRole('region', { name: 'The way in to the black hole' });
  await expect(story).toBeVisible();
  await expect(globe).toHaveAttribute('data-picture-in-space', 'm87-eht', { timeout: 20_000 });
  await expect(story.getByRole('heading')).toHaveText('The first black hole ever pictured');
  const mass = story.getByRole('button', { name: /^3\.5 billion Suns/ });
  await mass.click();
  await expect(mass).toHaveAttribute('aria-pressed', 'true');
  await expect(story.getByRole('link', { name: 'Walsh et al. 2013' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await story.getByRole('button', { name: 'Whole galaxy' }).click();
  await expect(story).toBeHidden({ timeout: 20_000 });
  await expect(globe).toHaveAttribute('data-picture-in-space', 'm87');
});

// No telescope has shown it: the same zoom goes on in to a model of it, worked out from its mass.
test('TON 618’s zoom goes on in to a model of its black hole, and Back returns @mobile', async ({
  page,
}) => {
  await page.goto('./?cosmos=famous-ton-618');
  const globe = page.getByTestId('globe');
  const wayIn = page.getByRole('button', { name: 'Zoom in to its black hole' });
  await expect(wayIn).toBeHidden();
  await page.getByRole('button', { name: 'Zoom to it' }).click();
  await expect(globe).toHaveAttribute('data-picture-in-space', 'ton-618', { timeout: 20_000 });
  await wayIn.click();
  await expect(globe).toHaveAttribute('data-heart', 'hole', { timeout: 20_000 });
  await expect(globe).toHaveAttribute('data-modelled');
  const story = page.getByRole('region', { name: 'The way in to TON 618' });
  await expect(story.getByRole('heading')).toHaveText('The black hole');
  const lighter = story.getByRole('button', { name: 'about 41 billion Suns' });
  await lighter.click();
  await expect(lighter).toHaveAttribute('aria-pressed', 'true');
  await expect(story).toContainText('24 light-days wide');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(story).toBeHidden();
  await expect(globe).toHaveAttribute('data-framed', 'earth');
});

// Apart from the way there and back, which took the time of one test between them (#2432).
test('the Whirlpool’s views turn it, and its card says how each part of it is known @mobile', async ({
  page,
}) => {
  await page.goto('./?cosmos=galaxy-m51&close=galaxy:m51&cam=-47.2132,22.4681,198252025201325');
  const params = () => new URL(page.url()).searchParams;
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-body-volume', 'm51', { timeout: 20_000 });
  const angles = page.getByRole('group', { name: 'Whirlpool views' });
  const latitude = () => Number(params().get('cam')?.split(',')[0]);
  await angles.getByRole('button', { name: 'Edge-on' }).click();
  await expect.poll(latitude).toBeCloseTo(-57.09, 1);
  await angles.getByRole('button', { name: 'From Earth' }).click();
  await expect.poll(latitude).toBeCloseTo(-47.21, 1);
  await expect(globe).toHaveAttribute('data-body-volume', 'm51');
  // Its card says how each part of what is on screen is known; a tap tells how.
  const chips = page.getByRole('region', { name: 'How each part of Whirlpool (M51) is known' });
  const look = chips.getByRole('button', { name: 'Look · Seen' });
  await look.click();
  await expect(look).toHaveAttribute('aria-expanded', 'true');
  await expect(chips).toContainText('Look: Seen, imaged, or measured directly.');
  await expect(chips.getByRole('button', { name: 'Shape · Modelled' })).toBeVisible();
  await chips.getByRole('button', { name: 'Shape of the arms · Imagined' }).click();
  await expect(chips).toContainText('Their heights and bends are illustrative');
});
