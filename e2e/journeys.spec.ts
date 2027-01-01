/**
 * Journeys: what a reader does from landing to leaving, across features. Each feature has its
 * own scenarios; these check the features still work together, in the order people use them.
 * The catalogue is in `e2e/README.md`.
 */

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import {
  showLayerRail,
  collectProblems,
  expect,
  globeRendered,
  showYearControls,
  LIVE,
  openLayers,
  openSources,
  pickSpan,
  test,
  spanPreset,
  pickView,
  viewpoints,
} from './support';
import { swipe } from './touch';
import { stubWikimedia } from './wikimedia';

test('a newcomer starts exploring, picks a famous eclipse and looks at the sky that day @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given a first visit', async () => {
    await page.goto('./');
    await globeRendered(page);
  });
  await test.step('When they start exploring, open Famous eclipses under Space and pick Thales', async () => {
    await page.getByTestId('welcome').getByRole('button', { name: 'Browse questions' }).click();
    await page
      .getByRole('dialog', { name: 'Explore' })
      .getByRole('button', { name: 'Famous eclipses', exact: true })
      .click();
    await page
      .getByRole('dialog', { name: 'Famous eclipses' })
      .getByRole('button', { name: /The eclipse of Thales/ })
      .click();
  });
  await test.step('Then they land on it, with its history and the debate', async () => {
    await expect(page).toHaveURL(/sel=solar:-0584-05-28/);
    await expect(page.locator('.famous-card-title')).toHaveText('The eclipse of Thales');
    await expect(page.locator('.famous-card-debate')).toContainText('Debated');
  });
  await test.step('When they look at the sky from there', async () => {
    await pickView(page, 'Sky');
  });
  await test.step('Then the sky draws, and Orbit brings the globe back', async () => {
    await expect(page.getByTestId('sky')).toHaveAttribute('data-rendered', 'true');
    await pickView(page, 'Orbit');
    await globeRendered(page);
    await expect(page).toHaveURL(/sel=solar:-0584-05-28/);
  });
  expect(problems).toEqual([]);
});

test('a visitor explores human origins by topic, without choosing a span, and Back returns @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given today on the globe', async () => {
    await page.goto('./?t=2026-01-01T12:00Z&cam=0,0,3');
    await globeRendered(page);
  });
  await test.step('When they open Explore, choose People and Human origins', async () => {
    await page.getByRole('button', { name: 'Explore' }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: 'People' }).click();
    await panel.getByRole('button', { name: 'Human origins', exact: true }).click();
  });
  await test.step('Then the first Homo sapiens are shown in the ice ages', async () => {
    await expect(page.locator('.hud-date')).toHaveText('315,000 years ago');
    await expect(page).toHaveURL(/explore=human-origins/);
  });
  await test.step('And Ancient DNA, under the same topic, goes on into the years, and Back returns', async () => {
    const panel = page.getByRole('dialog', { name: 'Explore' });
    if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Explore' }).click();
    await panel.getByRole('tab', { name: 'People' }).click();
    await panel.locator('[data-destination="ancient-dna"]').click();
    await expect(page.locator('.hud-date')).toContainText('3000 BCE');
    await expect(page).toHaveURL(/layers=[a-zA-Z,]*genomes/);
    await page.goBack();
    await expect(page.locator('.hud-date')).toHaveText('315,000 years ago');
  });
  await test.step('When they go Back, Then they are where they were', async () => {
    await page.goBack();
    await expect(page.locator('.hud-date')).toContainText('2026');
    await expect(page).not.toHaveURL(/explore=/);
  });
  expect(problems).toEqual([]);
});

test('a visitor who wandered from Ancient Australia fits the topic and is back at its age, the bar over its time (#729, #1078)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given Ancient Australia, left for 250 million years ago', async () => {
    await page.goto('./?explore=ancient-australia&ma=250&scale=all&cam=-46,122,3&layers=plates');
    await expect(page.locator('.hud-date')).toHaveText('250 million years ago');
  });
  await test.step('When they fit the topic', async () => {
    await page.getByRole('button', { name: /^Fit this topic/ }).click();
  });
  await test.step('Then its age is back, and Fit goes until they leave again', async () => {
    await expect(page.locator('.hud-date')).toHaveText('100 million years ago');
    await expect(page.getByRole('button', { name: /^Fit this topic/ })).toBeHidden();
    await expect(page.locator('.explore-context')).toContainText('Ancient Australia');
  });
  await test.step('And the bar shows its 120 to 80 million years, and a tenth more each side', async () => {
    await expect(page).toHaveURL(/dw=124(,|%2C)76/);
    const bar = page.getByRole('navigation', { name: 'Deep time' });
    await expect(bar.getByTestId('scale-start')).toHaveText('124 Ma');
    await expect(bar.getByTestId('scale-end')).toHaveText('76 Ma');
  });
  expect(problems).toEqual([]);
});

test('arriving at Ancient Australia fits the bar to its time; a swipe slides it, and Fit brings it back (#749)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  const fit = page.getByRole('button', { name: /^Fit this topic/ });
  await test.step('Given a link naming only Ancient Australia', async () => {
    await page.goto('./?explore=ancient-australia');
    await expect(page.locator('.hud-date')).toHaveText('100 million years ago');
  });
  await test.step('Then the bar is fitted to its 120 to 80 million years on arrival, and Fit is not offered', async () => {
    await expect(page).toHaveURL(/dw=124,76/);
    await expect(bar.getByTestId('scale-start')).toHaveText('124 Ma');
    await expect(fit).toBeHidden();
  });
  await test.step('When they swipe the bar sideways, towards today', async () => {
    // A quarter of the track: the 48-million-year window slides about 12 million years, leaving
    // the moment, 24 million years in, inside it. Sized from the track rather than in pixels,
    // as the browser divides a wheel's pixels by the screen's density: two 60 px swipes slid
    // the window 13 million years at a phone's density but 35 at one pixel per point, taking
    // the moment out of it.
    const track = bar.locator('.deep-track');
    const box = await track.boundingBox();
    if (box === null) throw new Error('no track');
    await track.hover();
    await page.mouse.wheel(box.width / 4, 0);
  });
  await test.step('Then the window slides, its width kept, the moment kept, and Fit is offered', async () => {
    await expect(page).not.toHaveURL(/dw=124,76/);
    await expect(page.locator('.hud-date')).toHaveText('100 million years ago');
    const shown = new URL(page.url()).searchParams.get('dw') ?? '';
    const [oldest = 0, youngest = 0] = shown.split(',').map(Number);
    expect(oldest).toBeLessThan(124);
    expect(oldest - youngest).toBeCloseTo(48, 0);
    await expect(fit).toBeVisible();
  });
  await test.step('When they fit the topic, Then the window is back; Back returns the slid one', async () => {
    const slid = new URL(page.url()).searchParams.get('dw');
    await fit.click();
    await expect(page).toHaveURL(/dw=124,76/);
    await expect(fit).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`dw=${String(slid)}`));
  });
  expect(problems).toEqual([]);
});

test('from a crater’s card, a related discovery goes to the Earth when it struck, and Back returns (#731)', async ({
  page,
}) => {
  await stubWikimedia(page);
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given Chicxulub on today’s globe', async () => {
    await page.goto('./?t=2024-04-08T18:17Z&layers=impacts&cam=21.3,-89.5,3');
    await globeRendered(page);
  });
  await test.step('When they open its card, Then Related says where it goes', async () => {
    await page.getByRole('button', { name: 'Chicxulub: details' }).click();
    const related = card.getByRole('region', { name: 'Related' });
    await expect(related).toContainText('Goes to 66 million years ago');
    await related.getByRole('button', { name: 'Earth when it struck' }).click();
  });
  await test.step('Then the Earth of 66 million years ago is shown, and Back returns to 2024', async () => {
    await expect(card).toBeHidden();
    await expect(page.locator('.hud-date')).toHaveText('66 million years ago');
    await page.goBack();
    await expect(page.locator('.hud-date')).toContainText('2024');
  });
  expect(problems).toEqual([]);
});

test('a reader goes to a time by typing it: a year, then an age, each in its range, and Back returns (#730) @mobile', async ({
  page,
}) => {
  // 16–25 s on CI's passing runs, mobile: a busy runner took it past 30 s (#1216).
  test.slow();
  const problems = collectProblems(page);
  const go = async (text: string): Promise<void> => {
    await page.locator('.hud-date-button').click();
    const dialog = page.getByRole('dialog', { name: 'Go to a time' });
    await dialog.getByRole('textbox', { name: 'A year or an age' }).fill(text);
    await dialog.getByRole('button', { name: 'Go' }).click();
  };
  await test.step('Given today on the globe', async () => {
    await page.goto('./?t=2026-03-15T12:00Z&cam=40,12,3');
    await globeRendered(page);
  });
  await test.step('When they go to 44 BCE, Then the years show it, on their day', async () => {
    await go('44 BCE');
    await expect(page.locator('.hud-date')).toHaveText(/^15 March 44 BCE$/);
  });
  await test.step('When they type what cannot be read, Then it says why and goes nowhere', async () => {
    await go('-44');
    await expect(page.getByRole('alert')).toContainText('write 44 BCE');
    await expect(page.locator('.hud-date')).toHaveText(/44 BCE/);
    await page.keyboard.press('Escape');
  });
  await test.step('When they go to 100 Ma, Then the 540 Myr range shows it', async () => {
    await go('100 Ma');
    await expect(page.locator('.hud-date')).toHaveText('100 million years ago');
    await expect(page).toHaveURL(/ma=100/);
  });
  await test.step('When they go Back, Then 44 BCE is back', async () => {
    await page.goBack();
    await expect(page.locator('.hud-date')).toHaveText(/44 BCE/);
  });
  expect(problems).toEqual([]);
});

test('a link to a destination opens its view, and the link keeps naming it (#726)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given a link naming only Human origins', async () => {
    await page.goto('./?explore=human-origins');
  });
  await test.step('Then it opens the ice ages at the first Homo sapiens, the finds on', async () => {
    await expect(page.locator('.hud-date')).toHaveText('315,000 years ago');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-humans', /^[1-9]\d*$/);
    await expect(page).toHaveURL(/ma=0\.315/);
    await expect(page).toHaveURL(/explore=human-origins/);
  });
  expect(problems).toEqual([]);
});

test('a historian follows the eclipses seen from one empire @acceptance', async ({ page }) => {
  // Two loads of the eclipses and the empires: up to 29 s on CI's busier runners (#1246).
  test.slow();
  const problems = collectProblems(page);
  const seen = page.getByLabel('Eclipses seen from', { exact: true });
  await test.step('Given the globe in 763 BCE', async () => {
    await page.goto('./?t=-762-06-15T12:00&cam=35,43,3&layers=eclipses');
    await globeRendered(page);
  });
  await test.step('When they turn on states and empires and pick Assyria', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'States and empires' }).check();
    await page.keyboard.press('Escape');
    await seen.selectOption('Neo-Assyrian Empire');
  });
  await test.step('Then the eclipses seen from there are marked', async () => {
    await expect(page).toHaveURL(/seen=Neo-Assyrian\+Empire/);
    await expect(page.getByTestId('seen-status')).toHaveText(/^[1-9]\d* of \d+ seen$/);
  });
  await test.step('When they step to the next one seen from there', async () => {
    await page.getByRole('button', { name: 'Next eclipse seen from there' }).click();
  });
  await test.step('Then an eclipse is picked, and the link holds it all', async () => {
    await expect(page).toHaveURL(/sel=(lunar|solar):/);
    const link = page.url();
    await page.goto(link);
    await globeRendered(page);
    await showYearControls(page);
    await expect(seen).toHaveValue('Neo-Assyrian Empire');
    await expect(page).toHaveURL(/layers=[a-z,]*empires/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-empires', /^[1-9]\d*$/);
  });
  expect(problems).toEqual([]);
});

test('a reader travels into the ice ages and back to the day they left @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given a reader at the 2024 eclipse', async () => {
    await page.goto('./?t=2024-04-08T18:17&sel=solar:2024-04-08');
    await globeRendered(page);
  });
  await test.step('When they pick the ice ages, which open at their oldest, go to 21,000 years ago and play', async () => {
    await pickSpan(page, 'Ice ages');
    await expect(page.locator('.hud-date')).toHaveText('2,600,000 years ago');
    await page.getByRole('slider', { name: 'Thousands of years ago' }).fill('-21');
    await expect(page.locator('.hud-date')).toHaveText('21,000 years ago');
    await page.getByRole('button', { name: 'Play' }).click();
  });
  await test.step('Then time runs to the present and stops there', async () => {
    // A slow machine runs fewer frames a second, so the trip can take a while.
    await expect(page.locator('.hud-date')).toHaveText('Today', { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  });
  await test.step('When they go back to the years', async () => {
    await pickSpan(page, 'Holocene');
  });
  await test.step('Then the day and the eclipse they left are there', async () => {
    await expect(page.locator('.hud-date')).toHaveText('8 April 2024 CE');
    await expect(page).toHaveURL(/sel=solar:2024-04-08/);
    await expect(page).not.toHaveURL(/ma=/);
  });
  expect(problems).toEqual([]);
});

test(
  'a link someone shares opens exactly what they saw @acceptance @mobile',
  LIVE,
  async ({ page }) => {
    const problems = collectProblems(page);
    const shared =
      './?t=-584-05-28T14:26&sel=solar:-0584-05-28&layers=lunar,solar,empires&borders=both';
    await test.step('Given a link to the eclipse of Thales with both sources of borders', async () => {
      await page.goto(shared);
      await globeRendered(page);
    });
    await test.step('Then the eclipse, its history and both sources of borders show', async () => {
      await expect(page.locator('.famous-card-title')).toHaveText('The eclipse of Thales');
      await expect(page.getByTestId('globe')).toHaveAttribute('data-empires', /^[1-9]\d*$/);
      await expect(page.getByTestId('globe')).toHaveAttribute('data-ohm-borders', /^[1-9]\d*$/);
      await openLayers(page);
      await expect(page.getByLabel('Borders from')).toHaveValue('both');
    });
    expect(problems).toEqual([]);
  },
);

test('from anywhere, the name leads back to the start', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given deep time, 66 million years ago, with layers on', async () => {
    await page.goto('./?ma=66&layers=temperature,impacts');
    await globeRendered(page);
  });
  await test.step('When they follow the name at the top', async () => {
    await page.getByRole('link', { name: 'histeclipse' }).click();
  });
  await test.step('Then they are back at the start, today on the globe, welcomed if this is their first visit', async () => {
    await expect(page.getByTestId('welcome')).toBeVisible();
    await expect(page).not.toHaveURL(/ma=66/);
    await expect(page).not.toHaveURL(/temperature/);
  });
  expect(problems).toEqual([]);
});

test('far out, the planets’ orbits are drawn round the Sun, can be hidden, and go as the view comes back in @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const orbits = page.getByRole('button', { name: 'Orbits', exact: true });
  await test.step('Given Earth close up, where orbits mean nothing', async () => {
    await page.goto('./?t=2024-04-08T18:17');
    await globeRendered(page);
    await expect(orbits).toBeHidden();
  });
  await test.step('When they look from far out, beyond Mars', async () => {
    await page.goto('./?t=2024-04-08T18:17&cam=80.0000,0.0000,300000.00');
    await globeRendered(page);
  });
  await test.step('Then Earth’s and the seven other planets’ are drawn, with no layer on', async () => {
    await expect(orbits).toBeVisible();
    await expect(orbits).toHaveAttribute('aria-pressed', 'true');
    await expect(globe).toHaveAttribute('data-orbits', '8', { timeout: 30_000 });
    await expect(page).not.toHaveURL(/layers=[a-zA-Z,]*orbits/);
  });
  await test.step('When they hide them, the link keeps it, and a second press brings them back', async () => {
    await orbits.click();
    await expect(orbits).toHaveAttribute('aria-pressed', 'false');
    await expect(globe).toHaveAttribute('data-orbits', 'off');
    await expect(page).toHaveURL(/orbits=off/);
    await page.reload();
    await globeRendered(page);
    await expect(orbits).toHaveAttribute('aria-pressed', 'false');
    await expect(globe).not.toHaveAttribute('data-orbits', '8');
    await orbits.click();
    await expect(globe).toHaveAttribute('data-orbits', '8', { timeout: 30_000 });
    await expect(page).not.toHaveURL(/orbits=off/);
  });
  await test.step('When they go back to Earth close up, the orbits go and so does the button', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=lunar,solar,orbits&cam=20.0000,0.0000,3.00');
    await globeRendered(page);
    await expect(orbits).toBeHidden();
    await expect(globe).not.toHaveAttribute('data-orbits', '8');
  });
  expect(problems).toEqual([]);
});

test('links made before one time bar still open what they showed', async ({ page }) => {
  const problems = collectProblems(page);
  await test.step('Given a deep-time link with layers since retired', async () => {
    await page.goto('./?ma=66&scale=all&layers=temperature,terminator,places');
    await globeRendered(page);
  });
  await test.step('Then it opens on its span and moment, with its layer, the retired ones dropped', async () => {
    await expect(page.locator('.hud-date')).toHaveText('66 million years ago');
    await expect(spanPreset(page, '540 Myr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/layers=[a-z,]*temperature/);
    await expect(page).not.toHaveURL(/terminator|places/);
  });
  await test.step('When a link to the ice ages is opened', async () => {
    await page.goto('./?ma=0.021&scale=ice');
    await globeRendered(page);
  });
  await test.step('Then it opens there too', async () => {
    await expect(page.locator('.hud-date')).toHaveText('21,000 years ago');
    await expect(spanPreset(page, 'Ice ages')).toHaveAttribute('aria-pressed', 'true');
  });
  expect(problems).toEqual([]);
});

async function zoomStop(page: Page, label: string, touch: boolean): Promise<void> {
  const rail = page.getByRole('group', { name: 'Zoom', exact: true });
  const stop = rail.getByRole('button', { name: label });
  if (touch) {
    // The names may have faded while looking around. Scroll over the rail to
    // reveal them without moving the camera away from the object in view. Where frames are slow
    // they can fade again before the tap: reveal them again.
    await expect(async () => {
      await rail.getByRole('slider', { name: 'Distance' }).hover();
      await page.mouse.wheel(0, 60);
      await expect(stop).toHaveCSS('opacity', '1', { timeout: 2000 });
      await stop.tap({ timeout: 2000 });
    }).toPass();
  } else await stop.click();
}

test('zooming out from Sagittarius A* reaches the observable universe @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  await page.route('**/histeclipse-universe/**', async (route) => {
    const file = route.request().url().split('/').at(-1);
    const available = file === 'manifest.json' || file === 'landmarks.json';
    await route.fulfill({
      status: available ? 200 : 404,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: available ? readFileSync('e2e/fixtures/universe/' + file) : '{}',
    });
  });
  const globe = page.getByTestId('globe');
  await page.goto('./?t=2024-05-08T12:00&cam=0,-115,3');
  await globeRendered(page);
  await zoomStop(page, 'Zoom to Out of the Milky Way', isMobile);
  // The stop is as far out as fills this screen with the Galaxy (#2331).
  await expect(globe).toHaveAttribute('data-distance', /^(2\.[3-9]|[34]\.)\d*e\+14$/);
  await page.getByTestId('galaxy-labels').getByText('Sagittarius A*').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(globe).toHaveAttribute('data-framed', 'centre');
  await expect(page).toHaveURL(/centre=sgra/);
  await page.keyboard.press('Escape');
  // The black hole's own ruler ends at the Milky Way; the Galaxy's goes on from there.
  await zoomStop(page, 'Zoom to Out of the Milky Way', isMobile);
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await zoomStop(page, 'Zoom to The observable universe', isMobile);
  await expect(globe).toHaveAttribute('data-distance', '2.60e+20');
  await expect(page.locator('.distant-pin')).toHaveCount(16);
  await expect(page.locator('.distant-pin:visible').first()).toBeVisible();
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(page).not.toHaveURL(/centre=/);
  await expect(page.getByTestId('centre-labels').getByText('Sagittarius A*')).toBeHidden();
});

test('the way back to Earth, on the zoom, leaves the telescope view of Sagittarius A* @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow(); // The black hole's lens runs on software WebGL in CI.
  // On a wide screen, one where the date panel reaches past the middle.
  await page.setViewportSize(isMobile ? { width: 360, height: 640 } : { width: 1200, height: 800 });
  await page.goto('./?centre=eht&cam=29,86,56000');
  await globeRendered(page);
  const globe = page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-framed', 'centre');
  const rail = page.getByRole('group', { name: 'Zoom', exact: true });
  const home = rail.getByRole('button', { name: 'Back to Earth' });
  // Beside where the view came from, on the smallest phones too.
  const [chip, button, panel] = [
    await page.locator('.galaxy-visit').boundingBox(),
    await home.boundingBox(),
    await page.locator('.hud').boundingBox(),
  ];
  if (chip === null || button === null || panel === null) throw new Error('No way back');
  expect(chip.x + chip.width).toBeLessThan(button.x);
  // And beside the date panel's buttons or under them, never over them.
  expect(chip.x >= panel.x + panel.width || chip.y >= panel.y + panel.height).toBe(true);
  // Each distance said as one from Earth, until the flight lands, is the one it lands at.
  const said = await rail.getByRole('slider', { name: 'Distance' }).evaluateHandle((slider) => {
    const words = new Set<string>();
    new MutationObserver(() => {
      const now = slider.getAttribute('aria-valuetext') ?? '';
      if (now.endsWith('from Earth')) words.add(now);
    }).observe(slider, { attributeFilter: ['aria-valuetext'] });
    return words;
  });
  await home.click();
  await expect(globe).toHaveAttribute('data-framed', 'earth');
  await expect(page.getByTestId('zoom-readout')).toHaveText('29,000 km');
  expect(await said.evaluate((words) => [...words])).toEqual(['29,000 km from Earth']);
  await expect(page).not.toHaveURL(/centre=/);
});

test('a rail at the side shows how far out the view is, and that the planets are a tap away', async ({
  page,
}, info) => {
  // A long glide, timed by frames: see the wait below.
  test.slow();
  const problems = collectProblems(page);
  const rail = page.getByRole('group', { name: 'Zoom' });
  const globe = page.getByTestId('globe');
  await test.step('Given Earth on the globe', async () => {
    // A track too short for its names hides them (#979, #980), and then there is no name to
    // tap beside. Pixel 7's 839 px leave the rail just enough room on a Mac's fonts but not on
    // Linux's taller ones, so this phone is a common taller one.
    if (info.project.name === 'mobile') await page.setViewportSize({ width: 412, height: 915 });
    await page.goto('./?t=2024-04-08T18:17&cam=20,0,4.5');
    await globeRendered(page);
  });
  await test.step('Then the rail names its stops out to the planets, and how far the view is', async () => {
    await expect(rail).toBeVisible();
    await expect(
      rail.getByRole('button', { name: 'Zoom to The inner planets, around the Sun' }),
    ).toBeVisible();
    await expect(page.getByTestId('zoom-readout')).toHaveText('29,000 km');
  });
  await test.step('When they tap the Planets label', async () => {
    await zoomStop(
      page,
      'Zoom to The inner planets, around the Sun',
      info.project.name === 'mobile',
    );
  });
  await test.step('Then the view glides out until the planets show, and the link keeps it', async () => {
    // The glide is timed by the frames, and the 120 Hz project's clock moves 1/120 s a frame
    // whatever the real time: on a loaded machine frames come slowly, so it can take a while.
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},60000\.00/, { timeout: 45_000 });
    await expect(globe).toHaveAttribute('data-planets', 'on');
    await expect(page.getByTestId('zoom-readout')).toHaveText('2.6 AU');
  });
  await test.step('When they zoom in a step', async () => {
    await rail.getByRole('button', { name: 'Zoom in' }).click();
  });
  await test.step('Then the view comes nearer', async () => {
    await expect
      .poll(() => Number(new URL(page.url()).searchParams.get('cam')?.split(',')[2]), {
        timeout: 20_000,
      })
      .toBeLessThan(20_000);
  });
  await test.step('And in deep time, where the planets are left out, the zoom goes, the span’s layers staying (#1156)', async () => {
    await pickSpan(page, '540 Myr');
    await expect(rail.getByRole('button', { name: 'Zoom in' })).toBeHidden();
    await showLayerRail(page);
    await expect(page.getByRole('group', { name: 'Layers here' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('with the Sun in focus, the rail measures from the Sun and leads back to Earth', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const rail = page.getByRole('group', { name: 'Zoom' });
  const globe = page.getByTestId('globe');
  await test.step('Given the Sun close up', async () => {
    await page.goto('./?t=2024-04-08T18:17&cam=10,20,4&focus=sun');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-focus', 'sun');
  });
  await test.step('Then the rail names the Sun’s stops and reads from the Sun', async () => {
    await expect(rail.getByRole('button', { name: 'Zoom to The whole Sun' })).toBeAttached();
    // Smaller screens thin out the closest labels. The stop remains on the slider.
    await expect(
      rail.getByRole('button', { name: 'Zoom to Out to Saturn', includeHidden: true }),
    ).toBeAttached();
    await expect(page.getByTestId('zoom-readout')).toHaveText('2,800,000 km');
    await expect(page.getByRole('slider', { name: 'Distance' })).toHaveAttribute(
      'aria-valuetext',
      '2,800,000 km from the Sun',
    );
  });
  await test.step('When they take the way back to Earth', async () => {
    await rail.getByRole('button', { name: 'Back to Earth' }).click();
  });
  await test.step('Then Earth is in focus again, and the way back goes', async () => {
    await expect(globe).toHaveAttribute('data-focus', 'earth');
    await expect(rail.getByRole('button', { name: 'Back to Earth' })).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('away from Earth, the bar speaks of the body in view, and Earth’s own parts rest', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const body = page.getByTestId('body-bar');
  await test.step('Given Earth, with an eclipse year’s list and the ways of life on', async () => {
    await page.goto('./?t=2026-01-10T12:00&layers=lunar,solar,ways');
    await globeRendered(page);
  });
  await test.step('Then the bar is Earth’s: no body line, the year’s eclipses listed', async () => {
    await expect(body).toBeHidden();
    await expect(page.getByRole('list', { name: 'Eclipses this year' })).toBeVisible();
  });
  await test.step('When they look at Jupiter, at opposition that day', async () => {
    await page.goto('./?t=2026-01-10T12:00&cam=10,20,4&focus=jupiter&layers=lunar,solar,ways');
    await globeRendered(page);
  });
  await test.step('Then the bar says where Jupiter is, and the eclipses and ways of life rest', async () => {
    await expect(body).toContainText('Jupiter');
    await expect(page.getByTestId('body-facts')).toHaveText(
      /^4\.2\d AU from Earth, 5\.2\d from the Sun · 100% lit, magnitude −2\.\d · in the evening sky, 1(79|80)° east of the Sun$/,
    );
    await expect(page.getByRole('list', { name: 'Eclipses this year' })).toBeHidden();
    await expect(page.getByTestId('ways-legend')).toBeHidden();
    await expect(page.getByRole('slider', { name: /^Year in the / })).toBeHidden();
    await expect(page.getByRole('slider', { name: 'Day in Jupiter’s cycle' })).toBeVisible();
  });
  await test.step('And the date panel leaves out Earth’s spans, its layers and the Moon from Earth', async () => {
    await expect(page.getByRole('group', { name: 'Time range presets' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Layers', exact: true })).toBeHidden();
    const views = await viewpoints(page);
    await expect(views.getByRole('button', { name: 'Moon from Earth' })).toBeHidden();
    await expect(views.getByRole('button', { name: 'Earth from Jupiter' })).toBeVisible();
  });
  await test.step('When they look at the Moon on a full-Moon day', async () => {
    await page.goto('./?t=2025-11-05T12:00&cam=0,180,3&focus=moon&layers=eclipses');
    await globeRendered(page);
  });
  await test.step('Then the bar gives its phase and distance, the year’s eclipses, and its book opens the sources', async () => {
    await expect(page.getByTestId('body-facts')).toHaveText(
      /^Full Moon, 100% lit · 357,000 km from Earth$/,
    );
    // The Moon keeps the year's eclipses, but not Earth's spans.
    await expect(page.getByRole('list', { name: 'Eclipses this year' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Time range presets' })).toBeHidden();
    const views = await viewpoints(page);
    await expect(views.getByRole('button', { name: 'Moon from Earth' })).toBeVisible();
    await body.getByRole('button', { name: 'Why: Sun, Moon and planets' }).click();
    await expect(page.getByRole('dialog', { name: 'Sun, Moon and planets' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('away from Earth the bar runs over the body’s own cycle, and Earth’s years come back on Earth', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const chapters = page.locator('.history-lane').getByRole('group', { name: 'Geological periods' });
  const years = page.getByRole('slider', { name: /^Year in the / });
  const cycle = page.getByRole('group', { name: 'Mars’s cycle, as seen from Earth' });
  await test.step('Given Earth in the years', async () => {
    await page.goto('./?t=2025-01-10T12:00');
    await globeRendered(page);
  });
  await test.step('Then the Holocene’s chapters are under the slider', async () => {
    await expect(chapters.getByText('Meghalayan')).toBeVisible();
  });
  await test.step('When they look at Mars', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=10,20,4&focus=mars');
    await globeRendered(page);
  });
  await test.step('Then the bar runs from conjunction to conjunction, opposition between', async () => {
    await expect(years).toBeHidden();
    await expect(cycle.getByRole('slider', { name: 'Day in Mars’s cycle' })).toBeVisible();
    const moments = cycle.getByRole('listitem');
    await expect(moments).toHaveText([
      /^Behind the Sun 18 Nov 2023 CE$/,
      /^Opposite the Sun 16 Jan 2025 CE$/,
      /^Behind the Sun 9 Jan 2026 CE$/,
    ]);
    await expect(cycle.getByRole('button', { name: /^Behind the Sun 18 Nov/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
  await test.step('When they tap opposition', async () => {
    await cycle.getByRole('button', { name: /^Opposite the Sun/ }).click();
  });
  await test.step('Then the date is that day, and Mars stands opposite the Sun', async () => {
    await expect(page).toHaveURL(/t=2025-01-16T/);
    // Opposite in longitude; Mars stands a few degrees off the ecliptic, so not quite 180°.
    await expect(page.getByTestId('body-facts')).toHaveText(/, 17\d° (east|west) of the Sun$/);
    await expect(cycle.getByRole('button', { name: /^Opposite the Sun/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
  await test.step('When they play the cycle, the days go by, and stop when asked', async () => {
    await cycle.getByRole('button', { name: 'Play the cycle' }).click();
    await expect(page).not.toHaveURL(/t=2025-01-16T/, { timeout: 15_000 });
    await cycle.getByRole('button', { name: 'Stop the cycle' }).click();
    await expect(cycle.getByRole('button', { name: 'Play the cycle' })).toBeVisible();
  });
  await test.step('When they look at the Sun, the bar is Earth’s year', async () => {
    await page.goto('./?t=2025-03-01T12:00&focus=sun&cam=-17.2,-134.2,4');
    await globeRendered(page);
    const year = page.getByRole('group', { name: 'Earth’s year around the Sun' });
    await expect(year.getByRole('listitem')).toHaveText([
      /^Earth nearest the Sun 4 Jan 2025 CE$/,
      /^Earth farthest from the Sun 3 Jul 2025 CE$/,
      /^Earth nearest the Sun 3 Jan 2026 CE$/,
    ]);
    await expect(chapters).toBeHidden();
  });
  await test.step('When they go back to Earth, the years and their chapters come back', async () => {
    await page.goto('./?t=2025-01-10T12:00');
    await globeRendered(page);
    await expect(years).toBeVisible();
    await expect(chapters.getByText('Meghalayan')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('from any planet the reader can look back at Earth, and see what it looks like there', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await test.step('Given Earth in focus', async () => {
    await page.goto('./?t=2026-01-10T12:00Z&cam=10,20,3');
    await globeRendered(page);
  });
  await test.step('Then the third viewpoint looks at Earth from the Moon', async () => {
    await expect(
      (await viewpoints(page)).getByRole('button', { name: 'Earth from Moon', exact: true }),
    ).toBeVisible();
  });
  await test.step('When they go to Jupiter, at opposition that day, and look back', async () => {
    await page.goto('./?t=2026-01-10T12:00Z&cam=10,20,3&focus=jupiter');
    await globeRendered(page);
    await pickView(page, 'Earth from Jupiter');
  });
  await test.step('Then Earth is marked, in front of the Sun, with how it looks from there', async () => {
    await expect(page).toHaveURL(/view=earth-from-here/);
    await expect(page.getByTestId('body-bar')).toContainText('Earth, seen from Jupiter');
    await expect(page.getByTestId('body-facts')).toHaveText(
      /^4\.2\d AU away, 4\.\d″ across, 0% lit · 0° from the Sun, in its glare · the Moon at most 1\d\d″ from it$/,
    );
    await expect(page.getByTestId('body-picture')).toContainText('Pale Blue Dot');
    // Marked once the flight to the viewpoint lands: the flight is timed by frames, and the
    // 120 Hz project's clock moves a frame at a time, slowly on a runner drawing in software.
    await expect(page.locator('.space-marker', { hasText: 'Earth' }).first()).toBeVisible({
      timeout: 30_000,
    });
  });
  await test.step('When they orbit Jupiter again', async () => {
    await pickView(page, 'Orbit');
  });
  await test.step('Then the bar speaks of Jupiter once more', async () => {
    await expect(page).not.toHaveURL(/view=/);
    await expect(page.getByTestId('body-bar')).toContainText('Jupiter');
    await expect(page.getByTestId('body-bar')).not.toContainText('Earth, seen from');
  });
  expect(problems).toEqual([]);
});

test('close up, Earth and the planets fetch a sharper map; from afar, nothing extra', async ({
  page,
}, info) => {
  const sharp: string[] = [];
  page.on('request', (request) => {
    if (/-(8192|4096|3600)\.jpg$/.test(request.url())) sharp.push(request.url());
  });
  const globe = page.getByTestId('globe');
  await test.step('Given Earth at the usual distance', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&cam=31,31,3');
    await globeRendered(page);
  });
  await test.step('Then no sharper map is fetched', async () => {
    await expect(globe).not.toHaveAttribute('data-sharp');
    expect(sharp).toEqual([]);
  });
  await test.step('When they come close over the Nile', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&cam=31,31,1.1');
    await globeRendered(page);
  });
  await test.step('Then Earth’s sharper map is fetched once, smaller on a phone', async () => {
    await expect(globe).toHaveAttribute('data-sharp', 'earth', { timeout: 30_000 });
    const size = info.project.name === 'mobile' ? '4096' : '(4096|8192)';
    expect(sharp).toHaveLength(1);
    expect(sharp[0]).toMatch(new RegExp(`earth-blue-marble-${size}\\.jpg$`));
  });
  await test.step('When they come close to Mars', async () => {
    await page.goto('./?t=2026-01-10T12:00Z&focus=mars&cam=0,120,1.5');
    await globeRendered(page);
  });
  await test.step('Then it wears its sharper map', async () => {
    await expect(globe).toHaveAttribute('data-sharp', /mars/, { timeout: 30_000 });
    expect(sharp.some((url) => url.endsWith('planets/mars-4096.jpg'))).toBe(true);
  });
});

test('close up, a planet wears its mission’s map, captioned and credited', async ({ page }) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const picture = page.getByTestId('body-picture');
  await test.step('Given Mars in view, close up', async () => {
    await page.goto('./?t=2026-01-10T12:00&cam=10,20,4&focus=mars');
    await globeRendered(page);
  });
  await test.step('Then it wears the Viking orbiters’ map, and the bar says what and whose it is', async () => {
    await expect(globe).toHaveAttribute('data-planet-map', 'mars', { timeout: 30_000 });
    await expect(picture).toHaveText(
      'Pictured: the Viking orbiters’ colour mosaic of the whole planet, from images of 1976–80. NASA/JPL/USGS.',
    );
  });
  await test.step('When they open Sources', async () => {
    await openSources(page);
  });
  await test.step('Then the close-up maps are listed first, with the bodies’ positions', async () => {
    const list = page.getByTestId('sources-list');
    await expect(list.locator('.why-row-title').first()).toHaveText(
      'The Moon and planets close up',
    );
    await list.getByRole('button', { name: 'Why: The Moon and planets close up' }).click();
    const sheet = page.getByRole('dialog', { name: 'The Moon and planets close up' });
    await expect(sheet.getByRole('link', { name: 'Viking colour mosaic of Mars' })).toHaveAttribute(
      'href',
      'https://astrogeology.usgs.gov/search/map/mars_viking_global_color_mosaic_925m',
    );
  });
  await test.step('When they look at Venus instead', async () => {
    await page.goto('./?t=2026-01-10T12:00&cam=10,20,4&focus=venus');
    await globeRendered(page);
  });
  await test.step('Then the bar says why it shows only cloud, and no map is fetched', async () => {
    await expect(picture).toContainText('From space the clouds hide the ground');
    await expect(globe).not.toHaveAttribute('data-planet-map');
  });
  expect(problems).toEqual([]);
});

test.describe('a first visit from Sydney', () => {
  test.use({ timezoneId: 'Australia/Sydney' });

  test('opens over the reader’s region, from the browser’s time zone', async ({ page }, info) => {
    test.skip(info.project.name === 'desktop-120hz', 'about the time zone, not frames');
    const problems = collectProblems(page);
    await test.step('Given a first visit, from a browser set to Sydney’s time zone', async () => {
      await page.goto('./');
      await globeRendered(page);
    });
    await test.step('Then the globe turns to face Australia', async () => {
      const cam = (index: number) => () =>
        Number(new URL(page.url()).searchParams.get('cam')?.split(',')[index]);
      await expect.poll(cam(0), { timeout: 15_000 }).toBeCloseTo(-33.9, 0);
      await expect.poll(cam(1), { timeout: 15_000 }).toBeCloseTo(151.2, 0);
    });
    expect(problems).toEqual([]);
  });

  test('a link with its own view still opens where it points', async ({ page }) => {
    await page.goto('./?t=2024-04-08T18:17&cam=20,0,4.5');
    await globeRendered(page);
    // A while for anything that would move the camera to do so: the link's view must stay.
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(/cam=20\.0000,0\.0000,4\.50/);
  });
});

test('a first visit from a browser in UTC keeps the usual first view', async ({ page }) => {
  await page.goto('./?t=2024-04-08T18:17');
  await globeRendered(page);
  // A while for anything that would move the camera to do so: the first view must stay.
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/cam=20\.0000,0\.0000,/);
});

test('close up on Venus, the Light switch shows the ground beneath its clouds, by radar', async ({
  page,
}) => {
  // A planet after another, each a map fetched: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const light = page.getByTestId('planet-light');
  await test.step('Given Venus close up', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=venus&cam=10,0,2.6');
    await expect(globe).toHaveAttribute('data-focus', 'venus', { timeout: 30_000 });
  });
  await test.step('Then it shows its cloud tops, as from space', async () => {
    await expect(light.getByRole('button', { name: /^Cloud tops/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText(/^Pictured: the cloud tops/)).toBeVisible();
  });
  await test.step('When they pick the ground, by radar', async () => {
    await light.getByRole('button', { name: /^Ground, by radar/ }).click();
  });
  await test.step('Then Magellan’s map wraps Venus, and the link keeps it', async () => {
    await expect(globe).toHaveAttribute('data-planet-map', 'venus', { timeout: 30_000 });
    await expect(page).toHaveURL(/[?&]light=radar/);
    await expect(page.getByText(/Magellan’s radar mapped it/)).toBeVisible();
    // Its colours keyed to heights, as USGS's legend gives them.
    const key = page.getByTestId('colour-key');
    await expect(key).toContainText('−2');
    await expect(key).toContainText('+10 km');
    await expect(key).toContainText('Height above a radius of 6,051 km');
    await expect(key).toContainText('USGS Astrogeology’s legend');
  });
  await test.step('When they go back to the cloud tops, the link forgets the radar', async () => {
    await light.getByRole('button', { name: /^Cloud tops/ }).click();
    await expect(page).not.toHaveURL(/light=/);
    await expect(page.getByTestId('colour-key')).toBeHidden();
  });
  await test.step('And Mercury’s switch shows its enhanced colour, Jupiter’s its 2024 clouds', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=mercury&cam=10,0,2.6&light=minerals');
    await expect(globe).toHaveAttribute('data-planet-map', 'mercury', { timeout: 30_000 });
    await expect(light.getByRole('button', { name: /^Enhanced colour/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // Its colours keyed to kinds of rock, each read at a place known for it.
    const rocks = page.getByTestId('colour-key');
    await expect(rocks).toContainText('Smooth volcanic plains (Borealis Planitia)');
    await expect(rocks).toContainText('Dark, low-reflectance material');
    await page.goto('./?t=2024-06-01T12:00&focus=jupiter&cam=10,0,2.6&light=recent');
    await expect(globe).toHaveAttribute('data-planet-map', 'jupiter', { timeout: 30_000 });
    await expect(light.getByRole('button', { name: /^In 2024/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(
      page.getByText(/Hubble’s map of the cloud tops on 19–20 November 2024/),
    ).toBeVisible();
  });
  await test.step('And Mars’s switch shows the height of its ground, by laser', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=mars&cam=10,0,2.6&light=height');
    await expect(globe).toHaveAttribute('data-planet-map', 'mars', { timeout: 30_000 });
    await expect(light.getByRole('button', { name: /^Height/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText(/Mars Global Surveyor’s laser altimeter/)).toBeVisible();
    // Keyed from Hellas's depths to Olympus Mons, measured against MOLA's heights.
    const key = page.getByTestId('colour-key');
    await expect(key).toContainText('−4');
    await expect(key).toContainText('+20 km');
    await expect(key).toContainText('Height above the areoid');
    await expect(key).toContainText('measured against MOLA heights');
  });
  await test.step('And Saturn, with one way only, has no Light switch', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=saturn&cam=10,0,2.6');
    await expect(globe).toHaveAttribute('data-focus', 'saturn', { timeout: 30_000 });
    await expect(light).toBeHidden();
    // Its rings as measured: Voyager's optical depths, Cassini's colour (#336).
    await expect(globe).toHaveAttribute('data-rings', 'measured', { timeout: 30_000 });
  });
  expect(problems).toEqual([]);
});

test('Jupiter’s, Saturn’s and Mars’s moons go round them, each named, gliding as the hours play', async ({
  page,
}) => {
  // Three planets, each a map fetched: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const moons = page.getByTestId('moon-names');
  const cycle = page.getByRole('group', { name: /cycle/ });
  await test.step('Given Jupiter seen from afar, its moons about it', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,40&focus=jupiter');
    await expect(globe).toHaveAttribute('data-focus', 'jupiter', { timeout: 30_000 });
  });
  await test.step('Then the Galilean moons in view are named', async () => {
    await expect(moons).toHaveAttribute('data-planet', 'jupiter');
    await expect(moons.getByText('Io', { exact: true })).toBeVisible();
    await expect(moons.getByText('Europa', { exact: true })).toBeVisible();
    // Saturn's moons are not named here.
    await expect(moons.getByText('Titan', { exact: true })).toBeHidden();
  });
  await test.step('When the cycle plays at an hour a second', async () => {
    await page.getByRole('combobox', { name: 'Time a second' }).selectOption({ label: '1 hour/s' });
    const before = await moons.getByText('Io', { exact: true }).getAttribute('style');
    await cycle.getByRole('button', { name: 'Play the cycle' }).click();
    // Then Io glides on along its orbit: its name moves with it.
    await expect(moons.getByText('Io', { exact: true })).not.toHaveAttribute(
      'style',
      before ?? '',
      {
        timeout: 15_000,
      },
    );
    await cycle.getByRole('button', { name: 'Stop the cycle' }).click();
  });
  await test.step('And Saturn’s moons are named about it, Titan among them', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,40&focus=saturn');
    await expect(globe).toHaveAttribute('data-focus', 'saturn', { timeout: 30_000 });
    await expect(moons).toHaveAttribute('data-planet', 'saturn');
    await expect(moons.getByText('Rhea', { exact: true })).toBeVisible();
    await expect(moons.getByText('Dione', { exact: true })).toBeVisible();
  });
  await test.step('And Mars’s two, Phobos and Deimos', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,10&focus=mars');
    await expect(globe).toHaveAttribute('data-focus', 'mars', { timeout: 30_000 });
    await expect(moons.getByText('Phobos', { exact: true })).toBeVisible();
  });
  await test.step('And with the orbits drawn, every moon’s orbit is drawn about its planet', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,10&focus=mars&layers=lunar,solar,orbits');
    await expect(globe).toHaveAttribute('data-focus', 'mars', { timeout: 30_000 });
    // All twenty-one: Mars's two, Jupiter's four, Saturn's eight, Uranus's five and Neptune's
    // two, not only those in view.
    await expect(globe).toHaveAttribute('data-moon-paths', '23', { timeout: 30_000 });
    await page.getByRole('button', { name: 'Orbits', exact: true }).click();
    // Without them, only the moons of the planet in view.
    await expect(globe).toHaveAttribute('data-moon-paths', '2');
  });
  await test.step('And Venus, alone with Mercury, is said to have none', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,4&focus=venus');
    await expect(globe).toHaveAttribute('data-focus', 'venus', { timeout: 30_000 });
    await expect(page.getByTestId('body-about')).toHaveText('Venus has no moons.');
  });
  expect(problems).toEqual([]);
});

test('tapping a moon’s name flies to it, and the bar tells what is known of it', async ({
  page,
  isMobile,
}) => {
  // A planet, then a flight to its moon: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const moons = page.getByTestId('moon-names');
  await test.step('Given Jupiter seen from afar, Europa named beside it', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=25,20,40&focus=jupiter');
    await expect(globe).toHaveAttribute('data-focus', 'jupiter', { timeout: 30_000 });
    await expect(moons.getByRole('button', { name: 'Europa', exact: true })).toBeVisible();
  });
  await test.step('When they tap Europa', async () => {
    await moons.getByRole('button', { name: 'Europa', exact: true }).click();
  });
  await test.step('Then the view flies to Europa, and the link keeps it', async () => {
    await expect(globe).toHaveAttribute('data-focus', 'europa', { timeout: 30_000 });
    await expect(page).toHaveURL(/[?&]focus=europa/);
  });
  await test.step('And the bar says whose moon it is, and its story: an ocean under the ice', async () => {
    await expect(page.getByTestId('body-facts')).toContainText(
      'A moon of Jupiter · 3,122 km across',
    );
    const about = page.getByTestId('body-about');
    await expect(about).toContainText('Europa was found by Galileo Galilei, January 1610.');
    await expect(about).toContainText('an ocean of salt water');
    // Wrapped in Galileo's and Voyager's map, credited.
    await expect(globe).toHaveAttribute('data-moon-map', 'europa', { timeout: 30_000 });
    await expect(page.getByTestId('body-picture')).toContainText(
      'Galileo’s and Voyager’s images, mosaicked by USGS Astrogeology',
    );
    // Its own name gives way to it; its neighbours keep theirs.
    await expect(moons.getByRole('button', { name: 'Europa', exact: true })).toBeHidden();
  });
  if (isMobile) {
    await test.step('Swipe the name down for the map, then reopen the story from the grip', async () => {
      const body = page.getByTestId('body-bar');
      const name = body.locator('.body-bar-name');
      const box = await name.boundingBox();
      if (!box) throw new Error('Missing moon name');
      await swipe(page, box.x + box.width / 2, box.y + box.height / 2, 100);
      await expect(page.getByTestId('body-about')).toBeHidden();
      await expect(page.getByRole('button', { name: 'Play the cycle' })).toBeVisible();
      await body.locator('.sheet-toggle').tap();
      await expect(page.getByTestId('body-about')).toBeVisible();
    });
  }
  await test.step('And its book opens the moons’ sources: NASA’s page on it, and the paper', async () => {
    await page
      .getByTestId('body-bar')
      .getByRole('button', { name: 'Why: Sun, Moon and planets' })
      .click();
    const sheet = page.getByRole('dialog', { name: 'The planets’ moons' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('link', { name: /NASA: Europa(?! Clipper)/ })).toBeVisible();
    await expect(sheet.getByRole('link', { name: /Kivelson et al\. 2000/ }).first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('with Spacecraft on, the craft beyond Earth orbit fly where they were, each gone to and told of', async ({
  page,
}) => {
  // Two data files and a planet theory: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('craft-names');
  // From above the Sun, the craft about it are in view: close to a world, those at it are not
  // drawn at its centre (#716).
  await test.step('Given the Solar System in January 2025, seen from above the Sun', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=66.5607,-90,600&focus=sun');
    await expect(globe).toHaveAttribute('data-focus', 'sun', { timeout: 30_000 });
  });
  await test.step('When they turn the spacecraft on', async () => {
    await page.getByRole('button', { name: 'Spacecraft', exact: true }).click();
  });
  await test.step('Then dozens of craft are in flight, and some are named', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*spacecraft/);
    await expect
      .poll(async () => Number(await globe.getAttribute('data-craft')), { timeout: 30_000 })
      .toBeGreaterThan(30);
    await expect
      .poll(async () => Number(await names.getAttribute('data-named')), { timeout: 30_000 })
      .toBeGreaterThan(0);
  });
  await test.step('When they tap a craft’s name, Then the view goes to it, saying when it set out, and credits GCAT', async () => {
    // From the keyboard: from above the Sun, a name may sit under a panel on a wide screen.
    await names.locator('.craft-name:not([hidden])').first().press('Enter');
    const story = page.getByTestId('thing');
    await expect(story).toContainText('Set out');
    await expect(story).toContainText('Path');
    await expect(story).toContainText('GCAT, Jonathan McDowell');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await story.getByRole('button', { name: 'Put away' }).click();
    await expect(story).toHaveCount(0);
  });
  await test.step('Then the bar plays the launches instead of the Sun’s year (#702)', async () => {
    const launches = page.getByRole('group', { name: /^Every launch beyond Earth orbit/ });
    await expect(launches).toBeVisible();
    await expect(page.getByRole('group', { name: 'Earth’s year around the Sun' })).toBeHidden();
    await expect(launches.getByRole('listitem').first()).toHaveText(/^Luna 1 2 Jan 1959$/);
  });
  await test.step('When they go to the first launch and play, Then the days go by, and stop when asked', async () => {
    const launches = page.getByRole('group', { name: /^Every launch beyond Earth orbit/ });
    await launches.getByRole('button', { name: /^Luna 1 / }).click();
    await expect(page).toHaveURL(/t=1959-01-02T/);
    await launches.getByRole('button', { name: 'Play the launches' }).click();
    await expect(page).not.toHaveURL(/t=1959-01-02T/, { timeout: 15_000 });
    await launches.getByRole('button', { name: 'Stop the launches' }).click();
    await expect(launches.getByRole('button', { name: 'Play the launches' })).toBeVisible();
  });
  await test.step('When a link names Apollo 11, Then its journey is drawn and the bar plays it (#712)', async () => {
    await page.goto(
      './?focus=earth&cam=89,0,200&layers=spacecraft&mission=d00273&t=1969-07-17T16:41Z',
    );
    const journey = page.getByRole('group', { name: 'Apollo 11: its journey' });
    await expect(journey).toBeVisible({ timeout: 30_000 });
    await expect(journey.getByRole('listitem').nth(2)).toHaveText(
      /^Eagle: Lands on the Moon 20 Jul 1969, 20:17 UT$/,
    );
    await expect
      .poll(async () => Number(await globe.getAttribute('data-routes')), { timeout: 30_000 })
      .toBeGreaterThan(100);
  });
  await test.step('When they go back to every launch, Then the mission is let go', async () => {
    await page.getByRole('button', { name: 'All launches' }).click();
    await expect(page).not.toHaveURL(/mission=/);
    await expect(
      page.getByRole('group', { name: /^Every launch beyond Earth orbit/ }),
    ).toBeVisible();
    await expect(globe).toHaveAttribute('data-routes', '0');
  });
  expect(problems).toEqual([]);
});

test('zooming out reveals the asteroid belt and the comets, and returning hides them @mobile', async ({
  page,
}, info) => {
  if (info.project.name === 'mobile') await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('./?t=2025-01-10T12:00&cam=-33.9,151.2,50');
  const globe = page.getByTestId('globe');
  await globeRendered(page);
  await expect(globe).not.toHaveAttribute('data-asteroids');
  await expect(page.getByRole('button', { name: 'Asteroids and dwarf planets' })).toHaveCount(0);
  const touch = info.project.name === 'mobile';
  await zoomStop(page, 'Zoom to The inner planets, around the Sun', touch);
  const names = page.getByTestId('asteroid-names');
  // The wider view takes in Vesta, the taller one Pallas.
  await expect(names.getByRole('button', { name: /^(Vesta|Pallas)$/ }).first()).toBeVisible({
    timeout: 30_000,
  });
  // The comets with them, no layer on, and no icon for them on the rail (#2245).
  await expect
    .poll(async () => Number(await globe.getAttribute('data-comets')), { timeout: 30_000 })
    .toBeGreaterThan(1);
  await expect(page).not.toHaveURL(/layers=[a-zA-Z,]*comets/);
  await expect(page.locator('.rail-layer[data-layer="comets"]')).toHaveCount(0);
  await zoomStop(page, 'Zoom to The whole Earth', touch);
  await expect(globe).not.toHaveAttribute('data-asteroids');
  await expect(globe).not.toHaveAttribute('data-comets');
  await expect(names.getByRole('button')).toHaveCount(0);
});

test('asteroids and dwarf planets appear at their own distances, each gone to and told of', async ({
  page,
}) => {
  // A data file and a planet theory: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('asteroid-names');
  await test.step('Given the Solar System in January 2025, seen from far above the Sun', async () => {
    // At the Saturn stop the whole belt fits, with Vesta clear of the desktop rail.
    await page.goto('./?t=2025-01-10T12:00&cam=0,80,2750&focus=sun');
    await expect(globe).toHaveAttribute('data-focus', 'sun', { timeout: 30_000 });
  });
  await test.step('Then the main belt is already in view, the largest named', async () => {
    await expect(page).not.toHaveURL(/layers=[a-z,]*asteroids/);
    await expect
      .poll(async () => Number(await globe.getAttribute('data-asteroids')), { timeout: 30_000 })
      .toBeGreaterThan(225);
    await expect(names.getByRole('button', { name: 'Vesta', exact: true })).toBeVisible();
    // Only the largest: Gudrun, some 146 km across, has a dot but no name.
    await expect(names.getByRole('button', { name: 'Gudrun', exact: true })).toHaveCount(0);
  });
  await test.step('When they tap Vesta, Then the view goes to it, and says how big it is and how well its place is known', async () => {
    await names.getByRole('button', { name: 'Vesta', exact: true }).click();
    const card = page.getByTestId('thing');
    await expect(card).toContainText('523 km');
    await expect(card).toContainText('of JPL’s place along its orbit');
    await expect(card).toContainText('Main-belt asteroid, between Mars and Jupiter');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/cam=0,80,2750/);
    await expect(names.getByRole('button', { name: 'Vesta', exact: true })).toBeVisible();
  });
  await test.step('When they go out to the Kuiper belt, Then Pluto and its neighbours are in view, named', async () => {
    // By its link: 160 AU above the Sun, where the view stopped at 12.8 before (#1329).
    await page.goto('./?t=2025-01-10T12:00&cam=66.5607,-90,34340&focus=sun');
    await expect(page.locator('.space-marker[data-body=pluto]')).toBeVisible({
      timeout: 15_000,
    });
    await expect(names.getByRole('button', { name: 'Pluto' })).toHaveCount(0);
    // The heliosphere's edges come in past here: their lines would cross the whole view (#2245).
    await expect(globe).not.toHaveAttribute('data-heliosphere');
    await expect(names.getByRole('button', { name: 'Makemake', exact: true })).toBeVisible();
    await expect(names.getByRole('button', { name: 'Vesta' })).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('with the comets on, Halley’s is where it was in 1986, its tail away from the Sun, and told of on that return (#1329)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('comet-names');
  await test.step('Given February 1986, seen from far above the Sun, the comets on', async () => {
    await page.goto('./?t=1986-02-09T12:00&cam=0,80,2400&focus=sun&layers=comets');
    await expect(globe).toHaveAttribute('data-focus', 'sun', { timeout: 30_000 });
  });
  await test.step('Then Halley’s comet is drawn and named, among those on a return then', async () => {
    await expect
      .poll(async () => Number(await globe.getAttribute('data-comets')), { timeout: 30_000 })
      .toBeGreaterThan(1);
    await expect(names.getByRole('button', { name: 'Halley', exact: true })).toBeVisible();
  });
  await test.step('When they tap it, Then the view goes to it, and tells of the 1986 return and how sure it is', async () => {
    await names.getByRole('button', { name: 'Halley', exact: true }).click();
    const card = page.getByTestId('thing');
    await expect(card).toContainText('Periodic comet, 1P/Halley');
    await expect(card).toContainText('9 Feb 1986');
    await expect(card).toContainText('of JPL’s place on this return');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  await test.step('When they go to 1066, Then Halley’s comet is there again, on that return', async () => {
    // In August, still on that return: in April it passed so near Earth that its name, given no
    // room beside Earth's, was left out with some systems' fonts (#1459). In August it is clear
    // of the others' names on a desktop and on a phone.
    await page.goto('./?t=1066-08-20T12:00&cam=0,80,2400&focus=sun&layers=comets');
    // Its name is picked from the keyboard here: a tap is tested in 1986, and in 1066 the name
    // can lie under the zoom rail's farthest stops with Linux's fonts (#1924).
    await names.getByRole('button', { name: 'Halley', exact: true }).press('Enter');
    await expect(page.getByTestId('thing')).toContainText('1066');
  });
  expect(problems).toEqual([]);
});

test('a comet met on the way out offers to keep the date, to follow it by (#2245) @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=1986-02-09T12:00&cam=0,80,2400&focus=sun');
  await expect(page.locator('.bottom')).toHaveAttribute('data-shape', 'none', { timeout: 30_000 });
  const halley = page
    .getByTestId('comet-names')
    .getByRole('button', { name: 'Halley', exact: true });
  await halley.press('Enter', { timeout: 30_000 });
  const told = page.getByTestId('thing');
  await told.getByRole('button', { name: 'Follow the comets by date' }).click();
  await expect(page).toHaveURL(/layers=comets/);
  // The story gives the date its place.
  await expect(told).toHaveCount(0);
  await expect(page.locator('.bottom')).toHaveAttribute('data-shape', 'plain');
  await expect(page.getByLabel('Year', { exact: true })).toHaveValue('1986');
  expect(problems).toEqual([]);
});

test('far out from the Sun, the Voyagers’ four crossings of its edges are marked, each gone to and told of (#1329)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('heliosphere-names');
  await test.step('Given the Sun seen from some 300 AU, no layer on (#2245)', async () => {
    // In the Sun's radii: 65,000 of them are some 300 AU.
    await page.goto('./?t=2020-01-01T12:00&cam=20,-100,65000&focus=sun');
    await expect(globe).toHaveAttribute('data-focus', 'sun', { timeout: 30_000 });
  });
  await test.step('Then the four crossings are marked', async () => {
    await expect(globe).toHaveAttribute('data-heliosphere', '4', { timeout: 30_000 });
    await expect(names.getByRole('button', { name: 'Voyager 1 · heliopause, 2012' })).toHaveCount(
      1,
    );
  });
  await test.step('When they tap Voyager 1’s heliopause crossing, Then the view goes beyond it, telling when and how far it was', async () => {
    await names.getByRole('button', { name: 'Voyager 1 · heliopause, 2012' }).click();
    const story = page.getByTestId('thing');
    await expect(story).toContainText('25 August 2012');
    await expect(story).toContainText('121.6 times as far from the Sun as Earth is');
    await expect(page).toHaveURL(/cam=[-0-9.]+,[-0-9.]+,61808/);
    await expect(globe).toHaveAttribute('data-heliosphere', '4');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  expect(problems).toEqual([]);
});

test('close up, the IAU’s names for the largest features turn with each rocky body, on its day side', async ({
  page,
}) => {
  // Four bodies, each a map fetched: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const names = page.getByTestId('place-names');
  await test.step('Given Mars, Olympus Mons towards us, by its heights', async () => {
    await page.goto('./?t=2025-03-25T12:00&cam=10,20,2.5&focus=mars&light=height');
    await expect(globe).toHaveAttribute('data-planet-map', 'mars', { timeout: 30_000 });
  });
  await test.step('Then its largest features are named, Olympus Mons among them', async () => {
    await expect(names).toHaveAttribute('data-body', 'mars');
    await expect(names.getByText('Olympus Mons', { exact: true })).toBeVisible();
    // Far fewer than the 400 it has: as many as fit, and the rest on the far or night side.
    const shown = Number(await names.getAttribute('data-shown'));
    expect(shown).toBeGreaterThan(2);
    expect(shown).toBeLessThan(40);
  });
  await test.step('When they turn to Venus’s clouds, nothing is named on them', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=60,0,4&focus=venus');
    await expect(globe).toHaveAttribute('data-focus', 'venus', { timeout: 30_000 });
    await expect(names).not.toHaveAttribute('data-body', /./);
  });
  await test.step('But under them, by radar, Ishtar Terra is named', async () => {
    await page
      .getByTestId('planet-light')
      .getByRole('button', { name: /^Ground, by radar/ })
      .click();
    await expect(names).toHaveAttribute('data-body', 'venus');
    await expect(names.getByText('Ishtar Terra', { exact: true })).toBeVisible();
  });
  await test.step('And the full Moon’s seas are named', async () => {
    await page.goto('./?t=2025-11-05T12:00&cam=0,0,3&focus=moon');
    await expect(globe).toHaveAttribute('data-focus', 'moon', { timeout: 30_000 });
    await expect(names.getByText('Mare Nubium', { exact: true })).toBeVisible();
    await expect(names.getByText('Mare Serenitatis', { exact: true })).toBeVisible();
  });
  await test.step('And Jupiter, all cloud, has none', async () => {
    await page.goto('./?t=2025-01-10T12:00&cam=10,20,4&focus=jupiter');
    await expect(globe).toHaveAttribute('data-focus', 'jupiter', { timeout: 30_000 });
    await expect(names).not.toHaveAttribute('data-body', /./);
  });
  expect(problems).toEqual([]);
});

test('a link to a moon frames the moon, even when its orbits arrive after the planets (#366)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given the moons’ orbits slow to arrive', async () => {
    await page.route('**/data/moon-orbits.json', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      await route.continue();
    });
  });
  await test.step('When a link to Titan opens, time at rest', async () => {
    await page.goto('./?t=2025-01-10T12:00&focus=titan&cam=90,0,3');
    await expect(globe).toHaveAttribute('data-focus', 'titan', { timeout: 30_000 });
  });
  await test.step('Then, once the orbits are in, the camera is at Titan, not Earth', async () => {
    await expect(globe).toHaveAttribute('data-framed', 'titan', { timeout: 30_000 });
    // And where the link put it: over Titan's north pole, 3 radii out (#373). The link's own
    // "90,0,3" becomes "90.0000,0.0000,3.00" only once the camera reports itself placed.
    await expect(globe).toHaveAttribute('data-distance', '3.00');
    await expect
      .poll(() => new URL(page.url()).searchParams.get('cam'))
      .toBe('90.0000,0.0000,3.00');
  });
  expect(problems).toEqual([]);
});

test('close up on Titan, the Light switch shows its ground by radar, and its haze as it looks', async ({
  page,
}) => {
  // A flight to Saturn's moon and a map of a few megabytes: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const light = page.getByTestId('planet-light');
  await test.step('Given Titan in view, in its near-infrared map', async () => {
    await page.goto('./?t=2025-01-10T12:00&focus=titan');
    await expect(globe).toHaveAttribute('data-focus', 'titan', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-moon-map', 'titan', { timeout: 30_000 });
    await expect(light.getByRole('button', { name: /^Ground, near infrared/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  await test.step('When they pick its ground by radar, Then Cassini’s radar map is worn', async () => {
    const asked = page.waitForRequest(/titan-radar-\d+\.jpg/);
    await light.getByRole('button', { name: /^Ground, by radar/ }).click();
    await expect(page).toHaveURL(/[?&]light=radar/);
    await asked;
    await expect(page.getByTestId('body-picture')).toContainText('Cassini’s radar imaged it');
  });
  await test.step('And as it looks, it is all orange haze', async () => {
    await light.getByRole('button', { name: /^As it looks/ }).click();
    await expect(page).toHaveURL(/[?&]light=haze/);
    await expect(globe).toHaveAttribute('data-moon-map', 'titan painted');
    await expect(page.getByTestId('body-picture')).toContainText('hiding the ground entirely');
  });
  expect(problems).toEqual([]);
});

test('close up on the Moon, the Light switch shows its heights, keyed, and its rocks told apart', async ({
  page,
}) => {
  // Two maps fetched, each a few megabytes: slow on a phone drawn in software.
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const light = page.getByTestId('planet-light');
  await test.step('Given the Moon close up', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=moon&cam=10,0,2.6');
    await expect(globe).toHaveAttribute('data-focus', 'moon', { timeout: 30_000 });
  });
  await test.step('Then its switch shows its heights, by laser, and back', async () => {
    await light.getByRole('button', { name: /^Height/ }).click();
    await expect(page).toHaveURL(/[?&]light=height/);
    await expect(globe).toHaveAttribute('data-moon-map', 'view', { timeout: 30_000 });
    await expect(page.getByText(/Lunar Reconnaissance Orbiter’s laser altimeter/)).toBeVisible();
    await expect(page.getByTestId('colour-key')).toContainText('+8 km');
    await expect(page.getByTestId('colour-key')).toContainText('measured against LOLA heights');
    await light.getByRole('button', { name: /^As it looks/ }).click();
    await expect(globe).toHaveAttribute('data-moon-map', 'usual');
    await expect(page.getByTestId('colour-key')).toBeHidden();
    await expect(
      page.getByText(/^Pictured: the Lunar Reconnaissance Orbiter’s colour mosaic/),
    ).toBeVisible();
  });
  await test.step('And its enhanced colour, Clementine’s, tells its rocks apart', async () => {
    await page.goto('./?t=2024-06-01T12:00&focus=moon&cam=10,0,2.6&light=minerals');
    await expect(globe).toHaveAttribute('data-moon-map', 'view', { timeout: 30_000 });
    await expect(light.getByRole('button', { name: /^Enhanced colour/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText(/Clementine’s colour-ratio map/)).toBeVisible();
    // Its colours keyed to kinds of rock, each read at a place known for it.
    const rocks = page.getByTestId('colour-key');
    await expect(rocks).toContainText('Seas richest in titanium (Mare Tranquillitatis)');
    await expect(rocks).toContainText('Highlands, poor in iron and titanium');
    await expect(rocks).toContainText('Each colour read off the map at the place named');
  });
  expect(problems).toEqual([]);
});
