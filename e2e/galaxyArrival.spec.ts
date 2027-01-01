import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** The Sun's distance from the Galaxy's centre in the model, and the disc's width, light-years. */
const SUN_FROM_CENTRE = 8.15 * 3261.56;
const DISC = 100_000;

async function tapStop(page: Page, label: string, touch: boolean): Promise<void> {
  const rail = page.getByRole('group', { name: 'Zoom', exact: true });
  const stop = rail.getByRole('button', { name: label });
  if (touch) {
    // A phone's names fade after a gesture: a scroll over the rail brings them back.
    await rail.getByRole('slider', { name: 'Distance' }).hover();
    await page.mouse.wheel(0, 60);
    await expect(stop).toHaveCSS('opacity', '1');
    await stop.tap();
  } else await stop.click();
}

/** Wait for the camera to rest at the Milky Way stop, and give its distance, Earth radii. */
async function landed(page: Page): Promise<number> {
  const globe = page.getByTestId('globe');
  let last = 0;
  await expect
    .poll(
      async () => {
        const now = Number(await globe.getAttribute('data-distance'));
        const rests = now === last && now >= 2.29e14 && now <= 4.61e14;
        last = now;
        return rests;
      },
      { timeout: 30_000, intervals: [500] },
    )
    .toBe(true);
  return last;
}

/** Where the Sun and the Galaxy's centre are drawn, and the space the panels leave free, px. */
async function drawn(page: Page) {
  return page.getByTestId('galaxy-labels').evaluate((names) => {
    // Where each is drawn, not where its name is: a name may lie a line above or below (#2335).
    const at = (pick: string): number[] => {
      const mark = names.querySelector<HTMLElement>(`[data-pick="${pick}"]`)?.dataset['mark'];
      return mark === undefined ? [] : mark.split(',').map(Number);
    };
    const style = getComputedStyle(names);
    const px = (name: string): number => Number.parseFloat(style.getPropertyValue(name)) || 0;
    const [top, bottom, left] = [px('--free-top'), px('--free-bottom'), px('--free-left')];
    return {
      sun: at('galaxy:sun'),
      centre: at('galaxy:centre'),
      free: { width: innerWidth - left, height: innerHeight - top - bottom },
      middle: top + (innerHeight - top - bottom) / 2,
    };
  });
}

test('arriving at the Milky Way from Earth shows it face on, filling the screen (#2331) @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given a view of Earth from over the Americas', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=20,-70,3');
    await globeRendered(page);
  });
  await test.step('When the Milky Way stop is chosen, Then the camera turns as it pulls back, to stand above the Galaxy’s north', async () => {
    await tapStop(page, 'Zoom to Out of the Milky Way', isMobile);
    const distance = await landed(page);
    // An upright phone's free height is more than its width: the stop is at its nearest.
    if (isMobile) expect(distance).toBe(2.3e14);
    // The north Galactic pole is at declination 27°: the camera leans 3° back from over it.
    const [latitude = 0] = ((await globe.getAttribute('data-target')) ?? '').split(',').map(Number);
    expect(Math.abs(latitude - 27.1)).toBeLessThan(3.2);
    await expect(page.locator('.zoom-stop[aria-pressed="true"]')).toHaveText('Milky Way');
  });
  await test.step('Then the Sun is below the centre, the centre is in the middle, and the disc spans most of the free space', async () => {
    await expect
      .poll(async () => (await drawn(page)).sun.length + (await drawn(page)).centre.length)
      .toBe(4);
    const { sun, centre, free, middle } = await drawn(page);
    const [, sunY = 0] = sun;
    const [, centreY = 0] = centre;
    expect(sunY).toBeGreaterThan(centreY);
    expect(Math.abs(centreY - middle)).toBeLessThan(4);
    // Face on, the Sun's distance from the centre gives the scale: the disc is 100,000
    // light-years across.
    const disc = ((sunY - centreY) * DISC) / SUN_FROM_CENTRE;
    const room = Math.min(free.width, free.height);
    expect(disc / room).toBeGreaterThan(0.85);
    expect(disc / room).toBeLessThan(0.95);
  });
  await test.step('When the view is turned by hand, Then it turns, at the same distance', async () => {
    const before = await globe.getAttribute('data-target');
    const distance = await globe.getAttribute('data-distance');
    const box = await globe.boundingBox();
    if (box === null) throw new Error('The globe has no box');
    // Off the names in the middle: a press on a name picks it.
    const [x, y] = [box.x + box.width * 0.3, box.y + box.height * 0.35];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y + 60, { steps: 6 });
    await page.mouse.up();
    await expect(globe).not.toHaveAttribute('data-target', before ?? '');
    await expect(globe).toHaveAttribute('data-distance', distance ?? '');
  });
  await test.step('When the link is opened again, Then it opens on the camera it carries', async () => {
    await expect(page).toHaveURL(/cam=[-\d.]+,[-\d.]+,2[\d.]+/);
    const target = await globe.getAttribute('data-target');
    const distance = await globe.getAttribute('data-distance');
    // Not `goto(page.url())`: the address may change before it opens, and that adds a step to Back.
    await page.reload();
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-target', target ?? '');
    await expect(globe).toHaveAttribute('data-distance', distance ?? '');
  });
  await test.step('Back returns to the Earth view before the flight and the turn', async () => {
    await page.goBack();
    await expect(globe).toHaveAttribute('data-distance', '3.00');
    await expect(globe).toHaveAttribute('data-target', '20.0,-70.0');
  });
  expect(problems).toEqual([]);
});

test('a link to the Milky Way from the side opens from the side, as far out as it says (#2331) @mobile', async ({
  page,
}) => {
  const globe = page.getByTestId('globe');
  await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
  await globeRendered(page);
  await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
  await expect(globe).toHaveAttribute('data-target', '20.0,0.0');
  // The panels settle after the first frame: the camera stays the link's.
  await expect(page.locator('.hud-cosmic')).toBeVisible();
  await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
  await expect(globe).toHaveAttribute('data-target', '20.0,0.0');
});
