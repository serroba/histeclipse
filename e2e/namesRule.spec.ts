import type { Page } from '@playwright/test';

import { isCatalogueNumber, NAME_BUDGET } from '../src/features/milkyWay/nameRule';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { collectProblems, expect, globeRendered, test } from './support';

/** Earth radii in a light-year, as the camera's distance is kept in the address. */
const LIGHT_YEAR = 1.48328e9;
/** From the Galaxy whole down to the stars round the Sun, light-years. */
const STEPS = [250_000, 30_000, 5000, 1000, 100, 20];

interface Shown {
  readonly name: string;
  readonly box: readonly [number, number, number, number];
}

/** The names the board draws, with those others draw that count towards its budget. */
const IN_THE_GALAXY =
  '.space-name, .space-marker span, .neb-pin span, .host-star span, .measured-words';
/** The galaxies' own names, the famous objects' and the most distant ones'. */
const PAST_THE_GALAXY = '.outside-name, .famous-pin span, .distant-pin span';

/** Every name in space on screen, and every control, with its box. */
async function onScreen(
  page: Page,
  named = IN_THE_GALAXY,
): Promise<{ names: Shown[]; controls: Shown[] }> {
  return page.evaluate((selectors) => {
    const seen = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        .map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return { name: one.textContent.trim(), box: [left, top, right, bottom] as const };
        })
        .filter(({ box: [left, top, right, bottom] }) => right > left && bottom > top);
    return {
      names: seen(selectors).filter(({ name }) => name !== ''),
      controls: seen(
        '.hud, .bottom, .galaxy-topics, .host-jump, .zoom-rail :is(button, input, .zoom-reading)',
      ),
    };
  }, named);
}

const touching = (a: Shown, b: Shown): boolean =>
  a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3];

for (const ly of STEPS) {
  test(`from ${ly.toLocaleString('en-US')} light-years a phone shows no more names than the rule allows, none touching (#2335) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The budget measured here is a phone’s');
    const problems = collectProblems(page);
    await page.goto(`./?t=2026-12-18T05:45Z&cam=20,100,${String(Math.round(ly * LIGHT_YEAR))}`);
    await globeRendered(page);
    // The Sun is named from every one of these distances, once the names have settled.
    let last = '';
    await expect
      .poll(
        async () => {
          const now = (await onScreen(page)).names.map(({ name }) => name).join('|');
          const rests = now === last && now.split('|').includes('Sun');
          last = now;
          return rests;
        },
        { timeout: 25_000, intervals: [700] },
      )
      .toBe(true);
    // A phone's zoom shows its stops' names for a moment after a move: once they have faded.
    await expect(async () => {
      const { names, controls } = await onScreen(page);
      expect(names.length).toBeLessThanOrEqual(NAME_BUDGET.phone);
      for (const [index, one] of names.entries()) {
        expect(isCatalogueNumber(one.name), one.name).toBe(false);
        for (const other of [...names.slice(index + 1), ...controls]) {
          expect(touching(one, other), `${one.name} touches ${other.name}`).toBe(false);
        }
      }
    }).toPass({ timeout: 10_000 });
    expect(problems).toEqual([]);
  });
}

// Where `main` had a name under the distance on the two smaller phones (#2431).
for (const [width, height] of [
  [320, 568],
  [360, 640],
  [409, 879],
] as const) {
  test(`at ${String(width)} × ${String(height)} no name lies under the distance beside the zoom’s knob, about 2,500 light-years out (#2431) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The sizes are phones’');
    await page.setViewportSize({ width, height });
    for (const ly of [2500, 3200]) {
      const distance = String(Math.round(ly * LIGHT_YEAR));
      await page.goto(`./?t=2026-12-18T05:45Z&cam=20,300,${distance}`);
      await globeRendered(page);
      await expect(page.locator('.space-name', { hasText: 'Sun' })).toBeVisible();
      // The distance moves to the knob once the stops' names have faded.
      await expect(page.locator('[data-labels-idle]')).toHaveCount(1);
      await expect(async () => {
        const { names, controls } = await onScreen(page);
        const written = controls.find(({ name }) => name.endsWith(' light-years'));
        if (written === undefined) throw new Error('No distance beside the knob');
        expect(names.length).toBeGreaterThan(1);
        const under = names.filter((name) => touching(name, written));
        expect(under.map(({ name }) => name)).toEqual([]);
      }).toPass({ timeout: 10_000 });
    }
  });
}

// Past the Galaxy the names are drawn by their own skies: where `main` had them under the distance.
for (const [width, height, home] of [
  [320, 568, 11e6],
  [360, 640, 60e6],
  [409, 879, 60e6],
] as const) {
  test(`at ${String(width)} × ${String(height)} no galaxy’s name lies under the distance past the Galaxy (#2451) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The sizes are phones’');
    // The survey's points are not the names'.
    await page.route(`${providers.universe.root}**`, (route) => route.abort());
    await page.setViewportSize({ width, height });
    for (const [ly, there] of [
      [home, page.locator('.outside-name.our-galaxy')],
      [33e9, page.getByRole('button', { name: /^Bullet Cluster/ })],
    ] as const) {
      const distance = String(Math.round(ly * LIGHT_YEAR));
      await page.goto(`./?t=2026-12-18T05:45Z&cam=20,300,${distance}`);
      await globeRendered(page);
      // The distance moves to the knob once the stops' names have faded.
      await expect(page.locator('[data-labels-idle]')).toHaveCount(1);
      await expect(async () => {
        const { names, controls } = await onScreen(page, PAST_THE_GALAXY);
        const written = controls.find(({ name }) => name.endsWith(' light-years'));
        if (written === undefined) throw new Error('No distance beside the knob');
        // A wide font leaves room for one alone on the smallest phone.
        expect(names.length).toBeGreaterThan(0);
        const under = names.filter((name) => touching(name, written));
        expect(under.map(({ name }) => name)).toEqual([]);
      }).toPass({ timeout: 10_000 });
      // The one that gave way is still there to be picked.
      await expect(there).toBeVisible();
    }
  });
}

test('from 20 light-years the bright stars near the Sun carry the names the IAU gave them (#2335) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The view is a phone’s');
  await page.goto(`./?t=2026-12-18T05:45Z&cam=20,100,${String(Math.round(20 * LIGHT_YEAR))}`);
  await globeRendered(page);
  const stars = page.getByTestId('star-names').locator('.star-space-name');
  // Alpha Centauri is the name people know it by; the IAU's are of its two stars.
  await expect(stars.filter({ hasText: 'Alpha Centauri' })).toBeVisible({ timeout: 25_000 });
  await expect(stars.filter({ hasText: 'Procyon' })).toBeVisible();
  await expect(page.locator('.space-name', { hasText: 'Rigil Kentaurus' })).toHaveCount(0);
  const here = page.url();
  // A tap goes to the star, where its panel sets it beside the Sun (#2335).
  await stars.filter({ hasText: 'Alpha Centauri' }).click();
  const visit = page.getByRole('dialog', { name: 'Exoplanets' });
  const panel = visit.locator('.exo-info');
  await expect(panel.getByRole('heading', { name: 'Alpha Centauri' })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page).toHaveURL(/exo=71683%7Estar/);
  await expect(panel).toContainText('Rigil Kentaurus');
  await expect(panel).toContainText('Toliman');
  await expect(panel.locator('.star-diameters i')).toHaveCount(3);
  await visit.getByRole('button', { name: '← Nearby stars' }).click();
  await expect(visit).toBeHidden();
  expect(page.url()).toBe(here);
});
