import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { MLY_PER_KPC, type Picture, type PicturePlace } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import type { SheetLayer } from '../../data/closeUpSheets';
import {
  foreground,
  frameFurther,
  INTRUDER_ID,
  INTRUDER_KPC,
  layerOf,
  quintet,
} from './quintetVolumes';

const data = JSON.parse(readFileSync('e2e/fixtures/closeup/stephans-quintet.json', 'utf8')) as {
  picture: { width: number; height: number };
  image: { width: number; height: number };
  layers: SheetLayer[];
};
/** A quarter of the sheet's size, for speed. */
const BY = 4;
const small = (value: number) => Math.floor(value / BY);
const sheet = {
  width: small(data.picture.width),
  height: small(data.picture.height),
  layers: data.layers.map((l) => ({
    id: l.id,
    x: small(l.x),
    y: small(l.y),
    width: small(l.width),
    height: small(l.height),
    left: small(l.left),
    top: small(l.top),
  })),
};

/** Where the whole picture is: north up is enough here, at right ascension 339°, 300 Mly off. */
const DEG = Math.PI / 180;
const far = 300;
const [ra, dec] = [338.99763 * DEG, 33.9605 * DEG];
const half = (arcsec: number) => (arcsec / 2 / 3600) * DEG * far;
const turn = 62.02 * DEG;
const east = [-Math.sin(ra), Math.cos(ra), 0] as const;
const north = [
  -Math.sin(dec) * Math.cos(ra),
  -Math.sin(dec) * Math.sin(ra),
  Math.cos(dec),
] as const;
const mix = (a: number, b: number, by: number) =>
  ([0, 1, 2] as const).map((i) => (east[i] * a + north[i] * b) * by) as [number, number, number];
const whole: PicturePlace = {
  centre: [
    far * Math.cos(dec) * Math.cos(ra),
    far * Math.cos(dec) * Math.sin(ra),
    far * Math.sin(dec),
  ],
  up: mix(Math.sin(turn), Math.cos(turn), half(364.5)),
  right: mix(-Math.cos(turn), Math.sin(turn), half(380.2)),
};

/** Each layer a round glow in its middle. */
function glows(): Picture {
  const [width, height] = [small(data.image.width), small(data.image.height)];
  const rgb = new Float32Array(width * height * 3);
  for (const l of sheet.layers)
    for (let row = 0; row < l.height; row++)
      for (let column = 0; column < l.width; column++) {
        const across = (column - l.width / 2) / (l.width / 7);
        const along = (row - l.height / 2) / (l.height / 7);
        const light = Math.exp(-(across ** 2 + along ** 2) / 2);
        rgb.fill(
          light,
          ((l.y + row) * width + l.x + column) * 3,
          ((l.y + row) * width + l.x + column) * 3 + 3,
        );
      }
  return { width, height, rgb };
}

const length = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, axis) => value - (b[axis] ?? 0)));

describe('NGC 7320 in 3D, at its own distance', () => {
  it('is one thin disc, tilted by 60°, with its nucleus at its middle', () => {
    const [body, ...others] = foreground(glows(), sheet, whole, 1 / BY);
    if (body === undefined) throw new Error('No body');
    expect(others).toEqual([]);
    expect(body.id).toBe('ngc7320');
    // Seen from any side: no stand-in.
    expect(body.onOurLine).not.toBe(true);
    const { centre, axes } = body.frame;
    const [x, y, z] = axes[2];
    const cosine = (centre[0] * x + centre[1] * y + centre[2] * z) / length(centre, [0, 0, 0]);
    expect(Math.abs(cosine)).toBeCloseTo(Math.cos(60 * DEG), 1);
  });
});

describe('the Quintet in 3D', () => {
  let bodies: BodyVolume[];
  const body = (id: string) => {
    const found = bodies.find((b) => b.id === id);
    if (found === undefined) throw new Error(id);
    return found;
  };
  beforeAll(() => {
    bodies = quintet(glows(), sheet, whole, 1 / BY);
  });

  it('is six bodies: discs for the spirals and the tail, balls for the ellipticals', () => {
    expect(bodies.map(({ id }) => id)).toEqual([
      'quintet-ngc7319',
      INTRUDER_ID,
      'quintet-ngc7318a',
      'quintet-ngc7317',
      'quintet-tail',
      'quintet-ngc7320',
    ]);
    for (const id of ['quintet-ngc7318a', 'quintet-ngc7317']) {
      expect(body(id).old).toBeNull();
      expect(body(id).round.length).toBeGreaterThan(0);
    }
    expect(body(INTRUDER_ID).old).not.toBeNull();
    // Only NGC 7320, not one of them, is a stand-in.
    expect(bodies.filter((b) => b.onOurLine === true).map(({ id }) => id)).toEqual([
      'quintet-ngc7320',
    ]);
  });

  it('sets NGC 7318B behind the group, and in front when moved', () => {
    const depth = (centre: readonly number[]) => (Math.hypot(...centre) - far) / MLY_PER_KPC;
    const { frame } = body(INTRUDER_ID);
    const start = depth(frame.centre);
    expect(start - depth(body('quintet-ngc7319').frame.centre)).toBeCloseTo(INTRUDER_KPC, 0);
    expect(depth(frameFurther(frame, -2 * INTRUDER_KPC).centre)).toBeCloseTo(
      start - 2 * INTRUDER_KPC,
      3,
    );
  });

  it('cuts each layer out where it lay in the whole picture', () => {
    const wide = sheet.layers.map(({ id }) => layerOf(glows(), sheet, whole, id));
    for (const { picture, place } of wide) {
      expect(picture.rgb).toHaveLength(picture.width * picture.height * 3);
      expect(length(place.centre, whole.centre)).toBeLessThan(
        Math.hypot(...whole.right) + Math.hypot(...whole.up),
      );
      expect(Math.hypot(...place.right) / Math.hypot(...whole.right)).toBeCloseTo(
        picture.width / sheet.width,
      );
    }
    expect(() => layerOf(glows(), { ...sheet, layers: [] }, whole, 'tail')).toThrow('tail');
  });
});
