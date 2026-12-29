import type { Page } from '@playwright/test';

import { isCatalogueNumber, NAME_BUDGET } from '../src/features/milkyWay/nameRule';
import { collectProblems, expect, globeRendered, test } from './support';

/** The whole Galaxy, as the Milky Way stop leaves it. */
const WHOLE = './?t=2026-12-26T12:00&cam=27.13,-167.14,230000000000000';
/** Earth radii in a light-year, as the camera's distance is kept in the address. */
const LIGHT_YEAR = 1.48328e9;
/** From the Galaxy whole down to the stars round the Sun, light-years. */
const STEPS = [250_000, 30_000, 5000, 1000, 100, 20];
/** The sizes the epic names for a wide screen (#2330). */
const WIDE = [
  [1024, 768],
  [1440, 900],
] as const;

interface Shown {
  readonly name: string;
  readonly box: readonly [number, number, number, number];
}

/** Every name in space on screen, and every control, with its box. */
async function onScreen(page: Page): Promise<{ names: Shown[]; controls: Shown[] }> {
  return page.evaluate(() => {
    const seen = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
        .map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return { name: one.textContent.trim(), box: [left, top, right, bottom] as const };
        })
        .filter(({ box: [left, top, right, bottom] }) => right > left && bottom > top);
    return {
      names: seen(
        '.space-name, .space-marker span, .neb-pin span, .host-star span, .measured-words',
      ).filter(({ name }) => name !== ''),
      controls: seen(
        '.hud, .bottom, .galaxy-panel, .host-jump, .zoom-rail :is(button, input, .zoom-reading)',
      ),
    };
  });
}

const touching = (a: Shown, b: Shown): boolean =>
  a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3];

/**
 * No more names than a wide screen's budget, and none touching. At rest none is a catalogue
 * number; the open topic's `own` names may be, as the rule has it (`nameRule.ts`): HH 47 is what
 * that nebula is called.
 */
async function namesKeepTheRule(page: Page, own = false): Promise<void> {
  await expect(async () => {
    const { names, controls } = await onScreen(page);
    expect(names.length).toBeLessThanOrEqual(NAME_BUDGET.wide);
    for (const [index, one] of names.entries()) {
      if (!own) expect(isCatalogueNumber(one.name), one.name).toBe(false);
      for (const other of [...names.slice(index + 1), ...controls]) {
        expect(touching(one, other), `${one.name} touches ${other.name}`).toBe(false);
      }
    }
  }).toPass({ timeout: 15_000 });
}

/** How the nebulae are marked: each a small glint, each a dot to click, or none shown. */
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

/** The names of the Galaxy's own things in space: not the words on the part measured. */
async function named(page: Page): Promise<string[]> {
  const { names } = await onScreen(page);
  return names.map(({ name }) => name).filter((name) => name !== 'Measured star by star');
}

/** Where the camera is and the moment shown, as the address has them, to a whole number. */
function viewOf(page: Page): string {
  const query = new URL(page.url()).searchParams;
  const [lat, lon, distance] = (query.get('cam') ?? '').split(',').map(Number);
  return [query.get('t'), lat?.toFixed(1), lon?.toFixed(1), distance?.toPrecision(6)].join(' ');
}

/** The whole Galaxy on a screen this size, with its black holes and its stars loaded, at rest. */
async function wholeGalaxy(page: Page, width: number, height: number, link = WHOLE): Promise<void> {
  await page.setViewportSize({ width, height });
  const holes = page.waitForResponse(/data\/black-holes\.json/);
  const stars = page.waitForResponse(/data\/nearby-stars\.json/);
  await page.goto(link);
  await globeRendered(page);
  await Promise.all([holes, stars]);
  await expect(page.getByTestId('measured-part')).toBeVisible();
}

for (const [width, height] of WIDE) {
  const size = `${String(width)} × ${String(height)}`;

  test(`at the Milky Way stop a wide screen keeps the phone’s rules, the side panel its drawer, at ${size} (#2343)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'A phone has its drawer');
    const problems = collectProblems(page);
    const globe = page.getByTestId('globe');
    const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
    const topic = (name: string) => panel.getByRole('button', { name, exact: true });
    const nebulae = () => expect.poll(() => nebulaMarks(page));
    let view = '';

    await test.step('Given the whole Galaxy with nothing open, Then no ring is drawn, the Sun and Sagittarius A* alone are named, and the panel is its row of topics', async () => {
      await wholeGalaxy(page, width, height);
      await expect(globe).toHaveAttribute('data-black-holes', 'glints');
      await nebulae().toBe('glints');
      await expect
        .poll(async () => (await named(page)).toSorted())
        .toEqual(['Sagittarius A*', 'Sun']);
      await expect(page.locator('.host-star:visible')).toHaveCount(0);
      await expect(panel).toBeVisible();
      await expect(panel).toHaveAttribute('data-open', 'rest');
      await expect(panel.locator('.galaxy-panel-topics button')).toHaveText([
        'Where am I?',
        'Black holes',
        'Nebulae',
        'Arms',
        'Planetary systems',
        'Stars',
      ]);
      await expect(panel.locator('[aria-pressed="true"]')).toHaveCount(0);
      await expect(panel.locator('.galaxy-drawer-body')).toBeHidden();
      await namesKeepTheRule(page);
      view = viewOf(page);
    });

    await test.step('When Black holes is opened, Then their rings alone are drawn, with their key and their list in the panel, and neither the camera nor the time has moved', async () => {
      await topic('Black holes').click();
      await expect(globe).toHaveAttribute('data-black-holes', 'rings');
      await nebulae().toBe('away');
      await expect(page).toHaveURL(/topic=black-holes/);
      await expect(panel.getByRole('heading', { name: 'Black holes', level: 2 })).toBeVisible();
      await expect(panel.locator('.galaxy-drawer-key li')).toHaveCount(4);
      await expect(panel.locator('[data-hole]')).toHaveCount(82);
      const names = await named(page);
      expect(names).toContain('Sun');
      for (const name of names) expect(name).not.toMatch(/arm$|Nebula/);
      await namesKeepTheRule(page);
      expect(viewOf(page)).toBe(view);
    });

    await test.step('When each other topic is opened, Then its own kind alone is marked or named, its key and its list one click from the row', async () => {
      await topic('Nebulae').click();
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      await nebulae().toBe('dots');
      await expect(panel.locator('.galaxy-drawer-list li button').first()).toBeVisible();
      await namesKeepTheRule(page, true);

      await topic('Arms').click();
      await nebulae().toBe('away');
      await expect
        .poll(async () => (await named(page)).some((name) => name.endsWith('arm')))
        .toBe(true);
      await expect(panel.locator('.galaxy-drawer-key li').first()).toBeVisible();
      await expect(panel.locator('.galaxy-drawer-list li button').first()).toBeVisible();
      await namesKeepTheRule(page);

      await topic('Planetary systems').click();
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      await expect(panel.locator('.galaxy-drawer-list li button').first()).toBeVisible();
      await namesKeepTheRule(page);
      expect(viewOf(page)).toBe(view);
    });

    await test.step('When Stars colours by how we know it, Then the key says which part is a model, and no other kind’s colour is beside the grey, open or shut', async () => {
      await topic('Stars').click();
      await panel.getByRole('button', { name: 'How we know it', exact: true }).click();
      await expect(page).toHaveURL(/colour=known/);
      await expect(panel.locator('.galaxy-drawer-key')).toContainText('Modelled');
      await expect(page.locator('[data-known]')).toHaveCount(1);
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      await nebulae().toBe('away');
      // The same button shuts the topic: the panel is its row again, and the colours stay.
      await topic('Stars').click();
      await expect(panel).toHaveAttribute('data-open', 'rest');
      await expect(page).not.toHaveURL(/topic=/);
      await expect(globe).toHaveAttribute('data-black-holes', 'hidden');
      await nebulae().toBe('away');
      expect(viewOf(page)).toBe(view);
    });

    await test.step('When “Where am I?” is opened and shut, Then the map is in the panel and out of it', async () => {
      await topic('Where am I?').click();
      await expect(panel).toHaveAttribute('data-open', 'where');
      await expect(panel.locator('.galaxy-map')).toBeVisible();
      await topic('Where am I?').click();
      await expect(panel).toHaveAttribute('data-open', 'rest');
    });
    expect(problems).toEqual([]);
  });

  test(`a link to a topic opens it in the side panel, by keyboard too, at ${size} (#2343)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'A phone opens the same link in its drawer');
    const problems = collectProblems(page);
    const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
    await wholeGalaxy(page, width, height, `${WHOLE}&topic=nebulae`);
    // The Milky Way layer is off: the topic alone opens the panel.
    await expect(page).not.toHaveURL(/layers=[^&]*milkyWay/);
    await expect(panel.getByRole('heading', { name: 'Nebulae', level: 2 })).toBeVisible();
    const nebulae = panel.getByRole('button', { name: 'Nebulae', exact: true });
    await expect(nebulae).toHaveAttribute('aria-pressed', 'true');
    await expect(nebulae).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => nebulaMarks(page)).toBe('dots');
    // The keyboard shuts it and opens another, as a click does.
    await nebulae.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toHaveAttribute('data-open', 'rest');
    await expect(nebulae).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(panel.getByRole('heading', { name: 'Arms', level: 2 })).toBeVisible();
    await expect(page).toHaveURL(/topic=arms/);
    expect(problems).toEqual([]);
  });

  test(`a click on the Galaxy lists what is there in the side panel, and a drag still turns it, at ${size} (#2343)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'A phone lists it in its drawer');
    const problems = collectProblems(page);
    const panel = page.getByRole('region', { name: 'The Milky Way', exact: true });
    const here = panel.locator('.galaxy-here');
    const ring = page.locator('.galaxy-here-ring');
    await wholeGalaxy(page, width, height);
    const sun = await page.locator('.measured-ring').boundingBox();
    if (sun === null) throw new Error('The part measured star by star is not on screen');
    // In the crowd round the Sun, clear of its name.
    const at = { x: sun.x + sun.width / 2 - 14, y: sun.y + sun.height / 2 + 10 };

    await test.step('When the crowd round the Sun is clicked, Then the panel lists what is there under Here, and a ring shows the patch', async () => {
      const now = await page.locator('.measured-ring').boundingBox();
      if (now === null) throw new Error('The part measured star by star is not on screen');
      await page.mouse.click(now.x + now.width / 2 - 14, now.y + now.height / 2 + 10);
      await expect(panel).toHaveAttribute('data-open', 'here');
      await expect(panel.getByRole('heading', { name: 'Here', level: 2 })).toBeVisible();
      await expect(here.getByRole('heading', { name: / stars$/ })).toBeVisible();
      await expect(here.getByRole('heading', { name: / black holes$/ })).toBeVisible();
      await expect(here).toContainText('clicked');
      await expect(ring).toBeVisible();
      await expect(panel.locator('[aria-pressed="true"]')).toHaveCount(0);
    });

    await test.step('When the way on to all the black holes is taken, Then their topic opens and the ring goes', async () => {
      await here.locator('[data-here-all="black-holes"]').click();
      await expect(panel.getByRole('heading', { name: 'Black holes', level: 2 })).toBeVisible();
      await expect(ring).toBeHidden();
    });

    await test.step('When empty space is clicked with nothing open, Then the panel is its row again', async () => {
      await panel.getByRole('button', { name: 'Black holes', exact: true }).click();
      const again = await page.locator('.measured-ring').boundingBox();
      if (again === null) throw new Error('The part measured star by star is not on screen');
      await page.mouse.click(again.x + again.width / 2 - 14, again.y + again.height / 2 + 10);
      await expect(panel).toHaveAttribute('data-open', 'here');
      const hud = await page.locator('.hud').boundingBox();
      await page.mouse.click(width - 14, (hud?.y ?? 0) + 60);
      await expect(panel).toHaveAttribute('data-open', 'rest');
      await expect(ring).toBeHidden();
    });
    await test.step('When the Galaxy is dragged, Then it turns and nothing is asked', async () => {
      const before = viewOf(page);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x + 60, at.y + 10, { steps: 6 });
      await page.mouse.up();
      await expect.poll(() => viewOf(page)).not.toBe(before);
      await expect(panel).toHaveAttribute('data-open', 'rest');
      await expect(ring).toBeHidden();
      await expect(panel.locator('.galaxy-here')).toBeHidden();
    });

    expect(problems).toEqual([]);
  });

  for (const ly of STEPS) {
    test(`from ${ly.toLocaleString('en-US')} light-years a wide screen shows no more names than the rule allows, none touching, at ${size} (#2343)`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, 'The budget measured here is a wide screen’s');
      const problems = collectProblems(page);
      await page.setViewportSize({ width, height });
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
      await namesKeepTheRule(page);
      expect(problems).toEqual([]);
    });
  }
}
