import { describe, expect, it } from 'vitest';
import { nth, type Gaussian, type Triple } from './gaussians';
import {
  discFrame,
  MLY_PER_KPC,
  unit,
  worldOf,
  type Picture,
  type PicturePlace,
} from './pictureSpace';
import { discFromPicture, type DiscRecipe } from './discLight';
import { readMap, trace, type BodyVolume, type FaceMap } from './volume';
import { directionIn, toFrame } from './pictureSpace';

const centre: Triple = [30, 0, 0];
const frame = discFrame(centre, 0, 40, 90);
const half = 12 * MLY_PER_KPC;
const place: PicturePlace = { centre, right: [0, -half, 0], up: [0, 0, half] };
const layers = {
  old: { kind: 'exponential', height: 0.4 },
  young: { kind: 'exponential', height: 0.2 },
  dust: { kind: 'exponential', height: 0.2 },
} as const;

function map(size: number, extent: number, value: (x: number, y: number) => number[]): FaceMap {
  const channels = value(0, 0).length;
  const values = new Float32Array(size * size * channels);
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      const x = ((column + 0.5) / size) * 2 * extent - extent;
      const y = ((row + 0.5) / size) * 2 * extent - extent;
      value(x, y).forEach((v, c) => {
        values[(row * size + column) * channels + c] = v;
      });
    }
  return { size, extent, channels, values };
}

/** The picture `body` makes seen from Earth, 90 pixels a side, plus `extra` at each point. */
function photograph(body: BodyVolume, extra: (world: Triple) => Triple = () => [0, 0, 0]) {
  const size = 90;
  const rgb = new Float32Array(size * size * 3);
  const shell: Picture = { width: size, height: size, rgb };
  const eye = toFrame(frame, [0, 0, 0]);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const world = worldOf(place, shell, x + 0.5, y + 0.5);
      const traced = trace(body, eye, directionIn(frame, unit(world)));
      const behind = extra(world);
      for (let c = 0; c < 3; c++)
        rgb[(y * size + x) * 3 + c] =
          nth(traced.light, c) + nth(traced.through, c) * nth(behind, c);
    }
  return shell;
}

const disc = map(64, 12, (x, y) => {
  const light = 0.4 * Math.exp(-Math.hypot(x, y) / 3);
  return [light, 0.9 * light, 0.8 * light];
});
// A lane of dust 2 kpc out, across the side nearer Earth.
const lane = map(64, 12, (x, y) => [3 * Math.exp(-((Math.hypot(x, y) - 2) ** 2) / 0.1)]);

const plain: DiscRecipe = { size: 48, extent: 12, layers, smoothing: 1.5 };

function body(parts: Partial<BodyVolume>): BodyVolume {
  return {
    id: 'truth',
    frame,
    old: disc,
    young: null,
    dust: null,
    reddening: [0.75, 1, 1.3],
    layers,
    round: [],
    box: [12, 12, 3],
    focus: 0.4,
    ...parts,
  };
}

describe('a disc from its picture', () => {
  it('gives back a disc with no dust as it is face on', () => {
    const got = discFromPicture(photograph(body({})), place, frame, plain);
    const value = [0, 0, 0];
    readMap(got.old, 3, 0, value);
    const young = [0, 0, 0];
    readMap(got.young, 3, 0, young);
    expect((value[1] ?? 0) + (young[1] ?? 0)).toBeCloseTo(0.9 * 0.4 * Math.exp(-1), 1);
    // Too few lanes to tell how its dust reddens: dust as it usually is.
    expect(got.reddening).toEqual([1, 1, 1]);
    expect(got.bulge).toEqual([]);
    expect(Math.max(...got.dust.values)).toBeLessThan(0.05);
  });

  it('finds its lane of dust, deepest where the picture is darkest', () => {
    const got = discFromPicture(photograph(body({ dust: lane })), place, frame, plain);
    const onLane = [0];
    const between = [0];
    readMap(got.dust, 0, -2, onLane);
    readMap(got.dust, 0, -4, between);
    expect(onLane[0]).toBeGreaterThan(0.3);
    expect(onLane[0]).toBeGreaterThan(5 * (between[0] ?? 0));
  });

  it('takes out a bulge, and light from behind it', () => {
    const bulge: Gaussian[] = [{ light: [1, 1, 1], sigma: 0.6, q: 0.8 }];
    const behind = (): Triple => [0.01, 0.01, 0.01];
    const picture = photograph(
      body({ round: [{ light: [0.5, 0.5, 0.5], sigma: 0.6, q: 0.8 }] }),
      behind,
    );
    const got = discFromPicture(picture, place, frame, {
      ...plain,
      bulge,
      bulgeRadius: 0.8,
      behind,
    });
    expect(got.bulge).toHaveLength(1);
    expect(got.bulge[0]?.light[1]).toBeGreaterThan(0);
    const value = [0, 0, 0];
    readMap(got.old, 6, 0, value);
    expect(value[1]).toBeLessThan(0.9 * 0.4 * Math.exp(-2) + 0.01);
  });
});
