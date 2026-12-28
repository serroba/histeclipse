import { serveGround } from './groundRelease';
import { collectProblems, expect, globeRendered, GPU, test } from './support';

test('Inside Earth has its own camera, depth and evidence @mobile', GPU, async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=2009-01-01T12:00Z&cam=12,23,1.3&layers=eclipses');
  await globeRendered(page);
  const read = (key: string) => new URL(page.url()).searchParams.get(key);
  const surface = () => ['t', 'cam', 'layers'].map(read);
  const before = surface();
  await page.getByRole('button', { name: 'Inside Earth' }).click();
  const stage = page.getByRole('dialog', { name: 'Inside Earth' });
  const canvas = stage.locator('canvas');
  const scale = stage.locator('.inside-scale');
  await expect(scale).toContainText('km');
  await expect(page.getByRole('button', { name: 'Layers', exact: true })).toHaveCount(0);
  const width = () => scale.evaluate((e) => e.style.width);
  const fitted = await width();
  await canvas.press('ArrowLeft');
  await canvas.press('+');
  await expect.poll(width).not.toEqual(fitted);
  await stage.getByRole('button', { name: 'Reset view' }).click();
  await expect.poll(width).toEqual(fitted);
  // A click in the centre hits the exposed inner core.
  await canvas.click();
  await expect(stage.getByRole('heading', { name: 'Inner core' })).toBeVisible();
  await expect(stage).toContainText('Solid iron alloy · 1,221.5 km radius');
  await expect(stage.getByRole('link', { name: 'Tkalčić & Phạm' })).toHaveAttribute(
    'href',
    'https://doi.org/10.1126/science.aau7649',
  );
  await expect.poll(() => read('interior')).toBe('inner-core');
  await expect.poll(width).not.toEqual(fitted);
  expect(surface()).toEqual(before);
  await page.goBack();
  await expect(stage).toBeHidden();
  expect(surface()).toEqual(before);
  await page.goForward();
  await expect(stage.getByRole('heading', { name: 'Inner core' })).toBeVisible();
  await stage.getByRole('button', { name: /Outer core/ }).click();
  await stage.getByRole('button', { name: 'Expose', exact: true }).click();
  await stage.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(stage).toContainText('Liquid iron alloy');
  await stage.getByRole('button', { name: /Crust/ }).click();
  await expect(stage).toContainText('Ocean · 3 km');
  await stage.getByText('How we know & sources').click();
  await expect(
    stage.getByRole('link', { name: 'Preliminary Reference Earth Model' }),
  ).toHaveAttribute('href', 'https://doi.org/10.1016/0031-9201(81)90046-7');
  await page.keyboard.press('Escape');
  await expect(stage).toBeHidden();
  await expect(stage.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Layers', exact: true })).toBeVisible();
  expect(surface()).toEqual(before);
  expect(problems).toEqual([]);
});

test('Explore pauses deep time and returns to that age and its layers', async ({ page }) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?ma=300&layers=plates');
  await globeRendered(page);
  const deep = page.getByRole('navigation', { name: 'Deep time' });
  await deep.getByRole('button', { name: 'Play', exact: true }).click();
  const age = () => new URL(page.url()).searchParams.get('ma');
  await expect.poll(age).not.toBe('300');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('tab', { name: 'Earth' }).click();
  await page.getByRole('button', { name: 'Inside Earth' }).click();
  const stage = page.getByRole('dialog', { name: 'Inside Earth' });
  await expect(stage).toContainText('Present-day model');
  const at = age();
  await stage.getByRole('button', { name: /Lower mantle/ }).click();
  await expect(page).toHaveURL(/interior=lower-mantle/);
  await stage.getByRole('button', { name: 'Zoom out' }).click();
  await expect(deep.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  expect(age()).toBe(at);
  expect(new URL(page.url()).searchParams.get('layers')).toBe('plates');
  expect(problems).toEqual([]);
});

test(
  'Close-up keeps the chosen shell in 3D and uses sharp surface imagery @mobile',
  GPU,
  async ({ page, context }, info) => {
    test.slow();
    const problems = collectProblems(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./?interior=whole');
    const stage = page.getByRole('dialog', { name: 'Inside Earth' });
    const canvas = stage.locator('canvas');
    await expect(stage.locator('.inside-scale')).toContainText('km');
    const sharp = page.waitForResponse(/earth-blue-marble-(4096|8192)\.jpg/);
    await stage.getByRole('button', { name: 'Zoom in', exact: true }).click();
    expect((await sharp).ok()).toBe(true);
    await stage.getByRole('button', { name: /Crust/ }).click();
    const dot = stage.locator('[data-shell="crust"] .inside-dot');
    const colour = () => dot.evaluate((e) => getComputedStyle(e).backgroundColor);
    await expect(stage.locator('.inside-magnified')).toBeHidden();
    const key = await colour();
    await stage.getByRole('button', { name: 'Zoom to crust' }).click();
    await expect(stage.locator('.inside-magnified')).toBeVisible();
    await expect.poll(colour).not.toBe(key);
    await expect(stage.locator('.inside-scale')).toHaveText(/^(10|20|50) km$/);
    const box = await canvas.boundingBox();
    if (box === null) throw new Error('Missing cutaway');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await expect(stage.locator('.inside-probe')).toContainText('Crust · 13.7 km deep');
    if (info.project.name === 'mobile') {
      const cdp = await context.newCDPSession(page);
      const fingers = (gap: number) => [
        { x: x - gap, y, id: 1 },
        { x: x + gap, y, id: 2 },
      ];
      const width = () => stage.locator('.inside-scale').evaluate((e) => e.style.width);
      const initial = await width();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(38) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(65) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
      await expect.poll(width).not.toBe(initial);
    } else {
      await page.mouse.down();
      await page.mouse.move(x + 85, y - 15, { steps: 5 });
      await page.mouse.up();
    }
    await expect(stage.locator('[data-shell="crust"]')).toHaveAttribute('aria-pressed', 'true');
    await canvas.press('Home');
    await expect.poll(colour).toBe(key);
    await expect(stage.locator('.inside-magnified')).toBeHidden();
    await expect(stage.locator('.inside-scale')).toHaveText(/[1-5],000 km/);
    await stage.getByRole('button', { name: /Whole Earth/ }).click();
    await expect(
      stage.getByRole('heading', { name: 'From the surface to the centre' }),
    ).toBeVisible();
    expect(problems).toEqual([]);
  },
);

test(
  'zoom alone crosses the surface in both directions and visits every shell @mobile',
  GPU,
  async ({ page, context }, info) => {
    test.slow();
    const problems = collectProblems(page);
    await serveGround(page, true);
    await page.goto('./?cam=12,23,1.008&layers=eclipses');
    await globeRendered(page);
    const globe = page.getByTestId('globe').locator(':scope > canvas');
    const stage = page.getByRole('dialog', { name: 'Inside Earth' });
    const canvas = stage.locator('canvas');
    const phone = info.project.name === 'mobile';
    async function pinch(where: typeof globe, from: number, to: number) {
      const box = await where.boundingBox();
      if (!box) throw new Error('Missing globe');
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const cdp = await context.newCDPSession(page);
      const fingers = (gap: number) => [
        { x: x - gap, y, id: 1 },
        { x: x + gap, y, id: 2 },
      ];
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: fingers(from),
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(to) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }
    if (phone) await pinch(globe, 35, 80);
    else {
      await globe.hover();
      await page.mouse.wheel(0, -120);
    }
    await expect(stage.locator('.inside-scale')).toContainText('km');
    const selected = stage.locator('nav button[aria-pressed=true]');
    const steps = [
      'whole',
      'crust',
      'upper-mantle',
      'lower-mantle',
      'outer-core',
      'outer-core',
      'inner-core',
    ];
    for (const shell of steps) {
      await stage.getByRole('button', { name: 'Zoom in', exact: true }).click();
      await expect(selected).toHaveAttribute('data-shell', shell);
    }
    await expect(stage.locator('.inside-heat')).toContainText('4,900–5,900 °C');
    await expect(stage.locator('.inside-heat a')).toHaveAttribute(
      'href',
      'https://doi.org/10.1002/9781118992487.ch1',
    );
    for (const shell of steps.slice(0, -1).reverse()) {
      await stage.getByRole('button', { name: 'Zoom out', exact: true }).click();
      await expect(selected).toHaveAttribute('data-shell', shell);
    }
    if (phone) await pinch(canvas, 75, 40);
    else {
      await canvas.hover();
      await page.mouse.wheel(0, 300);
    }
    await expect(stage).toBeHidden();
    await expect(page).not.toHaveURL(/interior=/);
    await expect(page.getByRole('slider', { name: 'Distance' })).toHaveValue('0');
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expect(stage.locator('canvas')).toBeVisible();
    await page.keyboard.press('-');
    await expect(stage).toBeHidden();
    expect(problems).toEqual([]);
  },
);
