import { expect, it } from 'vitest';
import { projection, parallel, paintBend } from './projection';

function raster(width: number, height: number) {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
    colorSpace: 'srgb',
  } as ImageData;
}

it('keeps the selected meridian centred across the date line and reveals the far side', () => {
  const source = raster(360, 180);
  const output = raster(360, 180);
  const pixels = new Uint32Array(source.data.buffer);
  for (let i = 0; i < pixels.length; i++) pixels[i] = 1 + (i % 360);
  const view = new Uint32Array(output.data.buffer);
  for (const centre of [-180, 180]) {
    for (const flat of [0, 0.25, 0.5, 0.75, 0.999, 1]) {
      paintBend(source, output, centre, flat);
      expect(view[90 * 360 + 180]).toBe(1);
      expect(view[90 * 360 + 179]).toBe(360);
    }
  }
  expect(view[90 * 360]).toBe(181);
  paintBend(source, output, 0, 0);
  expect(view[90 * 360]).toBe(0);
  paintBend(source, output, 0, 1);
  expect(view[90 * 360 + 180]).toBe(181);
});

it('keeps both poles in the frame on phones and wide screens', () => {
  for (const [width, height] of [
    [390, 400],
    [920, 540],
    [900, 320],
  ] as const) {
    for (let i = 0; i <= 100; i++) {
      const bend = projection(width, height, i / 100);
      const north = parallel(bend, 90);
      expect(north.y).toBeGreaterThanOrEqual(-1e-8);
      expect(parallel(bend, -90).y).toBeLessThanOrEqual(height + 1e-8);
      expect(parallel(bend, 0).y).toBe(height / 2);
    }
    expect(parallel(projection(width, height, 1), 60).y).toBeCloseTo(
      height / 2 - Math.min(width, 2 * height) / 6,
    );
  }
});

it('keeps a southern coastline at the centre of a regional fold in both directions', () => {
  const source = raster(360, 180);
  const output = raster(360, 180);
  const pixels = new Uint32Array(source.data.buffer);
  for (let i = 0; i < pixels.length; i++) pixels[i] = i + 1;
  for (const flat of [0, 0.5, 0.3, 1, 0]) {
    const bend = paintBend(source, output, 151, flat, { latitude: -34, zoom: 6 });
    expect(parallel(bend, -34).y).toBe(90);
    expect(new Uint32Array(output.data.buffer)[90 * 360 + 180]).toBe(124 * 360 + 332);
  }
});
