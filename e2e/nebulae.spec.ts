import type { Locator, Page } from '@playwright/test';
import { collectProblems, expect, test } from './support';
import { swipe } from './touch';

const mapUrl = './?t=2026-12-18T05:45Z&cam=-33.9000,151.2000,360000000000000';

/**
 * A nebula in the Galaxy: its line once Nebulae is open, in a phone's drawer or a wide screen's
 * side panel (#2343).
 */
async function nebula(page: Page, id: string) {
  const topic = page.getByRole('button', { name: /^Nebulae/ });
  if ((await topic.getAttribute('aria-pressed')) === 'false') await topic.click();
  return page.locator(`:is(.galaxy-drawer, .galaxy-panel) [data-nebula="${id}"]`);
}

async function checkMotion(slider: Locator, from = '0', to = '3.5') {
  const changed = await slider.evaluate(
    (input: HTMLInputElement, times) => {
      const canvas = input.closest('dialog')?.querySelector('canvas');
      const sample = document.createElement('canvas');
      sample.width = sample.height = 80;
      const ctx = sample.getContext('2d');
      if (!ctx || !canvas) throw new Error('Missing animation canvas');
      const pixels = (at: string) => {
        input.value = at;
        input.dispatchEvent(new Event('input'));
        ctx.clearRect(0, 0, 80, 80);
        ctx.drawImage(canvas, 0, 0, 80, 80);
        return ctx.getImageData(0, 0, 80, 80).data;
      };
      const first = pixels(times.from),
        later = pixels(times.to);
      return Array.from(first).filter((v, i) => Math.abs(v - Number(later[i])) > 12).length;
    },
    { from, to },
  );
  expect(changed).toBeGreaterThan(40);
}

/** Under reduced motion, two manually selected stages must still change the same canvas. */
async function compareStages(page: Page) {
  const viewer = page.locator('dialog.nebulae');
  await viewer.locator('.neb-watch').click();
  await expect(viewer.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  const slider = viewer.getByRole('slider');
  await expect(slider).toHaveValue('0');
  await expect(viewer.locator('canvas')).toBeVisible();
  await checkMotion(slider);
  await slider.press('End');
  await expect(viewer.getByRole('button', { name: 'Replay' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer.locator('.neb-watch')).toBeFocused();
}

for (const name of ['Carina Nebula', 'Pillars of Creation', 'Lagoon Nebula']) {
  test(
    'Compare the telescope image and 3D model of ' + name + ' @mobile @acceptance',
    async ({ page }) => {
      test.slow();
      const problems = collectProblems(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(mapUrl);
      await (await nebula(page, 'carina')).click();
      const viewer = page.getByRole('dialog', { name: 'Milky Way nebulae' });
      const canvas = viewer.locator('canvas');
      if (name !== 'Carina Nebula') await viewer.getByRole('button', { name }).click();
      await expect(viewer.getByRole('heading')).toHaveText(name);
      await expect(canvas).toBeVisible();
      await viewer.locator('img').evaluate(async (image: HTMLImageElement) => image.decode());
      const side = viewer.getByRole('button', { name: 'Side', exact: true });
      // Sample in the same task as the redraw, before WebGL clears its drawing buffer.
      // HTML landmarks can still be visible when the entire cloud is transparent.
      const painted = await side.evaluate((button: HTMLButtonElement) => {
        const source = button.closest('dialog')?.querySelector('canvas');
        if (!source) throw new Error('Missing nebula canvas');
        const sample = document.createElement('canvas');
        sample.width = sample.height = 100;
        const ctx = sample.getContext('2d');
        if (!ctx) throw new Error('Missing sample context');
        button.click();
        ctx.drawImage(source, 0, 0, 100, 100);
        const pixels = ctx.getImageData(0, 0, 100, 100).data;
        // The distant sky has 80% opacity. Check the gas independently so
        // that the background alone cannot hide a missing model.
        let bright = 0,
          sky = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const alpha = pixels[i + 3] ?? 0;
          const peak = Math.max(pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0);
          if (alpha > 218 && peak > 40) bright++;
          if (alpha >= 200 && alpha <= 208 && peak > 18) sky++;
        }
        return { bright, sky };
      });
      expect(painted.bright, name).toBeGreaterThan(100);
      expect(painted.sky, name).toBeGreaterThan(500);
      const tag = viewer.locator('.neb-tag:visible').first();
      await tag.click();
      await expect(viewer.locator('.neb-panel strong')).toHaveText(await tag.innerText());
      await tag.click();
      await expect(tag).toHaveAttribute('aria-pressed', 'false');
      const cut = viewer.getByRole('button', { name: 'Cutaway' });
      await cut.click();
      await expect(cut).toHaveAttribute('aria-pressed', 'true');
      await compareStages(page);
      await expect(cut).toHaveAttribute('aria-pressed', 'true');
      await cut.click();
      const away = viewer.getByTestId('zoom-readout');
      const whole = await away.innerText();
      await viewer.getByRole('button', { name: 'Zoom in' }).click();
      await expect(away).not.toHaveText(whole);
      await viewer.getByRole('button', { name: 'Reset' }).click();
      await expect(away).toHaveText(whole);
      await viewer.getByRole('button', { name: 'Telescope image' }).click();
      await expect(viewer.getByRole('img')).toBeVisible();
      await expect(canvas).toBeHidden();
      await viewer.getByRole('button', { name: 'Explore in 3D' }).click();
      await expect(canvas).toBeVisible();
      await viewer.locator('summary').click();
      await expect(viewer.getByRole('link', { name: /View the NASA release/ })).toHaveAttribute(
        'href',
        /^https:\/\/science\.nasa\.gov\/asset\//,
      );
      await page.keyboard.press('Escape');
      await expect(viewer).toBeHidden();
      expect(problems).toEqual([]);
    },
  );
}

async function foldPillars(page: Page) {
  const viewer = page.locator('dialog.nebulae');
  const title = viewer.getByRole('heading');
  const cut = viewer.getByRole('button', { name: 'Cutaway' });
  const nav = viewer.getByRole('navigation');
  const zoom = viewer.getByRole('slider', { name: 'Distance' });
  const distance = await zoom.inputValue();
  const drag = async (target: typeof title, dy: number) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('Missing drawer handle');
    await swipe(page, box.x + box.width / 2, box.y + box.height / 2, dy);
  };
  await cut.tap();
  await drag(title, 200);
  await expect(nav).toBeHidden();
  await expect(cut).toBeHidden();
  await expect(viewer.locator('.neb-reading')).toBeHidden();
  await expect(title).toHaveText('Pillars of Creation');
  await drag(viewer.getByRole('button', { name: 'Show details' }), -200);
  await expect(cut).toHaveAttribute('aria-pressed', 'true');
  await expect(zoom).toHaveValue(distance);
  await cut.tap();
  await expect(cut).toHaveAttribute('aria-pressed', 'false');
  // A swipe starting on a different nebula must not switch to it.
  await drag(nav.getByRole('button', { name: 'Carina Nebula' }), 54);
  await expect(nav).toBeHidden();
  await expect(title).toHaveText('Pillars of Creation');
}

/** Whether the nebula is all the way out when it goes: closed with a cut, it is still whole. */
async function watchLeaving(page: Page) {
  const viewer = page.locator('dialog.nebulae');
  await viewer.evaluate((dialog: HTMLDialogElement) => {
    delete document.body.dataset['leftOpen'];
    dialog.addEventListener('close', () => {
      document.body.dataset['leftOpen'] = dialog.style.getPropertyValue('--neb-open');
    });
  });
  return async () => {
    await expect(viewer).toBeHidden();
    await expect(page.locator('body')).toHaveAttribute('data-left-open', '0');
  };
}

test('the browser’s Back zooms out of a nebula to the map it was opened from @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto(mapUrl);
  const pillars = await nebula(page, 'pillars');
  await expect(pillars).toBeVisible();
  const viewer = page.locator('dialog.nebulae');
  const arrived = async () => {
    await expect(viewer.locator('canvas')).toBeVisible({ timeout: 30000 });
    await expect(viewer).not.toHaveClass(/neb-passage/);
  };
  await test.step('Back zooms out, and the map is where it was', async () => {
    const camera = () => (new URL(page.url()).searchParams.get('cam') ?? '').split(',').map(Number);
    const [latitude, longitude, distance = 0] = camera();
    await pillars.click();
    await arrived();
    const left = await watchLeaving(page);
    await page.goBack();
    await left();
    const [lat, lon, range = 0] = camera();
    expect([lat, lon]).toEqual([latitude, longitude]);
    // The camera's distance, this far out, is rounded a little at every frame.
    expect(range / distance).toBeCloseTo(1, 9);
  });
  await test.step('Escape leaves no step behind: the next Back is the map’s own', async () => {
    await pillars.click();
    await arrived();
    const entries = await page.evaluate(() => history.length);
    const left = await watchLeaving(page);
    await page.keyboard.press('Escape');
    await left();
    // The step is gone back from, so opening it again takes its place.
    await pillars.click();
    await arrived();
    expect(await page.evaluate(() => history.length)).toBe(entries);
    await page.goBack();
    await expect(viewer).toBeHidden();
    await expect(pillars).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('Return from nebulae to the same galactic viewpoint @mobile @acceptance', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto(mapUrl);
  const carina = await nebula(page, 'carina');
  await expect(carina).toBeVisible();
  // The nebulae are all near the Sun, and none covers its name: a tap there would reach it (#2322).
  await page.getByTestId('galaxy-labels').getByText('Sun', { exact: true }).click({ trial: true });
  const viewer = page.getByRole('dialog', { name: 'Milky Way nebulae' });
  const canvas = viewer.locator('canvas');
  const camera = () => new URL(page.url()).searchParams.get('cam')?.split(',') ?? [];
  const [latitude, longitude, distance] = camera();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [id, name] of [
    ['pillars', 'Pillars of Creation'],
    ['lagoon', 'Lagoon Nebula'],
  ] as const) {
    await (await nebula(page, id)).click();
    await expect(viewer.getByRole('heading')).toHaveText(name);
    await expect(canvas).toBeVisible();
    await expect(viewer).not.toHaveClass(/neb-passage/);
    if (isMobile && id === 'pillars') await foldPillars(page);
    for (let i = 0; i < 3; i++) await viewer.getByRole('button', { name: 'Zoom out' }).click();
    await expect(viewer).toBeHidden();
    await expect(carina).toBeVisible();
    const [lat, lon, range] = camera();
    expect([lat, lon]).toEqual([latitude, longitude]);
    // The camera's distance, this far out, is rounded a little at every frame.
    expect(Number(range) / Number(distance)).toBeCloseTo(1, 9);
  }
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.locator('[data-destination="nebulae"]').click();
  await expect(canvas).toBeVisible();
  // No Back button: zooming out past the farthest orbit is the way back.
  for (let i = 0; i < 3; i++) await viewer.getByRole('button', { name: 'Zoom out' }).click();
  await expect(viewer).toBeHidden();
  expect(problems).toEqual([]);
});

/**
 * Escape goes back a level at a time, then flies out. Nothing is tapped in between: a browser lets
 * a dialog refuse Escape only a few times, and then closes it with the nebula still whole.
 */
async function escapeFromStarLives(page: Page) {
  const viewer = page.locator('dialog.nebulae');
  const lives = viewer.getByRole('button', { name: 'Star lives', exact: true });
  await viewer.locator('.neb-watch').click();
  await lives.click();
  await expect(lives).toBeHidden();
  const left = await watchLeaving(page);
  await page.keyboard.press('Escape');
  await expect(lives).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer.locator('.neb-watch')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await left();
}

test('Focus the protostar and play both Hubble time-lapses @mobile', async ({ page }) => {
  test.slow();
  await page.goto(mapUrl);
  await (await nebula(page, 'pillars')).click();
  const viewer = page.locator('dialog.nebulae');
  const click = async (name: string) => viewer.getByRole('button', { name, exact: true }).click();
  await expect(viewer.getByRole('heading')).toHaveText('Pillars of Creation');
  await expect(viewer.locator('canvas')).toBeVisible({ timeout: 30000 });
  await click('Telescope image');
  await click('Protostar · 2');
  await expect(viewer.locator('img')).toHaveCSS('transform', /^matrix\(3,/);
  await click('Explore in 3D');
  const active = viewer.locator('.neb-tag[aria-pressed=true]');
  await expect(active).toHaveCSS('left', /px$/);
  await expect
    .poll(() => active.evaluate((el) => Math.abs(parseFloat((el as HTMLElement).style.left) - 50)))
    .toBeLessThan(0.1);
  await viewer.locator('.neb-watch').click();
  const clock = viewer.getByRole('slider');
  await expect.poll(async () => Number(await clock.inputValue())).toBeGreaterThan(0);
  await click('Pause');
  await click('Disk');
  await expect(clock).toHaveValue('2');
  await click('Play');
  await click('Hubble films');
  for (const name of ['Star birth', 'Supernova']) {
    await click(name);
    const film = viewer.locator('video');
    await film.evaluate(async (video: HTMLVideoElement) => {
      await video.play();
    });
    await expect
      .poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0);
  }
  // The film is in the nebula's stage, with its credit, and the panel tells of it.
  await expect(viewer.locator('.neb-stage figcaption')).toContainText('Peter Challis');
  await expect(viewer.getByRole('heading')).toContainText('SN 1987A');
  await expect(viewer.locator('canvas')).toBeHidden();
  // Close, Escape and the browser's Back each put it away, and nothing else.
  await click('Close');
  await expect(viewer.locator('video')).toHaveCount(0);
  for (const back of [() => page.keyboard.press('Escape'), () => page.goBack()]) {
    await click('Hubble films');
    await expect(viewer.locator('video')).toBeVisible();
    await back();
    await expect(viewer.locator('video')).toHaveCount(0);
  }
  await expect(viewer.getByRole('button', { name: '← Pillars of Creation' })).toBeVisible();
  await expect(viewer.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(clock).toHaveAttribute('aria-valuetext', /Disk/);
  const disk = await clock.inputValue();
  await click('Star lives');
  await expect.poll(async () => Number(await clock.inputValue())).toBeGreaterThan(0);
  await checkMotion(clock);
  await click('Fusion');
  await expect(clock).toHaveAttribute('aria-valuetext', /Billions/);
  await click('Massive star');
  await expect(clock).toHaveAttribute('aria-valuetext', /Millions/);
  await checkMotion(clock);
  await click('Core');
  await expect(clock).toHaveAttribute('aria-valuetext', /Neutron star/);
  await click('Fallback');
  await expect(clock).toHaveAttribute('aria-valuetext', /Black hole/);
  await expect(clock).toHaveValue('4');
  await click('Blast');
  await expect(viewer.locator('.neb-narration')).toContainText('falls back');
  await checkMotion(clock, '3.4', '4');
  await click('Direct collapse');
  await expect(clock).toHaveAttribute('aria-valuetext', /Black hole by direct collapse/);
  await expect(clock).toHaveValue('4');
  await click('Fade');
  await expect(clock).toHaveAttribute('aria-valuetext', 'Fade · Direct collapse');
  await checkMotion(clock, '3', '3.45');
  await click('Fallback');
  await expect(clock).toHaveValue('3.45');
  await expect(clock).toHaveAttribute('aria-valuetext', /falls back/);
  await click('Core');
  await click('Neutron star');
  await expect(clock).toHaveAttribute('aria-valuetext', /Neutron star/);
  await click('Sun-like star');
  await expect(viewer.locator('.neb-endings')).toBeHidden();
  await expect(clock).toHaveAttribute('aria-valuetext', /White dwarf/);
  await click('← Star formation');
  await expect(clock).toHaveValue(disk);
  await expect(viewer.getByRole('button', { name: 'Star lives' })).toBeFocused();
  await click('← Pillars of Creation');
  await expect(active).toHaveText('Protostar · 2');
  await click('Reset');
  await expect(active).toHaveCount(0);
  await expect(viewer.locator('canvas')).toBeVisible();
  await escapeFromStarLives(page);
});

test('Orbit HH 47 and enter the remnant from its Hubble film @mobile @acceptance', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(mapUrl);
  await (await nebula(page, 'hh47')).click();
  const viewer = page.locator('dialog.nebulae');
  const click = async (name: string) => viewer.getByRole('button', { name, exact: true }).click();
  for (const [name, target] of [
    ['HH 47', 'Jet knots'],
    ['SN 1987A', 'Hot spots'],
  ] as const) {
    if (name === 'SN 1987A') {
      await click('Hubble films');
      await click('Supernova');
      await click('Explore SN 1987A in 3D');
    }
    await expect(viewer.locator('canvas')).toBeVisible({ timeout: 30000 });
    await expect(viewer.getByRole('heading')).toHaveText(name);
    await click(target);
    await compareStages(page);
    await expect(viewer.locator('.neb-panel strong')).toHaveText(target);
    await click('Side');
    await click('Cutaway');
    await click('Reset');
    await click('Telescope image');
    await expect(viewer.getByRole('img')).toBeVisible();
    await click('Explore in 3D');
  }
  await click('Hubble films');
  await expect(viewer.locator('video')).toHaveAttribute('src', /sn1987a\./);
});

test('Scroll out of a nebula and back in along one continuous zoom', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto(mapUrl);
  await (await nebula(page, 'lagoon')).click();
  const viewer = page.locator('dialog.nebulae');
  await expect(viewer.getByRole('heading')).toHaveText('Lagoon Nebula');
  await expect(viewer.locator('canvas')).toBeVisible({ timeout: 30000 });
  // The flight in ends on the first frame past its length, and software WebGL's frames are long.
  await expect(viewer).not.toHaveClass(/neb-(passage|flying)/, { timeout: 30000 });
  const box = await viewer.boundingBox();
  if (!box) throw new Error('Missing viewer');
  await page.mouse.move(box.width / 2, box.height / 2);
  // Out to the farthest orbit, as far as the ruler's slider goes, then a little past it: let go
  // there and the view settles back in.
  await expect(viewer.getByTestId('zoom-readout')).toHaveText('5.7 light-years');
  await viewer.getByRole('slider', { name: 'Distance' }).fill('1000');
  await expect(viewer.getByTestId('zoom-readout')).toHaveText('10 light-years');
  // The way can open and settle again between two checks: note that it opened at all.
  await viewer.evaluate((dialog) => {
    new MutationObserver(() => {
      if (dialog.classList.contains('neb-passage')) dialog.dataset['passed'] = 'yes';
    }).observe(dialog, { attributes: true, attributeFilter: ['class'] });
  });
  // One notch is well short of the turn: let go and it settles back in.
  await page.mouse.wheel(0, 120);
  await expect(viewer).toHaveAttribute('data-passed', 'yes');
  await expect(viewer).not.toHaveClass(/neb-passage/, { timeout: 10000 });
  await expect(viewer).toBeVisible();
  // A longer scroll past the turn carries the same zoom on out to the Milky Way. (Notch by
  // notch works too, but the emulated phone here draws too slowly to send them close together.)
  await page.mouse.wheel(0, 1000);
  await expect(viewer).toBeHidden({ timeout: 10000 });
  await expect(await nebula(page, 'lagoon')).toBeVisible();
  expect(problems).toEqual([]);
});
