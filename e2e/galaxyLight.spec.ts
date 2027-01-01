import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** How opaque the globe's canvas is just above the name of the Galaxy's centre, 0 to 255. */
async function opacityAtCentre(page: Page): Promise<number> {
  const name = page.getByRole('button', { name: 'Sagittarius A*', exact: true });
  const box = await name.boundingBox();
  if (box === null) return 0;
  return page
    .getByTestId('globe')
    .locator(':scope > canvas')
    .evaluate(
      async (canvas: HTMLCanvasElement, at) => {
        const { left, top, width } = canvas.getBoundingClientRect();
        const ratio = canvas.width / width;
        const sample = document.createElement('canvas');
        sample.width = 40;
        sample.height = 16;
        const context = sample.getContext('2d', { willReadFrequently: true });
        if (context === null) throw new Error('no sample');
        // Nudged, it draws again: read in a redraw, before WebGL clears.
        canvas.dispatchEvent(
          new WheelEvent('wheel', { deltaY: 1, bubbles: true, cancelable: true }),
        );
        let most = 0;
        for (let frame = 0; frame < 5; frame++) {
          await new Promise((drawn) => requestAnimationFrame(drawn));
          context.clearRect(0, 0, 40, 16);
          const [x, y] = [(at.x - left - 20) * ratio, (at.y - top - 20) * ratio];
          context.drawImage(canvas, x, y, 40 * ratio, 16 * ratio, 0, 0, 40, 16);
          const { data } = context.getImageData(0, 0, 40, 16);
          let sum = 0;
          for (let pixel = 3; pixel < data.length; pixel += 4) sum += data[pixel] ?? 0;
          most = Math.max(most, sum / (40 * 16));
        }
        return most;
      },
      { x: box.x + box.width / 2, y: box.y },
    );
}

// Chrome on a wide-colour screen, as Apple's are, drops light with no opacity (`addedLight.ts`).
// This browser shows it all the same, so a picture of the page would miss it: the canvas does not.
test('the Galaxy’s light is as opaque as it is bright, so every screen shows it', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000');
  await globeRendered(page);
  await expect.poll(() => opacityAtCentre(page)).toBeGreaterThan(80);
  expect(problems).toEqual([]);
});
