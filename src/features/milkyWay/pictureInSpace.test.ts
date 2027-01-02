import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { equatorial } from '../../globe/galaxyProjection';
import { FAMOUS } from './famousObjects';
import { famousPictureSky } from './famousPictures';
import { nearbyPictureSky } from './nearbyPictures';
import { NEIGHBOURS } from './neighbours';
import {
  facing,
  glowPixels,
  pictureCorners,
  pictureSize,
  pictureStandOff,
  pictureWeight,
  placePicture,
} from './pictureInSpace';

const ARCSEC = Math.PI / 180 / 3600;

/** A picture 300″ by 200″ at RA 0, Dec 0: there north is +z, east +y. */
const square = { ra: 0, dec: 0, width: 300, height: 200, up: 0 };

describe('a picture in space (#2037)', () => {
  it('stands at its distance as large as it is on the sky', () => {
    const placed = placePicture(square, 1000);
    expect(placed.centre.toArray()).toEqual([1000, 0, 0]);
    expect(placed.right.length()).toBeCloseTo(1000 * Math.tan(150 * ARCSEC), 9);
    expect(placed.up.length()).toBeCloseTo(1000 * Math.tan(100 * ARCSEC), 9);
    expect(placed.extentMly).toBeCloseTo(2 * placed.right.length(), 12);
  });

  it('shows north up and east to the left, as on the sky from Earth', () => {
    const { right, up } = placePicture(square, 1);
    expect(
      up
        .clone()
        .normalize()
        .toArray()
        .map((v) => Math.round(v)),
    ).toEqual([0, 0, 1]);
    // East is +y here: to the right is west.
    expect(
      right
        .clone()
        .normalize()
        .toArray()
        .map((v) => Math.round(v)),
    ).toEqual([0, -1, 0]);
  });

  it('turns its top east of north by its angle', () => {
    const { up, right } = placePicture({ ...square, up: 90 }, 1);
    // Turned a quarter east, its top points east and its right side north.
    expect(up.clone().normalize().y).toBeCloseTo(1);
    expect(right.clone().normalize().z).toBeCloseTo(1);
  });

  it('turns its face to Earth', () => {
    const placed = placePicture({ ra: 123, dec: -40, width: 60, height: 60, up: 33 }, 50);
    const toward = new Vector3().crossVectors(placed.right, placed.up).normalize();
    expect(toward.dot(placed.centre.clone().normalize())).toBeCloseTo(-1);
  });

  it('gives its corners in the order the sheet draws them', () => {
    const placed = placePicture(square, 1000);
    const corners = pictureCorners(placed);
    expect(corners).toBeInstanceOf(Float32Array);
    const corner = (i: number) => new Vector3().fromArray(corners, i * 3);
    const { centre, right, up } = placed;
    expect(corner(0).distanceTo(centre.clone().sub(right).sub(up))).toBeLessThan(1e-4);
    expect(corner(3).distanceTo(centre.clone().add(right).add(up))).toBeLessThan(1e-4);
    expect(corner(1).y).toBeLessThan(corner(0).y);
    expect(corner(2).z).toBeGreaterThan(corner(0).z);
  });

  it('faces a camera on Earth’s side, edge on from the side, away from beyond', () => {
    const placed = placePicture(square, 1000);
    expect(facing(placed, new Vector3(990, 0, 0))).toBeCloseTo(1);
    expect(facing(placed, new Vector3(0, 0, 0))).toBeCloseTo(1);
    expect(facing(placed, new Vector3(1000, 10, 0))).toBeCloseTo(0);
    expect(facing(placed, new Vector3(1010, 0, 0))).toBeCloseTo(-1);
    expect(facing(placed, placed.centre)).toBe(0);
  });

  it('shows only once bigger than its marker, and never from behind', () => {
    expect(pictureWeight(20, 1)).toBe(0);
    expect(pictureWeight(75, 1)).toBeCloseTo(0.5);
    expect(pictureWeight(400, 1)).toBe(1);
    expect(pictureWeight(400, 0.25)).toBeCloseTo(0.5);
    expect(pictureWeight(400, 0)).toBe(0);
    expect(pictureWeight(400, -1)).toBe(0);
  });

  it('is as large as it looks, and nothing where it cannot be seen: behind, or beside the camera', () => {
    const placed = placePicture(square, 1000);
    const seen = (at: { x: number; y: number; scale: number } | null) =>
      pictureSize({ width: 400, height: 800, stretch: 2, project: () => at }, placed);
    const scale = 50 / placed.extentMly;
    expect(seen({ x: 200, y: 400, scale })).toBeCloseTo(100);
    // Its middle off the screen, but not all of it.
    for (const [x, y] of [
      [-60, 400],
      [460, 400],
      [200, -60],
      [200, 860],
    ] as const)
      expect(seen({ x, y, scale })).toBeCloseTo(100);
    // Level with the camera and far to one side: next to no depth, so a vast scale.
    for (const [x, y] of [
      [-90_000, 400],
      [90_000, 400],
      [200, -90_000],
      [200, 90_000],
    ] as const)
      expect(seen({ x, y, scale: scale * 3 })).toBe(0);
    expect(seen(null)).toBe(0);
  });

  it('is framed by the camera with its longer side most of the view’s narrower side', () => {
    const placed = placePicture(square, 1000);
    const away = pictureStandOff(placed);
    // 40° across the narrower side, four fifths of it filled.
    expect(placed.extentMly / 2 / away).toBeCloseTo(0.8 * Math.tan((20 * Math.PI) / 180));
  });
});

describe('the famous objects’ pictures in space', () => {
  const placed = FAMOUS.flatMap((item) => {
    const sky = famousPictureSky(item.id);
    return sky === undefined ? [] : [{ item, picture: placePicture(sky, 1) }];
  });

  it('places each that a file or a survey can place', () => {
    expect(placed).toHaveLength(31);
  });

  // Earendel's place is its lensing cluster's, just past the bottom of its picture of the arc.
  // The rest: checked by eye, each mark on its object, in #2037's comment.
  it.each(placed)('shows $item.name in its own picture, or by it', ({ item, picture }) => {
    const offset = equatorial(item.ra, item.dec, 1).sub(picture.centre);
    const across = offset.dot(picture.right) / picture.right.lengthSq();
    const along = offset.dot(picture.up) / picture.up.lengthSq();
    const inside = item.id === 'earendel' ? 1.3 : 1;
    expect(Math.abs(across)).toBeLessThan(inside);
    expect(Math.abs(along)).toBeLessThan(inside);
  });
});

describe('the nearby galaxies’ pictures in space', () => {
  const placed = NEIGHBOURS.flatMap((item) => {
    const sky = nearbyPictureSky(item.id);
    return sky === undefined ? [] : [{ item, picture: placePicture(sky, 1) }];
  });

  it('places those beyond the Magellanic Clouds that have pictures', () => {
    expect(placed.map(({ item }) => item.id)).toEqual([
      'm31',
      'm33',
      'm82',
      'm83',
      'm101',
      'm106',
      'm51',
      'm104',
      'ngc7320',
      'm87',
      'ngc4038',
    ]);
  });

  it.each(placed)('shows $item.name in its own picture', ({ item, picture }) => {
    const offset = equatorial(item.ra, item.dec, 1).sub(picture.centre);
    expect(Math.abs(offset.dot(picture.right) / picture.right.lengthSq())).toBeLessThan(1);
    expect(Math.abs(offset.dot(picture.up) / picture.up.lengthSq())).toBeLessThan(1);
  });

  it('lays Andromeda’s strip along its long axis, as RC3 has it', () => {
    const sky = nearbyPictureSky('m31');
    // The strip is four times as wide as it is high: its width runs 90° from its top.
    expect(sky && sky.width / sky.height).toBeGreaterThan(4);
    expect(sky && sky.up - 90).toBeCloseTo(35, 0);
  });
});

describe('the glow that stands in for a picture (#2037)', () => {
  const size = 64;
  const pixel = (column: number, row: number, pixels: Uint8Array) => [
    ...pixels.subarray((row * size + column) * 4, (row * size + column) * 4 + 4),
  ];

  it('is white at its middle, its colour further out, and dark at its edges', () => {
    const pixels = glowPixels('#98dfff', size);
    expect(pixels).toHaveLength(size * size * 4);
    expect(pixel(32, 32, pixels)).toEqual([241, 251, 255, 255]);
    // A quarter of the way out: its colour, a little dimmed.
    const [red = 0, green = 0, blue = 0] = pixel(40, 32, pixels);
    expect(green / blue).toBeCloseTo(0xdf / 0xff, 1);
    expect(red / blue).toBeCloseTo(0x98 / 0xff, 1);
    expect(pixel(0, 0, pixels)).toEqual([0, 0, 0, 255]);
    // Half a pixel in from its edge: nearly dark, and the sheet's own edges fade it out.
    expect(Math.max(...pixel(63, 32, pixels).slice(0, 3))).toBeLessThan(5);
  });

  it('fades the further it reaches', () => {
    const pixels = glowPixels('#ffdaa3', size);
    const blue = [32, 40, 48, 56, 63].map((column) => pixel(column, 32, pixels)[2] ?? 0);
    expect(blue).toEqual([...blue].sort((a, b) => b - a));
  });
});
