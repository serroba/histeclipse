/**
 * Feature: the first visit's tour. A visitor can choose to see, one at a time, the years along
 * the bottom, the tools and views at the top and the rail at the side; each pointer rings its
 * own control and stays inside the window, and the page can be used while it does. Once seen it
 * stays away, and can be taken again.
 */

import type { Page } from '@playwright/test';

import { expect, test, headerTool } from './support';

test.use({ firstVisitTour: true });

/**
 * Every stop, in order, with the control it rings: on a desktop and a phone alike, a first visit
 * shows them all. A control renamed or moved fails here, rather than its stop going unseen.
 */
const STOPS: readonly (readonly [title: string, control: string])[] = [
  ['How far back in time can I go?', '.time-scale'],
  ['What did the world look like back then?', '.history-track:not(.cycle-track)'],
  ['What happened in a particular year?', '.timeline'],
  ['Where do I start?', '.hud-tools'],
  ['What would I see from somewhere else?', '.viewpoints'],
  ['How big is our corner of space?', '.zoom-parts'],
  ['What else can I show?', '.rail-icons'],
];

/**
 * How far each side of the ring lies from the same side of `control` (a few pixels out, as
 * drawn), or null when either is missing; and whether the bubble stays inside the window.
 */
async function ringAndBubble(
  page: Page,
  control: string,
): Promise<{ sides: number[] | null; bubbleInside: boolean }> {
  return page.evaluate((selector) => {
    const target = [...document.querySelectorAll(selector)]
      .map((each) => each.getBoundingClientRect())
      .find((box) => box.width > 0 && box.height > 0);
    const ring = document.querySelector('.tour-ring')?.getBoundingClientRect();
    const bubble = document.querySelector('.tour')?.getBoundingClientRect();
    const bubbleInside =
      bubble !== undefined &&
      bubble.left >= 0 &&
      bubble.top >= 0 &&
      bubble.right <= window.innerWidth &&
      bubble.bottom <= window.innerHeight;
    if (target === undefined || ring === undefined) return { sides: null, bubbleInside };
    // Where the target runs past the window, the ring stops at its edge.
    const right = Math.min(target.right, window.innerWidth);
    const bottom = Math.min(target.bottom, window.innerHeight);
    return {
      sides: [
        target.left - ring.left,
        target.top - ring.top,
        ring.right - right,
        ring.bottom - bottom,
      ].map((gap) => Math.round(gap)),
      bubbleInside,
    };
  }, control);
}

test('a first visit is shown around every control, once, and can be shown again @mobile', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Tour the controls' }).click();
  const tour = page.getByTestId('tour');
  await expect(tour).toBeVisible();

  for (const [index, [title, control]] of STOPS.entries()) {
    await expect(tour.getByRole('heading')).toHaveText(title);
    await expect(tour.locator('.tour-count')).toHaveText(
      `${String(index + 1)} of ${String(STOPS.length)}`,
    );
    // The ring goes round this stop's own control, just outside it on every side, once it has
    // followed the control to where it settles; the bubble stays in the window.
    await expect
      .poll(
        async () => {
          const { sides, bubbleInside } = await ringAndBubble(page, control);
          return bubbleInside && sides?.every((gap) => gap >= -1 && gap <= 6) === true;
        },
        { message: `the ring round ${control}, the bubble in the window` },
      )
      .toBe(true);
    await tour.getByRole('button', { name: index === STOPS.length - 1 ? 'Done' : 'Next' }).click();
  }
  await expect(tour).toBeHidden();

  // A bare visit again (the page has since written its place into the address).
  await page.goto('./');
  await expect(page.getByTestId('welcome')).toBeVisible();
  await expect(tour).toBeHidden();

  // Show me around waits under the header's other links until the welcome goes (#1917).
  await page.getByRole('button', { name: 'Close the welcome' }).click();
  await page.getByRole('button', { name: 'Show me around' }).click();
  await expect(tour).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
});

test('the page can be used while the tour shows it @mobile', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Tour the controls' }).click();
  const tour = page.getByTestId('tour');
  await expect(tour.getByRole('heading')).toHaveText('How far back in time can I go?');

  // The control the first stop rings takes a tap through the ring, and the tour stays open.
  const holocene = page
    .locator('.time-scale .time-option')
    .filter({ hasText: 'Holocene', visible: true })
    .first();
  await holocene.click();
  await expect(holocene).toHaveAttribute('aria-pressed', 'true');
  await expect(tour).toBeVisible();
  await tour.getByRole('button', { name: 'Next' }).click();
  await expect(tour.getByRole('heading')).toHaveText('What did the world look like back then?');
});

test('a stop whose control went away when the visitor tried something is passed over', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Tour the controls' }).click();
  const tour = page.getByTestId('tour');
  await expect(tour.getByRole('heading')).toHaveText('How far back in time can I go?');

  // Ice ages has no date box or views: those stops are passed over, not pointed at nothing.
  await page
    .locator('.time-scale .time-option')
    .filter({ hasText: 'Ice ages', visible: true })
    .first()
    .click();
  const ring = page.locator('.tour-ring');
  const titles: string[] = [];
  const next = tour.locator('.tour-next');
  // At most one step per stop, so a tour that never ends fails here rather than hanging.
  while ((await next.textContent()) !== 'Done' && titles.length < STOPS.length) {
    await next.click();
    await expect(ring).toBeVisible();
    titles.push((await tour.getByRole('heading').textContent()) ?? '');
  }
  expect(titles).not.toContain('What happened in a particular year?');
  expect(titles).not.toContain('What would I see from somewhere else?');
  // On a phone the ice ages fold the date panel, and the rail goes with it until it is unfolded
  // (#2086): its stops are passed over too, and the tour ends at the tools along the top.
  const phone = (page.viewportSize()?.width ?? 0) <= 760;
  expect(titles.at(-1)).toBe(phone ? 'Where do I start?' : 'What else can I show?');
});

test('a visitor can choose the tour and return to the welcome (#1593) @mobile', async ({
  page,
}) => {
  await page.goto('./');
  const tour = page.getByTestId('tour');
  const welcome = page.getByTestId('welcome');
  await expect(tour).toBeHidden();
  await welcome.getByRole('button', { name: 'Tour the controls' }).click();
  await expect(tour).toBeVisible();
  await expect(welcome).toBeHidden();
  await tour.getByRole('button', { name: 'End the tour' }).click();
  await expect(welcome).toBeVisible();
  await expect(welcome.getByRole('button', { name: 'Browse questions' })).toBeVisible();
});

test('opening the full view mid-tour sends the tour away, rather than talk of hidden controls (#1593)', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Tour the controls' }).click();
  const tour = page.getByTestId('tour');
  await expect(tour).toBeVisible();
  await (await headerTool(page, 'Hide the panels for a full view')).click();
  await expect(tour).toBeHidden();
  await expect(page.locator('.tour-ring')).toBeHidden();
  // It can be had again, from the line under the date.
  await page.getByRole('button', { name: 'Show controls' }).click();
  await page.getByRole('button', { name: 'Show me around' }).click();
  await expect(tour).toBeVisible();
});

test('a link to a place opens without the tour', async ({ page }) => {
  await page.goto('./?mode=globe&t=-584-05-28T12:00Z');
  await expect(page.locator('.hud-tools')).toBeVisible();
  await expect(page.getByTestId('tour')).toBeHidden();
});
