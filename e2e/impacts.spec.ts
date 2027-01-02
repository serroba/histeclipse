/**
 * Feature: Impact craters. Craters and deposits from the Impact Earth Database, on today's Earth
 * in historical time and where they lay in deep time; each is flown to and told of with its details.
 */

import type { Page } from '@playwright/test';

import {
  collectProblems,
  expect,
  globeRendered,
  GPU,
  openLayers,
  showDeepDetails,
  turnOnLayer,
  test,
} from './support';
import { stubWikimedia } from './wikimedia';

test.beforeEach(({ page }) => stubWikimedia(page));

test('the Impact craters layer marks craters to open, each with its details and source @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the globe in 2024', async () => {
    await page.goto('./?t=2024-04-08T18:17');
    await globeRendered(page);
  });
  await test.step('When they turn on Impact craters in Layers', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'Impact craters' }).check();
  });
  await test.step('Then craters are marked, with what the layer shows and its source', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*impacts/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-impacts', /^[1-9]\d{2}$/);
    await expect(page.getByTestId('layer-note-impacts')).toContainText(
      'impact craters and deposits, from the Impact Earth Database, where they are today.',
    );
  });
  await test.step('When they tap a crater', async () => {
    await page.getByRole('button', { name: 'Close' }).first().click();
    await page.locator('.impact-mark:visible').first().click();
  });
  await test.step('Then the view flies to it, and its story gives its age as written and a link to read more', async () => {
    await expect(card).toBeVisible();
    await expect(page).toHaveURL(/cam=[-\d.]+,[-\d.]+,1\.[01]/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(card).toContainText('Age');
    await card.getByText('More about it').click();
    await expect(card.getByRole('link', { name: 'Impact Earth Database' })).toHaveAttribute(
      'href',
      /^https:\/\/impact\.uwo\.ca\/impact-craters\/map\/\?crater_id=\d+$/,
    );
  });
  expect(problems).toEqual([]);
});

test('a crater’s card says how it was dated: by its paper where known, or that it is not stated (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const crater = (name: string) =>
    page.locator('[data-pick^="impact:"]', { hasText: name }).first();
  await test.step('Given Chicxulub’s card', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=impacts&cam=20,-90,3');
    await globeRendered(page);
    await crater('Chicxulub').click({ force: true });
    await expect(card).toBeVisible();
  });
  await test.step('When they ask how it was dated', async () => {
    await card.getByRole('button', { name: 'How was this dated? Argon–argon' }).click();
  });
  await test.step('Then the method’s card opens with the paper its age comes from, and leads back', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Argon–argon');
    await expect(
      card.getByRole('link', { name: 'Renne et al. 2013, Science 339' }),
    ).toHaveAttribute('href', 'https://doi.org/10.1126/science.1230492');
    await card.getByRole('button', { name: /^Back to .*Chicxulub/ }).click();
    await expect(card.getByRole('heading')).toContainText('Chicxulub');
  });
  await test.step('Given Acraman’s card, a crater whose source gives no method', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=impacts&cam=-32,135,3');
    await globeRendered(page);
    await crater('Acraman').click({ force: true });
    await expect(card).toBeVisible();
  });
  await test.step('Then it says how it was dated is not stated', async () => {
    await card.getByRole('button', { name: 'How was this dated? Not stated' }).click();
    await expect(card).toContainText('The record does not say how this was dated');
  });
  expect(problems).toEqual([]);
});

test('showing only what argon–argon dated, from Chicxulub’s card, leaves the craters it dated (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Chicxulub’s method card, argon–argon', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=impacts&cam=20,-90,3');
    await globeRendered(page);
    await page.locator('[data-pick^="impact:"]', { hasText: 'Chicxulub' }).first().click({
      force: true,
    });
    await card.getByRole('button', { name: 'How was this dated? Argon–argon' }).click();
  });
  await test.step('When they show only what it dated', async () => {
    await card.getByRole('button', { name: 'Show only what Argon–argon dated' }).click();
  });
  await test.step('Then the five craters it dated are marked, said so, with every crater a step away', async () => {
    await expect(page).toHaveURL(/dated=ar-ar/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-impacts', '5');
    await openLayers(page);
    const note = page.getByTestId('layer-note-impacts');
    await expect(note).toContainText('Only the craters dated by Argon–argon: 5 in all.');
    await page.getByRole('button', { name: 'Show every crater again' }).click();
    await expect(page).not.toHaveURL(/dated=/);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-impacts', /^[1-9]\d{2}$/);
  });
  expect(problems).toEqual([]);
});

test('in deep time, impacts show around their time, or all that had struck by then', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const note = page.getByTestId('impacts-note');
  await test.step('Given deep time 66 million years ago', async () => {
    await page.goto('./?ma=66');
    await globeRendered(page);
    await showDeepDetails(page);
  });
  await test.step('When they turn on Impacts', async () => {
    await turnOnLayer(page, 'Impact craters');
  });
  await test.step('Then the impacts of about then are marked, Chicxulub among them', async () => {
    await expect(page.getByTestId('globe')).toHaveAttribute('data-impacts', /^[1-9]\d*$/);
    await expect(note).toContainText('Impacts around 66 million years ago:');
    await expect(note).toContainText('within 2.5 million years of then');
    await expect(page.getByRole('button', { name: 'Chicxulub: details' })).toBeAttached();
    await expect(note.getByRole('link', { name: 'the Impact Earth Database' })).toBeVisible();
  });
  await test.step('When they show all that had struck by then, the older craters join them', async () => {
    const around = Number(await page.getByTestId('globe').getAttribute('data-impacts'));
    await page.getByLabel('Show impacts').selectOption('struck');
    await expect(note).toContainText('Impacts by 66 million years ago:');
    await expect(note).toContainText('more may have (their ages span this moment)');
    await expect(page.locator('.impact-mark.is-uncertain').first()).toBeAttached();
    await expect
      .poll(async () => Number(await page.getByTestId('globe').getAttribute('data-impacts')))
      .toBeGreaterThan(around);
  });
  await test.step('When they go back before the maps, the button goes', async () => {
    await page.goto('./?ma=1000&layers=impacts');
    await globeRendered(page);
    await expect(page.getByRole('button', { name: 'Impacts', exact: true })).toBeHidden();
    await expect(page.getByTestId('globe')).toHaveAttribute('data-impacts', 'off');
  });
  expect(problems).toEqual([]);
});

test(
  'as deep time plays, the craters show as they strike, not only once it stops',
  GPU,
  async ({ page }) => {
    const problems = collectProblems(page);
    const deep = page.getByRole('navigation', { name: 'Deep time' });
    await test.step('Given 120 million years ago with Impacts on', async () => {
      await page.goto('./?ma=120&layers=impacts');
      await globeRendered(page);
    });
    await test.step('When they play deep time towards today', async () => {
      await deep.getByRole('button', { name: 'Play', exact: true }).click();
      await expect(deep.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    });
    await test.step('Then, while it plays, craters are on the globe', async () => {
      await expect(page.locator('.impact-mark:visible').first()).toBeVisible();
      await expect(deep.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    });
    expect(problems).toEqual([]);
  },
);

test('a crater’s card estimates its impactor, and Chicxulub plays in its own time (#1173)', async ({
  page,
}) => {
  // Two impacts, each a turn of the globe and its clock: more than the usual budget on a slow
  // runner.
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  const clock = page.getByRole('dialog', { name: 'Chicxulub, in its own time' });
  for (const [where, link] of [
    ['today', './?t=2024-04-08T18:17&layers=impacts&cam=20,-90,3'],
    [
      '66 million years ago, where the plates had it',
      './?ma=66&scale=all&layers=impacts&cam=20,-70,3',
    ],
  ] as const) {
    await test.step(`Given Chicxulub’s card, ${where}`, async () => {
      await page.goto(link);
      await globeRendered(page);
      const marker = page.locator('[data-pick^="impact:"]', { hasText: 'Chicxulub' }).first();
      await marker.click({ force: true });
      await expect(card).toBeVisible();
      // Above the bar where they cannot sit side by side, not over its end (#1693).
      if (test.info().project.name === 'desktop') {
        const cardBox = await card.boundingBox();
        const barBox = await page.locator('.bottom').boundingBox();
        expect((cardBox?.y ?? 0) + (cardBox?.height ?? 0)).toBeLessThanOrEqual(barBox?.y ?? 0);
      }
      await expect
        .poll(() =>
          card
            .getByRole('img', { name: /A flash and a curtain of ejecta/ })
            .evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);
    });
    await test.step('Then it estimates the impactor, saying what is assumed and whose the angle is', async () => {
      await expect(card).toContainText(
        /About 1\d km across, by the crater-scaling laws of Collins et al\. \(2005\)/,
      );
      await expect(card).toContainText('60° from the north-east, as');
      await card.getByText('More about it').click();
      await expect(card.getByRole('link', { name: 'Collins et al. (2020)' })).toBeVisible();
      await expect(card).toContainText('An estimate');
    });
    await test.step('When they play the impact', async () => {
      await card.getByRole('button', { name: 'Play the impact (an illustration)' }).click();
    });
    await test.step('Then the card makes way, and its clock opens and plays past the strike', async () => {
      await expect(card).toBeHidden();
      await expect(clock).toBeVisible({ timeout: 20_000 });
      await expect(globe).toHaveAttribute('data-impact-worldwide', 'true');
      await expect(globe).toHaveAttribute('data-strike-clock', 'Chicxulub');
      // The ground round it too: the crater, the blanket, the tsunami (#1175, #1176).
      await expect(globe).toHaveAttribute('data-strike-ground', 'on');
      // It opens about eight seconds before the strike, and on the nightly runner's software
      // graphics it plays a second for every three or four (#1924).
      await expect(clock).toHaveAttribute('data-seconds', /^[1-9]/, { timeout: 60_000 });
    });
    await test.step('When they pause it with Space and step it on with an arrow', async () => {
      await page.keyboard.press('Space');
      await expect(clock).toHaveAttribute('data-playing', 'false');
      const before = Number(await clock.getAttribute('data-seconds'));
      await page.keyboard.press('ArrowRight');
      await expect
        .poll(async () => Number(await clock.getAttribute('data-seconds')))
        .toBeGreaterThan(before);
    });
    await test.step('Then it says the moment, what was happening and whose studies say so', async () => {
      await expect(clock.locator('.strike-clock-when')).toHaveText(/ after$/);
      await expect(clock.locator('.strike-clock-phase')).not.toBeEmpty();
      await expect(clock.locator('.strike-clock-sources a').first()).toHaveAttribute(
        'href',
        /^https:\/\/doi\.org\/10\./,
      );
    });
    await test.step('When they close it, the strike ends', async () => {
      await clock.getByRole('button', { name: 'Close' }).click();
      await expect(clock).toBeHidden();
      await expect(globe).toHaveAttribute('data-impacts-played', '1', { timeout: 30_000 });
      await expect(globe).toHaveAttribute('data-impact-playing', 'false');
      await expect(globe).toHaveAttribute('data-impact-worldwide', 'false');
      await expect(globe).not.toHaveAttribute('data-strike-clock');
      await expect(globe).toHaveAttribute('data-strike-ground', 'off');
    });
  }
  expect(problems).toEqual([]);
});

test('the card’s illustration answers the shared keys: Space holds it, the arrows step it (#807)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  // Popigai's: Chicxulub's card opens its strike clock instead (#1173), whose keys are its own.
  await test.step('Given Popigai’s impact playing from its card', async () => {
    await page.goto('./?t=2024-04-08T18:17&layers=impacts&cam=71,111,3');
    await globeRendered(page);
    await page.locator('[data-pick="impact:125"]').first().click({ force: true });
    await card.getByRole('button', { name: 'Play the impact (an illustration)' }).click();
    await expect(globe).toHaveAttribute('data-impact-playing', 'true', { timeout: 20_000 });
  });
  await test.step('When they press Space, it holds: still playing a while on', async () => {
    await page.keyboard.press('Space');
    // Held a while: were Space not holding it, the strike would play on towards its end.
    await page.waitForTimeout(3000);
    await expect(globe).toHaveAttribute('data-impact-playing', 'true');
    await expect(globe).not.toHaveAttribute('data-impacts-played', '1');
  });
  await test.step('And stepping on past its end plays it out', async () => {
    for (let leap = 0; leap < 12; leap += 1) await page.keyboard.press('Shift+ArrowRight');
    await expect(globe).toHaveAttribute('data-impacts-played', '1', { timeout: 20_000 });
    await expect(globe).toHaveAttribute('data-impact-playing', 'false');
  });
  expect(problems).toEqual([]);
});

test.describe('as deep time plays, the great impacts strike', () => {
  const deep = (page: Page) => page.getByRole('navigation', { name: 'Deep time' });
  const play = async (page: Page, link: string): Promise<void> => {
    await page.goto(link);
    await globeRendered(page);
    await deep(page).getByRole('button', { name: 'Play', exact: true }).click();
  };

  test('Chicxulub strikes as the time passes 66 Ma, on the side in view', async ({ page }) => {
    // Deep time plays and an impact plays out: slow on a phone drawn in software.
    test.slow();
    const problems = collectProblems(page);
    const globe = page.getByTestId('globe');
    await test.step('Given 70 million years ago, Impacts on, looking down on the Gulf of Mexico', async () => {
      await play(page, './?ma=70&scale=all&layers=impacts&cam=20,-80,3');
    });
    await test.step('Then, as the time passes 66 Ma, Chicxulub strikes', async () => {
      await expect(globe).toHaveAttribute('data-strikes', /(^|\|)Chicxulub(\||$)/, {
        timeout: 20_000,
      });
    });
    await test.step('And its clock is offered for a while, deep time playing on (#1174)', async () => {
      // Looked for as it strikes: the offer goes after OFFER_MS (20 s), and on a phone drawn in
      // software against the live site the strike alone can take that long to play out.
      await expect(
        page.getByRole('button', { name: 'Watch Chicxulub in its own time' }),
      ).toBeVisible();
    });
    await test.step('And its strike plays out', async () => {
      await expect(globe).toHaveAttribute('data-impacts-played', /^[1-9]/, { timeout: 60_000 });
    });
    await test.step('And smaller craters in view strike too, as their times pass', async () => {
      await expect(page).toHaveURL(/[?&]ma=0(&|$)/, { timeout: 60_000 });
      await expect(globe).toHaveAttribute('data-strikes', /Chesapeake Bay/);
      await expect(globe).toHaveAttribute('data-impacts-played', /^([3-9]|\d\d)/, {
        timeout: 60_000,
      });
    });
    expect(problems).toEqual([]);
  });

  test('at Slow, deep time hands over to Chicxulub’s clock, and plays on once it is closed (#1174)', async ({
    page,
  }) => {
    test.slow();
    const problems = collectProblems(page);
    const clock = page.getByRole('dialog', { name: 'Chicxulub, in its own time' });
    await test.step('Given 70 million years ago, Impacts on, facing the Gulf, playing at Slow', async () => {
      await page.goto('./?ma=70&scale=all&layers=impacts&cam=20,-80,3');
      await globeRendered(page);
      await showDeepDetails(page);
      await deep(page).getByLabel('Pace').selectOption('slow');
      await deep(page).getByRole('button', { name: 'Play', exact: true }).click();
    });
    await test.step('Then deep time stops at the strike, and its clock opens', async () => {
      await expect(clock).toBeVisible({ timeout: 30_000 });
      // The bar's own play gives way to the clock's while it is open (#1222).
      await expect(deep(page).locator('.deep-play')).toHaveAttribute('aria-label', 'Play');
      await expect(deep(page).locator('.deep-play')).toBeHidden();
    });
    await test.step('When the clock is closed, deep time plays on', async () => {
      await clock.getByRole('button', { name: 'Close' }).click();
      await expect(clock).toBeHidden();
      await expect(deep(page).getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    });
    expect(problems).toEqual([]);
  });

  test('on the far side of the globe, Chicxulub passes without a strike', async ({ page }) => {
    const globe = page.getByTestId('globe');
    await test.step('Given 70 million years ago, Impacts on, looking down on Asia', async () => {
      await play(page, './?ma=70&scale=all&layers=impacts&cam=20,100,3');
    });
    await test.step('Then the time runs past 66 Ma without Chicxulub striking', async () => {
      // Past it by 6 million years is enough: to today took more than 30 s on the nightly
      // runner, where play waits for each map drawn in software from a cold edge (#1447).
      await expect
        .poll(() => Number(new URL(page.url()).searchParams.get('ma') ?? '70'), {
          timeout: 30_000,
        })
        .toBeLessThan(60);
      await expect(globe).not.toHaveAttribute('data-strikes', /Chicxulub/);
    });
  });

  test('for a reader who asks for less motion, no strike plays', async ({ page }) => {
    const globe = page.getByTestId('globe');
    await test.step('Given less motion asked for, and 70 million years ago facing Chicxulub', async () => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await play(page, './?ma=70&scale=all&layers=impacts&cam=20,-80,3');
    });
    await test.step('Then the time runs to today and no strike plays', async () => {
      await expect(page).toHaveURL(/[?&]ma=0(&|$)/, { timeout: 30_000 });
      await expect(globe).not.toHaveAttribute('data-strikes');
      await expect(globe).not.toHaveAttribute('data-impact-playing', 'true');
    });
  });
});
