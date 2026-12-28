/**
 * Feature: Full view. The reader clears the panels to look at the globe. In deep time a tap on
 * the globe, or on the space around it, clears them (there is no place to pick), and a strip
 * keeps saying when it is.
 */

import {
  collectProblems,
  expect,
  globeCentre,
  globeRendered,
  headerTool,
  pickView,
  test,
  viewpoints,
} from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('in deep time a tap on the globe clears the panels, and the strip says when @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow(isMobile, 'Seeking, playing and restoring the panels take around 30 s on CI phones.');
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const glance = page.getByTestId('deep-glance');
  await test.step('Given deep time 250 million years ago', async () => {
    await page.goto('./?ma=250');
    await globeRendered(page);
    await expect(glance).toBeHidden();
  });
  await test.step('When they tap the globe', async () => {
    // Where it is drawn: in the middle of the room the panels leave (#946).
    const centre = await globeCentre(page);
    await page.mouse.click(centre.x, centre.y);
  });
  await test.step('Then the panels go, and a strip shows the time and how far through', async () => {
    await expect(page.locator('.hud')).toBeHidden();
    await expect(glance).toBeVisible();
    await expect(glance).toContainText('250 million years ago');
    await expect(glance).toContainText('Triassic');
    const slider = glance.getByRole('slider', { name: 'Time shown' });
    await expect(slider).toHaveAttribute('aria-valuetext', '250 million years ago');
  });
  await test.step('When they drag the strip to halfway', async () => {
    await glance.getByRole('slider', { name: 'Time shown' }).fill('500');
  });
  await test.step('Then the globe shows that moment, and the panels stay away', async () => {
    await expect(page).toHaveURL(/&ma=270(&|$)/);
    await expect(glance).toContainText('270 million years ago');
    await expect(page.locator('.hud')).toBeHidden();
  });
  await test.step('When they play from the strip', async () => {
    await glance.getByRole('button', { name: 'Play' }).click();
  });
  await test.step('Then the strip follows time towards the present', async () => {
    await expect(glance).not.toContainText('270 million years ago');
    await glance.getByRole('button', { name: 'Pause' }).click();
  });
  await test.step('When they tap the globe again, the panels come back', async () => {
    await globe.click();
    await expect(page.locator('.hud')).toBeVisible();
    await expect(glance).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('in the Holocene a tap on the globe still picks a place, leaving the panels', async ({
  page,
}) => {
  await test.step('Given the globe in 2024, looking at the Earth', async () => {
    await page.goto('./?t=2024-04-08T18:17&loc=0,0');
    await globeRendered(page);
  });
  await test.step('When they tap the globe', async () => {
    await page.getByTestId('globe').click();
  });
  await test.step('Then they stand where they tapped, and the panels stay', async () => {
    await expect(page).not.toHaveURL(/loc=0,0(&|$)/);
    await expect(page.locator('.hud')).toBeVisible();
    await expect(page.getByTestId('deep-glance')).toBeHidden();
  });
});

test('in full view with Temperature on, the strip has a small scale of its colours', async ({
  page,
}) => {
  const glance = page.getByTestId('deep-glance');
  const scale = page.getByTestId('glance-temperature');
  await test.step('Given deep time 375 million years ago, coloured by temperature', async () => {
    await page.goto('./?ma=375&layers=temperature');
    await globeRendered(page);
  });
  await test.step('When they clear the panels', async () => {
    await (await headerTool(page, 'Full view', false)).click();
    await expect(glance).toBeVisible();
  });
  await test.step('Then the strip shows the temperature scale, from −40 °C to 45 °C', async () => {
    await expect(scale).toBeVisible();
    await expect(scale).toContainText('−40 °C');
    await expect(scale).toContainText('15 °C');
    await expect(scale).toContainText('45 °C');
  });
  await test.step('And without Temperature, no scale', async () => {
    await page.goto('./?ma=375');
    await globeRendered(page);
    await (await headerTool(page, 'Full view', false)).click();
    await expect(glance).toBeVisible();
    await expect(scale).toBeHidden();
  });
});

test('in deep time a tap on the space around the globe clears the panels too', async ({ page }) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  // Beside the globe, at the right edge of the view: empty space.
  const space = async () => {
    const box = await globe.boundingBox();
    if (box === null) throw new Error('no globe');
    await page.mouse.click(box.x + box.width - 4, box.y + box.height * 0.45);
  };
  await test.step('Given deep time 180 million years ago', async () => {
    await page.goto('./?ma=180');
    await globeRendered(page);
  });
  await test.step('When they tap the space beside the globe', async () => {
    await space();
  });
  await test.step('Then the panels go, as with a tap on the globe', async () => {
    await expect(page.locator('.hud')).toBeHidden();
    await expect(page.getByTestId('deep-glance')).toBeVisible();
  });
  await test.step('When they tap it again, the panels come back', async () => {
    await space();
    await expect(page.locator('.hud')).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('in the Holocene a tap on empty space still only brings the panels back', async ({ page }) => {
  await page.goto('./?t=2024-04-08T18:17');
  await globeRendered(page);
  const box = await page.getByTestId('globe').boundingBox();
  if (box === null) throw new Error('no globe');
  await page.mouse.click(box.x + box.width - 4, box.y + box.height * 0.45);
  await expect(page.locator('.hud')).toBeVisible();
});

test('on a short phone the date panel folds, so the globe keeps over half the screen (#975) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a short phone');
  const problems = collectProblems(page);
  const hud = page.locator('.hud');
  const more = hud.getByRole('button', { name: 'More controls' });
  /** The share of the screen's height between the date panel and the bottom bar. */
  const free = async (): Promise<number> =>
    page.evaluate(() => {
      const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? 0;
      const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? 0;
      return (bottom - top) / window.innerHeight;
    });
  await test.step('Given today on a phone 390 by 664, as a browser leaves an iPhone 13', async () => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto('./?t=2026-01-01T12:00Z');
    await globeRendered(page);
  });
  await test.step('Then the panel shows the date, folded, and the globe has over half', async () => {
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    // Layers is a tool now (#1116), in reach while the panel is folded.
    await expect(
      hud.locator('.hud-tools').getByRole('button', { name: 'Layers', exact: true }),
    ).toBeVisible();
    expect(await free()).toBeGreaterThan(0.5);
  });
  await test.step('When they ask for more, Then the time spans, Layers and views are there', async () => {
    await more.click();
    await expect(hud.getByRole('button', { name: 'Fewer controls' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(hud.getByRole('button', { name: 'Layers', exact: true })).toBeVisible();
    await expect(await viewpoints(page)).toBeVisible();
    // A phone's view picker, opened to see them, folds again (#1619).
    await page.keyboard.press('Escape');
  });
  await test.step('When they fold it again, Then the globe has its room back', async () => {
    await hud.getByRole('button', { name: 'Fewer controls' }).click();
    expect(await free()).toBeGreaterThan(0.5);
  });
  expect(problems).toEqual([]);
});

test('on a 320-px phone the year’s bar folds too, so the globe keeps over half the screen (#1049) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a short phone');
  const problems = collectProblems(page);
  const bar = page.locator('.holocene-bar');
  const fold = bar.getByRole('button', { name: 'Year and speed' });
  const year = page.getByRole('textbox', { name: 'Year' });
  const free = async (): Promise<number> =>
    page.evaluate(() => {
      const top = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? 0;
      const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? 0;
      return (bottom - top) / window.innerHeight;
    });
  await test.step('Given today on a phone 320 by 568, as an iPhone SE', async () => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('./?t=2026-11-20T09:43Z');
    await globeRendered(page);
  });
  await test.step('Then the bar keeps its track and Play, the year folded, and the globe has over half', async () => {
    await expect(bar.getByRole('button', { name: 'Travel through the years' })).toBeVisible();
    await expect(fold).toHaveAttribute('aria-expanded', 'false');
    await expect(year).toBeHidden();
    expect(await free()).toBeGreaterThan(0.5);
  });
  await test.step('When they open it, Then the year and the speed are there', async () => {
    await fold.click();
    await expect(year).toBeVisible();
    await expect(bar.getByRole('combobox', { name: 'Speed' })).toBeVisible();
  });
  await test.step('When they fold it again, Then the globe has its room back', async () => {
    await bar.getByRole('button', { name: 'Hide year and speed' }).click();
    await expect(year).toBeHidden();
    expect(await free()).toBeGreaterThan(0.5);
  });
  expect(problems).toEqual([]);
});

test('on a 320-px phone the date panel’s tools keep clear of the name, and nothing runs off the screen (#977) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone');
  const problems = collectProblems(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const name = await page.locator('.hud h1 .home').boundingBox();
  const tools = await page.locator('.hud-tools').boundingBox();
  if (name === null || tools === null) throw new Error('no header');
  const apart =
    name.x + name.width <= tools.x ||
    tools.x + tools.width <= name.x ||
    name.y + name.height <= tools.y ||
    tools.y + tools.height <= name.y;
  expect(apart).toBe(true);
  // The time stays whole, on one line of its own size (with the date, or under it, by the font).
  const time = await page.locator('.hud-time').evaluate((element) => ({
    lines: element.getClientRects().length,
  }));
  expect(time.lines).toBe(1);
  const off = await page.evaluate(
    () =>
      [...document.querySelectorAll('button, a')].filter((each) => {
        const box = each.getBoundingClientRect();
        return box.width > 0 && box.right > window.innerWidth + 1;
      }).length,
  );
  expect(off).toBe(0);
  expect(problems).toEqual([]);
});

test('at phone widths the header’s name, tools, date and views keep apart, the rest behind ⋯ and one picker (#1619, #1438) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone');
  // Four widths, each a page of its own.
  test.slow();
  const problems = collectProblems(page);
  const box = async (selector: string) => {
    const found = await page.locator(selector).boundingBox();
    if (found === null) throw new Error(`${selector} not laid out`);
    return found;
  };
  interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
  }
  const apart = (a: Box, b: Box): boolean =>
    a.x + a.width <= b.x + 0.5 ||
    b.x + b.width <= a.x + 0.5 ||
    a.y + a.height <= b.y + 0.5 ||
    b.y + b.height <= a.y + 0.5;
  for (const [width, address] of [
    [360, './?t=2026-11-20T09:43Z'],
    [390, './?ma=27&life=mammals:41045:41066'],
    [412, './?t=2026-11-20T09:43Z&layers=eclipses'],
    [656, './?t=2026-11-20T09:43Z'],
  ] as const) {
    await test.step(`At ${String(width)} px, ${address}`, async () => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(address);
      await globeRendered(page);
      const name = await box('.hud h1 .home');
      const when = await box('.hud-when');
      for (const tool of await page.locator('.hud-tools button').filter({ visible: true }).all()) {
        const each = await tool.boundingBox();
        if (each === null) continue;
        expect(apart(name, each), `a tool over the name at ${String(width)} px`).toBe(true);
        // The tools' row may reach 2 px into the date line's box, not over its words (#1116).
        const words = { ...when, y: when.y + 3, height: when.height - 3 };
        expect(apart(words, each), `a tool over the date at ${String(width)} px`).toBe(true);
      }
      const off = await page.evaluate(
        () =>
          [...document.querySelectorAll('.hud button, .hud a')].filter((each) => {
            const shown = each.getBoundingClientRect();
            return shown.width > 0 && shown.right > window.innerWidth + 1;
          }).length,
      );
      expect(off).toBe(0);
      // Life, Boundaries and Full view behind ⋯, each with its word; Escape folds them.
      await (await headerTool(page, 'Boundaries')).waitFor();
      for (const tool of ['Boundaries', 'Life · Browse stories and animals']) {
        await expect(page.getByRole('button', { name: tool, exact: true })).toBeVisible();
      }
      const more = page.getByRole('button', { name: 'More tools' });
      await expect(more).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await expect(more).toBeFocused();
      await expect(page.getByRole('button', { name: 'Boundaries', exact: true })).toBeHidden();
    });
  }
  expect(problems).toEqual([]);
});

test('Sources, About here and Show me around share one line, at a phone’s widths and a desktop’s (#1636) @mobile', async ({
  page,
}, info) => {
  const problems = collectProblems(page);
  // Tall enough that a phone's date panel stays open rather than folding (#975).
  const sizes =
    info.project.name === 'mobile'
      ? [
          [320, 780],
          [360, 780],
          [375, 812],
          [412, 915],
        ]
      : [[1440, 900]];
  const replay = page.getByRole('button', { name: 'Show me around' });
  for (const [width = 0, height = 0] of sizes) {
    await test.step(`At ${String(width)}×${String(height)}`, async () => {
      await page.setViewportSize({ width, height });
      await page.goto('./?t=2026-11-20T09:43Z');
      await expect(page.locator('.hud-more .here-text')).toBeVisible();
      // Its words stay its name where only its icon shows.
      await expect(replay).toBeVisible();
      const line = await page.evaluate(() => {
        const items = [...document.querySelectorAll('.hud-more > *')]
          .map((each) => each.getBoundingClientRect())
          .filter((shown) => shown.width > 0);
        const hud = (): number =>
          document.querySelector('.hud')?.getBoundingClientRect().height ?? 0;
        const withIt = hud();
        // The header as it would be without the replay: the replay must not make it taller than
        // its 12-px words do beside the 11-px summaries on a desktop (1 px); a line of its own
        // made it 39 px taller (#1636).
        const button = document.querySelector<HTMLElement>('.tour-replay');
        if (button !== null) button.style.display = 'none';
        const without = hud();
        if (button !== null) button.style.display = '';
        return { tops: items.map((shown) => Math.round(shown.top)), withIt, without };
      });
      expect(line.tops.length).toBeGreaterThanOrEqual(3);
      expect(new Set(line.tops).size, `one line at ${String(width)} px: ${String(line.tops)}`).toBe(
        1,
      );
      expect(line.withIt).toBeLessThanOrEqual(line.without + 1.5);
    });
  }
  await replay.click();
  await expect(page.getByTestId('tour')).toBeVisible();
  expect(problems).toEqual([]);
});

test('on a phone the views are one picker naming the view shown (#1619) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone');
  const problems = collectProblems(page);
  await test.step('Given today on a phone', async () => {
    await page.goto('./?t=2026-11-20T09:43Z');
    await globeRendered(page);
  });
  await test.step('Then one picker names the view, its choices folded; a pick folds them again', async () => {
    const pick = page.getByRole('button', { name: 'View: Orbit' });
    await expect(pick).toBeVisible();
    await expect(page.getByRole('group', { name: 'Viewpoint' })).toBeHidden();
    await pickView(page, 'Sky');
    await expect(page).toHaveURL(/mode=sky/);
    await expect(page.getByRole('button', { name: 'View: Sky' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Viewpoint' })).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('a phone on its side shows the globe beside a narrow date panel, not under it (#976) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone');
  const problems = collectProblems(page);
  await page.setViewportSize({ width: 664, height: 390 });
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const hud = await page.locator('.hud').boundingBox();
  const bottom = await page.locator('.bottom').boundingBox();
  if (hud === null || bottom === null) throw new Error('no panels');
  // A column at the left, under half the width: the globe goes beside it, the full height above
  // the bar (#946's free-left).
  expect(hud.width).toBeLessThan(664 / 2);
  const left = await page.evaluate(() =>
    parseFloat(
      getComputedStyle(document.getElementById('app') ?? document.body).getPropertyValue(
        '--free-left',
      ),
    ),
  );
  expect(left).toBeGreaterThan(0);
  expect(bottom.y).toBeGreaterThan(390 * 0.6);
  expect(problems).toEqual([]);
});

test('a phone on its side folds an eclipse’s card to one line, what the place sees kept (#1614) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone');
  const problems = collectProblems(page);
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto('./?explore=eclipse-of-thales');
  await globeRendered(page);
  const card = page.locator('.eclipse-card');
  await expect(card.locator('.famous-card-title')).toHaveText('The eclipse of Thales');
  await expect(card.locator('.eclipse-observer')).toBeVisible();
  // The kind gives way to the famous name, which says it.
  await expect(card.locator('h2')).toBeHidden();
  const folded = await card.boundingBox();
  expect(folded?.height).toBeLessThan(64);
  await card.getByRole('button', { name: 'Unfold the eclipse card' }).click();
  await expect(card.locator('h2')).toBeVisible();
  expect(problems).toEqual([]);
});

test('on a phone every control is a finger wide, and the panels’ words 12 px at least (#979) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a touch screen');
  const problems = collectProblems(page);
  await page.goto('./?t=2026-11-20T09:43Z');
  await globeRendered(page);
  const found = await page.evaluate(() => {
    const shown = (element: Element): boolean => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return (
        style.visibility !== 'hidden' && style.display !== 'none' && box.width > 1 && box.height > 1
      );
    };
    const small: string[] = [];
    for (const control of document.querySelectorAll(
      'button, a, summary, select, input:not([type=range])',
    )) {
      if (!shown(control) || getComputedStyle(control).pointerEvents === 'none') continue;
      // Allowed: links in a sentence (the sources, WCAG 2.5.8's inline exception), and the
      // ages under the slider, a second way to a time the slider itself reaches.
      if (control.closest('.credits') !== null && control.tagName === 'A') continue;
      if (control.classList.contains('period-band')) continue;
      const box = control.getBoundingClientRect();
      const after = getComputedStyle(control, '::after');
      const pad = (side: string): number =>
        after.content !== 'none' && after.position === 'absolute'
          ? -Math.min(0, parseFloat(side))
          : 0;
      const width = box.width + pad(after.left) + pad(after.right);
      const height = box.height + pad(after.top) + pad(after.bottom);
      if (width < 43.5 || height < 43.5) {
        small.push(
          `${(control.getAttribute('aria-label') ?? control.textContent).trim()} ${String(Math.round(width))}×${String(Math.round(height))}`,
        );
      }
    }
    const tiny = new Set<string>();
    for (const element of document.querySelectorAll('.hud *, .bottom *, .zoom-rail *')) {
      if (
        !shown(element) ||
        ![...element.childNodes].some(
          (node) => node.nodeType === 3 && (node.textContent ?? '').trim() !== '',
        )
      )
        continue;
      const size = parseFloat(getComputedStyle(element).fontSize);
      if (size < 12) tiny.add(`${element.tagName} ${String(size)}px`);
    }
    return { small, tiny: [...tiny] };
  });
  expect(found.small).toEqual([]);
  expect(found.tiny).toEqual([]);
  expect(problems).toEqual([]);
});
