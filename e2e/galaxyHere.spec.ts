import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy, as the Milky Way stop leaves it. */
const WHOLE = './?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000';

/** The reader's own phone, a common small one, and the narrowest. */
const PHONES = [
  [409, 879],
  [360, 640],
  [320, 568],
] as const;

/** The middle of what `selector` covers, CSS px. */
async function middleOf(page: Page, selector: string): Promise<{ x: number; y: number }> {
  const box = await page.locator(selector).boundingBox();
  if (box === null) throw new Error(`${selector} is not on screen`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * A place in the crowd round the Sun that is the Galaxy itself, clear of the names over it: a tap
 * on a name is that name's, and a phone gives a tap beside a button to the button. Of the places
 * 18 px from the Sun, within a finger of it, the one farthest from every name. A touch needs
 * `room` round it; a mouse, which lands where it points, needs only the Galaxy under it.
 */
async function crowdRoundSun(page: Page, room = 10): Promise<{ x: number; y: number }> {
  const sun = await middleOf(page, '.measured-ring');
  const at = await page.evaluate(({ x, y }) => {
    // Names that are drawn: a nebula's glint is a button too, but hidden and not there to tap.
    const names = [...document.querySelectorAll('.empire-labels button, .measured-words')]
      .filter((name) => name.checkVisibility({ visibilityProperty: true }))
      .map((name) => name.getBoundingClientRect())
      .filter((box) => box.width > 0);
    /** How far a place is from the nearest name's box. */
    const clear = (u: number, v: number): number =>
      Math.min(
        ...names.map((box) =>
          Math.hypot(
            Math.max(box.left - u, 0, u - box.right),
            Math.max(box.top - v, 0, v - box.bottom),
          ),
        ),
      );
    const round = Array.from({ length: 12 }, (_, step) => {
      const angle = (step * Math.PI) / 6;
      const [u, v] = [x + 18 * Math.cos(angle), y + 18 * Math.sin(angle)];
      return { x: u, y: v, clear: clear(u, v) };
    }).sort((a, b) => b.clear - a.clear)[0];
    const onGalaxy =
      round !== undefined &&
      document.elementFromPoint(round.x, round.y) instanceof HTMLCanvasElement;
    return onGalaxy ? round : null;
  }, sun);
  if (at === null || at.clear < room)
    throw new Error(`names lie all round the Sun: ${JSON.stringify(at)}`);
  return at;
}

/** The number a heading or a button starts or ends with. */
const numberIn = (text: string | null): number =>
  Number((/\d[\d,]*/.exec(text ?? '')?.[0] ?? 'NaN').replaceAll(',', ''));

/** The whole Galaxy on a phone this size, with its black holes and its stars loaded, at rest. */
async function wholeGalaxy(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  const holes = page.waitForResponse(/data\/black-holes\.json/);
  const stars = page.waitForResponse(/data\/nearby-stars\.json/);
  await page.goto(WHOLE);
  await globeRendered(page);
  await Promise.all([holes, stars]);
  await expect(page.getByTestId('measured-part')).toBeVisible();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-topics', 'rest');
  await expect(page.locator('.galaxy-drawer')).toHaveAttribute('data-position', 'map');
  await expect(page.locator('.galaxy-here-ring')).toBeHidden();
}

/** Where nothing is: the corner under the header, off the Galaxy. */
async function emptySpace(page: Page): Promise<{ x: number; y: number }> {
  const hud = await page.locator('.hud').boundingBox();
  return { x: 14, y: (hud?.y ?? 0) + (hud?.height ?? 0) + 24 };
}

for (const [width, height] of PHONES) {
  test(`a tap on the Galaxy asks what is here, at ${String(width)} × ${String(height)} (#2334) @mobile`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'A wide screen lists in its side panel (galaxyWide.spec.ts)');
    const problems = collectProblems(page);
    const globe = page.getByTestId('globe');
    const drawer = page.locator('.galaxy-drawer');
    const here = page.locator('.galaxy-here');
    const ring = page.locator('.galaxy-here-ring');
    const heading = (kind: RegExp) => here.getByRole('heading', { name: kind });

    await test.step('Given the whole Galaxy on a phone, with no topic open', async () => {
      await wholeGalaxy(page, width, height);
    });

    await test.step('When the crowd round the Sun is tapped, Then the drawer opens on Here and lists the Sun, the black holes, the nebulae and the stars with planets there', async () => {
      const sun = await crowdRoundSun(page);
      await page.touchscreen.tap(sun.x, sun.y);
      await expect(globe).toHaveAttribute('data-topics', 'here');
      await expect(drawer).toHaveAttribute('data-position', 'half');
      await expect(drawer.getByRole('heading', { name: 'Here', level: 2 })).toBeVisible();
      await expect(heading(/ stars$/)).toBeVisible();
      await expect(here.getByRole('button', { name: /^The Sun/ })).toBeVisible();
      await expect(heading(/ black holes$/)).toBeVisible();
      await expect(heading(/ nebulae?$/)).toBeVisible();
      await expect(heading(/ stars? with planets$/)).toBeVisible();
      // No topic is marked: this is what is there, of every kind.
      await expect(page.locator('.galaxy-topic-row [aria-pressed="true"]')).toHaveCount(0);
    });

    await test.step('And a ring on the Galaxy shows the patch searched, round the Sun still once the Galaxy has moved up to make room', async () => {
      await expect(ring).toBeVisible();
      await expect
        .poll(async () => {
          const [patch, sun] = await Promise.all([
            middleOf(page, '.galaxy-here-ring'),
            middleOf(page, '.measured-ring'),
          ]);
          return Math.hypot(patch.x - sun.x, patch.y - sun.y);
        })
        .toBeLessThan(24);
      const box = await ring.boundingBox();
      expect(box?.width).toBeCloseTo(48, 0);
    });

    await test.step('And the counts are no more than the topics hold', async () => {
      const topic = (name: RegExp) =>
        page.locator('.galaxy-topic-row').getByRole('button', { name });
      const holes = numberIn(await heading(/ black holes$/).textContent());
      expect(holes).toBeGreaterThan(1);
      expect(holes).toBeLessThanOrEqual(numberIn(await topic(/^Black holes/).textContent()));
      const nebulae = numberIn(await heading(/ nebulae?$/).textContent());
      expect(nebulae).toBeGreaterThan(0);
      expect(nebulae).toBeLessThanOrEqual(numberIn(await topic(/^Nebulae/).textContent()));
    });

    await test.step('When empty space is tapped, Then the drawer closes back to its row and the ring goes', async () => {
      const empty = await emptySpace(page);
      await page.touchscreen.tap(empty.x, empty.y);
      await expect(globe).toHaveAttribute('data-topics', 'rest');
      await expect(drawer).toHaveAttribute('data-position', 'map');
      await expect(ring).toBeHidden();
    });

    expect(problems).toEqual([]);
  });
}

test('what a tap finds is what the lists hold, and a drag still turns the Galaxy (#2334) @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'A wide screen lists in its side panel (galaxyWide.spec.ts)');
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const drawer = page.locator('.galaxy-drawer');
  const here = page.locator('.galaxy-here');
  const ring = page.locator('.galaxy-here-ring');
  let planets = 0;

  await test.step('Given the whole Galaxy on the reader’s phone, and the crowd round the Sun tapped', async () => {
    await wholeGalaxy(page, ...PHONES[0]);
    const sun = await crowdRoundSun(page);
    await page.touchscreen.tap(sun.x, sun.y);
    await expect(globe).toHaveAttribute('data-topics', 'here');
    planets = numberIn(
      await here.getByRole('heading', { name: / stars? with planets$/ }).textContent(),
    );
    expect(planets).toBeGreaterThan(100);
  });

  await test.step('When the last line of the stars with planets is tapped, Then their topic opens with as many in its list, and the ring is gone', async () => {
    await here.getByRole('button', { name: /^All stars with planets/ }).click();
    await expect(globe).toHaveAttribute('data-topics', 'planets');
    await expect(
      drawer.getByRole('heading', { name: `All ${planets.toLocaleString('en')}, nearest first` }),
    ).toBeVisible();
    await expect(ring).toBeHidden();
  });

  await test.step('When empty space is tapped with a topic open, Then the drawer closes back to its row', async () => {
    const empty = await emptySpace(page);
    await page.touchscreen.tap(empty.x, empty.y);
    await expect(globe).toHaveAttribute('data-topics', 'rest');
    await expect(drawer).toHaveAttribute('data-position', 'map');
  });

  await test.step('When the Galaxy is dragged from the crowd, Then it turns and nothing is asked', async () => {
    const before = page.url();
    const sun = await crowdRoundSun(page, 1);
    await page.mouse.move(sun.x, sun.y);
    await page.mouse.down();
    await page.mouse.move(sun.x + 40, sun.y + 10, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => page.url()).not.toBe(before);
    await expect(globe).toHaveAttribute('data-topics', 'rest');
    await expect(ring).toBeHidden();
  });

  expect(problems).toEqual([]);
});
