import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy, face on, as the Milky Way stop leaves it. */
const WHOLE = './?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000';

/** How the nebulae are marked: each a small glint, each a dot to tap, or none shown. */
async function nebulaMarks(page: Page): Promise<string> {
  return page.locator('.neb-pin').evaluateAll((pins) => {
    const kinds = pins
      .filter((pin) => !pin.hasAttribute('hidden'))
      .map((pin) => {
        const dot = getComputedStyle(pin.querySelector('i') ?? pin, '::after');
        const button = getComputedStyle(pin).visibility === 'visible';
        if (dot.visibility !== 'visible') return 'away';
        const small = Number.parseFloat(dot.width) <= 3;
        if (small && !button) return 'glints';
        return !small && button ? 'dots' : 'mixed';
      });
    return kinds.length === 0 ? 'none' : [...new Set(kinds)].join();
  });
}

/** The marks change on the frame after the topic does. */
const nebulae = (page: Page) => expect.poll(() => nebulaMarks(page));

// On a phone the topics are its drawer's row; on a wide screen, its side panel's (#2343).
test('at the Milky Way stop each kind is a glint at rest, and ringed only while its topic is open (#2332) @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const topic = (name: RegExp) => page.getByRole('button', { name });

  await test.step('Given the whole Galaxy with no topic open, Then no ring is drawn: each black hole and nebula is a glint, and none is named or there to tap', async () => {
    const holes = page.waitForResponse(/data\/black-holes\.json/);
    await page.goto(WHOLE);
    await globeRendered(page);
    await holes;
    await expect(globe).toHaveAttribute('data-black-holes', 'glints');
    await nebulae(page).toBe('glints');
    await expect(page.getByTestId('black-hole-names').locator('button:visible')).toHaveCount(0);
    await expect(page.locator('.neb-pin span:visible')).toHaveCount(0);
  });

  await test.step('When Black holes is opened, Then their rings are drawn, and the nebulae are away', async () => {
    await topic(/^Black holes/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'rings');
    await nebulae(page).toBe('away');
  });

  await test.step('When Nebulae is opened, Then each is a dot to tap, and the black holes are away', async () => {
    await topic(/^Nebulae/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
    await nebulae(page).toBe('dots');
  });

  await test.step('When Arms or Planetary systems is opened, Then neither kind is marked', async () => {
    for (const name of [/^Arms/, /^Planetary systems/]) {
      await topic(name).click();
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      await nebulae(page).toBe('away');
    }
  });

  await test.step('When the topic is closed, Then the glints are back', async () => {
    await topic(/^Planetary systems/).click();
    await expect(globe).toHaveAttribute('data-black-holes', 'glints');
    await nebulae(page).toBe('glints');
  });
  expect(problems).toEqual([]);
});
