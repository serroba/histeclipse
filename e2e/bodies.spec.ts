// The Sun, the Moon and the planets: far out, up close, and the Sun's kinds of light.

import { serveGround } from './groundRelease';
import {
  collectProblems,
  expect,
  globeRendered,
  GPU,
  openSources,
  test,
  pickView,
  viewpoints,
} from './support';

test('zooming out shows the Moon and Sun at their true places, labelled', async ({ page }) => {
  // 8 April 2024, mid-eclipse, seen from 150 Earth radii off to the side: the Moon is a dot
  // 60 radii towards the Sun, too small to see without its marker.
  await page.goto('./?t=2024-04-08T18:17&cam=0,-5,150');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-space', 'moon');
  const earth = page.locator('.space-marker[data-body="earth"]');
  const moon = page.locator('.space-marker[data-body="moon"]');
  await expect(earth).toHaveText('Earth');
  await expect(moon).toHaveText('Moon');
  await expect(moon).toHaveClass(/is-tiny/);
  // From beyond the Sun, all three line up behind one marker (with Mercury, that day, close
  // to the Sun in the sky).
  await page.goto('./?t=2024-04-08T18:17&cam=-7.6,85,60000');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-space', 'moon');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-planets', 'on');
  await expect(earth).toHaveText('Earth, Moon, Sun and Mercury');
  await expect(moon).toBeHidden();
});

test('far out, the view stays put among the stars while Earth turns', async ({ page }) => {
  await page.goto('./?t=2024-04-08T18:17&sel=solar:2024-04-08&cam=0,0,60000');
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-space', 'moon');
  await page.getByRole('slider', { name: 'Time relative to greatest eclipse' }).fill('60');
  await expect(page).toHaveURL(/t=2024-04-08T19:17Z/);
  // An hour later Earth has turned 15.04° east, so the camera sits 15.04° further west.
  await expect(page).toHaveURL(/cam=-?0\.00\d\d,-15\.0[3-5]\d\d,60000\.00/);
});

test('one click stands on Earth facing the Moon, and one click returns', async ({ page }) => {
  await page.goto('./?t=2025-11-05T12:00&cam=20,0,4.5');
  await globeRendered(page);
  const views = await viewpoints(page);
  const moonFromEarth = views.getByRole('button', { name: 'Moon from Earth' });
  // Enabled once the Moon's orbit has loaded.
  await expect(moonFromEarth).toBeEnabled();
  await moonFromEarth.click();
  // Pressed, even once a phone's picker has folded it away (#1619).
  await expect(page.locator('.view-options [aria-pressed="true"]')).toHaveAttribute(
    'title',
    'Moon from Earth',
  );
  await expect(page.getByTestId('globe')).toHaveAttribute('data-view', 'moon-from-earth');
  await expect(page).toHaveURL(/&view=moon-from-earth&/);
  // The orbiting camera is kept, so going back lands where it was.
  await expect(page).toHaveURL(/cam=20\.0000,0\.0000,4\.50/);
  await pickView(page, 'Orbit');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-view', 'free');
  await expect(page).not.toHaveURL(/view=/);
});

test('a link can stand on the Moon looking at Earth', async ({ page }) => {
  await page.goto('./?t=2024-04-08T18:17&sel=solar:2024-04-08&view=earth-from-moon');
  await globeRendered(page);
  await expect(
    (await viewpoints(page)).getByRole('button', { name: 'Earth from Moon' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-view', 'earth-from-moon');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-solar-shadow', 'on');
});

test('Earthrise: Earth over the Moon’s horizon from lunar orbit, the ground in LOLA’s relief (#1464) @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow(
    isMobile,
    'Loading lunar relief in orbit and on the ground takes over 30 s on CI phones.',
  );
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given today on the globe', async () => {
    await page.goto('./');
    await globeRendered(page);
    // The viewpoints wait behind a first visit's welcome (#1917).
    await page.getByRole('button', { name: 'Close the welcome' }).click();
  });
  await test.step('When they pick Earthrise and then Apollo 8’s, Then it is Christmas Eve 1968 with the photograph beside the view', async () => {
    const earthrise = (await viewpoints(page)).getByRole('button', {
      name: 'Earthrise',
      exact: true,
    });
    await earthrise.click();
    await expect(page.locator('.view-options [aria-pressed="true"]')).toHaveAttribute(
      'title',
      'Earthrise',
    );
    await expect(globe).toHaveAttribute('data-view', 'earthrise');
    await expect(page).toHaveURL(/view=earthrise/);
    await page.getByTestId('earthrise-go').click();
    await expect(page).toHaveURL(/t=1968-12-24T16:40Z/);
    const photo = page.getByTestId('earthrise-photo');
    await expect(photo).toContainText('Bill Anders');
    await photo.getByRole('button', { name: /see it larger/ }).click();
    const larger = page.getByTestId('earthrise-photo-view');
    await expect(larger).toBeVisible();
    await expect(larger).toContainText('AS08-14-2383');
    await larger.getByRole('button', { name: 'Close the picture' }).click();
    await expect(larger).toBeHidden();
  });
  await test.step('Then the Moon’s ground is drawn in relief', async () => {
    // Some tiles of the Moon's heights drawn: `shown/fetched/kept`.
    await expect
      .poll(async () => Number((await globe.getAttribute('data-moon-relief'))?.split('/')[0]), {
        timeout: 30_000,
      })
      .toBeGreaterThan(0);
  });
  await test.step('When they stand in Mare Smythii, Then the view is on the ground there, in relief, and Apollo 8 is not offered (#1465)', async () => {
    const stands = page.getByRole('group', { name: 'Earthrise seen from' });
    const smythii = stands.getByRole('button', { name: 'Mare Smythii' });
    await smythii.click();
    await expect(smythii).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/stand=smythii/);
    await expect(page.getByTestId('earthrise-moment')).toContainText('1.5° S, 88° E');
    await expect(page.getByTestId('earthrise-photo')).toBeHidden();
    await expect(page.getByTestId('earthrise-go')).toBeHidden();
    // Its own tile, the ring round it, and further out ahead.
    await expect
      .poll(async () => Number((await globe.getAttribute('data-moon-relief'))?.split('/')[0]), {
        timeout: 30_000,
      })
      .toBeGreaterThan(9);
    // The bar plays the Moon's month, with when Earth rises and sets there.
    const month = page.locator('.cycle-track');
    await expect(month).toContainText('New Moon');
    await expect(month).toContainText('Earth rises');
    await expect(month).toContainText('Earth sets');
    await stands.getByRole('button', { name: 'Lunar orbit' }).click();
    await expect(month).not.toContainText('Earth rises');
    await expect(page).not.toHaveURL(/stand=/);
    await expect(page.getByTestId('earthrise-photo')).toBeVisible();
  });
  await test.step('Then Sources names the Moon close up beside Earth, with the photograph', async () => {
    await openSources(page);
    await expect(page.getByTestId('sources-list').locator('.why-row-title')).toContainText([
      'The Moon and planets close up',
    ]);
    await expect(page.getByTestId('sources-list')).toContainText('Apollo 8: Earthrise');
  });
  await test.step('When they go back to orbiting, Then the Moon’s relief is put away', async () => {
    await page.keyboard.press('Escape');
    await pickView(page, 'Orbit');
    await expect(globe).toHaveAttribute('data-view', 'free');
    await expect(globe).toHaveAttribute('data-moon-relief', /^0\//);
  });
  expect(problems).toEqual([]);
});

test('the Moon behind Earth gets no marker, so a swipe there turns the globe (#972)', async ({
  page,
}) => {
  // The Moon is behind Earth from this camera, over West Africa. Its marker must not show
  // over the globe, where it would take taps a swipe should have turned the globe with.
  await page.goto('./?t=2026-11-20T07:50&cam=0,0,3');
  await globeRendered(page);
  await expect(page.locator('.space-marker[data-body="moon"]')).toBeHidden();
  // And with the Moon in view beside the globe, its marker shows as ever.
  await page.goto('./?t=2024-04-08T18:17&cam=0,-5,150');
  await globeRendered(page);
  await expect(page.locator('.space-marker[data-body="moon"]')).toBeVisible();
});

test('clicking the Moon flies to it, and the camera then orbits and zooms around it @acceptance', async ({
  page,
}) => {
  await page.goto('./?t=2024-04-08T18:17&cam=0,-5,150');
  await globeRendered(page);
  await page.locator('.space-marker[data-body="moon"]').click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-focus', 'moon');
  // Lands four Moon radii out, and the link says so.
  await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},4\.00&focus=moon/);
  // Zooming now moves towards the Moon.
  const canvas = page.getByTestId('globe').locator(':scope > canvas');
  await canvas.hover();
  await page.mouse.wheel(0, -400);
  await expect(page).not.toHaveURL(/,4\.00&focus=moon/);
  await expect(page).toHaveURL(/,[123]\.\d\d&focus=moon/);
});

test('clicking the Sun flies to the side facing Earth, wherever the camera was', async ({
  page,
}) => {
  // Far out, some way round from the line between Earth and the Sun: on a phone the Sun's marker
  // lies in the middle of the view, clear of the zoom rail's finger-wide buttons (#979).
  await page.goto('./?t=2024-05-08T12:00&cam=0,-115,80000');
  await globeRendered(page);
  await page.locator('.space-marker[data-body="sun"]').click();
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-focus', 'sun');
  // Lands where the link for Earth's side of the Sun that day points.
  await expect(page).toHaveURL(/cam=-17\.\d+,-134\.\d+,4\.00&focus=sun/);
  await expect(globe).toHaveAttribute('data-sun-facing', '1.000');
});

test('a link centred on the Moon opens there, and Earth is one click back', async ({ page }) => {
  // Over the far side, so Earth lies ahead, beyond the Moon.
  await page.goto('./?t=2025-11-05T12:00&cam=0,180,3&focus=moon');
  await globeRendered(page);
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-focus', 'moon');
  await expect(globe).toHaveAttribute('data-space', 'moon');
  await expect(page).toHaveURL(/cam=-?0\.0000,180\.0000,3\.00&focus=moon/);
  await page.locator('.space-marker[data-body="earth"]').click();
  await expect(globe).toHaveAttribute('data-focus', 'earth');
  await expect(page).not.toHaveURL(/focus=/);
});

test(
  'close to the Sun, SDO’s images show it in six kinds of light @acceptance @gpu-core',
  GPU,
  async ({ page }) => {
    // Seen from Earth's side on 8 May 2024: the antisolar direction in the Sun's frame.
    await page.goto('./?t=2024-05-08T12:00&focus=sun&cam=-17.2,-134.2,4');
    await globeRendered(page);
    const globe = page.getByTestId('globe');
    // A small frame shows at once; the sharp one follows.
    await expect(globe).toHaveAttribute('data-sun-image', 'large', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-sun-layer', 'visible');
    await expect(globe).toHaveAttribute('data-sun-facing', '1.000');
    // The surface is stitched from frames of three weeks, ending that day.
    await expect(page.getByTestId('sun-caption')).toContainText('18 Apr 2024 – 08 May 2024');
    await expect(page.getByTestId('sun-caption')).toContainText('NASA/SDO');

    // From behind, the far side is SDO's too, from earlier frames, not a plain surface.
    await page.goto('./?t=2024-05-08T12:00&focus=sun&cam=17.2,45.8,4');
    await expect(globe).toHaveAttribute('data-sun-image', 'large', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-sun-facing', '-1.000');

    await page.getByRole('button', { name: '171 Å' }).click();
    await expect(page).toHaveURL(/sun=171/);
    await expect(globe).toHaveAttribute('data-sun-layer', '171', { timeout: 30_000 });
    await expect(page.getByTestId('sun-caption')).toContainText('600,000 °C');

    // Around Earth, the Sun is a plain disc again and the switch goes away.
    await page.goto('./?t=2024-05-08T12:00&sun=171');
    await globeRendered(page);
    await expect(page.getByRole('group', { name: 'Light' })).toBeHidden();
    await expect(globe).toHaveAttribute('data-sun-image', 'none');
  },
);

test('the Sun’s channels are named by what they show, the light beneath, and Å explained', async ({
  page,
}, info) => {
  const light = page.getByRole('group', { name: 'Light' });
  await test.step('Given the Sun close up, in the hottest flaring light', async () => {
    await page.goto('./?t=2024-05-08T12:00&focus=sun&cam=-17.2,-134.2,4&sun=131');
    await globeRendered(page);
  });
  await test.step('Then each channel says what it shows, and its wavelength and heat beneath', async () => {
    for (const [name, detail] of [
      ['Surface', 'visible light, 617 nm'],
      ['Magnetic field', 'at the surface'],
      ['Chromosphere', '304 Å · 50,000 °C'],
      ['Quiet corona', '171 Å · 600,000 °C'],
      ['Corona and holes', '193 Å · 1 million °C'],
      ['Flares', '131 Å · 10 million °C'],
    ] as const) {
      await expect(light.getByRole('button', { name: `${name} ${detail}` })).toHaveCount(1);
    }
    await expect(light.getByRole('button', { name: /^Flares/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  if (info.project.name === 'mobile') {
    await test.step('And on a phone they are one row, the one picked scrolled into it', async () => {
      const row = await light.boundingBox();
      const flares = await light.getByRole('button', { name: /^Flares/ }).boundingBox();
      if (row === null || flares === null) throw new Error('not laid out');
      expect(row.height).toBeLessThan(60);
      expect(flares.x + flares.width).toBeLessThanOrEqual(row.x + row.width + 1);
    });
  }
  await test.step('When they ask where the light comes from, Å is explained', async () => {
    await light.getByRole('button', { name: 'Why: The Sun close up' }).click();
    const sheet = page.getByRole('dialog', { name: 'The Sun close up' });
    await expect(sheet).toContainText('ångströms (Å), a tenth of a nanometre');
    await expect(sheet.getByRole('link', { name: 'Lemen et al. 2012', exact: true })).toBeVisible();
  });
});

test('close to the Sun, the caption says what the light shows; how it was made is a tap away', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'desktop-120hz', 'about layout, not frames');
  const phone = info.project.name === 'mobile';
  const caption = page.getByTestId('sun-caption');
  const more = caption.getByText('How it was made, and credit');
  const credit = caption.getByText(/Credit: NASA\/SDO/);
  await test.step('Given the Sun close up', async () => {
    await page.goto('./?t=2024-05-08T12:00&focus=sun&cam=-17.2,-134.2,4');
    await globeRendered(page);
  });
  await test.step('Then the first line says what the light shows', async () => {
    await expect(caption).toContainText('617 nm, close to what the eye sees');
  });
  await test.step(
    phone
      ? 'And on a phone the rest is folded, so the panel leaves the Sun in view'
      : 'And on a wide screen the rest shows at once',
    async () => {
      if (phone) {
        await expect(credit).toBeHidden();
        const panel = await page.locator('.hud').boundingBox();
        const height = page.viewportSize()?.height ?? 0;
        expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeLessThan(height / 2);
      } else {
        await expect(credit).toBeVisible();
      }
    },
  );
  if (phone) {
    await test.step('When they open how it was made, the credit and the caveat show', async () => {
      await more.click();
      await expect(credit).toBeVisible();
      await expect(caption).toContainText('This is the Sun of 2024');
    });
  }
});

test(
  'far out, the planets appear, and clicking one flies to it @acceptance @gpu-core',
  GPU,
  async ({ page }) => {
    const problems = collectProblems(page);
    // Two and a half AU out, over the north side of the Solar System, Mars clear of the bar.
    await page.goto('./?t=2020-12-21T18:00&cam=45,0,60000');
    await globeRendered(page);
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-planets', 'on');
    const mars = page.locator('.space-marker[data-body="mars"]');
    await expect(mars).toBeVisible();
    await mars.click();
    await expect(globe).toHaveAttribute('data-focus', 'mars');
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},4\.00&focus=mars/);
    expect(problems).toEqual([]);
  },
);

test('a link can centre on Saturn, rings and all', async ({ page }) => {
  await page.goto('./?t=2020-12-21T18:00&focus=saturn&cam=25,120,4');
  await globeRendered(page);
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-planets', 'on');
  await expect(globe).toHaveAttribute('data-focus', 'saturn');
  await expect(page).toHaveURL(/focus=saturn/);
});

test('a link can centre on Uranus or Neptune, each a plain colour, its rings brightened (#1329)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  for (const [planet, name] of [
    ['uranus', 'Uranus'],
    ['neptune', 'Neptune'],
  ] as const) {
    await page.goto(`./?t=2024-04-08T18:17&focus=${planet}&cam=10,200,4`);
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-planets', 'on');
    await expect(globe).toHaveAttribute('data-focus', planet);
    await expect(page).toHaveURL(new RegExp(`focus=${planet}`));
    await expect(
      (await viewpoints(page)).getByRole('button', { name: `Earth from ${name}` }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('No map of the whole planet exists')).toBeVisible();
    await expect(page.getByText('drawn far brighter than they are')).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test('a link can centre on Triton or Titania, each with what is known of it (#1329)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  for (const [moon, line, known] of [
    ['triton', 'A moon of Neptune', 'against its planet’s spin'],
    ['titania', 'A moon of Uranus', 'The largest moon of Uranus'],
  ] as const) {
    await page.goto(`./?t=2024-04-08T18:17&focus=${moon}&cam=10,150,4`);
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-focus', moon);
    await expect(page.getByText(line)).toBeVisible();
    await expect(page.getByText(known)).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test('a link can centre on Pluto, Charon going round it, or on Charon (#1329)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  for (const [body, line, known] of [
    ['pluto', 'A dwarf planet · 2,377 km across', 'Sputnik Planitia'],
    ['charon', 'A moon of Pluto · 1,212 km across', 'Mordor Macula'],
  ] as const) {
    await page.goto(`./?t=2015-07-14T11:50&focus=${body}&cam=20,0,4`);
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-focus', body);
    await expect(page.getByText(line)).toBeVisible();
    await expect(page.getByText(known)).toBeVisible();
    await expect(page.getByText('New Horizons’ images as it flew past')).toBeVisible();
  }
  // Pluto is a dwarf planet: close up it wears New Horizons' sharpest map the screen holds.
  await page.goto('./?t=2015-07-14T11:50&focus=pluto&cam=20,0,2');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-moon-map', 'pluto', { timeout: 30_000 });
  // With the Sun in view, Pluto is named among the planets: some 420 AU out, in the Sun's radii
  // (the camera reached no farther before it could go out to the Galaxy). Its path round the Sun
  // is drawn with the planets' orbits, and only with them.
  const pluto = page.locator('.space-markers').getByText('Pluto');
  await page.goto('./?t=2015-07-14T11:50&focus=sun&cam=60,0,90000&layers=orbits');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-dwarf-paths', '1', { timeout: 30_000 });
  await expect(pluto).toBeVisible();
  // The same from the Sun and from far beyond Earth, the orbits hidden (#2245): Pluto's
  // name says its orbit is in, so a path would be drawn by now if one were going to be.
  for (const from of ['focus=sun&cam=60,0,90000', 'cam=-33.9,151.2,2000000']) {
    await page.goto(`./?t=2015-07-14T11:50&${from}&layers=&orbits=off`);
    await globeRendered(page);
    await expect(pluto).toBeVisible({ timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-dwarf-paths', '0');
  }
  // From Pluto, Charon is named and its path drawn; a tap on the name goes there.
  await page.goto('./?t=2015-07-14T11:50&focus=pluto&cam=0,0,100');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-moon-paths', '1', { timeout: 30_000 });
  await page.getByTestId('moon-names').getByRole('button', { name: 'Charon' }).click();
  await expect(globe).toHaveAttribute('data-focus', 'charon');
  expect(problems).toEqual([]);
});

test('Back from Earth to the Moon lands where the link put the camera (#581)', async ({ page }) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await page.goto('./?t=2025-01-10T12:00&focus=moon&cam=0,0,6');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-framed', 'moon');
  await expect(globe).toHaveAttribute('data-distance', '6.00', { timeout: 20_000 });
  await page
    .getByRole('group', { name: 'Zoom' })
    .getByRole('button', { name: 'Back to Earth' })
    .click();
  await expect(globe).toHaveAttribute('data-framed', 'earth', { timeout: 20_000 });
  await page.goBack();
  await expect(page).toHaveURL(/focus=moon/);
  // Not the focus flight's own distance: the camera the link names.
  await expect(globe).toHaveAttribute('data-framed', 'moon', { timeout: 20_000 });
  await expect(globe).toHaveAttribute('data-distance', '6.00', { timeout: 20_000 });
  expect(problems).toEqual([]);
});

test('phone zoom labels fade away and return for scrolling and tapping @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'a phone');
  await page.route('**/histeclipse-universe/**', (route) => route.abort());
  await page.goto('./?cam=-33.9,151.2,2.6e20');
  await globeRendered(page);
  const rail = page.getByRole('group', { name: 'Zoom', exact: true });
  const earth = rail.getByRole('button', { name: 'Zoom to The whole Earth' });
  const slider = rail.getByRole('slider', { name: 'Distance' });
  const backing = () =>
    rail.locator('.zoom-track').evaluate((el) => getComputedStyle(el, '::before').opacity);
  await expect(earth).toHaveCSS('opacity', '0');
  await expect(earth).toHaveCSS('pointer-events', 'none');
  await expect.poll(backing).toBe('0');
  await expect(slider).toBeVisible();
  await page.mouse.move(160, 350);
  await page.mouse.wheel(0, 80);
  await expect(earth).toHaveCSS('opacity', '1');
  await expect.poll(backing).toBe('1');
  await earth.tap();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-distance', '3.00');
  await expect(earth).toHaveCSS('opacity', '0');
  await slider.tap();
  await expect(earth).toHaveCSS('opacity', '1');
  await expect(earth).toHaveCSS('opacity', '0');
});

test('phone layer names fade away and return with the zoom’s @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'a phone');
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const volcanoes = page
    .getByRole('group', { name: 'Layers here' })
    .getByRole('button', { name: /^Volcanic eruptions/ });
  await volcanoes.scrollIntoViewIfNeeded();
  const name = () =>
    volcanoes.evaluate((el) => {
      const { content, opacity, pointerEvents } = getComputedStyle(el, '::before');
      return { content, opacity, pointerEvents };
    });
  const faded = { content: '"Volcanic eruptions"', opacity: '0', pointerEvents: 'none' };
  await expect.poll(name).toEqual(faded);
  await expect(volcanoes).toBeVisible();
  // A swipe over the globe brings the names back, then they fade again.
  await page.mouse.move(160, 350);
  await page.mouse.wheel(0, 80);
  await expect.poll(name).toEqual({ ...faded, opacity: '1', pointerEvents: 'auto' });
  await expect.poll(name).toEqual(faded);
  // So does a tap on an icon, which still turns its layer on.
  await volcanoes.tap();
  await expect(volcanoes).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(name).toMatchObject({ opacity: '1' });
  await expect.poll(name).toEqual(faded);
});

test('on a short phone the zoom rail’s stops keep their names apart (#980) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a short phone');
  const problems = collectProblems(page);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  // Eleven stops out to the observable universe, room for five labels on this phone.
  await expect(page.locator('.zoom-stop')).toHaveCount(11);
  const stops = page.locator('.zoom-stop:not([hidden])');
  await expect(stops).toHaveCount(5);
  await expect(stops.last()).toHaveText('Universe');
  await expect(stops.last()).toHaveAccessibleName('Zoom to The observable universe');
  const boxes = await stops.evaluateAll((all) =>
    all.map((each) => {
      const box = each.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    }),
  );
  for (const [k, box] of boxes.entries()) {
    const next = boxes[k + 1];
    if (next === undefined) continue;
    expect(box.bottom).toBeLessThanOrEqual(next.top + 0.5);
    expect(next.top - box.top).toBeGreaterThanOrEqual(44);
  }
  expect(problems).toEqual([]);
});

test('the camera follows the distance slider during a drag, even beside a stop', async ({
  page,
}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 664 });
  await serveGround(page, true);
  await page.route('**/histeclipse-universe/**', (route) => route.abort());
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const slider = page.getByRole('slider', { name: 'Distance' });
  const track = await slider.boundingBox();
  if (!track) throw new Error('Missing distance slider');
  const x = track.x + track.width / 2;
  const bottom = track.y + track.height;
  // Read on the next frame, before release. Waiting for the final value would also
  // pass if every movement restarted a glide and the camera only moved at the end.
  async function dragTo(y: number) {
    await page.mouse.move(x, y);
    return page.getByTestId('globe').evaluate(async (globe) => {
      await new Promise(requestAnimationFrame);
      return Number(globe.getAttribute('data-distance'));
    });
  }
  await page.mouse.move(x, track.y + 12);
  await page.mouse.down();
  expect(await dragTo(track.y + track.height * 0.85)).toBeGreaterThan(1e14);
  // The galaxy controls must not shift the track out from under a finger.
  expect(await slider.boundingBox()).toEqual(track);
  const near = await dragTo(bottom - 12);
  expect(await dragTo(bottom - 10)).toBeGreaterThan(near);
  expect(await dragTo(bottom)).toBe(2.6e20);
  expect(await dragTo(track.y)).toBeLessThan(1.1);
  await page.mouse.up();
});

test('a phone tap beside Cosmic web or Universe lands on its named zoom stop @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a touch screen');
  await page.setViewportSize({ width: 390, height: 664 });
  // Zooming to the horizon works even when the survey is offline.
  await page.route('**/histeclipse-universe/**', async (route) => {
    await route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const rail = page.getByRole('group', { name: 'Zoom' });
  const slider = rail.getByRole('slider', { name: 'Distance' });
  async function tapBeside(label: string) {
    const name = await rail.locator('.zoom-stop').filter({ hasText: label }).boundingBox();
    const track = await slider.boundingBox();
    if (!name || !track) throw new Error('Missing zoom stop ' + label);
    await page.touchscreen.tap(track.x + track.width / 2, name.y + name.height / 2);
  }
  // Near Earth the short rail names the Moon, the next stop out, before the cosmic web (#1915).
  await expect(rail.locator('.zoom-stop:not([hidden])')).toHaveText([
    'Earth',
    'Moon',
    'Planets',
    'Milky Way',
    'Universe',
  ]);
  await tapBeside('Universe');
  await expect(page.getByTestId('zoom-readout')).toHaveText('Diameter 92.4 billion light-years');
  await tapBeside('Cosmic web');
  await expect(slider).toHaveAttribute(
    'aria-valuetext',
    'Camera 22 billion light-years from Earth',
  );
  await tapBeside('Universe');
  await expect(page.getByTestId('zoom-readout')).toHaveText('Diameter 92.4 billion light-years');
  // A taller phone has room for all seven stops at finger spacing.
  await page.setViewportSize({ width: 412, height: 882 });
  await expect(rail.getByText('Local Group')).toBeVisible();
  await expect(rail.getByText('Virgo')).toBeVisible();
  await expect(rail.locator('.zoom-stop:visible')).toHaveCount(7);
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  await clock.getByRole('button', { name: 'Moments and sources' }).click();
  await expect(clock.getByRole('button', { name: 'Webb galaxies' })).toBeVisible();
});

test('on a short phone, playing the years, nothing on the zoom rail overlaps anything else (#979) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a touch screen');
  const problems = collectProblems(page);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto(`./?t=${new Date().toISOString().slice(0, 16)}Z`);
  await globeRendered(page);
  await page
    .getByRole('group', { name: 'Holocene' })
    .getByRole('button', { name: 'Travel through the years' })
    .click();
  await expect(
    page.getByRole('group', { name: 'Holocene' }).getByRole('button', { name: 'Stop travelling' }),
  ).toBeVisible();
  const overlaps = await page.evaluate(() => {
    // The icons scroll in their column (#1453): what shows of each is what the column shows.
    const column = document.querySelector('.rail-icons')?.getBoundingClientRect();
    const shown = (each: Element): DOMRect => {
      const box = each.getBoundingClientRect();
      if (column === undefined || each.closest('.rail-icons') === null) return box;
      const top = Math.max(box.top, column.top);
      return new DOMRect(
        box.left,
        top,
        box.width,
        Math.max(0, Math.min(box.bottom, column.bottom) - top),
      );
    };
    const parts = [...document.querySelectorAll('.zoom-rail .zoom-step, .zoom-rail .zoom-stop')]
      .filter((each) => {
        const style = getComputedStyle(each);
        return shown(each).height > 0 && style.display !== 'none' && style.opacity !== '0';
      })
      .map((each) => ({
        name: each.getAttribute('aria-label') ?? '',
        box: shown(each),
      }));
    const found: string[] = [];
    for (const [k, a] of parts.entries()) {
      for (const b of parts.slice(k + 1)) {
        const apart =
          a.box.right <= b.box.left ||
          b.box.right <= a.box.left ||
          a.box.bottom <= b.box.top + 0.5 ||
          b.box.bottom <= a.box.top + 0.5;
        if (!apart) found.push(`${a.name} / ${b.name}`);
      }
    }
    return found;
  });
  expect(overlaps).toEqual([]);
  expect(problems).toEqual([]);
});

test('a first view of Earth leaves the Moon’s theory for later; a scroll on the globe brings it (#981)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('elpMpp')) asked.push(request.url());
  });
  await test.step('Given today close up, a week from new Moon, no layers', async () => {
    await page.goto('./?t=2026-11-17T12:00Z&cam=20,0,4.5&layers=');
    await globeRendered(page);
    await page.waitForLoadState('networkidle');
  });
  await test.step('Then the 570 KB lunar theory has not been fetched', () => {
    expect(asked).toEqual([]);
  });
  await test.step('When the reader scrolls on the globe, Then it comes, and the Moon with it', async () => {
    const globe = page.getByTestId('globe');
    const box = await globe.boundingBox();
    if (box === null) throw new Error('no globe');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    await expect(page.locator('.space-marker[data-body="moon"]')).toBeAttached();
  });
  expect(problems).toEqual([]);
});
