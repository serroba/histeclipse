import { describe, expect, it } from 'vitest';
import type { Gaussian, Triple } from '../../closeUp/gaussians';
import {
  discFrame,
  linearPicture,
  MLY_PER_KPC,
  readPicture,
  unit,
  worldOf,
  type Picture,
  type PicturePlace,
} from '../../closeUp/pictureSpace';
import { ringDust } from '../../closeUp/roundLight';
import { trace, type BodyVolume, type FaceMap } from '../../closeUp/volume';
import { directionIn, toFrame } from '../../closeUp/pictureSpace';
import { SOMBRERO, WHIRLPOOL, sombrero, whirlpool } from './galaxyVolumes';
import { NEIGHBOURS, type Neighbour } from './neighbours';
import { nearbyPictureSky } from './nearbyPictures';
import { placePicture } from './pictureInSpace';

const DEG = Math.PI / 180;
const pause = () => Promise.resolve();

function galaxy(id: string): Neighbour {
  const found = NEIGHBOURS.find((item) => item.id === id);
  if (found === undefined) throw new Error(id);
  return found;
}

function placeOf(id: string): PicturePlace {
  const sky = nearbyPictureSky(id);
  if (sky === undefined) throw new Error(id);
  const placed = placePicture(sky, galaxy(id).distanceMly);
  const triple = ({ x, y, z }: { x: number; y: number; z: number }): Triple => [x, y, z];
  return { centre: triple(placed.centre), right: triple(placed.right), up: triple(placed.up) };
}

function towards(ra: number, dec: number, distance: number): Triple {
  return [
    distance * Math.cos(dec * DEG) * Math.cos(ra * DEG),
    distance * Math.cos(dec * DEG) * Math.sin(ra * DEG),
    distance * Math.sin(dec * DEG),
  ];
}

/** A face-on map from a function of radius and angle in the disc. */
function map(size: number, extent: number, value: (r: number, angle: number) => number[]): FaceMap {
  const channels = value(1, 0).length;
  const values = new Float32Array(size * size * channels);
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      const x = ((column + 0.5) / size) * 2 * extent - extent;
      const y = ((row + 0.5) / size) * 2 * extent - extent;
      value(Math.hypot(x, y), Math.atan2(y, x)).forEach((v, c) => {
        values[(row * size + column) * channels + c] = v;
      });
    }
  return { size, extent, channels, values };
}

function seenFromEarth(bodies: readonly BodyVolume[], world: Triple): Triple {
  let light = [0, 0, 0];
  const direction = unit(world);
  const order = bodies
    .slice()
    .sort((a, b) => Math.hypot(...b.frame.centre) - Math.hypot(...a.frame.centre));
  for (const body of order) {
    const traced = trace(
      body,
      toFrame(body.frame, [0, 0, 0]),
      directionIn(body.frame, direction),
      48,
      0.5,
    );
    light = light.map((value, c) => (traced.light[c] ?? 0) + (traced.through[c] ?? 0) * value);
  }
  return light as unknown as Triple;
}

/** The picture `bodies` make seen from Earth, `width` by `height` pixels, as sRGB bytes. */
function photograph(
  bodies: readonly BodyVolume[],
  place: PicturePlace,
  width: number,
  height: number,
): Picture {
  const frame = { width, height, rgb: new Float32Array(0) };
  const rgba = new Uint8ClampedArray(width * height * 4);
  const encode = (value: number) => {
    const v = Math.min(1, Math.max(0, value));
    return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const light = seenFromEarth(bodies, worldOf(place, frame, x + 0.5, y + 0.5));
      const at = (y * width + x) * 4;
      // A faint even sky under it all, as a camera's floor.
      light.forEach((value, c) => {
        rgba[at + c] = encode(value + 0.004);
      });
      rgba[at + 3] = 255;
    }
  return linearPicture(rgba, width, height);
}

/** How alike two lists of numbers vary: 1 alike, 0 unrelated. */
function correlation(a: readonly number[], b: readonly number[]): number {
  const mean = (values: readonly number[]) => values.reduce((s, v) => s + v, 0) / values.length;
  const ma = mean(a);
  const mb = mean(b);
  let ab = 0;
  let aa = 0;
  let bb = 0;
  a.forEach((value, index) => {
    const other = b[index] ?? 0;
    ab += (value - ma) * (other - mb);
    aa += (value - ma) ** 2;
    bb += (other - mb) ** 2;
  });
  return ab / Math.sqrt(aa * bb);
}

/** How alike `bodies` seen from Earth are to `picture`, in green, over every `stride`th pixel. */
function likeness(
  bodies: readonly BodyVolume[],
  picture: Picture,
  place: PicturePlace,
  stride: number,
) {
  const model: number[] = [];
  const seen: number[] = [];
  const value = [0, 0, 0];
  for (let y = 0.5; y < picture.height; y += stride)
    for (let x = 0.5; x < picture.width; x += stride) {
      model.push(seenFromEarth(bodies, worldOf(place, picture, x, y))[1]);
      readPicture(picture, x, y, value);
      seen.push(value[1] ?? 0);
    }
  return correlation(model, seen);
}

const plain = { kind: 'exponential', height: 0.4 } as const;

function body(parts: Partial<BodyVolume> & Pick<BodyVolume, 'id' | 'frame'>): BodyVolume {
  return {
    old: null,
    young: null,
    dust: null,
    reddening: [0.75, 1, 1.3],
    layers: { old: plain, young: { kind: 'exponential', height: 0.2 }, dust: plain },
    round: [],
    box: [16, 16, 4],
    focus: 0.4,
    ...parts,
  };
}

describe('the Whirlpool from its picture', () => {
  const g = galaxy('m51');
  const place = placeOf('m51');
  const arms = (r: number, angle: number, shift = 0) =>
    Math.max(0, Math.cos(2 * angle - 3 * Math.log(r + 0.5) - shift));
  const front = body({
    id: 'truth',
    frame: discFrame(towards(g.ra, g.dec, g.distanceMly), 309.1, 32.6, 39.1),
    old: map(96, 16, (r, a) => {
      const light = 0.5 * Math.exp(-r / 3) * (0.6 + 0.4 * arms(r, a));
      return [light, 0.95 * light, 0.85 * light];
    }),
    young: map(96, 16, (r, a) => {
      const light = 0.4 * Math.exp(-r / 5) * arms(r, a) ** 8;
      return [0.8 * light, 0.9 * light, light];
    }),
    dust: map(96, 16, (r, a) => [1.5 * Math.exp(-r / 6) * arms(r, a, 0.7) ** 6]),
    round: [{ light: [1.2, 1.1, 0.9], sigma: 0.4, q: 0.8 }],
  });
  const { ra, dec } = WHIRLPOOL.companion;
  const behindCentre = unit(towards(ra, dec, 1)).map(
    (v) => v * (g.distanceMly + 15 * MLY_PER_KPC),
  ) as unknown as Triple;
  const behind = body({
    id: 'truth-behind',
    frame: discFrame(behindCentre, 14.3, 40.5, 104.3),
    round: [{ light: [1, 0.8, 0.5], sigma: 1, q: 0.6 }],
    box: [7, 7, 7],
  });
  const picture = photograph([behind, front], place, 144, 100);

  it('is built as two bodies, NGC 5195 behind the Whirlpool, that give its picture back', async () => {
    const bodies = await whirlpool(picture, place, g, pause);
    expect(bodies.map(({ id }) => id)).toEqual(['m51-ngc5195', 'm51']);
    const [companion, whirlpoolBody] = bodies;
    if (companion === undefined || whirlpoolBody === undefined) throw new Error('missing');
    expect(Math.hypot(...companion.frame.centre)).toBeGreaterThan(
      Math.hypot(...whirlpoolBody.frame.centre),
    );
    expect(whirlpoolBody.dust?.values.some((value) => value > 0)).toBe(true);
    expect(whirlpoolBody.round.length).toBeGreaterThan(0);
    expect(companion.old?.values.some((v) => v > 0)).toBe(true);
    expect(companion.fadeRadius).toBe(7);
    const bends = whirlpoolBody.bumps?.values;
    expect(bends?.some((v) => v > 0.1)).toBe(true);
    expect(bends?.some((v) => v < -0.1)).toBe(true);
    expect(bends?.every((v) => Math.abs(v) <= 0.65)).toBe(true);
    expect(bends?.[320 * 640 + 320]).toBeCloseTo(0);
    expect(likeness(bodies, picture, place, 3)).toBeGreaterThan(0.9);
  }, 60_000);
});

describe('the Sombrero from its picture', () => {
  const g = galaxy('m104');
  const place = placeOf('m104');
  const frame = discFrame(towards(g.ra, g.dec, g.distanceMly), 90, 84, 0);
  const round: Gaussian[] = [
    { light: [1, 0.95, 0.85], sigma: 0.8, q: 0.6 },
    { light: [0.4, 0.38, 0.34], sigma: 3, q: 0.75 },
    { light: [0.3, 0.29, 0.27], sigma: 4, q: 0.12 },
  ];
  const dust = ringDust(SOMBRERO.rings, SOMBRERO.ringMass, SOMBRERO.inner, 128, 12);
  const truth = body({
    id: 'truth',
    frame,
    dust: { ...dust, values: dust.values.map((value) => 4 * value) },
    layers: { old: plain, young: plain, dust: { kind: 'slab', thickness: SOMBRERO.thickness } },
    round,
    box: [16, 16, 10],
    focus: 0.5,
  });
  const picture = photograph([truth], place, 320, 180);

  it('is built as stars round about and rings of dust that give its picture back', async () => {
    const bodies = await sombrero(picture, place, g, pause);
    expect(bodies.map(({ id }) => id)).toEqual(['m104']);
    const [built] = bodies;
    if (built === undefined) throw new Error('missing');
    expect(built.round.length).toBeGreaterThan(0);
    expect(built.layers.dust.kind).toBe('slab');
    // Its dust dims blue light more than red, as the picture's band does.
    expect(built.reddening[2]).toBeGreaterThan(built.reddening[0]);
    expect(likeness(bodies, picture, place, 5)).toBeGreaterThan(0.9);
  }, 60_000);
});
