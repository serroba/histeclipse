import { readFileSync } from 'node:fs';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import type { Locator } from '@playwright/test';
import { test, expect, enterStory, globeRendered, collectProblems } from './support';

/** The story's corner: what was observed of the chapter, and the sources under it. */
function cornerOf(story: Locator) {
  const root = story.locator('.cosmic-notes');
  return {
    root,
    observed: () => root.locator('.thing-put').click(),
    sources: () => root.getByText('Sources and credits').click(),
  };
}

test('from the Big Bang through Webb observations to the map today @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  const { root, release } = providers.universe;
  for (const file of ['manifest.json', 'landmarks.json']) {
    await page.route(root + 'releases/' + release + '/' + file, async (route) => {
      await route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'application/json',
        body: readFileSync('e2e/fixtures/universe/' + file),
      });
    });
  }
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
  const button = (name: string) => story.getByRole('button', { name, exact: true });
  const params = () => new URL(page.url()).searchParams;
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await enterStory(page, 'Big Bang');
  await expect(story).toContainText('Hot plasma');
  await button('Oldest light').click();
  await expect(story).toContainText('ESA/Planck');
  await button('Early galaxies').click();
  await expect(story).toContainText('Simulated matter');
  const corner = cornerOf(story);
  await corner.sources();
  await expect(corner.root).toContainText('CAMB');
  await expect(story.locator('.cosmic-field')).toBeVisible();
  // Nothing opens over the scene, and Back is one step.
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.goBack();
  await expect(corner.root).not.toContainText('CAMB');
  await corner.observed();
  await expect(corner.root.locator('figcaption')).toContainText('Naidu');
  await expect(corner.root.getByRole('img')).toHaveJSProperty('naturalWidth', 1280);
  await button('Put away').click();
  await button('First stars').click();
  await corner.observed();
  await expect(corner.root.locator('figcaption')).toContainText('Robertson');
  await expect(corner.root.getByRole('img')).toHaveJSProperty('naturalWidth', 1280);
  await button('Follow its light').click();
  const light = page.getByRole('region', { name: 'Light on its way to us' });
  await expect(light.getByRole('heading')).toHaveText('Light from JADES-GS-z14-0');
  await expect(light).toContainText('It sets out 290 million years after the Big Bang');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  // Back leads into the story again, where it was left.
  await page.goBack();
  await expect(corner.root.locator('figcaption')).toContainText('Robertson');
  // However often: a browser lets a dialog itself refuse Escape only a few times.
  for (const chapter of ['Cosmic web', 'Acceleration', 'Oldest light', 'First stars']) {
    await page.keyboard.press('Escape');
    await expect(corner.root).not.toHaveAttribute('data-opened');
    await button(chapter).click();
    await corner.observed();
    await expect(corner.root).toHaveAttribute('data-opened', 'observed');
  }
  await page.keyboard.press('Escape');
  await expect(story.getByRole('slider')).toHaveValue('300');
  await button('Early galaxies').click();
  await corner.observed();
  await button('Find in 3D').click();
  await expect.poll(() => params().get('cosmos')).toBe('webb-mom-z14');
  await expect(page.locator('.distant-pin[aria-pressed=true]')).toBeVisible();
  const reading = page.locator('.distant-reading');
  await expect(reading).toContainText('MoM-z14');
  // Webb's picture is told of where the galaxy is: open on a wide screen, a tap away on a phone.
  const fold = reading.locator('.told-more');
  if ((await fold.getAttribute('open')) === null) await fold.locator('summary').click();
  await expect(fold.locator('figcaption')).toContainText('Naidu');
  await expect(fold.getByRole('img')).toHaveJSProperty('naturalWidth', 1280);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await clock.getByRole('button', { name: 'Back to timeline' }).click();
  await expect(story.locator('.cosmic-line')).toBeHidden();
  const markers = story.locator('.cosmic-pair');
  const startWidth = (await markers.boundingBox())?.width ?? 0;
  expect(startWidth).toBeGreaterThan(0);
  await button('Spacing').click();
  await expect(markers).toBeHidden();
  await button('Spacing').click();
  await button('Acceleration').click();
  expect((await markers.boundingBox())?.width).toBeGreaterThan(startWidth * 2);
  await expect(story).toContainText('Expansion speeds up');
  await button('Pull back').click();
  await expect(markers).toContainText('48.2 million light-years apart');
  await expect(story.locator('.cosmic-measure')).toContainText('482 million light-years');
  const distance = () => Number(params().get('cam')?.split(',')[2]);
  await expect.poll(distance).toBeLessThan(1e18);
  const initial = distance();
  await story.getByRole('slider').fill('850');
  await expect(story.locator('.cosmic-field')).toBeHidden();
  await expect(story.locator('.cosmic-ring:visible').first()).toBeVisible();
  await expect.poll(distance).toBeGreaterThan(initial * 10);
  expect(distance()).toBeLessThan(2.6e20);
  expect(params().has('ageGyr')).toBe(false);
  await corner.sources();
  await expect(corner.root).toContainText('scale to the map for comparison only');
  await expect(corner.root).toContainText('180,224 particles');
  await expect(corner.root).toContainText('6dF Galaxy Survey');
  await corner.sources();
  await button('Cosmic web').click();
  await expect(story.locator('.cosmic-field')).toBeVisible();
  // Play the final 20 seconds from Cosmic web. Advance the browser clock through
  // the changes of scene, with the real player and renderer still in charge.
  await page.clock.pauseAt(start + 120_000);
  await button('Play the universe').click();
  const slider = story.getByRole('slider');
  await page.clock.fastForward(7_000);
  await expect(slider).toHaveAttribute('aria-valuetext', /Expansion speeds up$/);
  await page.clock.fastForward(6_000);
  await expect(slider).toHaveAttribute('aria-valuetext', /The universe today$/);
  await page.clock.fastForward(5_000);
  await expect(slider).toHaveAttribute('aria-valuetext', /The observable universe$/);
  await page.clock.fastForward(2_100);
  await expect(story).toBeHidden();
  await page.clock.resume();
  await expect.poll(() => Number(params().get('cam')?.split(',')[2]) / 2.6e20).toBeCloseTo(1, 10);
  await expect(
    page.getByRole('button', { name: 'Zoom to The observable universe' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(params().has('ageGyr')).toBe(false);
  expect(params().has('cosmos')).toBe(false);
  expect(problems).toEqual([]);
});

test('orbit, follow matter and return to the guided expansion @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const start = Date.UTC(2026, 0, 1);
  await page.clock.install({ time: start });
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await enterStory(page, 'Big Bang');
  const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
  const press = (name: string) => story.getByRole('button', { name, exact: true }).click();
  await press('Cosmic web');
  const volume = story.locator('.web-volume');
  await expect(volume).toBeVisible();
  await expect(story).toContainText('Simulated matter in 3D');
  const view = await volume.boundingBox();
  if (!view) throw new Error('Missing web volume');
  const x = view.width / 2,
    y = view.height / 2;
  const slider = story.getByRole('slider');
  const markers = story.locator('.cosmic-pair');
  const width = async () => (await markers.boundingBox())?.width ?? 0;
  const initial = await width();
  await press('Follow space');
  await press('Acceleration');
  expect(await width()).toBeCloseTo(initial, 1);
  await expect(markers).toContainText('29.4 million light-years');
  // On software WebGL a few real frames can carry the clock into the pullback,
  // where the markers leave the view. Advance only the time under test.
  await page.clock.pauseAt(start + 120_000);
  await press('Play the universe');
  await page.mouse.move(x, y);
  await page.mouse.down();
  const held = await slider.inputValue();
  await page.mouse.move(x + 80, y + 18, { steps: 2 });
  await page.clock.fastForward(8_000);
  await expect(slider).toHaveValue(held);
  await page.mouse.up();
  await page.clock.runFor(80);
  const resumed = Number(await slider.inputValue());
  expect(resumed).toBeGreaterThan(Number(held));
  expect(resumed).toBeLessThanOrEqual(Number(held) + 2);
  await press('Pause');
  await page.clock.resume();
  const paused = await slider.inputValue();
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -150);
  await expect.poll(width).toBeGreaterThan(initial);
  await page.mouse.click(x, y);
  await expect(story).toContainText('Tracking one particle');
  await page.mouse.down();
  await page.mouse.move(x - 36, y + 4);
  await page.mouse.up();
  await expect(story.getByRole('button', { name: 'Play the universe' })).toBeVisible();
  await expect(slider).toHaveValue(paused);
  await press('Early galaxies');
  await expect(story.locator('[data-tracking]')).toBeVisible();
  await press('Reset view');
  await expect(story.locator('[data-tracking]')).toHaveCount(0);
  await press('Cosmic web');
  expect(await width()).toBeCloseTo(initial, 1);
  await press('Exit');
  await expect(volume).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('look around the oldest light and track matter from the dark ages @mobile @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await enterStory(page, 'Big Bang');
  const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
  const button = (name: string) => story.getByRole('button', { name, exact: true });
  const field = story.locator('.web-volume');
  await expect(field).toBeVisible();
  await field.press('ArrowRight');
  await expect(button('Reset view')).toBeVisible();
  await button('Oldest light').click();
  await expect(story).toContainText('ESA/Planck');
  await button('Temperature map').click();
  await expect(story).toContainText('Blue is cooler');
  await field.press('+');
  await button('Dark ages').click();
  await expect(story).toContainText('Simulated matter in 3D · False colour');
  await field.click();
  await expect(story.locator('[data-tracking]')).toBeVisible();
  for (const name of ['First stars', 'Early galaxies', 'Cosmic web']) {
    await button(name).click();
    await expect(story.locator('[data-tracking]')).toBeVisible();
  }
  await button('Pull back').click();
  const route = story.locator('.cosmic-route');
  await route.press('-');
  await expect
    .poll(async () => Number(await story.getByRole('slider').inputValue()))
    .toBeGreaterThan(750);
  await route.press('Home');
  await expect(story.getByRole('slider')).toHaveValue('750');
  await button('Today').click();
  await expect(story).toBeHidden();
  expect(problems).toEqual([]);
});

test('explore the observed sky and compare Hubble exposures without advancing time @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const requested: string[] = [];
  page.on('request', (r) => {
    if (/(weic2505c|potw2504a|opo0652a)\.jpg/.test(r.url())) requested.push(r.url());
  });
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await enterStory(page, 'Big Bang');
  const story = page.locator('.cosmic-story');
  const press = (name: string) => story.getByRole('button', { name, exact: true }).click();
  const corner = cornerOf(story);
  const card = corner.root;
  await expect(story.locator('.web-volume')).toBeVisible();
  await corner.observed();
  await card.locator('canvas').press('ArrowRight');
  await expect(card).toContainText('RA 171.0°');
  await press('Explore this direction');
  await expect(story).toContainText('Blue is cooler');
  await expect(story.getByRole('slider')).toHaveValue('100');
  await press('Dark ages');
  expect(requested).toHaveLength(0);
  await corner.observed();
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 1280);
  await press('Enlarge');
  await expect(card.locator('[data-close]')).toBeVisible();
  await press('Fit image');
  await press('Put away');
  await expect(story.getByRole('slider')).toHaveValue('200');
  await press('Acceleration');
  await corner.observed();
  await press('Host only');
  await press('Next galaxy');
  await expect(card.locator('img')).toHaveAttribute('alt', /galaxy 2 with only/);
  await press('With supernova');
  await expect(card.locator('img')).toHaveAttribute('alt', /galaxy 2 with its supernova/);
  await press('Put away');
  await press('Cosmic web');
  await corner.observed();
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 1280);
  expect(requested).toHaveLength(3);
  await press('Sloan Great Wall');
  await expect(page.locator('.sky-famous[open] > summary')).toHaveText('Sloan Great Wall');
  await page.getByRole('button', { name: 'Back to timeline', exact: true }).click();
  await expect(story.getByRole('slider')).toHaveValue('500');
  await press('Today');
  await enterStory(page, 'Observations');
  await expect(card).toContainText('Stephan’s Quintet');
  await press('Find in 3D');
  await expect(page.locator('.sky-famous[open] > summary')).toHaveText('Stephan’s Quintet');
  expect(problems).toEqual([]);
});

test('the original projection and pullback survive a missing 3D asset', async ({ page }) => {
  await page.route('**/web-volume-v2-1.bin', (route) => route.fulfill({ body: 'truncated' }));
  await page.goto('./?cam=0,0.28,3.3e19&layers=');
  await globeRendered(page);
  await enterStory(page, 'Big Bang');
  const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
  const request = page.waitForResponse('**/web-volume-v2-1.bin');
  await story.getByRole('button', { name: 'Cosmic web', exact: true }).click();
  await request;
  await expect(story).toContainText('Simulated matter · Illustrative starlight');
  await expect(story.locator('.web-volume')).toBeHidden();
  await story.getByRole('button', { name: 'Pull back' }).click();
  await expect(story).toContainText('48.2 million light-years apart');
});
