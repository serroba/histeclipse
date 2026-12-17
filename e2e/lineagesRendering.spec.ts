import { expect, globeRendered, test } from './support';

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
