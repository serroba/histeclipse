import { describe, expect, it } from 'vitest';
import type { Triple } from './gaussians';
import {
  blur,
  brightestNear,
  directionIn,
  discFrame,
  dot,
  linearPicture,
  luminance,
  MLY_PER_KPC,
  pixelOf,
  readPicture,
  skyAxes,
  toFrame,
  toWorld,
  worldOf,
  type Picture,
  type PicturePlace,
} from './pictureSpace';

/** A picture 20 by 10 pixels, 10 Mly out along x, 0.02 by 0.01 Mly across. */
const place: PicturePlace = { centre: [10, 0, 0], right: [0, -0.01, 0], up: [0, 0, 0.005] };

function picture(width: number, height: number, value: (x: number, y: number) => number): Picture {
  const rgb = new Float32Array(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      rgb.fill(value(x, y), (y * width + x) * 3, (y * width + x + 1) * 3);
  return { width, height, rgb };
}

describe('a picture’s light', () => {
  it('is linear, its darkest few percent taken off', () => {
    const rgba = new Uint8ClampedArray(100 * 4);
    rgba.fill(10);
    rgba.fill(255, 0, 4);
    const { rgb } = linearPicture(rgba, 10, 10);
    expect(rgb[3]).toBe(0);
    expect(rgb[0]).toBeCloseTo(1 - 10 / 255 / 12.92, 4);
  });

  it('is read between its pixels, nothing outside it, fading at its edges', () => {
    const steps = picture(20, 10, (x) => x);
    const value = [0, 0, 0];
    readPicture(steps, 10, 5, value);
    expect(value[0]).toBeCloseTo(9.5);
    readPicture(steps, -1, 5, value);
    expect(value[0]).toBe(0);
    readPicture(steps, 19.6, 5, value);
    expect(value[0]).toBeLessThan(19);
  });
});

describe('where a picture looks', () => {
  it('finds each pixel’s point and the pixel of each point', () => {
    const flat = picture(20, 10, () => 0);
    const world = worldOf(place, flat, 3, 7);
    const [x, y] = pixelOf(place, flat, world.map((v) => v * 1.5) as unknown as Triple);
    expect(x).toBeCloseTo(3);
    expect(y).toBeCloseTo(7);
    expect(worldOf(place, flat, 20, 0)).toEqual([10, -0.01, 0.005]);
  });

  it('finds the brightest place near where it is told, as a nucleus', () => {
    const peak = picture(40, 20, (x, y) => Math.exp(-((x - 25) ** 2 + (y - 8) ** 2) / 8));
    const near = worldOf(place, peak, 23, 9);
    const found = brightestNear(place, peak, near, 12);
    const [x, y] = pixelOf(place, peak, found);
    expect(x).toBeCloseTo(25.5, 0);
    expect(y).toBeCloseTo(8.5, 0);
    expect(Math.hypot(...found)).toBeCloseTo(Math.hypot(...near));
  });
});

describe('a disc’s frame', () => {
  const centre: Triple = [0, 10, 0];
  const frame = discFrame(centre, 30, 60, 120);
  const { north, east, out } = skyAxes(centre);

  it('is square, its long axis on the sky at its angle', () => {
    const [x, y, z] = frame.axes;
    expect(dot(x, y)).toBeCloseTo(0);
    expect(dot(y, z)).toBeCloseTo(0);
    expect(dot(x, x)).toBeCloseTo(1);
    expect(dot(x, north)).toBeCloseTo(Math.cos(Math.PI / 6));
    expect(dot(x, east)).toBeCloseTo(Math.sin(Math.PI / 6));
  });

  it('is tilted from face on, its far side away from Earth and its axis to Earth', () => {
    const [, y, z] = frame.axes;
    expect(dot(z, out)).toBeCloseTo(-Math.cos(Math.PI / 3));
    expect(dot(y, out)).toBeGreaterThan(0);
    const turned = discFrame(centre, 30, 60, 300);
    expect(dot(turned.axes[1], out)).toBeGreaterThan(0);
    // Its far side turned the other way on the sky.
    expect(dot(turned.axes[1], north) * dot(frame.axes[1], north)).toBeLessThan(0);
  });

  it('takes points and directions there and back', () => {
    const world = toWorld(frame, 1, 2, 3);
    expect(Math.hypot(...world.map((v, axis) => v - (centre[axis] ?? 0)))).toBeCloseTo(
      Math.hypot(1, 2, 3) * MLY_PER_KPC,
    );
    toFrame(frame, world).forEach((value, axis) => {
      expect(value).toBeCloseTo(axis + 1);
    });
    const [x, y, z] = directionIn(frame, frame.axes[2]);
    expect([x, y]).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(z).toBeCloseTo(1);
  });
});

describe('softening', () => {
  it('spreads a point out, keeping its light', () => {
    const field = new Float32Array(15 * 15);
    field[7 * 15 + 7] = 1;
    blur(field, 15, 15, 1);
    expect(field[7 * 15 + 7]).toBeLessThan(0.2);
    expect(field.reduce((sum, v) => sum + v, 0)).toBeCloseTo(1, 4);
  });

  it('weighs colours by how bright the eye finds them', () => {
    expect(luminance(1, 1, 1)).toBeCloseTo(1);
    expect(luminance(0, 1, 0)).toBeGreaterThan(luminance(1, 0, 0));
  });
});
