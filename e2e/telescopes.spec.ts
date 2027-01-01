/**
 * Feature: The space telescopes. A tap on one flies to it, and tells of it beside the view with
 * famous pictures it took (#798), served by the site itself, each shown larger in place with what
 * it shows, whose it is and its licence. The Hubble Space Telescope goes round Earth (#795),
 * drawn when Earth is close up. No dialog opens over any of them.
 */

import { serveGround } from './groundRelease';
import { collectProblems, expect, test } from './support';

test('a tap on Webb flies to it at L2, its story beside it with the pictures it took; the link keeps it, and Back to Earth leaves it (#796, #798) @acceptance @mobile', async ({
  page,
}) => {
  // A data file and a planet theory: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const webb = page.getByRole('button', { name: 'James Webb Space Telescope', exact: true });
  const story = page.getByTestId('thing');
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/pictures/')) asked.push(new URL(request.url()).pathname);
  });
  await test.step('Given Webb followed, a year after it reached L2, from far enough that the journey’s bar does not cover it', async () => {
    await page.goto(
      './?focus=earth&cam=89,0,1200&layers=spacecraft&mission=d01093&t=2023-01-01T00:00Z',
    );
    await expect(webb).toBeVisible({ timeout: 30_000 });
    // Nothing of the pictures is asked for until it is told of.
    expect(asked).toEqual([]);
  });
  await test.step('When they tap its name, Then the camera orbits Webb, drawn as its model, with no dialog', async () => {
    await webb.click();
    await expect(globe).toHaveAttribute('data-framed', 'craft:d01093', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-craft-model', 'd01093', { timeout: 30_000 });
    await expect(page).toHaveURL(/[?&]craft=d01093/);
    // Four of its radii out: some 42 m from a craft 21 m long.
    await expect(globe).toHaveAttribute('data-distance', '4.00');
    // Close up its point and name give way to the model.
    await expect(webb).toHaveCount(0);
    // The rail offers only the way back: no distance, no stops.
    await expect(page.getByRole('button', { name: 'Back to Earth' })).toBeVisible();
    await expect(page.getByTestId('zoom-readout')).toBeHidden();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  await test.step('Then it is told of beside it, with eight pictures, from ESA/Webb under CC BY 4.0', async () => {
    await expect(story.getByRole('heading')).toHaveText('James Webb Space Telescope');
    await expect(story).toContainText('largest and most powerful observatory ever sent to space');
    const strip = story.getByRole('region', { name: 'Pictures it took' });
    await expect(strip.getByRole('button')).toHaveCount(8);
    await expect(strip).toContainText('ESA/Webb, CC BY 4.0.');
    const first = strip.getByRole('button', { name: 'Webb’s First Deep Field' }).locator('img');
    await expect(first).toHaveJSProperty('complete', true);
    expect(await first.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(192);
    expect(asked.every((path) => path.endsWith('-thumb.webp'))).toBe(true);
    await story.getByText('More about it').click();
    await expect(story).toContainText('built here from NASA’s published sizes, at true scale');
    await story.getByText('More about it').click();
  });
  await test.step('When they pick the Pillars of Creation, Then it is shown larger in place with its credit, its licence and its page', async () => {
    await story.getByRole('button', { name: 'The Pillars of Creation' }).click();
    const picture = story.locator('.thing-picture');
    await expect(picture).toContainText('Eagle Nebula');
    await expect(picture).toContainText('Picture: NASA, ESA, CSA, STScI; J. DePasquale');
    await expect(picture.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/',
    );
    await expect(picture.getByRole('link', { name: 'ESA/Webb', exact: true })).toHaveAttribute(
      'href',
      'https://esawebb.org/images/weic2216a/',
    );
    await expect
      .poll(() => picture.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(1280);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  await test.step('When they put its story away, Then its name stays, to open it again', async () => {
    await story.getByRole('button', { name: 'Put away' }).click();
    await expect(story).not.toContainText('ever sent to space', { useInnerText: true });
    await story.getByRole('button', { name: 'About James Webb Space Telescope' }).click();
    await expect(story).toContainText('ever sent to space', { useInnerText: true });
  });
  await test.step('When the page is loaded again from its link, Then it opens on Webb, told of', async () => {
    await page.reload();
    await expect(globe).toHaveAttribute('data-framed', 'craft:d01093', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-craft-model', 'd01093', { timeout: 30_000 });
    await expect(story.getByRole('heading')).toHaveText('James Webb Space Telescope');
  });
  await test.step('When they go back to Earth, Then the craft is left and Earth is in view', async () => {
    await page.getByRole('button', { name: 'Back to Earth' }).click();
    await expect(globe).toHaveAttribute('data-framed', 'earth', { timeout: 30_000 });
    await expect(page).not.toHaveURL(/craft=/);
    await expect(globe).not.toHaveAttribute('data-craft-model', /.*/);
    await expect(story).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

// Over the Pacific, Hubble is on the near side at both 12:00 and 12:10 in the model.
test('Hubble goes round Earth close up, and a tap flies to it, telling how its path is drawn and showing its pictures', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const hubble = page.getByRole('button', { name: 'Hubble Space Telescope', exact: true });
  await test.step('Given Earth close up in 2009 with the spacecraft on, Then Hubble is named about it', async () => {
    await page.goto('./?focus=earth&cam=20,-160,12&layers=spacecraft&t=2009-05-20T12:00Z');
    await expect(hubble).toBeVisible({ timeout: 30_000 });
  });
  const story = page.getByTestId('thing');
  await test.step('When they tap its name, Then the camera orbits its model, 615 km over Earth (#796)', async () => {
    await hubble.click();
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-framed', 'craft:s20580', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-craft-model', 's20580', { timeout: 30_000 });
  });
  await test.step('Then its story gives its orbit and says the path is approximate', async () => {
    await story.getByText('More about it').click();
    await expect(story).toContainText('24 April 1990');
    await expect(story).toContainText('611 to 620 km up, tilted 28.47° to the equator');
    await expect(story).toContainText('Approximate: the ellipse of its lowest and highest points');
    await expect(story).toContainText('solar arrays square to the Sun');
  });
  await test.step('And it has eight pictures it took, from ESA/Hubble under CC BY 4.0, one shown larger with its credit', async () => {
    const strip = story.getByRole('region', { name: 'Pictures it took' });
    await expect(strip.getByRole('listitem')).toHaveCount(8);
    await expect(strip).toContainText('ESA/Hubble, CC BY 4.0.');
    await story.getByRole('button', { name: 'The Crab Nebula' }).click();
    const picture = story.locator('.thing-picture');
    await expect(picture).toContainText('recorded in 1054');
    await expect(picture).toContainText('Picture: NASA, ESA and Allison Loll/Jeff Hester');
    await expect(picture.getByRole('link', { name: 'ESA/Hubble', exact: true })).toHaveAttribute(
      'href',
      'https://esahubble.org/images/heic0515a/',
    );
    await expect
      .poll(() => picture.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(1280);
  });
  await test.step('When they go back to Earth, Then it is in view again', async () => {
    await page.getByRole('button', { name: 'Back to Earth' }).click();
    await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'earth', {
      timeout: 30_000,
    });
  });
  await test.step('When the view is five years before it flew, Then it is not there', async () => {
    await page.goto('./?focus=earth&cam=20,-160,12&layers=spacecraft&t=1985-05-20T12:00Z');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-craft', /\d+/, {
      timeout: 30_000,
    });
    await expect(hubble).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

test('the Telescopes layer shows the great telescopes on the ground from first light, each flown to and told of (#848) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const story = page.getByTestId('thing');
  const hale = page.getByRole('button', { name: 'Hale Telescope: details' });
  await test.step('Given the layer on in 1950, over California', async () => {
    await page.goto('./?layers=telescopes&t=1950-06-01T12:00Z&cam=34,-117,2.2');
    await expect(hale).toBeAttached({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /Arecibo Telescope/ })).toHaveCount(0);
  });
  await test.step('When they tap the Hale Telescope, Then the camera flies to it, and it is told of there', async () => {
    await hale.click();
    await expect(page.getByTestId('globe')).toHaveAttribute('data-framed', 'craft:hale', {
      timeout: 30_000,
    });
    await expect(story.getByRole('heading')).toHaveText('Hale Telescope');
    await expect(story).toContainText('largest effective telescope in the world');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

// One view a test: leaving a view while it still loads would cancel its requests (#852).
test('the Telescopes layer takes away those that closed and marks those being built (#848) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given the layer on in 2026, over Chile, Then Arecibo has gone and the ELT is being built', async () => {
    await page.goto('./?layers=telescopes&t=2026-01-01T12:00Z&cam=-24,-70,2.2');
    await expect(
      page.getByRole('button', { name: 'Extremely Large Telescope (being built): details' }),
    ).toBeAttached({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /Arecibo Telescope/ })).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

test('with the Telescopes layer, the space telescopes go round Earth, and no other craft (#849) @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const hubble = page.getByRole('button', { name: 'Hubble Space Telescope', exact: true });
  const chandra = page.locator('[data-pick="craft:S25867"]');
  await test.step('Given Earth in 2009 with only the Telescopes layer on, Then Hubble and Chandra are named about it', async () => {
    await page.goto('./?focus=earth&cam=20,-160,12&layers=telescopes&t=2009-05-20T12:00Z');
    await expect(hubble).toBeVisible({ timeout: 30_000 });
    await expect(chandra).toBeAttached();
    // No craft but telescopes: Voyager 1 is not among them.
    await expect(page.locator('[data-pick="craft:D00578"]')).toHaveCount(0);
    await expect(page.locator('[data-pick^="craft:"]')).toHaveCount(9);
  });
  await test.step('When ten minutes pass, Then Hubble has gone on round its orbit', async () => {
    const before = await hubble.boundingBox();
    await page.goto('./?focus=earth&cam=20,-160,12&layers=telescopes&t=2009-05-20T12:10Z');
    await expect(hubble).toBeVisible({ timeout: 30_000 });
    const after = await hubble.boundingBox();
    const moved = Math.hypot(
      (after?.x ?? 0) - (before?.x ?? 0),
      (after?.y ?? 0) - (before?.y ?? 0),
    );
    expect(moved).toBeGreaterThan(20);
  });
  await test.step('From the other side of Earth, the globe hides Hubble’s name', async () => {
    await page.goto('./?focus=earth&cam=-30,60,12&layers=telescopes&t=2009-05-20T12:00Z');
    const label = page.locator('[data-pick="craft:S20580"]');
    await expect(label).toBeAttached({ timeout: 30_000 });
    await expect(label).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('the Telescopes list finds the most significant, filters them, and goes to one (#850) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const list = page.getByRole('region', { name: 'Telescopes', exact: true });
  await test.step('Given the Telescopes layer on, When they open its list from its chip', async () => {
    await page.goto('./?layers=telescopes&t=2026-01-01T12:00Z');
    const open = page.getByRole('button', { name: 'Telescopes: the list' });
    // On a phone, the chips are at the top of the Layers sheet.
    if (!(await open.first().isVisible()))
      await page
        .getByRole('button', { name: /Layers/ })
        .first()
        .click();
    await open.filter({ visible: true }).first().click();
    await expect(list).toBeVisible();
    await expect(list.getByTestId('telescope-list').getByRole('button').first()).toContainText(
      'James Webb Space Telescope',
    );
  });
  await test.step('When they keep only radio telescopes on Earth, Then Arecibo is among them and Webb is not', async () => {
    await list.getByRole('button', { name: 'On Earth' }).click();
    await list.getByRole('button', { name: 'Radio', exact: true }).click();
    await expect(list.getByRole('button', { name: /Arecibo Telescope/ })).toBeVisible();
    await expect(list.getByRole('button', { name: /James Webb/ })).toHaveCount(0);
  });
  await test.step('When they tap Arecibo, Then the camera flies to it in 1963, the list shut', async () => {
    await list.getByRole('button', { name: /Arecibo Telescope/ }).click();
    await expect(list).toBeHidden();
    await expect(page).toHaveURL(/t=1963-/);
    await expect(page).toHaveURL(/site=arecibo/);
    await expect(page).not.toHaveURL(/list=/);
  });
  const story = page.getByTestId('thing');
  await test.step('Then it is told of there, with how its model was made from its published sizes (#859)', async () => {
    await expect(story.getByRole('heading')).toHaveText('Arecibo Telescope');
    await story.getByText('More about it').click();
    await expect(story).toContainText('305 m bowl, 51 m deep');
  });
  await test.step('When they ask for all of them, Then the list is back, and putting it away leaves Arecibo', async () => {
    await story.getByRole('button', { name: 'All telescopes' }).click();
    await expect(list.getByRole('button', { name: /Lovell/ }).first()).toBeVisible();
    await list.getByRole('button', { name: 'Put away' }).click();
    await expect(story.getByRole('heading')).toHaveText('Arecibo Telescope');
  });
  expect(problems).toEqual([]);
});

test('the great telescopes are found from Explore and from search (#851) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const list = page.getByRole('region', { name: 'Telescopes', exact: true });
  await test.step('When they open Explore and pick Great telescopes under Space, Then the layer is on and its list open', async () => {
    await page.goto('./?t=2026-01-01T12:00Z&cam=0,0,3');
    await page.getByRole('button', { name: 'Explore' }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('button', { name: 'Great telescopes', exact: true }).click();
    await expect(list).toBeVisible();
    await expect(page).toHaveURL(/layers=[^&]*telescopes/);
    await list.getByRole('button', { name: 'Put away' }).click();
    await expect(list).toBeHidden();
  });
  await test.step('When they search for Keck, Then the telescope is found, as a telescope', async () => {
    const results = page.getByRole('dialog', { name: 'Search' });
    await page.getByRole('button', { name: 'Search the texts' }).click();
    await results.getByRole('searchbox').fill('Keck');
    await expect(results).toContainText('Keck Observatory, since 1990');
    await expect(results).toContainText('Telescope');
  });
  expect(problems).toEqual([]);
});

test('a space telescope is gone to from the list (#863) @acceptance', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const list = page.getByRole('region', { name: 'Telescopes', exact: true });
  const story = page.getByTestId('thing');
  await test.step('Given the list, When they pick Chandra, Then the camera orbits its model', async () => {
    await page.goto('./?layers=telescopes&t=2015-06-01T00:00Z&list=telescopes');
    await list
      .getByRole('button', { name: /Chandra/ })
      .first()
      .click();
    await expect(globe).toHaveAttribute('data-framed', 'craft:s25867', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-craft-model', 's25867', { timeout: 30_000 });
    await expect(story.getByRole('heading')).toHaveText(/Chandra/);
  });
  expect(problems).toEqual([]);
});

// Each on its own page, so none leaves another while it is still loading (#858).
for (const [craft, where] of [
  ['d00937', 'Gaia at L2'],
  ['d00874', 'Kepler trailing Earth round the Sun'],
] as const) {
  test(`a link to ${where} opens on its model (#863)`, async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto(`./?layers=telescopes&t=2015-06-01T00:00Z&craft=${craft}`);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-craft-model', craft, {
      timeout: 30_000,
    });
    expect(problems).toEqual([]);
  });
}

test('a telescope on the ground is gone to from the list, its model standing at its site (#864) @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await serveGround(page, true);
  const globe = page.getByTestId('globe');
  const list = page.getByRole('region', { name: 'Telescopes', exact: true });
  await test.step('Given the list, When they pick Lovell, Then the camera is at Jodrell Bank, its model standing there', async () => {
    await page.goto('./?layers=telescopes&t=2026-06-01T12:00Z&list=telescopes');
    await list
      .getByRole('button', { name: /Lovell/ })
      .first()
      .click();
    await expect(globe).toHaveAttribute('data-framed', 'craft:lovell', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-ground-model', 'lovell', { timeout: 30_000 });
    await expect(page).toHaveURL(/[?&]site=lovell/);
  });
  expect(problems).toEqual([]);
});

// Its own page, so no step leaves another while it is still loading (#858).
test('a link to a telescope on the ground opens at its site, and Back to Earth leaves it (#864)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given the link to Lovell, Then it opens at Jodrell Bank, its model standing there', async () => {
    await page.goto('./?layers=telescopes&t=2026-06-01T12:00Z&site=lovell');
    await expect(globe).toHaveAttribute('data-ground-model', 'lovell', { timeout: 30_000 });
  });
  await test.step('When they go back to Earth, Then the site is left', async () => {
    await page.getByRole('button', { name: 'Back to Earth' }).click();
    await expect(globe).toHaveAttribute('data-framed', 'earth', { timeout: 30_000 });
    await expect(globe).not.toHaveAttribute('data-ground-model', /.*/);
  });
  expect(problems).toEqual([]);
});

test('following Webb with Earth in front of it, its name keeps clear of Earth’s and of the zoom rail (#997) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone, where the rail takes the right edge');
  test.slow();
  const problems = collectProblems(page);
  const webb = page.locator('.space-name', { hasText: 'James Webb Space Telescope' });
  await test.step('Given Webb at L2, seen from the Sun’s side, behind Earth', async () => {
    await page.goto(
      './?t=2022-07-30T21:54Z&cal=gregorian&cam=18.4000,-150.0000,705.00&layers=spacecraft&mission=d01093',
    );
    await expect(webb).toBeVisible();
  });
  await test.step('Then no two names overlap, and Webb’s stops short of the rail', async () => {
    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('.space-name:not([hidden]), .space-marker:not([hidden]) span')]
        .map((each) => each.getBoundingClientRect())
        .map(({ left, right, top, bottom }) => ({ left, right, top, bottom })),
    );
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        const apart =
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        expect(apart).toBe(true);
      }
    }
    const rail = await page
      .getByRole('group', { name: 'Zoom' })
      .getByRole('button', { name: 'Zoom out' })
      .boundingBox();
    const name = await webb.boundingBox();
    expect((name?.x ?? 0) + (name?.width ?? 0)).toBeLessThanOrEqual(rail?.x ?? 0);
  });
  expect(problems).toEqual([]);
});

test('following Webb, the far camera turns with the Sun, so its loops keep the look its view opened on (#998)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  /** The camera's angle from the direction away from the Sun, degrees: from where it is over
   * Earth and where the Sun is overhead, both in Earth's frame. */
  const fromAntiSun = async (): Promise<number> => {
    const [camera, sun] = await Promise.all([
      globe.getAttribute('data-target'),
      page.locator('#app').getAttribute('data-subsolar'),
    ]);
    const unit = (text: string | null): number[] => {
      const [lat = 0, lon = 0] = (text ?? '')
        .split(',')
        .map((each) => (Number(each) * Math.PI) / 180);
      return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    };
    const [c, s] = [unit(camera), unit(sun)];
    const cos = c.reduce((sum, value, i) => sum + value * (s[i] ?? 0), 0);
    return 180 - (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  await test.step('Given Webb followed from its view, beside the Sun–Earth line', async () => {
    await page.goto(
      './?focus=earth&cam=39.7745,-80.3880,1000.00&layers=spacecraft&mission=d01093&t=2021-12-26T02:23Z',
    );
    await expect(
      page.locator('.space-name', { hasText: 'James Webb Space Telescope' }),
    ).toBeVisible({ timeout: 30_000 });
  });
  const before = await fromAntiSun();
  await test.step('When five months pass on its bar', async () => {
    const slider = page.getByRole('slider', { name: /^Time since .* left Earth$/ });
    await slider.fill(String(2_459_574.6 + 150));
    await expect(page).toHaveURL(/t=2022-05-2/);
  });
  await test.step('Then the camera keeps its angle to the line from the Sun through Earth', async () => {
    await expect.poll(fromAntiSun, { timeout: 10_000 }).toBeCloseTo(before, 0);
  });
  expect(problems).toEqual([]);
});

test('Gaia links existing stars to the DR4 orbit explorer @mobile', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?layers=telescopes&t=2015-06-01T00:00Z&list=telescopes');
  await page.locator('[data-telescope="gaia"]').click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-craft-model', 'd00937', {
    timeout: 30_000,
  });
  const card = page.getByTestId('thing');
  await expect(card).toContainText('2.8 billion');
  await card.getByRole('button', { name: 'Explore Gaia’s discoveries' }).click();
  const systems = card.getByLabel('Choose a Gaia system');
  await expect(systems.locator('option')).toHaveCount(6);
  await expect(card).toContainText('HIP 19793');
  await expect(card.getByTestId('craft-model')).toBeVisible();
  await card.getByRole('slider').press('End');
  await expect(card).toContainText('1446.0 days');
  await systems.selectOption('72');
  await expect(card).toContainText('two stars');
  await card.getByLabel('Show wider catalogue').check();
  await expect(systems.locator('option')).toHaveCount(375);
  await card.getByLabel('View stars in 3D').check();
  await expect(card.getByRole('img', { name: 'Gaia stars in 3D' })).toHaveAttribute(
    'data-drawn',
    'true',
  );
  await systems.selectOption('28122');
  await expect(card).toContainText('Distance conflict');
  await card.getByRole('button', { name: 'Back to Gaia' }).click();
  await expect(card.getByRole('heading', { name: 'Gaia', exact: true })).toBeVisible();
  expect(problems).toEqual([]);
});
