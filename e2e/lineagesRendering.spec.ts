import { atPhoneDensity, expect, globeRendered, test } from './support';

// Canvases sized by the screen's pixel ratio, read back or tapped by position: at the phone's
// own density here, where a mix-up of CSS and device pixels would show (#1963).
test.use(atPhoneDensity);

test('scrubbing reuses the fan and updates the map when its fossil interval changes @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?ma=10&layers=fossils&lineages=mammals@10');
  await globeRendered(page);
  await expect(page.getByTestId('lineages-canvas')).toHaveAttribute('data-ma', '10.0');
  // Count canvas work synchronously. Frame timing varies across runners.
  const samples = await page.evaluate(() => {
    const slider = document.querySelector<HTMLInputElement>('.lineages-slider');
    const fan = document.querySelector<HTMLCanvasElement>('.lineages-fan')?.getContext('2d');
    const map = document.querySelector<HTMLCanvasElement>('.lineages-map')?.getContext('2d');
    if (!slider || !fan || !map) throw new Error('Missing tree controls');
    function move(age: number) {
      if (!slider) return;
      slider.value = String(-age);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    move(10);
    move(10);
    let copies = 0,
      repaints = 0;
    const copy = fan.drawImage.bind(fan),
      fill = map.fillRect.bind(map);
    fan.drawImage = new Proxy(copy, {
      apply(target, context, args) {
        copies++;
        Reflect.apply(target, context, args);
      },
    });
    map.fillRect = new Proxy(fill, {
      apply(target, context, args) {
        repaints++;
        Reflect.apply(target, context, args);
      },
    });
    try {
      move(10);
      const repeated = { copies, repaints };
      move(15);
      return { repeated, copies, repaints };
    } finally {
      fan.drawImage = copy;
      map.fillRect = fill;
    }
  });
  expect(samples).toEqual({ repeated: { copies: 2, repaints: 0 }, copies: 4, repaints: 1 });
  await expect(page.getByTestId('lineages-canvas')).toHaveAttribute('data-ma', '15.0');
});

test('scrubbing retains visible terrain until the latest grid arrives on map and globe @mobile', async ({
  page,
}) => {
  test.slow();
  await page.goto('./?lineages=3d:mammals:40675@10');
  await globeRendered(page);
  const map = page.getByTestId('lineages-map');
  await expect(map).toHaveAttribute('data-terrain-ma', '10');
  const slider = page.getByTestId('lineages-slider');
  const world = page.getByRole('group', { name: 'Fossil geography' });
  for (const [blocked, target] of [
    [25, 40],
    [15, 30],
  ] as const) {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const url = '**/paleodem/' + String(blocked) + '.webp';
    await page.route(url, async (route) => {
      await held;
      await route.continue();
    });
    try {
      const request = page.waitForRequest(url);
      await slider.fill(String(-blocked));
      await request;
      await expect(map).toHaveAttribute('aria-busy', 'true');
      // Exclude the dark background and sparse fossil pins. Even the globe
      // covers most of the central half of the canvas with land or ocean.
      const coverage = await map.evaluate((canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Missing map');
        const { width: w, height: h } = canvas;
        const pixels = ctx.getImageData(
          Math.floor(w / 4),
          Math.floor(h / 4),
          Math.floor(w / 2),
          Math.floor(h / 2),
        ).data;
        let painted = 0;
        for (let i = 2; i < pixels.length; i += 64) if ((pixels[i] ?? 0) > 38) painted++;
        return (painted * 64) / pixels.length;
      });
      expect(coverage).toBeGreaterThan(0.6);
      await slider.fill(String(-target));
      await expect(map).toHaveAttribute('data-terrain-ma', String(target));
    } finally {
      release();
      // Wait for the held handler to continue before removing the page's only
      // route. Disabling interception first would resume the same request twice.
      await page.unrouteAll({ behavior: 'wait' });
    }
    if (target === 40) {
      await world.getByRole('button', { name: 'Globe' }).click();
      await expect(map).toHaveCSS('aspect-ratio', '1 / 1');
    }
    await expect(map).toHaveAttribute('data-terrain-ma', String(target));
  }
});

test('rapid reversals finish on the requested native grid @mobile', async ({ page }) => {
  await page.goto('./?lineages=mammals@10');
  await globeRendered(page);
  const map = page.getByTestId('lineages-map');
  await expect(map).toHaveAttribute('data-terrain-ma', '10');
  const gaps = await page
    .getByTestId('lineages-slider')
    .evaluate(async (slider: HTMLInputElement) => {
      const canvas = document.querySelector<HTMLCanvasElement>('.lineages-map');
      if (!canvas) throw new Error('Missing fossil map');
      let empty = 0;
      for (const age of [15, 20, 25, 30, 35, 40, 35, 30, 25, 20, 15, 10, 15, 20, 25]) {
        await new Promise(requestAnimationFrame);
        slider.value = String(-age);
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        if (canvas.dataset['grid'] === undefined) empty++;
      }
      return empty;
    });
  expect(gaps).toBe(0);
  await expect(map).toHaveAttribute('data-terrain-ma', '25');
  await expect(map).toHaveAttribute('data-grid', '1801×901');
});
