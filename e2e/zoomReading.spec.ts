import type { Page } from '@playwright/test';

import { expect, globeRendered, test } from './support';

/** Light-years in Earth radii, the scene's unit. */
const LIGHT_YEAR = 1.485e9;

interface Reading {
  readonly words: string;
  /** How far the distance's middle is from the knob's line, px. */
  readonly fromKnob: number;
  /** The gap between the distance and the track, px. */
  readonly gap: number;
  readonly left: number;
  /** The names that show and lie under the distance. */
  readonly over: string[];
}

async function reading(page: Page): Promise<Reading> {
  return page.getByTestId('zoom-readout').evaluate((label) => {
    const track = document.querySelector('.zoom-track')?.getBoundingClientRect();
    const slider = document.querySelector<HTMLInputElement>('.zoom-slider');
    if (!track || !slider) throw new Error('No track');
    const box = label.getBoundingClientRect();
    const knob = track.top + (Number(slider.value) / 1000) * track.height;
    const over = [...document.querySelectorAll<HTMLElement>('.zoom-stop')]
      .filter((stop) => {
        if (stop.hidden === true || getComputedStyle(stop).opacity === '0') return false;
        const name = stop.getBoundingClientRect();
        const width = Math.min(name.right, box.right) - Math.max(name.left, box.left);
        const height = Math.min(name.bottom, box.bottom) - Math.max(name.top, box.top);
        return width > 0.5 && height > 0.5;
      })
      .map((stop) => stop.textContent);
    return {
      words: label.textContent,
      fromKnob: Math.abs((box.top + box.bottom) / 2 - knob),
      gap: track.left - box.right,
      left: box.left,
      over,
    };
  });
}

/** Beside the knob: on its line or the nearest name's, left of the track, over no name. */
function expectBeside(found: Reading, words: string): void {
  expect(found.words).toBe(words);
  expect(found.fromKnob).toBeLessThanOrEqual(30);
  expect(found.gap).toBeGreaterThanOrEqual(0);
  expect(found.left).toBeGreaterThanOrEqual(0);
  expect(found.over).toEqual([]);
}

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [409, 879],
] as const) {
  test(`at ${String(width)} px wide the distance is written beside the zoom's knob, over no stop's name (#2337) @mobile`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width, height });
    else test.skip(width !== 409, 'A wide screen is one size');
    const rail = page.getByRole('group', { name: 'Zoom', exact: true });
    const wake = async () => {
      await rail.getByRole('slider', { name: 'Distance' }).hover();
      await page.mouse.wheel(0, 1);
      await expect(rail.locator('.zoom-stop:not([hidden])').first()).toHaveCSS('opacity', '1');
    };
    for (const [cam, words] of [
      [100 * LIGHT_YEAR, '100 light-years'],
      [1000 * LIGHT_YEAR, '1,000 light-years'],
    ] as const) {
      await test.step(`Given a view ${words} out, Then the distance is on the knob's line`, async () => {
        await page.goto(`./?t=2024-05-08T12:00&cam=20,0,${String(cam)}`);
        await globeRendered(page);
        await expect(page.getByTestId('zoom-readout')).toHaveText(words);
        await expect.poll(async () => (await reading(page)).fromKnob).toBeLessThanOrEqual(30);
        expectBeside(await reading(page), words);
      });
      if (!isMobile) continue;
      await test.step('When a phone’s names have faded, Then it is right beside the track', async () => {
        await expect(rail).toHaveAttribute('data-labels-idle', '', { timeout: 10_000 });
        await expect.poll(async () => (await reading(page)).gap).toBeLessThan(16);
      });
      await test.step('When the names come back, Then it is clear of them', async () => {
        await wake();
        await expect.poll(async () => (await reading(page)).gap).toBeGreaterThan(16);
        expectBeside(await reading(page), words);
      });
    }
  });
}
