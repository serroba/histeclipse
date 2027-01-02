// The sky view: standing somewhere, the stars and the planets, the figures and their cultures.

import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import type { Page, Locator } from '@playwright/test';

import {
  collectProblems,
  expect,
  freeSpot,
  ON_A_SITE,
  globeCentre,
  globeRendered,
  GPU,
  showLayerRail,
  skyRendered,
  test,
  pickView,
} from './support';

const BABYLON_NIGHT_3000_BCE = './?mode=sky&t=-2999-03-20T19:00&loc=32.5422,44.4209';

/** Open the sky's constellation options, folded away on phones. */
async function openSkyOptions(page: Page): Promise<void> {
  await showLayerRail(page);
  const options = page.locator('details.sky-options');
  if ((await options.getAttribute('open')) === null) await options.locator('> summary').click();
}

test('the Sky button stands you where the globe is looking, and back again @acceptance @mobile', async ({
  page,
}, info) => {
  const problems = collectProblems(page);
  // An upright phone looks lower, so the horizon shows between the panels.
  const altitude = info.project.name === 'mobile' ? '12' : '30';
  await page.goto('./?t=2025-03-20T19:00Z&cam=32.5,44.4,3');
  await globeRendered(page);
  await pickView(page, 'Sky');
  await skyRendered(page);
  await expect(page.getByTestId('globe')).toBeHidden();
  await expect(page).toHaveURL(/mode=sky/);
  await expect(page).toHaveURL(/loc=32\.5000,44\.4000/);
  await expect(page).toHaveURL(new RegExp(`look=180\\.0,${altitude}\\.0,90\\.0`));
  await expect(page.getByText('Standing at 32.50° N, 44.40° E, facing S.')).toBeVisible();

  await test.step('The date offers daylight and night here, and Back restores the original time', async () => {
    const original = page.url();
    const date = page.locator('.hud-date-button');
    const dialog = page.getByRole('dialog', { name: 'Go to a time' });
    const sky = page.getByTestId('sky');
    await date.click();
    await dialog.getByRole('button', { name: 'Daylight' }).click();
    await expect(sky).toHaveAttribute('data-stars-seen', '0');
    await date.click();
    const night = dialog.getByRole('button', { name: 'Night sky' });
    await expect(night).toBeFocused();
    await night.click();
    await expect(dialog).toBeHidden();
    await expect(sky).toHaveAttribute('data-stars-seen', /^[1-9]/);
    await expect(page).toHaveURL(/t=2025-03-20T/);
    await expect(page).toHaveURL(/loc=32\.5000,44\.4000/);
    await page.goBack();
    await expect(sky).toHaveAttribute('data-stars-seen', '0');
    await page.goBack();
    await expect(page).toHaveURL(original);
  });

  await pickView(page, 'Orbit');
  await expect(page.getByTestId('sky')).toBeHidden();
  await expect(page.getByTestId('globe')).toBeVisible();
  await expect(page).toHaveURL(/mode=globe/);
  expect(problems).toEqual([]);
});

test(
  'a night in 3000 BCE is full of stars, and the Sun hides them by day @gpu-core',
  GPU,
  async ({ page }) => {
    await page.goto(BABYLON_NIGHT_3000_BCE);
    await skyRendered(page);
    const sky = page.getByTestId('sky');
    await expect(sky).toHaveAttribute('data-sun-altitude', /^-\d\d/);
    const seen = Number(await sky.getAttribute('data-stars-seen'));
    expect(seen).toBeGreaterThan(2000);
    // The Southern Cross's neighbours stood over Babylon then; the hint names them.
    await expect(page.getByText('Centaurus', { exact: true })).toBeVisible();
    // ΔT is uncertain by about half an hour then, and the page says what that means.
    await expect(page.getByText(/the sky may be turned up to ±7\.\d°/)).toBeVisible();

    await page.goto('./?mode=sky&t=2025-03-20T09:00&loc=32.5422,44.4209');
    await skyRendered(page);
    await expect(sky).toHaveAttribute('data-stars-seen', '0');
  },
);

test('dragging and zooming the sky turn the view, and the link follows @acceptance', async ({
  page,
}) => {
  await page.goto(BABYLON_NIGHT_3000_BCE);
  await skyRendered(page);
  const box = await page.getByTestId('sky').boundingBox();
  if (box === null) throw new Error('sky has no size');
  const center = { x: box.x + box.width / 2, y: box.y + (box.height * 2) / 3 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 200, center.y, { steps: 8 });
  await page.mouse.up();
  // Dragging the sky to the right turns the view from south toward east. (On an upright phone
  // the field is narrowed, so it is not the link's 90°.)
  await expect(page).toHaveURL(/look=1[0-7]\d\.\d,30\.0,\d+\.\d/);
  const fov = (): number => Number(/look=[\d.]+,[\d.]+,([\d.]+)/.exec(page.url())?.[1]);
  const before = fov();
  await page.mouse.wheel(0, -400);
  await expect.poll(fov).toBeLessThan(before);
  await expect(page).toHaveURL(/look=1[0-7]\d\.\d,30\.0,/);
});

test('the constellation switch draws all 88 figures, and the link keeps it', async ({ page }) => {
  await page.goto(`${BABYLON_NIGHT_3000_BCE}&look=0,30,90`);
  await skyRendered(page);
  // Draco, Thuban's constellation, is not among the famous figures shown by default.
  await expect(page.getByText('Draco', { exact: true })).toBeHidden();
  await openSkyOptions(page);
  await page.getByRole('button', { name: 'All 88' }).click();
  await expect(page).toHaveURL(/figures=all/);
  await expect(page.getByText('Draco', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'None' }).click();
  await expect(page).toHaveURL(/figures=none/);
  await expect(page.locator('.sky-label.is-constellation:visible')).toHaveCount(0);
});

test('from the central line in 2024 the Moon hides the whole Sun; farther north it does not @acceptance', async ({
  page,
}) => {
  await page.goto('./?mode=sky&t=2024-04-08T18:17&loc=25.29,-104.14');
  await skyRendered(page);
  const sky = page.getByTestId('sky');
  await expect(sky).toHaveAttribute('data-sun-visible', '0.0000');
  await expect(page.getByTestId('sky-eclipse')).toHaveText(
    'Totality: the Moon hides the whole Sun.',
  );
  // In the middle of the day, the brightest stars come out.
  expect(Number(await sky.getAttribute('data-stars-seen'))).toBeGreaterThan(0);

  await page.goto('./?mode=sky&t=2024-04-08T18:17&loc=32,-100');
  await skyRendered(page);
  await expect(page.getByTestId('sky-eclipse')).toHaveText(/The Moon covers \d\d% of the Sun\./);
  await expect(sky).toHaveAttribute('data-stars-seen', '0');
});

async function expectCentred(sky: Locator, body: 'sun' | 'moon'): Promise<void> {
  const altitude = Number(await sky.getAttribute(`data-${body}-altitude`));
  const look = (await sky.getAttribute('data-look'))?.split(',');
  // The camera reports tenths of a degree and the disc reports hundredths.
  expect(Math.abs(Number(look?.[1]) - altitude)).toBeLessThan(0.06);
}

test(
  'the Moon turns red in the umbra during a lunar eclipse @acceptance @gpu-core',
  GPU,
  async ({ page }) => {
    await page.goto('./?mode=sky&t=2022-11-08T10:59&loc=40.7,-74&sel=lunar:2022-11-08');
    await skyRendered(page);
    await expect(page.getByTestId('sky')).toHaveAttribute('data-moon-sunlight', '0.000');
    await expect(page.getByTestId('sky-eclipse')).toContainText('darkest shadow');
    await page.getByRole('button', { name: 'Moon', exact: true }).click();
    // Setting in the west at dawn, as New Yorkers saw it.
    await expect(page).toHaveURL(/look=2\d\d\.\d,[0-9]\.\d,/);
    await test.step('Follow the Moon back an hour from the same place (#1182)', async () => {
      await page.getByRole('button', { name: 'Follow the Moon' }).click();
      await page.getByRole('slider', { name: 'Time relative to greatest eclipse' }).fill('-60');
      await expectCentred(page.getByTestId('sky'), 'moon');
      await expect(page).toHaveURL(/loc=40\.7000,-74\.0000/);
    });
  },
);

test('tapping the globe picks where to stand, and the sky faces the eclipse from there', async ({
  page,
}) => {
  await page.goto('./?t=2024-04-08T18:17&cam=25.29,-104.14,4.5&sel=solar:2024-04-08');
  await globeRendered(page);
  // The globe sits in the middle of the space the panels leave (#946).
  const centre = await globeCentre(page);
  await page.mouse.click(centre.x, centre.y);
  // Close to where the camera looks, in the path of totality.
  await expect(page).toHaveURL(/loc=2[0-9]\.\d{4},-10[0-9]\.\d{4}/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-location', /\d/);

  await pickView(page, 'Sky');
  await skyRendered(page);
  const sky = page.getByTestId('sky');
  // Facing the Sun: the look's altitude matches the Sun's.
  const sunAltitude = Number(await sky.getAttribute('data-sun-altitude'));
  const [, altitude] = ((await sky.getAttribute('data-look')) ?? '').split(',').map(Number);
  expect(Math.abs((altitude ?? 0) - sunAltitude)).toBeLessThan(1);
  await expect(page.getByTestId('sky-eclipse')).toBeVisible();

  await test.step('Follow the Sun from that spot until a drag lets go (#1182)', async () => {
    const follow = page.getByRole('button', { name: 'Follow the Sun' });
    await follow.click();
    const slider = page.getByRole('slider', { name: 'Time relative to greatest eclipse' });
    await slider.fill('-60');
    await expectCentred(sky, 'sun');
    await expect(sky).toHaveAttribute('data-look', /,3\.0$/);
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    const { x, y } = await freeSpot(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 3 });
    await page.mouse.up();
    await expect(follow).toHaveAttribute('aria-pressed', 'false');
    const turned = await sky.getAttribute('data-look');
    await slider.fill('0');
    await expect(sky).toHaveAttribute('data-look', turned ?? '');
    await pickView(page, 'Orbit');
    await expect(page.getByRole('button', { name: 'Follow the shadow' })).toBeVisible();
  });
});

test('a tap on open sky clears the panels, as on the globe; another brings them back', async ({
  page,
}) => {
  const hud = page.locator('.hud');
  const bottom = page.locator('.bottom');
  let spot = { x: 0, y: 0 };
  await test.step('Given the night sky over Babylon', async () => {
    // After a drag a constellation name can move under the second tap.
    await page.goto(`${BABYLON_NIGHT_3000_BCE}&figures=none`);
    await skyRendered(page);
    spot = await freeSpot(page);
  });
  await test.step('When they tap open sky, the panels clear', async () => {
    await page.mouse.click(spot.x, spot.y);
    await expect(hud).toBeHidden();
    await expect(bottom).toBeHidden();
    await expect(page.locator('#app')).toHaveAttribute('data-panels', 'hidden');
  });
  await test.step('And dragging still turns the sky, leaving the panels as they are', async () => {
    await page.mouse.move(spot.x, spot.y);
    await page.mouse.down();
    await page.mouse.move(spot.x + 120, spot.y, { steps: 6 });
    await page.mouse.up();
    await expect(hud).toBeHidden();
  });
  await test.step('When they tap again, the panels come back', async () => {
    await page.mouse.click(spot.x, spot.y);
    await expect(hud).toBeVisible();
    await expect(bottom).toBeVisible();
  });
});

test('on a phone held upright the sky opens low, with the horizon in view @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'about an upright phone');
  await test.step('Given the globe, nothing chosen in the sky yet', async () => {
    await page.goto('./?t=2026-11-07T07:49Z&loc=-33.90,151.20&cam=-33.9,151.2,3');
    await globeRendered(page);
  });
  await test.step('When they open the sky', async () => {
    await pickView(page, 'Sky');
    await skyRendered(page);
  });
  await test.step('Then it looks low over the horizon, and shows less than a fisheye would', async () => {
    await expect(page).toHaveURL(/look=180\.0,12\.0,/);
    // The field across the screen is narrowed: a tall phone spans no more than 110° top to bottom.
    await expect(page.getByTestId('sky')).toHaveAttribute(
      'data-look',
      /^180\.0,12\.0,(4|5)\d\.\d$/,
    );
  });
  await test.step('The sky keeps at least half the screen, with the viewpoint and stars in reach', async () => {
    const free = await page.evaluate(() => {
      const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? innerHeight;
      const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? 0;
      return (bottom - top) / innerHeight;
    });
    expect(free).toBeGreaterThanOrEqual(0.5);
    await expect(page.getByRole('button', { name: 'Stars', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View: Sky' })).toBeVisible();
  });
  await test.step('They can put the constellation settings away without moving the sky', async () => {
    const original = page.url();
    await openSkyOptions(page);
    await expect(page.getByLabel('Sky culture')).toBeVisible();
    await page.getByRole('button', { name: 'Fewer controls' }).tap();
    await expect(page.locator('.sky-options')).toBeHidden();
    await expect(page).toHaveURL(original);
  });
});

test('the sky can be drawn as other cultures saw it, credited, and the link keeps it', async ({
  page,
}) => {
  await page.goto('./?mode=sky&t=-586-01-15T20:00&loc=32.54,44.42&look=200,45,100');
  await skyRendered(page);
  await openSkyOptions(page);
  const culture = page.getByLabel('Sky culture');
  await expect(culture).toHaveValue('modern');
  await culture.selectOption('babylonian_mulapin');
  await expect(page).toHaveURL(/culture=babylonian_mulapin/);
  // Names in English and in cuneiform, from the unmodified Stellarium file.
  await expect(
    page.locator('.sky-label.is-constellation:visible', { hasText: ' · ' }).first(),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'All', exact: true })).toBeVisible();
  await page.getByText('About these figures').click();
  await expect(page.getByTestId('culture-caption')).toContainText('CC BY-ND 4.0');
  await expect(page.getByRole('link', { name: 'authors and sources' })).toHaveAttribute(
    'href',
    /skycultures\/babylonian_mulapin\/description\.md$/,
  );

  await culture.selectOption('modern');
  await expect(page).not.toHaveURL(/culture=/);
  await expect(page.getByRole('button', { name: 'All 88' })).toBeVisible();
});

/** The planets as the sky view reports them: altitude, azimuth, magnitude and visibility. */
async function planetsIn(
  page: Page,
): Promise<Map<string, { alt: number; az: number; seen: boolean }>> {
  const report = (await page.getByTestId('sky').getAttribute('data-planets')) ?? '';
  return new Map(
    report
      .split(' ')
      .filter((entry) => entry !== '')
      .map((entry) => {
        const [name = '', alt = '0', az = '0', , seen = ''] = entry.split(':');
        return [name, { alt: Number(alt), az: Number(az), seen: seen === 'seen' }] as const;
      }),
  );
}

test('Jupiter and Saturn meet low in the south-west in the great conjunction of December 2020', async ({
  page,
}) => {
  await page.goto('./?mode=sky&t=2020-12-21T17:00&loc=51.5,-0.12&look=208,14,24');
  await skyRendered(page);
  await expect(page.getByTestId('sky')).toHaveAttribute('data-planets', /Saturn/);
  const planets = await planetsIn(page);
  const jupiter = planets.get('Jupiter');
  const saturn = planets.get('Saturn');
  if (jupiter === undefined || saturn === undefined) throw new Error('planets missing');
  expect(jupiter.seen && saturn.seen).toBe(true);
  // Seen from London after sunset: about 9° up in the south-west, a tenth of a degree apart.
  expect(jupiter.alt).toBeGreaterThan(5);
  expect(jupiter.alt).toBeLessThan(13);
  expect(jupiter.az).toBeGreaterThan(210);
  expect(jupiter.az).toBeLessThan(230);
  const apart = Math.hypot(
    (jupiter.az - saturn.az) * Math.cos((jupiter.alt * Math.PI) / 180),
    jupiter.alt - saturn.alt,
  );
  expect(apart).toBeLessThan(0.15);
  await expect(page.locator('.sky-label.is-planet:visible')).toHaveText(['Jupiter & Saturn']);
});

test('far back in time, the sky says how far the planets can be trusted', async ({ page }) => {
  await page.goto('./?mode=sky&t=-2499-03-20T19:00&loc=32.5422,44.4209');
  await skyRendered(page);
  await expect(page.locator('.sky-caption')).toContainText('Jupiter ±3′, Saturn ±6′');
  await page.goto('./?mode=sky&t=-586-03-20T19:00&loc=32.5422,44.4209');
  await skyRendered(page);
  await expect(page.locator('.sky-caption')).not.toContainText('planet positions');
});

test('the Moon hides Mars from Berlin in the occultation of 8 December 2022', async ({ page }) => {
  // Mars disappeared behind the full Moon at about 05:00 UT and came back at about 05:56.
  await page.goto('./?mode=sky&t=2022-12-08T05:28&loc=52.52,13.4&look=290,20,30');
  await skyRendered(page);
  await expect(page.getByTestId('sky')).toHaveAttribute(
    'data-planets',
    /Mars:[\d.-]+:[\d.-]+:[\d.-]+:covered/,
  );
  await expect(page.locator('.sky-label.is-planet', { hasText: 'Mars' })).toBeHidden();

  await page.goto('./?mode=sky&t=2022-12-08T04:30&loc=52.52,13.4&look=290,20,30');
  await skyRendered(page);
  await expect(page.getByTestId('sky')).toHaveAttribute(
    'data-planets',
    /Mars:[\d.-]+:[\d.-]+:[\d.-]+:seen/,
  );
});

test('picking a culture puts you where its sky-watchers stood', async ({ page }) => {
  await page.goto('./?mode=sky&t=-586-01-15T20:00&loc=51.5,-0.12&look=180,40,90');
  await skyRendered(page);
  await openSkyOptions(page);
  await page.getByLabel('Sky culture').selectOption('chinese');
  await expect(page).toHaveURL(/loc=34\.6197,112\.4540/);
  await expect(page.locator('.sky-caption')).toContainText(
    'Standing in Luoyang (34.62° N, 112.45° E)',
  );
  // The date stays where it was.
  await expect(page).toHaveURL(/t=-0586-01-15T20:00Z/);
  await page.getByLabel('Sky culture').selectOption('babylonian_mulapin');
  await expect(page.locator('.sky-caption')).toContainText('Standing in Babylon');
});

test('a constellation’s name in the sky goes out to its stars in 3D, and back', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given Orion clear of the sky controls on a January night', async () => {
    await page.goto('./?mode=sky&t=2026-01-15T21:00Z&loc=40,-3&look=142,55,90');
    await skyRendered(page);
  });
  await test.step('When they pick its name', async () => {
    const orion = page.locator('.sky-label.is-pickable', { hasText: /^Orion$/ });
    await orion.focus();
    await page.keyboard.press('Enter');
  });
  const viewer = page.getByRole('dialog', { name: 'Orion in 3D' });
  const angle = viewer.getByRole('slider', { name: 'Viewing scale' });
  await test.step('Then Orion starts as seen from Earth and turns to a side view', async () => {
    await expect(page).toHaveURL(/constellation=Ori/);
    await expect(angle).toHaveValue('0');
    await expect(viewer.locator('.is-belt')).toHaveCount(3);
    await viewer.getByRole('button', { name: '3D stars' }).click();
    await expect(angle).toHaveValue('90');
  });
  await test.step('A visit to Rigel returns to the same view', async () => {
    const rigel = viewer.getByRole('button', { name: /^Rigel,/ });
    await rigel.click();
    const start = await rigel.boundingBox();
    await unavailableSurveys(page);
    await angle.press('End');
    await expect(angle).toHaveValue('540');
    await expect(viewer.locator('h2 span')).toHaveText('Observable universe');
    await expect(viewer.locator('h2 small')).toHaveText('From Orion');
    await viewer.getByRole('button', { name: 'My stars' }).click();
    await expect(angle).toHaveValue('90');
    expect(await rigel.boundingBox()).toEqual(start);
    await expect(rigel).toHaveAttribute('aria-pressed', 'true');
    await viewer.getByRole('button', { name: 'Milky Way', exact: true }).click();
    await expect(angle).toHaveValue('180');
    await expect(viewer.locator('.figure-sun')).toBeVisible();
    await expect(viewer.locator('.figure-core')).toBeVisible();
    await viewer.getByRole('button', { name: 'Rigel', exact: true }).click();
    await expect(angle).toHaveValue('90');
    await viewer.getByRole('button', { name: 'Visit star' }).click();
    await page.getByRole('button', { name: 'Skip flight' }).click();
    await expect(page.locator('.exo-info h2')).toHaveText('Rigel');
    await expect(page.locator('.exo-stellar canvas')).toBeVisible();
    await page.getByRole('button', { name: '← Constellation' }).click();
    await expect(angle).toHaveValue('90');
    await expect(viewer.locator('.figure-info')).toContainText('Rigel');
  });
  await test.step('And the sky is one tap away, even after a second visit', async () => {
    await viewer.getByRole('button', { name: /Back to the sky/ }).click();
    await expect(page).toHaveURL(/mode=sky/);
    await expect(page).not.toHaveURL(/constellation=/);
    await page.locator('.sky-label.is-pickable', { hasText: /^Orion$/ }).click();
    await expect(angle).toHaveValue('0');
    await expect(viewer).not.toHaveAttribute('style', /opacity/);
    // Escape flies back as the button does: the figure has faded into the sky when it goes.
    const left = await watchFading(page, viewer);
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(page).toHaveURL(/mode=sky/);
    expect(await left()).toBeLessThan(0.5);
  });
  await test.step('And so does the browser’s Back', async () => {
    await page.locator('.sky-label.is-pickable', { hasText: /^Orion$/ }).click();
    await expect(angle).toHaveValue('0');
    await expect(viewer).not.toHaveAttribute('style', /opacity/);
    const left = await watchFading(page, viewer);
    await page.goBack();
    await expect(viewer).toHaveCount(0);
    await expect(page).toHaveURL(/mode=sky/);
    await expect(page).not.toHaveURL(/constellation=/);
    expect(await left()).toBeLessThan(0.5);
  });
  expect(problems).toEqual([]);
});

/** Watch how solid the constellation's figure is, for how solid it was when it went. */
async function watchFading(page: Page, viewer: Locator) {
  await viewer.evaluate((dialog: HTMLDialogElement) => {
    function look() {
      if (!dialog.open) return;
      const { opacity } = dialog.style;
      document.body.dataset['figure'] = opacity === '' ? '1' : opacity;
      requestAnimationFrame(look);
    }
    look();
  });
  return async () => Number(await page.locator('body').getAttribute('data-figure'));
}

async function unavailableSurveys(page: Page) {
  await page.route(
    providers.universe.root + 'releases/' + providers.universe.release + '/**',
    async (route) => {
      await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    },
  );
}
async function skyRoundTrip(page: Page, viewer: Locator, isMobile: boolean) {
  await unavailableSurveys(page);
  const angle = viewer.getByRole('slider');
  const field = viewer.locator('.figure-field');
  await zoomStars(page, isMobile, field);
  await expect.poll(async () => Number(await angle.inputValue())).toBeGreaterThan(180);
  await zoomStars(page, isMobile, field);
  await zoomStars(page, isMobile, field);
  await expect(angle).toHaveValue('540');
  await expect(angle).toHaveAttribute('aria-valuetext', /Observable universe/);
  await expect(viewer.locator('.figure-coverage')).toContainText('unavailable');
  await viewer.getByRole('button', { name: 'Return to the Milky Way' }).click();
  await expect(angle).toHaveValue('180');
  await expect(viewer.locator('.figure-locator')).toHaveText('Orion');
}

test('a shared Sydney constellation opens above its controls and restores the original sky', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(
    './?v=1&mode=globe&t=2026-01-15T13:00Z&cal=gregorian&loc=-33.8700,151.2100&cam=71.3297,-90.8922,4763487438260.60&layers=&look=342.4,40.9,40.0&constellation=Ori',
  );
  const viewer = page.getByRole('dialog', { name: 'Orion in 3D' });
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText('33.9°S 151.2°E');
  await expect(viewer).toContainText('13:00 UT');
  await viewer.getByRole('button', { name: '3D stars' }).click();
  await expect(viewer.getByRole('slider')).toHaveValue('90');
  const bottom = await viewer.locator('footer').evaluate((el) => el.getBoundingClientRect().top);
  const lowest = await viewer
    .locator('.figure-dot')
    .evaluateAll((dots) => Math.max(...dots.map((el) => el.getBoundingClientRect().bottom)));
  expect(lowest).toBeLessThan(bottom);
  await viewer.getByRole('button', { name: 'Milky Way', exact: true }).click();
  await expect(viewer.getByRole('slider')).toHaveValue('180');
  await expect(viewer.locator('.figure-locator')).toHaveText('Orion');
  await expect(viewer.locator('.figure-field canvas:visible')).toBeVisible();
  if (!ON_A_SITE) {
    // Local browser checks block the provider. An unavailable sample must
    // keep the model identified and the selected frame unchanged.
    const marker = viewer.locator('.figure-locator');
    const place = await marker.boundingBox();
    await viewer.getByRole('button', { name: 'Both', exact: true }).click();
    await expect(viewer.getByRole('status')).toContainText('Gaia unavailable');
    await expect(viewer.getByRole('button', { name: 'Model', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await marker.boundingBox()).toEqual(place);
    await viewer.locator('summary').click();
    await expect(viewer.locator('details')).toContainText('10,000 light-years');
    await viewer.locator('summary').click();
  }
  await skyRoundTrip(page, viewer, isMobile);
  await viewer.locator('.figure-locator').click();
  await expect(viewer.getByRole('slider')).toHaveValue('90');
  await viewer.getByRole('button', { name: 'From Earth' }).click();
  await expect(viewer.getByRole('slider')).toHaveValue('0');
  await viewer.getByRole('button', { name: /Back to the sky/ }).click();
  await expect(page).toHaveURL(
    /mode=sky.*t=2026-01-15T13:00Z.*loc=-33.8700,151.2100.*look=342.4,40.9,40.0/,
  );
});

test('a link goes in to Sagittarius A*, its story told in the view all the way out @acceptance', async ({
  page,
}) => {
  // The black hole's bent light is drawn by the GPU, in software on CI: slow.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given a link gone in to the black hole at the Galaxy’s centre', async () => {
    await page.goto('./?centre=sgra');
    await globeRendered(page);
  });
  await test.step('Then the camera is on the black hole, named, its quickest star too', async () => {
    await expect(globe).toHaveAttribute('data-focus', 'centre');
    await expect(globe).toHaveAttribute('data-framed', 'centre');
    await expect(page.getByTestId('centre-labels').getByText('Sagittarius A*')).toBeAttached();
    await expect(page.getByTestId('centre-labels').getByText('S2', { exact: true })).toBeAttached();
  });
  const story = page.getByRole('region', { name: 'The way in to Sagittarius A*' });
  await test.step('And its shadow is told of beside it, with nothing over the view', async () => {
    await expect(story.getByRole('heading')).toHaveText('The black hole’s shadow');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  await test.step('And it lays the telescope’s picture over the black hole, and takes it away', async () => {
    await story.getByRole('button', { name: 'Lay the telescope’s picture over it' }).click();
    await expect(page).toHaveURL(/centre=eht/);
    await expect(story).toContainText('51.8 ± 2.3 microarcseconds');
    await story.getByRole('button', { name: 'Take the picture away' }).click();
    await expect(page).toHaveURL(/centre=sgra/);
  });
  await test.step('When they glide out to its stars, then in to S2, each is told of in its turn', async () => {
    await story.getByRole('button', { name: '← Its stars' }).click();
    await expect(story.getByRole('heading')).toHaveText('Stars round something unseen');
    await expect(page).toHaveURL(/cam=[\d.-]+,[\d.-]+,1\d{8}/);
    await story.getByRole('button', { name: 'Hold the stars still' }).click();
    await expect(story.getByRole('button', { name: 'Let the stars go on' })).toBeVisible();
    await story.getByRole('button', { name: 'S2’s close pass →' }).click();
    await expect(story.getByRole('heading')).toHaveText('A star at 7,700 km a second');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  await test.step('And the zoom goes back to Earth', async () => {
    await page.getByRole('button', { name: 'Back to Earth' }).click();
    await expect(page).not.toHaveURL(/centre=/);
    await expect(globe).toHaveAttribute('data-focus', 'earth');
    await expect(story).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

test('tapping the Sun in the sky closes in on it, then goes to it up close', async ({ page }) => {
  const problems = collectProblems(page);
  const sky = page.getByTestId('sky');
  await test.step('Given the sky over Babylon at noon, the Sun high', async () => {
    await page.goto('./?mode=sky&t=2025-03-20T09:00&loc=32.5422,44.4209&look=180,45,90');
    await skyRendered(page);
    await expect(sky).toHaveAttribute('data-sun-at', /^\d+,\d+$/);
  });
  await test.step('When they tap the Sun', async () => {
    const at = (await sky.getAttribute('data-sun-at'))?.split(',').map(Number) ?? [];
    const box = await sky.boundingBox();
    if (box === null) throw new Error('sky has no size');
    await page.mouse.click(box.x + (at[0] ?? 0), box.y + (at[1] ?? 0));
  });
  await test.step('Then the view closes in on it, its disc half the view, and goes to it up close', async () => {
    await expect(page).toHaveURL(/look=\d+\.\d,\d+\.\d,1\.\d/);
    await expect(page).toHaveURL(/mode=globe/);
    await expect(page).toHaveURL(/focus=sun/);
  });
  expect(problems).toEqual([]);
});

test('tapping a planet in the sky goes to it up close, and the way back faces it', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const sky = page.getByTestId('sky');
  const mars = sky.locator('.sky-label.is-planet', { hasText: /^Mars$/ });
  await test.step('Given the sky over Kansas before dawn, Mars up in the south-east', async () => {
    const link = './?mode=sky&t=2026-11-04T10:59&loc=38.62,-100.35';
    await page.goto(`${link}&look=135,25,90`);
    await skyRendered(page);
    // Facing it, whatever the screen's width: the sky reports where each planet stands.
    const report = (await sky.getAttribute('data-planets')) ?? '';
    const [, altitude, azimuth] = /Mars:([-\d.]+):([-\d.]+)/.exec(report) ?? [];
    expect(Number(altitude)).toBeGreaterThan(10);
    await page.goto(`${link}&look=${azimuth ?? ''},${altitude ?? ''},60`);
    await skyRendered(page);
    await expect(mars).toBeVisible();
  });
  await test.step('When they tap Mars', async () => {
    // A label stands at its planet's point on screen.
    const at = await mars.evaluate((label) => {
      const match = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(label.style.transform);
      return [Number(match?.[1]), Number(match?.[2])];
    });
    const box = await sky.boundingBox();
    if (box === null) throw new Error('sky has no size');
    await page.mouse.click(box.x + (at[0] ?? 0), box.y + (at[1] ?? 0));
  });
  await test.step('Then the space view shows Mars up close, wearing its map', async () => {
    await expect(page).toHaveURL(/focus=mars/);
    await expect(page.getByTestId('body-bar')).toContainText('Mars');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-planet-map', 'mars', {
      timeout: 30_000,
    });
  });
  await test.step('When they go back to the sky', async () => {
    await pickView(page, 'Sky');
    await skyRendered(page);
  });
  await test.step('Then the sky faces Mars, closed in on it', async () => {
    await expect(page).toHaveURL(/look=1\d\d\.\d,\d+\.\d,4\.0/);
    await expect(mars).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('in the sky, the date panel stops short of the eclipse card (#943) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?mode=sky&t=-0584-05-28T16:01Z&cal=julian&loc=39,35&layers=eclipses&sel=solar:-0584-05-28',
  );
  await skyRendered(page);
  const card = page.locator('.eclipse-card');
  await expect(card).toBeVisible();
  await openSkyOptions(page);
  await expect
    .poll(async () => {
      const hud = await page.locator('.hud').boundingBox();
      const below = await card.boundingBox();
      if (hud === null || below === null) return 'unmeasured';
      const sharesColumns = hud.x < below.x + below.width && below.x < hud.x + hud.width;
      return sharesColumns && hud.y + hud.height > below.y ? 'overlapping' : 'clear';
    })
    .toBe('clear');
  expect(problems).toEqual([]);
});

test('into the sky for a solar eclipse, the Sun close up, what is left of it in view (#951)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?t=-0584-05-28T16:01Z&cal=julian&loc=39,35&layers=eclipses&sel=solar:-0584-05-28',
  );
  await globeRendered(page);
  await pickView(page, 'Sky');
  await skyRendered(page);
  await expect(page).toHaveURL(/look=[\d.]+,[\d.]+,3\.0(&|$)/);
  await expect(page.getByTestId('sky-eclipse')).toContainText('97%');
  expect(problems).toEqual([]);
});

test('visit Pollux and its planet and return to the same sky over Sydney @mobile', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?t=2026-01-15T13:00Z&cam=-33.87,151.21,4.5&loc=-33.87,151.21&look=15.3,26.5,40',
  );
  await globeRendered(page);
  await pickView(page, 'Sky');
  await skyRendered(page);
  const sky = page.getByTestId('sky');
  const toggle = page.getByRole('button', { name: 'Stars', exact: true });
  const pollux = sky.getByRole('button', { name: /^Pollux · 1 planet/ });
  await expect(pollux).toBeHidden();
  await toggle.click();
  await expect(pollux).toBeVisible();
  const original = page.url();
  if (isMobile) await pollux.tap();
  else await pollux.press('Enter');
  const card = sky.getByRole('region', { name: 'Pollux' });
  await expect(card).toContainText('33.7 ly');
  await card.getByRole('button', { name: 'Visit star' }).click();
  const stage = page.getByRole('dialog', { name: 'Exoplanets' });
  const flight = stage.getByRole('region', { name: 'Stellar neighbourhood of Pollux' });
  await flight.getByRole('button', { name: 'Pause' }).click();
  const position = flight.getByRole('slider', { name: 'Distance from the Sun' });
  await position.fill('500');
  await expect(position).toHaveAttribute('aria-valuetext', '16.9 ly of 33.7 ly');
  await flight.getByRole('button', { name: 'Resume' }).click();
  await expect(flight).toBeHidden();
  await expect(stage.locator('h2')).toHaveText('Pollux');
  await expect(stage.getByRole('button', { name: '★ Pollux' })).toBeVisible();
  await expect(page).toHaveURL(/exo=37826(?:&|$)/);
  await expect(stage.getByRole('button', { name: 'System', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(stage.locator('.exo-marker')).toBeVisible();
  await expect(stage).not.toHaveClass(/approaching|arriving/);
  const scale = stage.locator('.zoom-slider');
  await scale.fill('1000');
  await expect(stage.locator('.space-sun')).toContainText('33.7 ly');
  await expect(stage.locator('.outlook')).toHaveCount(0);
  await stage.getByRole('button', { name: 'Zoom back in on Pollux' }).click();
  await expect(stage.locator('.exo-marker')).toBeVisible();
  await stage.getByRole('button', { name: 'Visit star Pollux' }).click();
  await expect(stage.locator('.exo-stellar canvas')).toBeVisible();
  await stage.getByRole('button', { name: 'System', exact: true }).click();
  await expect(stage.locator('.exo-marker')).toBeVisible();
  await stage.getByRole('button', { name: 'Look around' }).click();
  await stage.getByRole('button', { name: 'Find the Sun' }).click();
  await expect(stage.locator('.outlook-status')).toContainText('33.7 ly away · magnitude 4.9');
  await stage.getByRole('button', { name: 'System', exact: true }).click();
  await stage.getByRole('button', { name: 'HD 62509 b', exact: true }).click();
  await expect(stage.locator('h2')).toHaveText('HD 62509 b');
  await stage.getByRole('button', { name: 'Back to the sky' }).click();
  await expect(stage).toBeHidden();
  await expect(page).toHaveURL(original);
  await expect(sky).toHaveAttribute('data-look', '15.3,26.5,40.0');
  await expect(pollux).toBeVisible();
  if (isMobile) {
    // On a short phone the card can appear under the finger. One tap must only select.
    await page.setViewportSize({ width: 320, height: 568 });
    await showLayerRail(page);
    await pollux.tap();
    await expect(card).toContainText('33.7 ly');
    await card.getByRole('button', { name: 'Close star details' }).tap();
    await expect(card).toBeHidden();
    await expect(stage).toBeHidden();
  }
  await toggle.click();
  await expect(pollux).toBeHidden();
  expect(problems).toEqual([]);
});

test('visit a named star without a system, skip motion and return by browser Back @mobile', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?mode=sky&t=2026-01-15T13:00Z&loc=-33.87,151.21&look=15.3,26.5,40');
  await skyRendered(page);
  if (isMobile) await showLayerRail(page);
  await page.getByRole('button', { name: 'Stars', exact: true }).click();
  const star = page.getByRole('button', { name: 'Piautos', exact: true });
  await star.click();
  const original = page.url();
  await page.getByRole('button', { name: 'Visit star' }).click();
  const stage = page.getByRole('dialog', { name: 'Exoplanets' });
  await expect(stage.locator('h2')).toHaveText('Piautos');
  await expect(stage.locator('.exo-stellar canvas')).toBeVisible();
  await expect(stage).toContainText('No planetary system listed here');
  await expect(stage.getByRole('navigation')).toBeHidden();
  await expect(stage.locator('.star-flight')).toHaveCount(0);
  await expect(stage.locator('.outlook')).toHaveCount(0);
  await page.goBack();
  await expect(stage).toBeHidden();
  await expect(page).toHaveURL(original);
  await expect(star).toBeVisible();
  expect(problems).toEqual([]);
});

async function zoomStars(
  page: Page,
  mobile: boolean,
  canvas = page.locator('.exo-stellar canvas'),
  inward = false,
) {
  if (!mobile) {
    await canvas.hover();
    await page.mouse.wheel(0, inward ? -3400 : 3400);
    return;
  }
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Missing star');
  const cdp = await page.context().newCDPSession(page);
  const fingers = (gap: number) =>
    [-1, 1].map((side, id) => ({
      x: box.x + box.width / 2 + side * gap,
      y: box.y + box.height / 2,
      id: id + 1,
    }));
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: fingers(inward ? 18 : 116),
  });
  for (const gap of inward ? [55, 94, 116] : [94, 55, 18])
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(gap) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

test('zoom through the selected star and out to the same 3D constellation', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?mode=globe&t=2026-01-15T13:00Z&loc=-33.87,151.21&look=342.4,40.9,40&constellation=Ori',
  );
  const figure = page.getByRole('dialog', { name: 'Orion in 3D' });
  await figure.getByRole('slider').fill('90');
  const star = figure.getByRole('button', { name: /^Betelgeuse,/ });
  await star.click();
  const field = figure.locator('.figure-field');
  const initial = await star.evaluate((node) => node.style.transform);
  const scale = figure.getByRole('slider');
  await scale.fill('180');
  await zoomStars(page, isMobile, field, true);
  await expect(scale).toHaveValue('90');
  expect(await star.evaluate((node) => node.style.transform)).toBe(initial);
  await star.click();
  await zoomStars(page, isMobile, field, true);
  const flight = page.locator('.star-flight');
  await flight.getByText('Pause').click();
  await expect(flight.locator('canvas')).toHaveCount(0);
  await flight.getByRole('slider').fill('500');
  const dot = page.locator('.figure-dot[aria-pressed="true"]');
  await expect
    .poll(async () =>
      dot.evaluate((node) => {
        const box = node.getBoundingClientRect();
        return Math.hypot(
          box.x + box.width / 2 - innerWidth / 2,
          box.y + box.height / 2 - innerHeight / 2,
        );
      }),
    )
    .toBeLessThan(1);
  await flight.getByText('Skip flight').click();
  await expect(page.locator('.exo-stage')).not.toHaveClass(/approaching|arriving/);
  await zoomStars(page, isMobile);
  await expect(page.locator('.space-sun')).toBeVisible();
  await zoomStars(page, isMobile);
  await expect(page.locator('.exo-stage')).not.toBeVisible();
  await expect(figure).not.toHaveClass(/in-flight/);
  await expect(figure.getByRole('slider')).toHaveValue('90');
  await expect(dot).toHaveAttribute('aria-label', /^Betelgeuse,/);
  expect(await dot.evaluate((node) => node.style.transform)).toBe(initial);
  expect(problems).toEqual([]);
});

test('Betelgeuse fills the view before looking around and returning to Orion', async ({
  page,
  isMobile,
}) => {
  const problems = collectProblems(page);
  await page.goto(
    './?mode=globe&t=2026-01-15T13:00Z&loc=-33.87,151.21&look=342.4,40.9,40&constellation=Ori',
  );
  const orion = page.getByRole('dialog', { name: 'Orion in 3D' });
  await orion.getByRole('button', { name: /^Betelgeuse,/ }).click();
  await orion.getByText('Visit star').click();
  await page.getByRole('button', { name: 'Skip flight' }).click();
  const star = page.locator('.exo-stellar canvas');
  await expect(star).toBeVisible();
  await expect(page.locator('.exo-info h2')).toHaveText('Betelgeuse');
  await expect(page).toHaveURL(/exo=27989(%7E|~)star/);
  await expect(page.locator('.exo-stage')).not.toHaveClass(/approaching|arriving/);
  const arrival = page.url();
  await zoomStars(page, isMobile);
  const target = page.getByRole('button', { name: 'Zoom back in on Betelgeuse' });
  await expect(target).toBeVisible();
  await expect(page.locator('.space-sun')).toContainText('427 ly');
  await expect(page.locator('.exo-content .zoom-slider')).toHaveAttribute(
    'aria-valuetext',
    /light-years from Betelgeuse/,
  );
  await page.locator('.exo-content').getByRole('button', { name: 'Zoom out' }).click();
  await expect(page).toHaveURL(arrival);
  await expect(star).toBeVisible();
  const sky = page.getByRole('region', { name: 'Sky from Betelgeuse' });
  await expect(sky).toHaveCount(0);
  await page.getByRole('button', { name: 'Look around' }).click();
  await expect(sky).toContainText('Roughly 427 ly');
  await expect(sky).toContainText('No planetary system listed here');
  await sky.getByText('Find the Sun').click();
  const sun = sky.getByRole('button', { name: /Our Sun/ });
  await expect(sun).toBeVisible();
  const area = sky.locator('.outlook-window');
  await area.press('ArrowRight');
  await expect(sky.locator('.outlook-status')).toContainText('Drag');
  await area.press('+');
  await sky.getByRole('button', { name: 'Galactic centre', exact: true }).click();
  await expect(sky.locator('.is-target')).toContainText('Galactic centre');
  await sky.getByText('★ Betelgeuse').click();
  await expect(target).toBeVisible();
  await target.click();
  await expect(target).toBeHidden();
  await expect(star).toBeVisible();
  await expect(page.locator('.exo-info')).toContainText('Rough Hipparcos estimate');
  await page.getByRole('button', { name: 'Look around' }).click();
  await expect(sky).toBeVisible();
  await page.locator('.exo-exit').click();
  await expect(orion.locator('.figure-info')).toContainText('Betelgeuse');
  expect(problems).toEqual([]);
});
