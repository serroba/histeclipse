/**
 * The Milky Way's black holes, where the page went wrong (#2309): a link to one whose file does
 * not come, a notice under the zoom's distance, and a nebula's dot under a black hole's name.
 * Each is measured from the page.
 */

import type { Page } from '@playwright/test';

import { expect, globeRendered, test } from './support';

type Sides = readonly [left: number, top: number, right: number, bottom: number];

const touching = (a: Sides, b: Sides): boolean =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** The boxes of what `selector` finds and a reader can see. */
async function boxes(page: Page, selector: string): Promise<Sides[]> {
  return page.evaluate(
    (found) =>
      [...document.querySelectorAll<HTMLElement>(found)]
        .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        .map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return [left, top, right, bottom] as const;
        }),
    selector,
  );
}

/** Whether each of the notice's buttons is the thing on top at its middle and along its edges. */
async function buttonsOnTop(page: Page): Promise<boolean[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('.notice-retry, .notice-close')].map((button) => {
      const { left, top, width, height } = button.getBoundingClientRect();
      const points = [
        [width / 2, height / 2],
        [3, height / 2],
        [width - 3, height / 2],
        [width / 2, 3],
        [width / 2, height - 3],
      ] as const;
      return points.every(([x, y]) => document.elementFromPoint(left + x, top + y) === button);
    }),
  );
}

test('a link to a black hole whose file does not load shows Earth as Earth, says so in plain words, and goes there on Try again (#2309) @mobile', async ({
  page,
}) => {
  let fail = true;
  await page.route('**/data/black-holes.json', (route) =>
    fail ? route.fulfill({ status: 503, body: 'down' }) : route.fallback(),
  );
  const globe = page.getByTestId('globe');
  const notice = page.getByRole('status').getByRole('listitem');
  await test.step('Given a link to V404 Cygni, close up, and the black holes’ file unreachable', async () => {
    await page.goto('./?t=2026-12-26T12:00&galactic=v404-cygni&hole=v404-cygni');
    await globeRendered(page);
  });
  await test.step('Then the notice says so in everyday words, and offers Try again', async () => {
    await expect(notice).toHaveCount(1, { timeout: 20_000 });
    await expect(notice.locator('.notice-text')).toHaveText(
      'The Milky Way’s black holes could not load. Check your connection.',
    );
    await expect(notice.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
  await test.step('And Earth is not shown as the black hole: the view lets go of it', async () => {
    await expect(page).not.toHaveURL(/galactic=|hole=/);
    await expect(globe).toHaveAttribute('data-focus', 'earth');
    await expect(page.getByRole('button', { name: 'About V404 Cygni' })).toHaveCount(0);
  });
  await test.step('And nothing of the zoom lies on the notice’s buttons, the distance clear of the notice', async () => {
    // A phone's zoom shows its stops' names for a moment after a move: then, and once faded.
    expect(await buttonsOnTop(page)).toEqual([true, true]);
    await expect(async () => {
      const [reading] = await boxes(page, '.zoom-reading');
      const [told] = await boxes(page, '.notices li');
      if (reading === undefined || told === undefined) throw new Error('nothing to measure');
      expect(touching(reading, told)).toBe(false);
      expect(await buttonsOnTop(page)).toEqual([true, true]);
    }).toPass({ timeout: 10_000 });
  });
  await test.step('When the file is back and they try again, Then they are taken to the black hole', async () => {
    fail = false;
    await notice.getByRole('button', { name: 'Try again' }).click();
    await expect(notice).toHaveCount(0);
    await expect(page).toHaveURL(/galactic=v404-cygni/, { timeout: 20_000 });
    await expect(page).toHaveURL(/hole=v404-cygni/);
    await expect(globe).toHaveAttribute('data-focus', 'galactic:v404-cygni');
  });
});

test('on a wide screen no name in the Galaxy lies on a nebula’s dot, but the Sun’s and the centre’s (#2309)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The nebulae’s names are laid out for a wide screen');
  // In among the stars, 3,000 light-years out: seen whole, the Galaxy's nebulae are glints (#2343).
  await page.goto('./?t=2024-05-08T12:00&cam=45,143.5,4450000000000');
  await globeRendered(page);
  // The Sun is named from here, with the nebulae's dots crowding round it.
  await expect(page.locator('.ruled-name', { hasText: /^Sun$/ })).toBeVisible({ timeout: 25_000 });
  await expect(async () => {
    // The nebulae are all round the Sun: its name keeps its place, as the centre's does.
    const names = await boxes(page, '.ruled-name:not([data-pick$=":sun"], [data-pick$=":centre"])');
    const dots = await boxes(page, '.neb-pin i b');
    expect(names.length).toBeGreaterThan(0);
    expect(dots.length).toBeGreaterThan(0);
    for (const name of names) {
      for (const dot of dots) expect(touching(name, dot)).toBe(false);
    }
  }).toPass({ timeout: 10_000 });
});

for (const [width, height] of [
  [320, 568],
  [409, 879],
  [1280, 800],
] as const) {
  test(`at ${String(width)} × ${String(height)} past the Galaxy a notice and the panel of galaxies are clear of each other, and both can be pressed (#2430) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile !== width < 600, 'Each size on its own kind of device');
    await page.setViewportSize({ width, height });
    await page.route(/data\/black-holes\.json/, (route) =>
      route.fulfill({ status: 503, body: 'down' }),
    );
    await page.goto('./?t=2026-12-26T12:00&cam=20,0,16000000000000000');
    await globeRendered(page);
    const notice = page.getByRole('status').getByRole('listitem');
    const panel = page.getByRole('region', { name: 'Galaxies', exact: true });
    const clear = async () => {
      const [told] = await boxes(page, '.notices li');
      const others = await boxes(page, '.sky-notes, .hud, .bottom, .zoom-step');
      if (told === undefined) throw new Error('No notice on screen');
      expect(others.length).toBeGreaterThanOrEqual(5);
      expect(others.filter((other) => touching(told, other))).toEqual([]);
      expect(told[0]).toBeGreaterThanOrEqual(0);
      expect(told[2]).toBeLessThanOrEqual(width);
    };
    await expect(notice).toHaveCount(1, { timeout: 20_000 });
    await expect(panel).toBeVisible();
    await expect(clear).toPass({ timeout: 5000 });
    expect(await buttonsOnTop(page)).toEqual([true, true]);
    // The panel opens and shuts with the notice up: at its tallest it is clear of it too.
    for (const name of ['Nearby galaxies', 'Famous objects']) {
      const heading = panel.locator('summary', { hasText: name });
      await heading.click();
      await expect(heading.locator('..')).toHaveAttribute('open');
      await expect(clear).toPass({ timeout: 5000 });
      await heading.click();
    }
    await notice.getByRole('button', { name: 'Dismiss' }).click();
    await expect(notice).toHaveCount(0);
  });
}
