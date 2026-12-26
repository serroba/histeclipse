import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy, face on, as the Milky Way stop leaves it. */
const WHOLE = './?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000';

/** How each nebula's mark is drawn: its width, CSS px, and whether it and its button show. */
async function nebulaMarks(page: Page) {
  return page.locator('.neb-pin').evaluateAll((pins) =>
    pins
      .filter((pin) => !pin.hasAttribute('hidden'))
      .map((pin) => {
        const dot = getComputedStyle(pin.querySelector('i') ?? pin, '::after');
        return {
          width: Number.parseFloat(dot.width),
          shown: dot.visibility === 'visible',
          button: getComputedStyle(pin).visibility === 'visible',
        };
      }),
  );
}

test('at the Milky Way stop a phone shows glints at rest, and rings only for the open topic (#2332) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'A wide screen has no row of topics: every kind keeps its rings');
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const topic = (name: RegExp) => page.getByRole('button', { name });

  await test.step('Given the whole Galaxy with no topic open, Then no ring is drawn: each black hole and nebula is a glint, and none is named or there to tap', async () => {
    await page.goto(WHOLE);
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-black-holes', 'glints');
    await expect.poll(async () => (await nebulaMarks(page)).length).toBeGreaterThan(0);
    for (const mark of await nebulaMarks(page)) {
      expect(mark.width).toBeLessThanOrEqual(3);
      expect(mark.shown).toBe(true);
      expect(mark.button).toBe(false);
    }
    await expect(page.getByTestId('black-hole-names').locator('button:visible')).toHaveCount(0);
    await expect(page.locator('.neb-pin span:visible')).toHaveCount(0);
  });

  await test.step('When Black holes is opened, Then their rings are drawn and named, and the nebulae are away', async () => {
    await topic(/^Black holes/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'rings');
    await expect(
      page.getByTestId('black-hole-names').locator('button:visible').first(),
    ).toBeVisible();
    expect((await nebulaMarks(page)).every((mark) => !mark.shown)).toBe(true);
  });

  await test.step('When Nebulae is opened, Then each is a dot to tap, and the black holes are away', async () => {
    await topic(/^Nebulae/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
    for (const mark of await nebulaMarks(page)) {
      expect(mark.width).toBeGreaterThan(3);
      expect(mark.shown && mark.button).toBe(true);
    }
  });

  await test.step('When Arms or Planets is opened, Then neither kind is marked', async () => {
    for (const name of [/^Arms/, /^Planets/]) {
      await topic(name).click();
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      expect((await nebulaMarks(page)).every((mark) => !mark.shown)).toBe(true);
    }
  });

  await test.step('When the topic is closed, Then the glints are back', async () => {
    await topic(/^Planets/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'glints');
    expect((await nebulaMarks(page)).every((mark) => mark.shown && !mark.button)).toBe(true);
  });
  expect(problems).toEqual([]);
});

test('on a wide screen every kind keeps its rings and its names at the Milky Way stop (#2332)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'A phone shows glints at rest');
  await page.goto(WHOLE);
  await globeRendered(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-black-holes', 'rings');
  await expect(page.locator('.neb-pin span:visible').first()).toBeVisible();
  expect((await nebulaMarks(page)).every((mark) => mark.width > 3 && mark.button)).toBe(true);
});
