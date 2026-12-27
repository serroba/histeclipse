import type { Page } from '@playwright/test';

import { serveGround } from './groundRelease';
import { collectProblems, expect, globeRendered, GPU, test } from './support';

/**
 * Close up, Earth's full-size Blue Marble comes in tiles (#568): only those in view, and none at
 * the usual distance. Very close in, the 500 m map's tiles instead (#569), and only there: they
 * come from Histeclipse Earth, over the level kept here (#1996).
 * Phones take them too, fewer at once (#578); graphics that cannot hold the
 * 4096 map take none, and the camera stops at 1.05 radii.
 */

/** The most tiles a phone draws at once (`src/globe/tileLimits.ts`). */
const PHONE_SHOWN = 12;

/** The tiles asked for, by path under the tiles' folder. */
function tileRequests(page: Page): string[] {
  const tiles: string[] = [];
  page.on('request', (request) => {
    const match = /\/textures\/earth-tiles\/(.+)$/.exec(request.url());
    if (match?.[1] !== undefined) tiles.push(match[1]);
  });
  return tiles;
}

test(
  'close up, Earth’s map comes in tiles, only those in view, the sharpest only very close in; from afar, none',
  GPU,
  async ({ page }, info) => {
    // The scene is heavy, and CI draws it in software.
    test.slow();
    const problems = collectProblems(page);
    const phone = info.project.name === 'mobile';
    const tiles = tileRequests(page);
    const asked = await serveGround(page);
    const globe = page.getByTestId('globe');
    await test.step('Given Earth at the usual distance', async () => {
      await page.goto('./?t=2024-04-08T12:00Z');
      await globeRendered(page);
    });
    await test.step('Then no tile is fetched, nor their list', async () => {
      await expect(globe).toHaveAttribute('data-earth-tiles', '0/0/0');
      expect(tiles).toEqual([]);
      expect(asked).toEqual([]);
    });
    await test.step('When they come down to 50 km over the Nile', async () => {
      await page.goto('./?t=2024-04-08T12:00Z&cam=30,31,1.008');
      await globeRendered(page);
      await expect(globe).toHaveAttribute('data-sharp', 'earth', { timeout: 30_000 });
    });
    await test.step('Then the 500 m tile beneath comes from Histeclipse Earth and is drawn alone, on a phone too', async () => {
      await expect(globe).toHaveAttribute('data-earth-tiles-level', '5', { timeout: 30_000 });
      await expect(globe).toHaveAttribute('data-earth-tiles', '1/2/2');
      // 30° N 31° E: level 5's 38th tile east of 180° W and 11th south of the pole, 5.625° a side.
      expect(asked).toEqual([
        'manifest.json',
        'ground-c1.json',
        expect.stringMatching(/^cbf0439a.+\.webp$/),
      ]);
      // And from here only the tile twice as wide that stood in for it.
      expect(tiles).toEqual(['manifest.json', '4/18/5.webp']);
    });
    // A phone takes tiles from nearer in (1.3 radii), where its tall view holds fewer.
    const height = phone ? '1.2' : '1.3';
    await test.step('When they rise over the corner of four tiles', async () => {
      tiles.length = 0;
      asked.length = 0;
      await page.goto(`./?t=2024-04-08T12:00Z&cam=22.5,22.5,${height}`);
      await globeRendered(page);
    });
    await test.step('Then those four and their neighbours in view, and no others', async () => {
      await expect(globe).toHaveAttribute('data-earth-tiles', /^([4-9]|1[0-6])\/\1\/\1$/, {
        timeout: 30_000,
      });
      const fetched = tiles.filter((tile) => tile !== 'manifest.json');
      // From this high, the full Blue Marble's tiles: none of the 500 m map's.
      expect(fetched.every((tile) => tile.startsWith('4/'))).toBe(true);
      expect(asked).toEqual([]);
      expect(fetched).toEqual(
        expect.arrayContaining(['4/17/5.webp', '4/18/5.webp', '4/17/6.webp']),
      );
      expect(fetched).toContain('4/18/6.webp');
      if (phone) expect(fetched.length).toBeLessThanOrEqual(PHONE_SHOWN);
      // The view is some 40° across at most: within two tiles of the corner, never the far side.
      for (const tile of fetched) {
        const [, x = -1, y = -1] = tile.split(/[/.]/).map(Number);
        expect(x).toBeGreaterThanOrEqual(15);
        expect(x).toBeLessThanOrEqual(20);
        expect(y).toBeGreaterThanOrEqual(3);
        expect(y).toBeLessThanOrEqual(8);
      }
    });
    expect(problems).toEqual([]);
  },
);

test('50 km up, the ground is still drawn when Histeclipse Earth cannot be reached (#1996) @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const tiles = tileRequests(page);
  const asked = await serveGround(page, true);
  const globe = page.getByTestId('globe');
  await test.step('Given Earth out of reach, When they come down to 50 km over the Nile', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&cam=30,31,1.008');
    await globeRendered(page);
  });
  await test.step('Then the tile kept here is drawn, and Earth was asked once', async () => {
    await expect(globe).toHaveAttribute('data-earth-tiles-level', '4', { timeout: 30_000 });
    await expect.poll(() => asked).toEqual(['manifest.json']);
    expect(tiles).toEqual(['manifest.json', '4/18/5.webp']);
  });
  expect(problems).toEqual([]);
});

test('graphics that cannot hold the 4096 map get no tiles, and stop at 1.05 radii @acceptance', async ({
  page,
}) => {
  test.slow();
  // Graphics that hold textures 2048 pixels wide at most, as the oldest phones' do.
  await page.addInitScript(() => {
    for (const context of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const get = Object.getOwnPropertyDescriptor(context.prototype, 'getParameter')?.value as (
        this: WebGLRenderingContext,
        name: number,
      ) => unknown;
      context.prototype.getParameter = function (this: WebGLRenderingContext, name: number) {
        return name === this.MAX_TEXTURE_SIZE ? 2048 : get.call(this, name);
      };
    }
  });
  const tiles = tileRequests(page);
  const canvas = page.getByTestId('globe').locator(':scope > canvas');
  await test.step('Given a link 50 km over the Nile', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&cam=30,31,1.008');
    await globeRendered(page);
  });
  await test.step('Then the camera comes no nearer than 1.05 radii, about 320 km up', async () => {
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},1\.050/);
    await expect(page.getByRole('slider', { name: 'Distance' })).toHaveValue('0');
  });
  await test.step('When they zoom past the closest imagery into the cutaway', async () => {
    await canvas.hover();
    await page.mouse.wheel(0, -120);
    await expect(page.getByRole('dialog', { name: 'Inside Earth' })).toBeVisible();
  });
  await test.step('Then it stays at 1.05 radii, the zoom rail’s end, and no tile is fetched', async () => {
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},1\.050/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-earth-tiles', '0/0/0');
    expect(tiles).toEqual([]);
  });
});

test('the camera comes down to about 50 km above Earth, and no nearer the Moon than before', async ({
  page,
}) => {
  test.slow();
  await serveGround(page);
  const canvas = page.getByTestId('globe').locator(':scope > canvas');
  await test.step('Given Earth from 130 km up, they zoom in all the way', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&cam=30,31,1.02');
    await globeRendered(page);
    await canvas.hover();
    for (let step = 0; step < 30; step += 1) await page.mouse.wheel(0, -400);
  });
  await test.step('Then the camera stops 1.008 radii from the centre, about 50 km up', async () => {
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},1\.008/);
  });
  await test.step('Given the Moon close up, they zoom in all the way', async () => {
    await page.goto('./?t=2024-04-08T12:00Z&focus=moon&cam=0,0,1.2');
    await globeRendered(page);
    await canvas.hover();
    for (let step = 0; step < 30; step += 1) await page.mouse.wheel(0, -400);
  });
  await test.step('Then it stops at 1.05 Moon radii, as before', async () => {
    await expect(page).toHaveURL(/cam=-?\d+\.\d{4},-?\d+\.\d{4},1\.050&focus=moon/);
  });
});
