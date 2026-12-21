import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { equatorial } from '../../globe/galaxyProjection';
import { FAMOUS } from './famousObjects';
import { famousPictureSky } from './famousPictures';
import {
  facing,
  pictureCorners,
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

  it('places thirteen', () => {
    expect(placed).toHaveLength(13);
  });

  // Earendel's place is its lensing cluster's, just past the bottom of its picture of the arc.
  it.each(placed)('shows $item.name in its own picture, or by it', ({ item, picture }) => {
    const offset = equatorial(item.ra, item.dec, 1).sub(picture.centre);
    const across = offset.dot(picture.right) / picture.right.lengthSq();
    const along = offset.dot(picture.up) / picture.up.lengthSq();
    const inside = item.id === 'earendel' ? 1.3 : 1;
    expect(Math.abs(across)).toBeLessThan(inside);
    expect(Math.abs(along)).toBeLessThan(inside);
  });
});
