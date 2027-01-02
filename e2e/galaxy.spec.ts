import { collectProblems, expect, globeRendered, openLayers, showLayerRail, test } from './support';

test('find the nearest black hole in the list, and another by its ring @mobile', async ({
  page,
}) => {
  test.slow();
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('data/black-holes.json')) asked.push(request.url());
  });
  await page.goto('./?t=2026-12-26T12:00&layers=milkyWay');
  const globe = page.getByTestId('globe');
  await globeRendered(page);
  // Nothing of theirs is asked for at Earth.
  expect(asked).toHaveLength(0);
  await page.goto('./?t=2026-12-26T12:00&cam=27.13,-167.14,3708000000000&galactic=gaia-bh27');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-framed', 'galactic:gaia-bh27');
  // A tap on a ring itself, beside its name.
  const name = page
    .getByTestId('black-hole-names')
    .locator('button:visible:not(.is-left)')
    .filter({ hasNotText: 'Gaia BH27' })
    .first();
  await expect(name).toBeVisible();
  const other = (await name.textContent()) ?? '';
  const box = await name.boundingBox();
  if (box === null) throw new Error('no name to tap beside');
  await page.mouse.click(box.x - 9, box.y + box.height / 2);
  // That one tap goes all the way in. Its ring, and what is known of it, are on the way back out.
  const stage = page.getByRole('dialog', { name: /, close up$/ });
  await expect(stage).toHaveAccessibleName(`${other}, close up`);
  await expect(globe).toHaveAttribute(
    'data-framed',
    `galactic:${other.toLowerCase().replaceAll(' ', '-')}`,
  );
  await stage.getByRole('button', { name: '← Milky Way' }).click();
  await expect(stage).toBeHidden();
  // Told of beside the view, with nothing over it.
  const story = page.getByRole('region', { name: other });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await story.getByText('How do we know?').click();
  await expect(story).toContainText('times the Sun’s mass');
  await story.getByRole('button', { name: /All the Milky Way’s black holes/ }).click();
  // Back out to the whole Galaxy, its list of them open beside it: nothing over the view.
  await expect(page).toHaveURL(/topic=black-holes/);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  const list = page.locator('[data-hole]');
  await expect(list).toHaveCount(83);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await list.first().click();
  await expect(stage).toHaveAccessibleName('Gaia BH27, close up');
  await expect(globe).toHaveAttribute('data-framed', 'galactic:gaia-bh27');
  expect(asked).toHaveLength(1);
});

test('go in to a black hole from the Galaxy, down to its bent light, and back out @mobile', async ({
  page,
}) => {
  // Its bent light is drawn by the GPU, in software on CI: slow.
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?t=2026-12-26T12:00&cam=27.13,-167.14,3708000000000&galactic=gaia-bh1');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Go in to Gaia BH1', exact: true }).click();
  const stage = page.getByRole('dialog', { name: 'Gaia BH1, close up' });
  // The ruler of every view in space, from its star in to the black hole.
  await expect(stage.getByTestId('zoom-readout')).toHaveText('5.2 AU');
  await expect(page).toHaveURL(/hole=gaia-bh1/);
  await stage.getByRole('button', { name: 'The black hole', exact: true }).click();
  await expect(stage.getByTestId('zoom-readout')).toHaveText(/^\d{3} km$/);
  // Its middle is black, and light shows round it: sampled in the redraw, before WebGL clears.
  const light = await stage.locator('canvas').evaluate(async (canvas: HTMLCanvasElement) => {
    const sample = document.createElement('canvas');
    sample.width = canvas.width;
    sample.height = canvas.height;
    const context = sample.getContext('2d');
    if (context === null) throw new Error('no sample');
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await new Promise((drawn) => requestAnimationFrame(drawn));
    context.drawImage(canvas, 0, 0);
    // The black hole stands off the middle, clear of the words (`scene.ts`).
    const upright = canvas.clientWidth <= 760;
    const x = canvas.width * (upright ? 0.5 : 0.6);
    const y = canvas.height * (upright ? 0.37 : 0.5);
    const side = Math.min(canvas.width, canvas.height);
    const peak = (cx: number, cy: number, half: number) =>
      Math.max(
        ...context
          .getImageData(cx - half, cy - half, 2 * half, 2 * half)
          .data.filter((_, index) => index % 4 !== 3),
      );
    return {
      middle: peak(Math.round(x), Math.round(y), Math.round(side * 0.05)),
      round: peak(Math.round(x), Math.round(y - side * 0.25), Math.round(side * 0.1)),
    };
  });
  expect(light.middle).toBeLessThan(10);
  expect(light.round).toBeGreaterThan(60);
  await stage.getByRole('button', { name: /^Shape/ }).click();
  await expect(stage).toContainText('for a black hole that does not spin');
  await stage.getByRole('button', { name: '← Milky Way' }).click();
  await expect(stage).toBeHidden();
  await expect(page).not.toHaveURL(/hole=/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'galactic:gaia-bh1');
  await page.goBack();
  await expect(stage).toBeVisible();
  expect(problems).toEqual([]);
});

test('the browser’s Back zooms out of a black hole to its ring in the Galaxy @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-26T12:00&galactic=v404-cygni');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Go in to V404 Cygni', exact: true }).click();
  const stage = page.getByRole('dialog', { name: 'V404 Cygni, close up' });
  await expect(stage.locator('canvas')).toBeVisible({ timeout: 30_000 });
  await expect(stage).not.toHaveClass(/neb-passage/);
  // How much of it is left to see when it goes.
  await stage.evaluate((dialog: HTMLDialogElement) => {
    dialog.addEventListener('close', () => {
      document.body.dataset['left'] = dialog.style.getPropertyValue('--neb-open');
    });
  });
  await page.goBack();
  await expect(stage).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-left', '0');
  await expect(page).not.toHaveURL(/hole=/);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'galactic:v404-cygni');
  expect(problems).toEqual([]);
});

// On a slow connection the page can be used before its catalogues have come. What is picked then
// is a step like any other, which took the place of the view before it.
test('Back returns from a black hole opened while the page was still loading', async ({ page }) => {
  let arrive: (() => void) | undefined;
  const held = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  await page.route('**/data/delta-t.json', async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto('./?t=2026-12-18T05:45Z&cam=20,-70,4');
  // Until the first drawing, the panels at the top still lie over one another.
  await page.getByRole('button', { name: 'Explore', exact: true }).press('Enter');
  const explore = page.getByRole('dialog', { name: 'Explore' });
  await explore.getByRole('tab', { name: 'Space' }).click();
  await explore.locator('[data-destination="feeding-black-hole"]').click();
  arrive?.();
  const globe = page.getByTestId('globe');
  await expect(page.locator('.hole-stage canvas')).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(/galactic=v616-mon.*hole=v616-mon|hole=v616-mon.*galactic=v616-mon/);
  await page.goBack();
  await expect(page.locator('.hole-stage')).toHaveCount(0);
  await expect(page).toHaveURL(/cam=20\.0000,-70\.0000,4\.00/);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
});

test('follow the gas in A0620−00 and return to V616 Monocerotis @mobile', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?t=2026-12-26T12:00&cam=27.13,-167.14,3708000000000&galactic=v616-mon');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Go in to V616 Monocerotis', exact: true }).click();
  const stage = page.getByRole('dialog', { name: 'V616 Monocerotis, close up' });
  await expect(stage.getByText('Hot spot', { exact: true })).toBeInViewport();
  // Nothing to play: time runs by itself, but for a reader who wants less motion.
  await expect(stage.getByTestId('hole-live')).toHaveText(/Time stopped/);
  await stage.getByTestId('hole-live').click();
  await expect(stage.getByTestId('hole-live')).toHaveText(/Sped up 930 times\s*16 minutes pass/);
  await stage.getByTestId('hole-live').click();
  await stage.getByRole('button', { name: 'Donor star', exact: true }).click();
  await expect(stage.getByText(/The companion star has 0.34 solar masses/)).toBeVisible();
  await expect(stage.getByText(/5.9 solar masses · 35 km/)).toBeVisible();
  await stage.getByText('Mass & size', { exact: true }).click();
  const maths = stage.getByText('Observations & maths', { exact: true });
  await maths.click();
  await expect(stage.locator('.binary-evidence output')).toContainText('5.93 Suns');
  await stage.getByRole('slider', { name: 'Orbital tilt in degrees' }).press('End');
  await expect(stage.locator('.binary-evidence output')).toContainText('3.15 Suns');
  await maths.click();
  await expect(stage.getByRole('button', { name: 'Donor star', exact: true })).toBeVisible();
  // Sample the WebGL frame before it clears. Look for both the orange star and the
  // blue disc in the middle of the canvas, well clear of the labels and controls.
  const colours = await stage.locator('canvas').evaluate(async (canvas: HTMLCanvasElement) => {
    const sample = document.createElement('canvas');
    sample.width = 160;
    sample.height = 100;
    const context = sample.getContext('2d');
    if (!context) throw new Error('No sample');
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    context.drawImage(canvas, 0, 0, 160, 100);
    const { data } = context.getImageData(0, 35, 160, 30);
    let hot = 0,
      cool = 0;
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i] ?? 0,
        blue = data[i + 2] ?? 0;
      if (red > 210 && red - blue > 95) hot++;
      if (blue > 165 && blue - red > 50) cool++;
    }
    return { hot, cool };
  });
  expect(colours.hot).toBeGreaterThan(40);
  expect(colours.cool).toBeGreaterThan(40);
  await stage.getByRole('button', { name: 'Orbit', exact: true }).click();
  await expect(stage.getByText(/One orbit takes 7 hours 45 minutes/)).toBeVisible();
  await stage.getByRole('button', { name: 'Shadow', exact: true }).click();
  await expect(stage.getByTestId('zoom-readout')).toHaveText('630 km');
  await expect(stage.getByText(/innermost gas goes round 370 times a second/)).toBeVisible();
  await stage.getByRole('button', { name: 'Gas stream', exact: true }).click();
  await expect(stage.getByText('Hot spot', { exact: true })).toBeInViewport();
  await stage.getByRole('button', { name: '← Milky Way' }).click();
  await expect(stage).toBeHidden();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'galactic:v616-mon');
  expect(problems).toEqual([]);
});

test('tap a name in the Milky Way to fly there and return to the same view @mobile', async ({
  page,
}) => {
  test.slow();
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('galaxy-labels');
  // From well above the plane: seen from near it, the arms' names lie over one another (#2331).
  await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,360000000000000');
  await globeRendered(page);
  const overview = async () => {
    await expect(globe).toHaveAttribute('data-framed', 'earth');
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
    await expect(globe).toHaveAttribute('data-target', '45.0,143.5');
  };
  // The Sun and the centre alone are named, until a kind of thing is picked (#2322, #2343).
  await expect(names.locator('button:visible')).toHaveText(['Sun', 'Sagittarius A*']);
  const arms = page.getByRole('button', { name: /^Arms/ });
  await arms.click();
  await expect(page).toHaveURL(/topic=arms/);
  await expect(names.getByText('Outer arm', { exact: true })).toBeVisible();
  await overview();
  // The last line of the list, the farthest arm: scrolled to, as a finger would. In a phone's
  // drawer, or a wide screen's side panel.
  await page.locator(':is(.galaxy-drawer, .galaxy-panel) [data-pick="galaxy:outer"]').click();
  await expect(globe).toHaveAttribute('data-framed', 'galactic:outer');
  expect(Number(await globe.getAttribute('data-distance'))).toBeLessThan(3.6e14);
  await expect(page).toHaveURL(/galactic=outer/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Outer arm' })).toContainText(
    'light-years from the centre',
  );
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await overview();

  await names.getByText('Sagittarius A*', { exact: true }).click();
  await expect(globe).toHaveAttribute('data-framed', 'centre');
  await expect(page.getByTestId('centre-labels').getByText('S2', { exact: true })).toBeAttached();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The ruler is measured from the black hole, and names what is there.
  await expect(page.getByTestId('zoom-readout')).toHaveText('5,000 AU');
  await expect(page.locator('.zoom-rail .zoom-stop')).toHaveText([
    'Black hole',
    'S2’s close pass',
    'Its stars',
    'Milky Way',
  ]);
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await overview();

  await names.getByText('Sun', { exact: true }).click();
  await expect(globe).toHaveAttribute('data-framed', 'sun');
  await expect(globe).toHaveAttribute('data-distance', '4.00');
  await page.goBack();
  await overview();
});

test('a phone’s drawer opens a topic from a link, with its whole list a pull away (#2333) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The drawer is a phone’s: a wide screen names every kind at once.');
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
  const free = () =>
    globe.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).getPropertyValue('--free-bottom')),
    );
  await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,360000000000000');
  await globeRendered(page);
  // At rest: the row of topics alone, over the clock.
  await expect(drawer).toHaveAttribute('data-position', 'map');
  await expect(drawer.getByRole('heading')).toBeHidden();
  const rest = await free();
  await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,360000000000000&topic=black-holes');
  await globeRendered(page);
  await expect(drawer).toHaveAttribute('data-position', 'half');
  await expect(drawer.getByRole('heading', { name: 'Black holes', exact: true })).toBeVisible();
  await expect(drawer.getByRole('list').first()).toContainText('The giant at the centre');
  await expect(drawer.getByRole('button', { name: /Watch a black hole feed/ })).toBeInViewport();
  await expect(
    drawer.getByRole('listitem').filter({ has: page.locator('[data-hole]') }),
  ).toHaveCount(83);
  // The Galaxy keeps the room over the drawer, and the camera stays where the link put it.
  await expect.poll(free).toBeGreaterThan(rest + 200);
  const box = await drawer.boundingBox();
  const size = page.viewportSize();
  expect(box !== null && size !== null && box.y > size.height * 0.4).toBe(true);
  await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
  await drawer.getByRole('button', { name: 'Expand', exact: true }).click();
  await expect(drawer).toHaveAttribute('data-position', 'full');
  // Another topic keeps the height, and says what its pattern means.
  await drawer.getByRole('button', { name: /^Planetary systems/ }).click();
  await expect(page).toHaveURL(/topic=planets/);
  await expect(drawer).toHaveAttribute('data-position', 'full');
  await expect(drawer).toContainText('a star with reported planets');
  await drawer.getByRole('button', { name: /^Black holes/ }).click();
  // A line goes in to the thing; the ways back return to the Galaxy with the drawer as it was.
  await drawer.locator('[data-hole="gaia-bh27"]').click();
  const stage = page.getByRole('dialog', { name: 'Gaia BH27, close up' });
  await stage.getByRole('button', { name: '← Milky Way' }).click();
  await expect(stage).toBeHidden();
  await expect(globe).toHaveAttribute('data-framed', 'galactic:gaia-bh27');
  await expect(drawer).toBeHidden();
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await expect(drawer).toHaveAttribute('data-position', 'full');
  // Escape closes it, back to the row.
  await drawer.getByRole('button', { name: 'Half view', exact: true }).press('Escape');
  await expect(drawer).toHaveAttribute('data-position', 'map');
  await expect(page).not.toHaveURL(/topic=/);
  expect(problems).toEqual([]);
});

test('inside the Galaxy a phone’s drawer asks “Where am I?”, and Stars is a topic of the whole (#2333) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The drawer is a phone’s: a wide screen has the Galaxy’s side panel.');
  const problems = collectProblems(page);
  const drawer = page.getByRole('region', { name: 'The Galaxy', exact: true });
  await test.step('Given a view 1,000 light-years out, Then the row is the one question', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,1485000000000');
    await globeRendered(page);
    await expect(drawer).toHaveAttribute('data-position', 'map');
    await expect(drawer.getByRole('button', { name: /^Arms/ })).toBeHidden();
  });
  await test.step('When it is asked, Then the map opens with the Sun’s place in words, in the link too', async () => {
    await drawer.getByRole('button', { name: 'Where am I?', exact: true }).click();
    await expect(drawer).toHaveAttribute('data-position', 'half');
    await expect(drawer.getByRole('heading', { name: 'Where am I?' })).toBeVisible();
    await expect(drawer.locator('.galaxy-said')).toContainText('26,600 light-years');
    await expect(drawer.getByRole('combobox', { name: 'Pick an arm' })).toBeVisible();
    await expect(page).toHaveURL(/layers=milkyWay/);
    await drawer.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(drawer).toHaveAttribute('data-position', 'map');
    await expect(page).not.toHaveURL(/layers=milkyWay/);
  });
  await test.step('When a link opens Stars over the whole Galaxy, Then it says what is a model, and whom to credit', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,360000000000000&topic=stars');
    await globeRendered(page);
    await expect(drawer.getByRole('heading', { name: 'Stars' })).toBeVisible();
    await expect(drawer).toContainText('Measured star by star');
    await expect(drawer.getByRole('link', { name: 'Hipparcos', exact: true })).toBeAttached();
    // No button of the old panel is left on the phone.
    await expect(page.locator('.galaxy-panel')).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('on a wide screen the Galaxy’s side panel holds what a phone’s drawer holds (#2333)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone has the same in its drawer.');
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
  await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,360000000000000&layers=milkyWay');
  await globeRendered(page);
  await test.step('Given the map of the Galaxy, Then the panel opens on “Where am I?”', async () => {
    await expect(panel.getByRole('heading', { name: 'Where am I?' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Where am I?' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(panel.locator('.galaxy-said')).toContainText('26,600 light-years');
    // The old buttons are lines of its topics now.
    await expect(page.getByRole('button', { name: 'Browse its black holes' })).toHaveCount(0);
  });
  await test.step('When a topic is picked by keyboard, Then its key, list and sources show, and nothing moves', async () => {
    // Where the camera looks from and when; its distance to the last few metres wavers.
    const at = (): string => {
      const link = new URL(page.url()).searchParams;
      const [lat, lon, far] = (link.get('cam') ?? '').split(',');
      return [lat, lon, Number(far).toPrecision(9), link.get('t')].join();
    };
    const before = at();
    await panel.getByRole('button', { name: 'Black holes', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(panel.getByRole('heading', { name: 'Black holes' })).toBeVisible();
    await expect(page).toHaveURL(/topic=black-holes/);
    await expect(panel.getByRole('button', { name: /Watch a black hole feed/ })).toBeInViewport();
    await expect(panel.locator('[data-pick="galaxy:winds"]')).toBeVisible();
    await expect(panel.locator('[data-hole]')).toHaveCount(83);
    await expect(panel.getByRole('link', { name: /El-Badry/ }).first()).toBeAttached();
    expect(at()).toBe(before);
    // The panel stays within the screen, under the header: its list scrolls inside it.
    const box = await panel.boundingBox();
    const size = page.viewportSize();
    expect(box?.y ?? -1).toBeGreaterThan(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size?.height ?? 0);
    await expect(panel.getByRole('button', { name: 'Stars', exact: true })).toBeInViewport();
  });
  await test.step('When a line is picked, Then it goes in, and browser Back comes straight home', async () => {
    await panel.locator('[data-hole="gaia-bh27"]').click();
    const stage = page.getByRole('dialog', { name: 'Gaia BH27, close up' });
    await expect(stage).toBeVisible();
    await expect(globe).toHaveAttribute('data-framed', 'galactic:gaia-bh27');
    await page.goBack();
    await expect(stage).toBeHidden();
    await expect(globe).toHaveAttribute('data-framed', 'earth');
    await expect(panel.getByRole('heading', { name: 'Black holes' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the Galaxy’s map is offered on the zoom rail out at the Galaxy, not in Layers (#2245) @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const map = page.getByRole('button', { name: 'Map of the Galaxy', exact: true });
  const picker = page.getByRole('combobox', { name: 'Pick an arm' });
  await test.step('Given the Earth, Then neither the rail nor Layers offers the map', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=20,0,3');
    await globeRendered(page);
    await showLayerRail(page);
    await expect(page.locator('.rail-layer[data-layer="eclipses"]')).toBeAttached();
    await expect(map).toHaveCount(0);
    await openLayers(page);
    const layers = page.getByRole('dialog', { name: 'Layers' });
    await expect(layers.getByText('Impact craters', { exact: true })).toBeAttached();
    await expect(layers.getByText('The Milky Way', { exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
  await test.step('When they zoom out to the Galaxy, Then its map is there to open and shut', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
    await globeRendered(page);
    await showLayerRail(page);
    await expect(picker).toBeHidden();
    await map.click();
    await expect(picker).toBeVisible();
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
    await expect(page).toHaveURL(/layers=milkyWay/);
    await showLayerRail(page);
    await map.click();
    await expect(picker).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('opening the Milky Way from Search zooms out to it (#2245) @mobile', async ({ page }) => {
  await page.goto('./?t=2024-05-08T12:00&cam=20,-70,3');
  await globeRendered(page);
  await page.getByRole('button', { name: 'Search the texts' }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('searchbox').fill('The Milky Way');
  await search.getByRole('button', { name: /^The Milky Way.*Show layer/ }).click();
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-distance', '2.30e+14', { timeout: 20_000 });
  await expect(globe).toHaveAttribute('data-target', '20.0,-70.0');
  await expect(page.getByRole('combobox', { name: 'Pick an arm' })).toBeVisible();
});

test('the arm picker and map support a round trip from the Galaxy through an arm to the Sun @mobile', async ({
  page,
}) => {
  test.slow();
  const globe = page.getByTestId('globe');
  await page.goto('./?cam=27.13,122.87,360000000000000&t=2026-06-01T12:00Z&layers=milkyWay');
  await globeRendered(page);
  const menu = page.getByRole('combobox', { name: 'Pick an arm' });
  await menu.selectOption('perseus');
  await expect(globe).toHaveAttribute('data-framed', 'galactic:perseus');
  const armDistance = await globe.getAttribute('data-distance');
  // The map is the side panel's on a wide screen, and the drawer's on a phone (#2333).
  await page.locator('.galaxy-map:visible .galaxy-label.is-sun').click();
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
  const slider = page.getByRole('slider', { name: 'Distance', exact: true });
  // An arm's ruler ends at the Milky Way, and lets go of the arm there.
  await slider.fill('1000');
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(page).not.toHaveURL(/galactic=/);
  // The Galaxy's own goes on from there.
  await slider.fill('1000');
  await expect(globe).toHaveAttribute('data-distance', '2.60e+20');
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
