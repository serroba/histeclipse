import type { Page } from '@playwright/test';

import { expect, globeRendered, test } from './support';

/** Light-years in Earth radii, the scene's unit. */
const LIGHT_YEAR = 1.485e9;

type Box = readonly [left: number, top: number, right: number, bottom: number];

/** Where each part is drawn, px; a part that is not shown is left out. */
async function parts(page: Page): Promise<Record<string, Box>> {
  return page.evaluate(() => {
    const selectors = {
      wayOut: '.zoom-way-out',
      distance: '.zoom-reading',
      zoomIn: '.zoom-step[aria-label="Zoom in"]',
      zoomOut: '.zoom-step[aria-label="Zoom out"]',
      // The drawer, which at rest is its row of topics alone (#2333).
      topics: '.galaxy-drawer',
    };
    const found: Record<string, [number, number, number, number]> = {};
    for (const [name, selector] of Object.entries(selectors)) {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      if (box !== undefined && box.width > 0 && box.height > 0)
        found[name] = [box.left, box.top, box.right, box.bottom];
    }
    return found;
  });
}

/** The pairs of parts that lie over each other by more than half a pixel. */
function overlaps(boxes: Record<string, Box>): string[] {
  const names = Object.keys(boxes);
  return names.flatMap((a, k) =>
    names
      .slice(k + 1)
      .filter((b) => {
        const [p, q] = [boxes[a], boxes[b]];
        if (p === undefined || q === undefined) return false;
        const width = Math.min(p[2], q[2]) - Math.max(p[0], q[0]);
        const height = Math.min(p[3], q[3]) - Math.max(p[1], q[1]);
        return width > 0.5 && height > 0.5;
      })
      .map((b) => `${a} over ${b}`),
  );
}

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [409, 879],
] as const) {
  test(`at ${String(width)} px wide the way out of the Milky Way is beside the zoom's −, clear of the distance and the topics (#2337) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The topic row is a phone’s');
    await page.setViewportSize({ width, height });
    const way = page.getByRole('button', { name: 'Beyond the Milky Way' });
    await test.step('Given the whole Galaxy, with no topic open', async () => {
      await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
      await globeRendered(page);
      await expect(way).toBeVisible();
      await expect(page.locator('.galaxy-topic-row')).toBeVisible();
    });
    await test.step('Then the way out ends where − begins, on its row, and nothing lies over anything', async () => {
      const boxes = await parts(page);
      const { wayOut, zoomOut } = boxes;
      if (wayOut === undefined || zoomOut === undefined) throw new Error('No way out, or no −');
      expect(wayOut[0]).toBeGreaterThanOrEqual(0);
      expect(wayOut[2]).toBeLessThanOrEqual(zoomOut[0]);
      expect(zoomOut[0] - wayOut[2]).toBeLessThan(12);
      expect(wayOut[1]).toBeGreaterThanOrEqual(zoomOut[1]);
      expect(wayOut[3]).toBeLessThanOrEqual(zoomOut[3] + 0.5);
      expect(Object.keys(boxes)).toEqual(expect.arrayContaining(['distance', 'topics', 'zoomIn']));
      expect(overlaps(boxes)).toEqual([]);
    });
    await test.step('When a topic is opened, Then the way out gives way to the drawer, and nothing lies over anything (#2333)', async () => {
      const topic = page
        .getByRole('group', { name: 'What to see in the Galaxy' })
        .getByRole('button', { name: /^Black holes/ });
      await topic.tap();
      await expect(page.locator('.galaxy-drawer')).toHaveAttribute('data-position', 'half');
      // Beside −, with the Galaxy framed over the drawer, it would lie over the Galaxy's names.
      await expect(way).toBeHidden();
      const boxes = await parts(page);
      // On a short phone the zoom folds away while the drawer is up; whatever is left is clear.
      expect(Object.keys(boxes)).toContain('topics');
      if (height > 800) expect(Object.keys(boxes)).toContain('distance');
      expect(overlaps(boxes)).toEqual([]);
      await topic.tap();
      await expect(way).toBeVisible();
    });
  });
}

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
] as const) {
  test(`at ${String(width)} × ${String(height)} a link to the whole Galaxy from another screen is at the Milky Way stop, with the way out (#2429)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'These are a wide screen’s sizes');
    await page.setViewportSize({ width, height });
    // The stop as a phone has it: at 1024 × 768 the panels put this screen's own farther out.
    await page.goto('./?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000');
    await globeRendered(page);
    await expect(page.getByTestId('zoom-readout')).toHaveText('160,000 light-years');
    await expect(page.locator('.zoom-stop[aria-pressed="true"]')).toHaveText('Milky Way');
    await expect(page.getByRole('button', { name: 'Beyond the Milky Way' })).toBeVisible();
    const boxes = await parts(page);
    expect(Object.keys(boxes)).toEqual(expect.arrayContaining(['wayOut', 'distance', 'zoomOut']));
    expect(overlaps(boxes)).toEqual([]);
  });
}

test('the way out of the Milky Way shows only where the next stop out is the Local Group (#2337) @mobile', async ({
  page,
}) => {
  const way = page.getByRole('button', { name: 'Beyond the Milky Way' });
  const reading = page.getByTestId('zoom-readout');
  await test.step('Given a view 1,000 light-years from Earth, Then there is no way out yet', async () => {
    await page.goto(`./?t=2024-05-08T12:00&cam=20,0,${String(1000 * LIGHT_YEAR)}`);
    await globeRendered(page);
    await expect(reading).toHaveText('1,000 light-years');
    await expect(way).toBeHidden();
  });
  await test.step('When the view is of the whole Galaxy, Then the way out is offered', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
    await globeRendered(page);
    await expect(way).toBeVisible();
  });
  await test.step('When it is taken, Then the Local Group opens and the way out has gone', async () => {
    await way.click();
    await expect(page.locator('.outside-sky')).toBeVisible();
    await expect(page.locator('.zoom-stop[aria-pressed="true"]')).toHaveText('Local Group');
    await expect(way).toBeHidden();
  });
});
