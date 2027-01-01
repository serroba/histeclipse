/**
 * The pictures between the galaxy M87 and its black hole, each laid in space at its own size round
 * the galaxy's nucleus, one inside another: the zoom goes from the galaxy to the ring of light
 * through what telescopes saw, each picture giving way to the next, sharper one.
 *
 * The cuts, and how each was measured, are `data-pipeline/.../m87_pictures.py`'s. Hubble's is the
 * galaxy's own picture (`nearbyPictures.ts`), its nucleus at pixel 523.2, 440.9 of 1100 by 881.
 *
 * Pure: no DOM.
 */

import type { Vector3 } from 'three';
import { NARROW_SIDE_FOV_DEGREES } from '../../../globe/projection';
import { placePicture, type PlacedPicture, smoothstep } from '../pictureInSpace';

const ARCSEC_PER_RADIAN = 648_000 / Math.PI;

/** M87's nucleus, J2000 degrees: ESO's own for the Event Horizon Telescope's picture. */
export const M87_NUCLEUS = { ra: 187.705_917, dec: 12.391_122 } as const;

/** How far across the view is, in arcseconds at M87, as a picture comes and goes: it starts to
 * show at the first, shows whole from the second to the third, and is gone by the fourth. */
type Shows = readonly [from: number, whole: number, leaves: number, gone: number];

export interface NestedPicture {
  readonly id: string;
  /** From the site's root. */
  readonly url: string;
  /** On the sky, arcseconds. */
  readonly width: number;
  readonly height: number;
  /** Where the nucleus is in it, as shares of its width and height from the top left. */
  readonly core: readonly [number, number];
  readonly shows: Shows;
  /** Whether its edges are to be faded: the cuts are black at theirs. */
  readonly framed?: true;
  /** The black hole's shadow: nothing behind shows through it this far from its middle, in
   * shares of its width, fading to the second. */
  readonly hides?: readonly [number, number];
}

const MILLI = 1e-3;
const MICRO = 1e-6;

export const M87_PICTURES: readonly NestedPicture[] = [
  {
    id: 'm87',
    url: 'pictures/galaxies/heic2411b.webp',
    width: 93,
    height: 74.4,
    core: [523.2 / 1100, 440.9 / 881],
    shows: [Infinity, Infinity, 30, 15],
    framed: true,
  },
  {
    id: 'm87-alma',
    url: 'pictures/m87/alma.webp',
    width: 20.224,
    height: 10.496,
    core: [0.07228, 0.86994],
    shows: [44, 27, 1.4, 0.4],
  },
  {
    id: 'm87-vlba',
    url: 'pictures/m87/vlba.webp',
    width: 5.5764 * MILLI,
    height: 4.0892 * MILLI,
    core: [0.18096, 0.70769],
    shows: [120 * MILLI, 40 * MILLI, 2 * MILLI, 1 * MILLI],
  },
  {
    id: 'm87-gmva',
    url: 'pictures/m87/gmva.webp',
    width: 1.65672 * MILLI,
    height: 1.00536 * MILLI,
    core: [0.12103, 0.82155],
    shows: [2.6 * MILLI, 1.6 * MILLI, 420 * MICRO, 210 * MICRO],
  },
  {
    id: 'm87-eht',
    url: 'pictures/m87/eht.webp',
    width: 172.13 * MICRO,
    height: 172.13 * MICRO,
    core: [0.5, 0.495],
    shows: [420 * MICRO, 230 * MICRO, 0, 0],
    hides: [0.16, 0.3],
  },
];

/** How much of a picture shows, 0 to 1, in a view `across` arcseconds wide at M87. */
export function shownAt({ shows }: NestedPicture, across: number): number {
  const [from, whole, leaves, gone] = shows;
  const come =
    from === Infinity ? 1 : 1 - smoothstep(Math.log(whole), Math.log(from), Math.log(across));
  const stay = leaves === 0 ? 1 : smoothstep(Math.log(gone), Math.log(leaves), Math.log(across));
  return come * stay;
}

/** A picture laid in space so that the nucleus in it is at M87's, `distanceMly` away, north up. */
export function placeNested(picture: NestedPicture, distanceMly: number): PlacedPicture {
  const { width, height, core } = picture;
  const placed = placePicture({ ...M87_NUCLEUS, width, height, up: 0 }, distanceMly);
  const centre = placed.centre
    .clone()
    .addScaledVector(placed.right, 1 - 2 * core[0])
    .addScaledVector(placed.up, 2 * core[1] - 1);
  return { ...placed, centre };
}

const SIDE = 2 * Math.tan((NARROW_SIDE_FOV_DEGREES * Math.PI) / 360);

/** How far across the narrower side of the view is at `nucleus`, arcseconds there as seen from
 * Earth, for a camera at `eye`; both in millions of light-years from Earth. */
export function acrossView(eye: Vector3, nucleus: Vector3): number {
  return ((eye.distanceTo(nucleus) * SIDE) / nucleus.length()) * ARCSEC_PER_RADIAN;
}

/** How far off a camera stands for a view `across` arcseconds wide, `distanceMly` from Earth, in
 * millions of light-years. */
export function standOffFor(across: number, distanceMly: number): number {
  return ((across / ARCSEC_PER_RADIAN) * distanceMly) / SIDE;
}
