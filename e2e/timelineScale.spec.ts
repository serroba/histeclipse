// The time follows the view's scale (#1916): the date and Earth's history beside Earth, no time
// out in the Solar System unless something there moves with the date, and among the galaxies
// the universe's age in place of the date.

import type { Page } from '@playwright/test';
import { collectProblems, expect, globeRendered, test } from './support';

/** Fly to a stop on the zoom rail with the keyboard. */
async function goTo(page: Page, title: string): Promise<void> {
  await page
    .getByRole('group', { name: 'Zoom' })
    .getByRole('button', { name: `Zoom to ${title}` })
    .press('Enter');
}

test('flying out, the date goes with Earth, the universe’s age shows among the galaxies, and back at Earth the date is whole again (#1916) @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const bottom = page.locator('.bottom');
  const date = page.locator('.hud > .hud-when').first();
  const cosmic = page.locator('.hud-cosmic');
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const year = page.getByLabel('Year', { exact: true });
  await test.step('Given Earth in 1986, its spans beside the years', async () => {
    await page.goto('./?t=1986-02-09T12:00&cam=20,0,4.5');
    await globeRendered(page);
    await expect(bottom).toHaveAttribute('data-shape', 'full');
    await expect(page.locator('.holocene-bar > .time-scale')).toBeVisible();
    await expect(date).toContainText('9 February 1986');
  });
  await test.step('When they go out to the planets, Then no date shows', async () => {
    await goTo(page, 'The inner planets, around the Sun');
    await expect(bottom).toHaveAttribute('data-shape', 'none', { timeout: 45_000 });
    await expect(bottom).toBeHidden();
    await expect(date).toBeHidden();
    await expect(page).toHaveURL(/t=1986-02-09T12:00/);
  });
  await test.step('When they go out of the Milky Way, Then the header gives the universe’s age', async () => {
    await goTo(page, 'Out of the Milky Way, our Galaxy');
    await expect(cosmic).toBeVisible({ timeout: 45_000 });
    await expect(clock).toBeVisible({ timeout: 45_000 });
    await expect(cosmic).toContainText('13.8 billion years since the Big Bang');
    // On a phone the age stands alone, and what measured it waits behind the arrow (#2336).
    const more = page.getByRole('button', { name: 'More controls' });
    const planck = cosmic.getByRole('link', { name: 'Planck' });
    if (await more.isVisible()) {
      await expect(planck).toBeHidden();
      await expect(page.getByRole('button', { name: 'Show me around' })).toBeHidden();
      await more.click();
      await expect(page.getByRole('button', { name: 'Show me around' })).toBeVisible();
    }
    await expect(planck).toBeVisible();
    await expect(date).toBeHidden();
  });
  await test.step('When they come back to Earth, Then the date and spans are back, on the same day', async () => {
    await goTo(page, 'The whole Earth');
    await expect(bottom).toHaveAttribute('data-shape', 'full', { timeout: 45_000 });
    await expect(cosmic).toBeHidden();
    await expect(clock).toBeHidden();
    await expect(date).toContainText('9 February 1986');
    await expect(year).toHaveValue('1986');
  });
  expect(problems).toEqual([]);
});

/** Phones smaller than the profile's own, down to a short one. */
const SMALLER_PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 780 },
  { width: 360, height: 640 },
];

/**
 * In the page: whether the universe's age is on one line, or on two at the size kept for a font too
 * wide to read on one (`ageFit.ts`), and whether the header and the player leave the rest.
 */
function foldedAtRest(): { fits: boolean; quarter: boolean } | null {
  const hud = document.querySelector('.hud');
  const player = document.querySelector('.cosmic-bar');
  const age = document.querySelector('.hud-cosmic-age');
  if (hud === null || player === null || age === null) return null;
  const words = document.createRange();
  words.selectNodeContents(age);
  const lines = new Set([...words.getClientRects()].map((box) => Math.round(box.top))).size;
  const wrapped = lines === 2 && getComputedStyle(age).fontSize === '15px';
  const taken = hud.getBoundingClientRect().height + player.getBoundingClientRect().height;
  return { fits: lines === 1 || wrapped, quarter: taken <= window.innerHeight / 4 };
}

test('the age, player and galaxy shortcuts change together at the Milky Way @mobile', async ({
  page,
}) => {
  await page.goto('./?cam=20,0,3.59e14');
  await globeRendered(page);
  const age = page.locator('.hud-cosmic');
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const shortcuts = page.locator('.zoom-rail .rail-icons button:visible');
  await expect(age).toBeHidden();
  await expect(clock).toBeHidden();
  await expect(page.locator('.zoom-orbits')).toBeVisible();
  await goTo(page, 'Out of the Milky Way, our Galaxy');
  await expect(age).toBeVisible({ timeout: 45000 });
  await expect(clock).toBeVisible();
  await expect(shortcuts).toHaveCount(1);
  await expect(shortcuts).toHaveAttribute('data-layer', 'milkyWay');
  // Beside the player on a wide screen, just over it on a narrow one. A phone has the Galaxy's
  // topics between the two (#2322): the reading stands clear of them, on the line over them.
  await expect
    .poll(() =>
      page.getByTestId('zoom-readout').evaluate((label) => {
        const player = document.querySelector('.cosmic-bar')?.getBoundingClientRect();
        if (!player) return false;
        const topics = document
          .querySelector('.galaxy-topics:not([hidden])')
          ?.getBoundingClientRect();
        const box = label.getBoundingClientRect();
        if (box.left >= player.right) return Math.abs(box.bottom - player.bottom) < 2;
        if (topics === undefined || topics.height === 0)
          return box.bottom <= player.top && player.top - box.bottom <= 10;
        return box.bottom <= topics.top && topics.top - box.bottom < 40;
      }),
    )
    .toBe(true);
  // A phone at rest leaves the Galaxy the screen (#2336): the ways into the story wait behind
  // Moments, and at each size the age fits its line and the two panels take a quarter at most.
  const phone = page.viewportSize();
  if (phone !== null && phone.width <= 600) {
    await expect(clock.getByRole('button', { name: 'Big Bang' })).toBeHidden();
    for (const size of [phone, ...SMALLER_PHONES]) {
      await page.setViewportSize(size);
      await expect.poll(() => page.evaluate(foldedAtRest)).toEqual({ fits: true, quarter: true });
    }
    await page.setViewportSize(phone);
  }
  await goTo(page, 'The inner planets, around the Sun');
  await expect(age).toBeHidden({ timeout: 45000 });
  await expect(clock).toBeHidden();
  await expect(page.locator('.zoom-orbits')).toBeVisible();
});

test('with the comets on, the planets keep the date, without Earth’s history (#1916) @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const bottom = page.locator('.bottom');
  await page.goto('./?t=1986-02-09T12:00&cam=20,0,4.5&layers=comets');
  await globeRendered(page);
  await goTo(page, 'The inner planets, around the Sun');
  await expect(bottom).toHaveAttribute('data-shape', 'plain', { timeout: 45_000 });
  await expect(page.getByLabel('Year', { exact: true })).toHaveValue('1986');
  await expect(page.locator('.holocene-bar > .time-scale')).toBeHidden();
  await expect(page.locator('.hud > .hud-when').first()).toContainText('9 February 1986');
  expect(problems).toEqual([]);
});
