/**
 * The rendering audit's scenario matrix (#661): each interaction measured on the production build,
 * its active phase, its settling and a rest after. Not part of CI; run on a machine with a real GPU
 * (see README.md). Each scenario writes its samples to test-results/rendering-audit/.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import path from 'node:path';

import { expect, test, type Locator, type Page } from '@playwright/test';

import { blockTelemetry, pickView } from '../support';
import { type Run, type Sample, sample, untilQuiet } from './measure';
import { installProbe, type Probe } from './probe';
import { summarize } from './summary';

const REPEATS = Number(process.env['REPEATS'] ?? 3);
if (!Number.isSafeInteger(REPEATS) || REPEATS < 1)
  throw new Error('REPEATS must be a positive integer');
const MOVES = 60;
const KEYS = 60;
const SLIDER_INPUTS = 52;
const PLAY_MS = 4000;
const LAUNCH_MS = 6000;
const IDLE_MS = 3000;
const OUT = path.join(process.cwd(), 'test-results', 'rendering-audit');
const ECLIPSE_2024 = './?t=2024-04-08T18:17&cam=20,0,4.5';
const THALES = './?t=-584-05-28T12:00&sel=solar:-0584-05-28';
const BABYLON_NIGHT = './?mode=sky&t=-2999-03-20T19:00&loc=32.5422,44.4209';
const BABYLON_NOON = './?mode=sky&t=2025-03-20T09:00&loc=32.5422,44.4209&look=180,45,90';

test.beforeEach(async ({ page }) => {
  // Keep audit runs out of the site's telemetry.
  await blockTelemetry(page);
  await page.addInitScript(installProbe);
});

async function rendered(page: Page, testId: 'globe' | 'sky'): Promise<void> {
  await expect(page.getByTestId(testId)).toHaveAttribute('data-rendered', 'true', {
    timeout: 30_000,
  });
}

/**
 * A drag across `target`, one pointer move per display frame or so. On the globe it starts in the
 * space the panels leave free, as a reader's finger would; elsewhere two thirds of the way down.
 */
async function drag(page: Page, target: Locator, dx: number, dy: number): Promise<void> {
  const box = await target.boundingBox();
  if (box === null) throw new Error('nothing to drag');
  let from = { x: box.x + box.width / 2, y: box.y + (box.height * 2) / 3 };
  if ((await target.getAttribute('data-testid')) === 'globe') {
    const top = await page.locator('.hud').boundingBox();
    const bottom = await page.locator('.bottom').boundingBox();
    const above = top === null ? box.y : top.y + top.height;
    const below = bottom === null ? box.y + box.height : bottom.y;
    from = { x: box.x + box.width / 2 - dx / 2, y: (above + below) / 2 - dy / 2 };
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let move = 1; move <= MOVES; move += 1) {
    await page.mouse.move(from.x + (dx * move) / MOVES, from.y + (dy * move) / MOVES);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
}

const holocene = (page: Page): Locator => page.getByRole('group', { name: 'Holocene' });

/**
 * 7500 BCE in the years, as a reader travelling through the Holocene sees it: the travel view
 * on (it brings states and ways of life) at the default 50 years a second, paused.
 */
async function travelFrom(page: Page): Promise<void> {
  await page.goto('./?t=-7499-11-14T05:53Z&cam=-10,-20,3.6');
  await rendered(page, 'globe');
  const bar = holocene(page);
  await bar.getByRole('button', { name: 'Travel through the years' }).click();
  await bar.getByRole('button', { name: 'Stop travelling' }).click();
  await expect(bar.getByRole('button', { name: 'Leave the travel view' })).toBeVisible();
}

interface Scenario {
  /** The size of the scripted action, independent of how many frames the device manages. */
  readonly input: Readonly<Record<string, number>>;
  /** Open the page and bring it to rest before measuring. */
  readonly setup: (page: Page) => Promise<void>;
  /** The interaction measured as the active phase. */
  readonly action: (page: Page) => Promise<void>;
}

/** Play the launches from a moment at their default pace for 6 s, about the Sun. */
function launches(name: string, from: string): Record<string, Scenario> {
  const track = (page: Page): Locator => page.locator('.launch-track');
  return {
    [name]: {
      input: { playMs: LAUNCH_MS },
      setup: async (page) => {
        await page.goto(`./?focus=sun&layers=spacecraft&cam=90,0,1400&t=${from}`);
        await expect(track(page)).toBeVisible({ timeout: 30_000 });
      },
      action: async (page) => {
        const play = track(page).locator('button.history-play');
        await play.click();
        await page.waitForTimeout(LAUNCH_MS);
        await play.click();
      },
    },
  };
}

// Lasiurus crosses several dense mammal intervals and a gap. Keep the number
// of inputs fixed so slower builds still do the same work.
function fossilScrub(map: boolean): Scenario {
  return {
    input: { sliderInputs: SLIDER_INPUTS },
    async setup(page) {
      await page.goto('./?ma=10&scale=all&layers=fossils&cam=43.1,-97.4,3&finds=mammals:40675');
      await rendered(page, 'globe');
      const tree = page.getByRole('group', { name: 'Fossil branches' });
      await tree.getByRole('button', { name: 'Unfold Lasiurus' }).click();
      await expect(tree).toHaveAttribute('data-depth', '1.000');
      if (map) {
        await tree.getByRole('button', { name: '2D map', exact: true }).click();
        await expect(tree).toHaveClass(/has-wallpaper/);
      }
    },
    async action(page) {
      const clock = page.getByRole('group', { name: '3D tree timeline' });
      await clock.getByRole('slider').evaluate(async (slider: HTMLInputElement, inputs: number) => {
        for (let i = 1; i <= inputs; i++) {
          await new Promise(requestAnimationFrame);
          slider.value = String(-(4 + (32 * i) / inputs));
          slider.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, SLIDER_INPUTS);
      await expect(page.getByTestId('sky-depth-canvas')).toHaveAttribute('data-ma', '36.0');
    },
  };
}

const SCENARIOS: Record<string, Scenario> = {
  'fossil tree scrub over globe': fossilScrub(false),
  'fossil tree scrub over map': fossilScrub(true),
  'globe idle': {
    input: { idleMs: IDLE_MS },
    setup: async (page) => {
      await page.goto(ECLIPSE_2024);
      await rendered(page, 'globe');
    },
    action: (page) => page.waitForTimeout(IDLE_MS),
  },
  'globe drag': {
    input: { pointerMoves: MOVES },
    setup: async (page) => {
      await page.goto(ECLIPSE_2024);
      await rendered(page, 'globe');
    },
    action: (page) => drag(page, page.getByTestId('globe'), -240, 80),
  },
  'deep sky drag': {
    input: { pointerMoves: MOVES },
    // The cosmic web from 23 billion light-years, once DESI's tiles have drawn (#1935, #1936).
    setup: async (page) => {
      await page.goto('./?cam=20,190,34000000000000000000');
      await rendered(page, 'globe');
      await expect(page.locator('.desi-tiles')).toContainText('million', { timeout: 30_000 });
      // The finer levels in view: about 600,000 points from here.
      await page.waitForTimeout(10_000);
    },
    action: (page) => drag(page, page.getByTestId('globe'), -240, 80),
  },
  'globe flight out to the Moon and back': {
    input: { flights: 2 },
    setup: async (page) => {
      await page.goto(ECLIPSE_2024);
      await rendered(page, 'globe');
    },
    action: async (page) => {
      // On phones the rail's names sit under other controls; the stop is pressed directly.
      const rail = page.getByRole('group', { name: 'Zoom' });
      await rail
        .getByRole('button', { name: 'Zoom to Earth and the Moon’s orbit' })
        .dispatchEvent('click');
      await page.waitForTimeout(2500);
      await rail.getByRole('button', { name: 'Zoom to The whole Earth' }).dispatchEvent('click');
      await page.waitForTimeout(2500);
    },
  },
  // The launches at their own pace, about the Sun (#764): August 1966's three departures, and
  // Chang'e 2 leaving the Moon in June 2011, whose trail reached back into its stay (#765).
  ...launches('launches play through August 1966', '1966-07-25T12:00Z'),
  ...launches('launches play past Chang’e 2 leaving the Moon', '2011-05-20T12:00Z'),
  'eclipse plays, then pauses': {
    input: { playMs: PLAY_MS },
    setup: async (page) => {
      await page.goto(THALES);
      await rendered(page, 'globe');
      await page.locator('.scrubber').getByLabel('Speed').selectOption('60');
    },
    action: async (page) => {
      const scrubber = page.locator('.scrubber');
      await scrubber.getByRole('button', { name: 'Play' }).click();
      await page.waitForTimeout(PLAY_MS);
      await scrubber.getByRole('button', { name: 'Pause' }).click();
    },
  },
  'eclipse scrubbed by keyboard': {
    input: { keyPresses: KEYS },
    setup: async (page) => {
      await page.goto(THALES);
      await rendered(page, 'globe');
      await page.getByLabel('Time relative to greatest eclipse').focus();
    },
    action: async (page) => {
      for (let press = 0; press < KEYS; press += 1) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(16);
      }
    },
  },
  'deep time plays, then pauses': {
    input: { playMs: PLAY_MS },
    setup: async (page) => {
      await page.goto('./?ma=250');
      await rendered(page, 'globe');
      await page
        .getByRole('navigation', { name: 'Deep time' })
        .getByLabel('Speed')
        .selectOption('5');
    },
    action: async (page) => {
      const deep = page.getByRole('navigation', { name: 'Deep time' });
      await deep.getByRole('button', { name: 'Play', exact: true }).click();
      await page.waitForTimeout(PLAY_MS);
      await deep.getByRole('button', { name: 'Pause', exact: true }).click();
    },
  },
  'sky idle': {
    input: { idleMs: IDLE_MS },
    setup: async (page) => {
      await page.goto(BABYLON_NIGHT);
      await rendered(page, 'sky');
    },
    action: (page) => page.waitForTimeout(IDLE_MS),
  },
  'sky drag': {
    input: { pointerMoves: MOVES },
    setup: async (page) => {
      await page.goto(BABYLON_NIGHT);
      await rendered(page, 'sky');
    },
    action: (page) => drag(page, page.getByTestId('sky'), 240, 0),
  },
  'sky glide to the Sun, on to the globe': {
    input: { taps: 1 },
    setup: async (page) => {
      await page.goto(BABYLON_NOON);
      await rendered(page, 'sky');
      await expect(page.getByTestId('sky')).toHaveAttribute('data-sun-at', /^\d+,\d+$/);
    },
    action: async (page) => {
      const sky = page.getByTestId('sky');
      const at = (await sky.getAttribute('data-sun-at'))?.split(',').map(Number) ?? [];
      const box = await sky.boundingBox();
      if (box === null) throw new Error('sky has no size');
      await page.mouse.click(box.x + (at[0] ?? 0), box.y + (at[1] ?? 0));
      await expect(page).toHaveURL(/mode=globe/, { timeout: 15_000 });
    },
  },
  'globe to sky and back': {
    input: { switches: 2 },
    setup: async (page) => {
      await page.goto(ECLIPSE_2024);
      await rendered(page, 'globe');
    },
    action: async (page) => {
      await pickView(page, 'Sky');
      await rendered(page, 'sky');
      await page.waitForTimeout(2000);
      await pickView(page, 'Orbit');
      await expect(page.getByTestId('globe')).toBeVisible();
      await page.waitForTimeout(1000);
    },
  },
  'travel view plays the years': {
    input: { playMs: PLAY_MS },
    setup: travelFrom,
    action: async (page) => {
      await holocene(page).getByRole('button', { name: 'Travel through the years' }).click();
      await page.waitForTimeout(PLAY_MS);
      await holocene(page).getByRole('button', { name: 'Stop travelling' }).click();
    },
  },
  'globe drag while the years play': {
    input: { pointerMoves: MOVES },
    setup: travelFrom,
    action: async (page) => {
      await holocene(page).getByRole('button', { name: 'Travel through the years' }).click();
      await page.waitForTimeout(500);
      await drag(page, page.getByTestId('globe'), -240, 80);
      await holocene(page).getByRole('button', { name: 'Stop travelling' }).click();
    },
  },
  'globe drag in the travel view, paused': {
    input: { pointerMoves: MOVES },
    setup: travelFrom,
    action: (page) => drag(page, page.getByTestId('globe'), -240, 80),
  },
  'carbon-14 story plays, then pauses': {
    input: { playMs: PLAY_MS },
    setup: async (page) => {
      await page.goto('./?t=1500-06-01T12:00&loc=48,10&layers=carbonMade');
      await rendered(page, 'globe');
      const folded = page.locator('.holocene-bar[data-fold="folded"] .bar-fold');
      if (await folded.isVisible()) await folded.click();
      await page.getByRole('button', { name: 'How is it made?' }).click();
      await page
        .getByRole('dialog', { name: 'How is carbon-14 made?' })
        .getByRole('button', { name: 'Watch a cosmic ray make carbon-14' })
        .click();
      await expect(page.getByTestId('globe')).toHaveAttribute('data-shower-step', /./, {
        timeout: 30_000,
      });
      // Paused, so each sample starts from rest (on the phone profile it never does: see
      // FINDINGS.md).
      await page.waitForTimeout(1000);
      await page
        .getByRole('region', { name: 'How carbon-14 is made, step by step' })
        .getByRole('button', { name: 'Pause', exact: true })
        .click();
    },
    action: async (page) => {
      const stage = page.getByRole('region', { name: 'How carbon-14 is made, step by step' });
      await stage.getByRole('button', { name: 'Replay' }).click();
      await page.waitForTimeout(PLAY_MS);
      await stage.getByRole('button', { name: 'Pause', exact: true }).click();
    },
  },
};

for (const [name, scenario] of Object.entries(SCENARIOS)) {
  test(name, async ({ page, browserName }, info) => {
    test.setTimeout(60_000 + REPEATS * 45_000);
    // Estimate the browser's cadence on the blank page, before throttling or app startup.
    const refreshHz = await page.evaluate(async () => {
      const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
      let last = await frame();
      const gaps: number[] = [];
      for (let i = 0; i < 11; i++) {
        const now = await frame();
        gaps.push(now - last);
        last = now;
      }
      const gap = gaps.sort((a, b) => a - b)[5] ?? 0;
      return gap > 0 ? Math.round(1000 / gap) : null;
    });
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    const throttle = Number(process.env['CPU_THROTTLE'] ?? (info.project.name === 'phone' ? 4 : 1));
    if (!Number.isFinite(throttle) || throttle < 1)
      throw new Error('CPU_THROTTLE must be at least 1');
    if (throttle > 1) await session.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    const slug = `${info.project.name}-${name.replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
    mkdirSync(OUT, { recursive: true });
    const samples: Sample[] = [];
    const setupQuiet: boolean[] = [];
    let gpu = '';
    for (let repeat = 0; repeat < REPEATS; repeat += 1) {
      // PROFILE=1 saves a CPU profile of the first repeat's active phase beside the samples.
      const profileTo =
        process.env['PROFILE'] === '1' && repeat === 0
          ? path.join(OUT, `${slug}.cpuprofile`)
          : undefined;
      const run: Run = {
        session,
        restMs: 2000,
        settleCapMs: 15_000,
        ...(profileTo !== undefined && { profileTo }),
      };
      await scenario.setup(page);
      // Start each sample from rest where the page comes to rest; a page that never does is a
      // finding, recorded rather than failed.
      setupQuiet.push(await untilQuiet(page, 20_000));
      gpu = await page.evaluate(() => (Reflect.get(window, '__renderingProbe') as Probe).gpu());
      samples.push(await sample(page, run, () => scenario.action(page)));
    }
    const environment = {
      host: { platform: process.platform, arch: process.arch, cpu: cpus()[0]?.model ?? null },
      refreshHz,
      browser: `${browserName} ${page.context().browser()?.version() ?? ''}`,
      gpu,
      viewport: page.viewportSize(),
      deviceScaleFactor: info.project.use.deviceScaleFactor ?? 1,
      cpuThrottle: throttle,
      cache: 'cold context at first setup, warm on repeat visits',
      commit: process.env['AUDIT_COMMIT'] ?? 'unknown',
    };
    const details = {
      scenario: name,
      input: scenario.input,
      project: info.project.name,
      environment,
      setupQuiet,
    };
    writeFileSync(path.join(OUT, `${slug}.json`), JSON.stringify({ ...details, samples }, null, 2));
    writeFileSync(
      path.join(OUT, `${slug}.summary.json`),
      JSON.stringify({ ...details, ...summarize(samples) }, null, 2),
    );
  });
}
