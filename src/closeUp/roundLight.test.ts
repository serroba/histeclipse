import { describe, expect, it } from 'vitest';
import { skyLight, type Gaussian, type Triple } from './gaussians';
import { discFrame, MLY_PER_KPC, worldOf, type Picture, type PicturePlace } from './pictureSpace';
import { dustCrossed, planeCrossing, ringDust, roundFromPicture, skyView } from './roundLight';
import type { BodyVolume } from './volume';

const centre: Triple = [30, 0, 0];
const frame = discFrame(centre, 30, 60, 120);
/** A picture 80 pixels a side, 10 kpc across, round the body. */
const half = 5 * MLY_PER_KPC;
const place: PicturePlace = { centre, right: [0, -half, 0], up: [0, 0, half] };

/** The picture of `gaussians` seen at the frame's tilt, with a star 3.5 kpc off. */
function photograph(gaussians: readonly Gaussian[]): Picture {
  const size = 80;
  const rgb = new Float32Array(size * size * 3);
  const shell: Picture = { width: size, height: size, rgb };
  const { tilt, offset } = skyView(frame);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [along, across] = offset(worldOf(place, shell, x + 0.5, y + 0.5));
      for (let c = 0; c < 3; c++)
        rgb[(y * size + x) * 3 + c] = skyLight(gaussians, tilt, along, across, c);
    }
  rgb.fill(5, (20 * size + 60) * 3, (20 * size + 61) * 3);
  return shell;
}

describe('a rounder part from its picture', () => {
  const truth: Gaussian[] = [
    { light: [1, 0.9, 0.8], sigma: 0.5, q: 0.7 },
    { light: [0.2, 0.2, 0.2], sigma: 2, q: 0.5 },
  ];
  const picture = photograph(truth);
  const { tilt, offset } = skyView(frame);

  it('is fitted as Gaussians that give the picture back, the star in front left out', () => {
    const fitted = roundFromPicture(picture, place, frame, {
      radius: 4.5,
      stride: 1,
      sigmas: [0.25, 0.5, 1, 2, 4],
      qs: [0.5, 0.7],
    });
    for (const [along, across] of [
      [0, 0],
      [1, 0.5],
      [-2, 1],
    ] as const)
      expect(
        skyLight(fitted, tilt, along, across, 1) / skyLight(truth, tilt, along, across, 1),
      ).toBeCloseTo(1, 1);
    const [along, across] = offset(worldOf(place, picture, 60.5, 20.5));
    expect(skyLight(fitted, tilt, along, across, 1)).toBeLessThan(0.1);
  });

  it('can leave samples out, and fit again without those that do not fit', () => {
    const fitted = roundFromPicture(picture, place, frame, {
      radius: 4.5,
      stride: 2,
      sigmas: [0.5, 2],
      qs: [0.5, 0.7],
      leaveOut: (along) => along > 2,
      passes: 1,
    });
    expect(skyLight(fitted, tilt, 0, 0, 0)).toBeCloseTo(skyLight(truth, tilt, 0, 0, 0), 1);
  });
});

describe('rings of dust', () => {
  it('are densest along their rings, their densest 1', () => {
    const map = ringDust([{ radius: 6, width: 0.3, share: 1 }], 1, { length: 2, mass: 0 }, 64, 8);
    expect(Math.max(...map.values)).toBeCloseTo(1);
    // The texel at the middle holds none of the ring's dust.
    expect(map.values[32 * 64 + 32]).toBeLessThan(0.01);
  });

  it('are empty with no dust', () => {
    const map = ringDust([], 0, { length: 1, mass: 0 }, 4, 1);
    expect(map.values.every((value) => value === 0)).toBe(true);
  });
});

describe('where a ray from Earth crosses a disc', () => {
  it('is slanted as the disc is tilted', () => {
    const crossing = planeCrossing(frame, centre);
    expect(crossing?.x).toBeCloseTo(0);
    expect(crossing?.y).toBeCloseTo(0);
    expect(crossing?.slant).toBeCloseTo(2);
  });

  it('is nowhere along a disc seen edge on', () => {
    expect(planeCrossing(discFrame(centre, 0, 90, 90), centre)).toBeNull();
  });

  it('crosses its dust, or none where it has none', () => {
    const body = {
      frame,
      dust: { size: 1, extent: 10, channels: 1, values: new Float32Array([0.5]) },
    } as unknown as BodyVolume;
    expect(dustCrossed(body, centre)).toBeCloseTo(1);
    expect(dustCrossed({ ...body, dust: null }, centre)).toBe(0);
  });
});
