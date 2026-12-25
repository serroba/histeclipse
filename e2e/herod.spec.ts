import type { Page } from '@playwright/test';
import { collectProblems, expect, expectCameraAt, test } from './support';

function controls(page: Page) {
  const bar = page.locator('.study-bar');
  const night = page.getByRole('region', { name: 'Compare nights' });
  return {
    bar,
    button: (name: string) => bar.getByRole('button', { name, exact: true }),
    slider: bar.getByRole('slider'),
    first: night.locator('.lift-night').first(),
    second: night.locator('.lift-night').last(),
    sky: page.getByTestId('sky'),
  };
}

test('compare two Jerusalem eclipse phases and clocks @mobile', async ({ page }) => {
  test.slow(); // Play both WebGL skies and realign them on a software-rendered phone.
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  const { first, second, bar, button, slider } = controls(page);
  await button('Compare').click();
  await expect(first).toContainText('13 Mar 4 BCE');
  await expect(second).toContainText('10 Jan 1 BCE');
  await expect(first).toContainText('Partial eclipse');
  await expect(second).toContainText('Total eclipse');
  await expect(second.locator('.lift-field')).toHaveAttribute('data-moon-sunlight', '0.000');
  await expect(first.locator('canvas')).toBeInViewport();
  await expect(second.locator('canvas')).toBeInViewport();
  await slider.fill('0');
  await expect(second).toContainText('9 Jan 1 BCE');
  await button('Play').click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(2);
  await button('Pause').click();
  await bar.getByLabel('Align nights').selectOption('sunset');
  await expect(first).toContainText('12 Mar 4 BCE');
  await expect(second).toContainText('9 Jan 1 BCE');
  await slider.press('End');
  expect(Number(await slider.inputValue())).toBeCloseTo(
    Number(await slider.getAttribute('max')),
    5,
  );
  await button('Peak').click();
  await expect(slider).toHaveValue('180');
  await expect(second).toContainText('Total eclipse');
  expect(problems).toEqual([]);
});

test('follow a shared eclipse minute through the evidence to another investigation @mobile', async ({
  page,
}) => {
  test.slow(); // Two full app loads, followed by a second investigation.
  const problems = collectProblems(page);
  const { button, slider, sky } = controls(page);
  await page.goto('./#investigations/herod');
  await slider.fill('170');
  await button('1 BCE').click();
  await button('Evidence').click();
  await expect(
    page.getByRole('heading', { name: 'Which eclipse came before Herod’s death?' }),
  ).toBeVisible();
  await page.evaluate(() => {
    // Exercise Copy link without replacing the system clipboard.
    Object.defineProperty(navigator.clipboard, 'writeText', {
      value: (url: string) => {
        document.body.dataset['copied'] = url;
        return Promise.resolve();
      },
    });
  });
  await button('Copy link').click();
  const url = await page.locator('body').getAttribute('data-copied');
  if (url === null) throw new Error('No link copied');
  expect(new URL(url).searchParams.get('investigation')).toContain('herod:evidence:1:170:peak');
  expect(url).toBe(page.url());
  await page.reload();
  await expect(page.locator('.eclipse-survey')).toContainText('6 eclipses');
  await button('Sky').click();
  await expect(slider).toHaveValue('170');
  await expect(slider).toBeInViewport();
  await expect(button('1 BCE')).toHaveAttribute('aria-pressed', 'true');
  await expect(sky.locator(':scope > canvas')).toBeVisible();
  await button('Evidence').click();
  await page.getByText(/Another investigation · The Babylonian/).click();
  await expect(page.locator('.observer-location')).toContainText('Babylon');
  await expect(page.locator('.observer-question')).toContainText('VAT 4956');
  expect(problems).toEqual([]);
});

test('walk both Josephus sequences and keep the schedule when revisiting a night @mobile', async ({
  page,
}) => {
  await page.goto('./#investigations/herod/timelines');
  const { button, slider } = controls(page);
  const tracks = page.locator('.day-tracks');
  const story = tracks.locator('.day-story');
  await expect(tracks.locator('.day-lane').first()).toContainText('11 days too late');
  await expect(tracks.locator('.day-lane').last()).toContainText('52 days to spare');
  await expect(tracks.locator('.day-cursor')).toHaveCount(2);
  await expect(story).toContainText('Lunar eclipse');
  await tracks.getByRole('button', { name: 'Next event' }).click();
  await expect(slider).toHaveValue('1');
  await tracks.getByRole('button', { name: 'Previous event' }).click();
  await expect(slider).toHaveValue('0');
  await tracks.getByRole('button', { name: 'Passover · day 29' }).click();
  await expect(story).toContainText('Passover in 4 BCE');
  await expect(slider).toHaveValue('29');
  await slider.fill('92');
  await expect(story).toContainText('Passover in 1 BCE');
  await tracks.getByRole('button', { name: 'Shorter example' }).click();
  await expect(tracks).toContainText('5 days to spare');
  await button('Compare').click();
  await expect(slider).toHaveValue('180');
  await button('Days to Passover').click();
  await expect(slider).toHaveValue('92');
  await expect(tracks).toContainText('5 days to spare');
});

test('change event durations and the Passover dates independently @mobile', async ({ page }) => {
  test.slow(); // Reload the edited schedule on a fresh globe.
  await page.goto('./#investigations/herod/timelines');
  const tracks = page.locator('.day-tracks');
  await tracks.getByRole('button', { name: 'Edit durations' }).click();
  const editor = page.locator('.passover');
  const cards = editor.locator('.pass-cards section');
  await expect(cards.first()).toContainText('Mourning ends');
  await expect(cards.last()).toContainText('52 days to spare');
  await editor.getByRole('button', { name: 'Shorter example' }).click();
  const medical = editor.getByLabel('Herod’s illness worsens · added days');
  await medical.fill('6');
  await expect(cards.first()).toContainText('Same day as Passover');
  const shift = editor.getByLabel('Passover shift in 4 BCE');
  await shift.selectOption('1');
  await expect(cards.first()).toContainText('1 day to spare');
  await expect(cards.last()).toContainText('63 days to spare');
  const month = editor.getByLabel('Passover month in 4 BCE');
  await month.selectOption({ label: 'Sun in Taurus · later' });
  await expect(cards.first()).toContainText('31 days to spare');
  await month.selectOption({ label: 'Sun in Aries · published' });
  await editor.getByText('Herod dies', { exact: true }).click();
  await expect(editor.getByText(/Herod revises his will/)).toBeVisible();
  await controls(page).button('Days to Passover').click();
  await expect(tracks).toContainText('1 day to spare');
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('investigation')?.endsWith(':1,0') ?? false,
  );
  await page.reload();
  await expect(tracks).toContainText('1 day to spare');
  await tracks.getByRole('button', { name: 'Edit durations' }).click();
  await expect(medical).toHaveValue('6');
  await medical.fill('-1');
  await expect(editor.getByText('Enter whole days from 0 to 90.')).toBeVisible();
  await editor.getByRole('button', { name: 'Published estimates' }).click();
  await expect(cards.first()).toContainText('11 days too late');
  await expect(shift).toHaveValue('0');
});

test('pull up from Earth and stand on either night at the same minute @mobile', async ({
  page,
}) => {
  test.slow(); // Exercise the actual flights and both WebGL cameras.
  const problems = collectProblems(page);
  await page.goto('./#investigations/herod');
  const { slider, button, first, second, sky } = controls(page);
  await slider.fill('165');
  await button('1 BCE').click();
  await button('Earth').click();
  await expect(page.getByTestId('globe')).toBeVisible();
  await expect(page).toHaveURL(/mode=globe.*t=0000-01-09/);
  await expectCameraAt(page, 31.778, 35.235); // Jerusalem, at the end of the flight
  const pin = page.locator('.lift-pin');
  await expect(pin).toBeInViewport();
  const box = await pin.boundingBox();
  if (!box) throw new Error('Missing Jerusalem observer');
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 60, { steps: 4 });
  await page.mouse.up();
  const world = page.locator('.lift-world');
  const depth = Number(await world.getAttribute('data-depth'));
  expect(depth).toBeGreaterThan(0);
  expect(depth).toBeLessThan(1);
  await pin.click();
  await expect(world).toHaveAttribute('data-depth', '1.000');
  await expect(button('Compare')).toHaveAttribute('aria-pressed', 'true');
  const a = first.locator('.lift-field'),
    b = second.locator('.lift-field');
  const original = await b.getAttribute('data-look');
  await a.press('ArrowLeft');
  await expect(b).not.toHaveAttribute('data-look', original ?? '');
  await page.getByRole('button', { name: 'Centre both skies' }).click();
  await expect(b).toHaveAttribute('data-look', original ?? '');
  await first.getByRole('button', { name: '13 Mar 4 BCE', exact: true }).click();
  await expect(button('4 BCE')).toHaveAttribute('aria-pressed', 'true');
  await a.press('Enter');
  await expect(sky).toBeVisible();
  await expect(page).toHaveURL(/mode=sky.*t=-0003-03-13/);
  await expect(slider).toHaveValue('165');
  await button('Compare').click();
  await second.getByRole('button', { name: /Stand in Jerusalem/ }).click();
  await expect(page.locator('.observer-location')).toContainText('10 Jan 1 BCE');
  await expect(slider).toHaveValue('165');
  expect(problems).toEqual([]);
});

test('change rotation and site without changing the two Jerusalem skies @mobile', async ({
  page,
}) => {
  await page.goto('./#investigations/herod/evidence');
  const panel = page.locator('.eclipse-survey');
  await expect(panel).toContainText('6 eclipses');
  await panel.getByLabel('Observing site').selectOption('Caesarea');
  await panel.getByLabel('Earth rotation estimate').selectOption('Higher ΔT');
  await expect(panel).toContainText('02:58');
  await panel.getByText('All 21 eclipses', { exact: false }).click();
  await expect(panel.locator('details tbody tr')).toHaveCount(21);
  await expect(panel.locator('details tbody tr').last()).toContainText('Rises during');
  const { button, first } = controls(page);
  await button('Compare').click();
  await expect(first).toContainText('03:04');
  await expect(page.locator('.lift-tools')).toContainText('Jerusalem');
});

test('enter Jerusalem from Explore and use the app’s own sky @mobile', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'People' }).click();
  await page.getByRole('button', { name: 'Herod’s eclipses' }).click();
  const { bar, sky, button } = controls(page);
  await expect(page.locator('.observer-location')).toContainText('Jerusalem · 13 Mar 4 BCE');
  await expect(sky.locator(':scope > canvas')).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.lift-field canvas')).toHaveCount(0);
  await button('Magnify Moon').click();
  await expect(sky).toHaveAttribute('data-look', /,1\.4$/);
  await button('Horizon').click();
  await expect
    .poll(async () => Number((await sky.getAttribute('data-look'))?.split(',')[2]))
    .toBeGreaterThan(25);
  await button('World timeline').click();
  await expect(bar).toBeHidden();
  await expect(sky).toBeVisible();
  await expect(page).not.toHaveURL(/investigation=/);
});
