/**
 * When the largest mines' outlines show (#2078): close to the ground, where a mine is more than a
 * dot, and which squares of them are then in view (`data/mineOutlines.ts`).
 *
 * Pure, and small: the layer's front asks it too.
 */

import type { ViewState } from '../../../state/viewState';

/** From this many Earth radii, 1,600 km up, the outlines come in; by the next they are all there. */
const FROM = 1.25;
const CLEAR = 1.14;
/** Degrees of latitude and longitude to a square, as the pipeline cuts them. */
const SQUARE = 20;
const DEGREES = 180 / Math.PI;
/** What a wide screen shows from its middle to a corner, for each unit of height. */
const REACH = 0.6;
/** How far a mine may reach over its square's edge, degrees. */
const OVER = 1;

export const isClose = (distance: number): boolean => distance < FROM;

/** How far the outlines have come in, 0 to 1, from a distance in Earth radii. */
export const closeness = (distance: number): number =>
  Math.min(1, Math.max(0, (FROM - distance) / (FROM - CLEAR)));

const named = (south: number, west: number): string =>
  `${south < 0 ? 's' : 'n'}${String(Math.abs(south)).padStart(2, '0')}` +
  `${west < 0 ? 'w' : 'e'}${String(Math.abs(west)).padStart(3, '0')}`;

/** The corners of the squares from one place to another along a line of degrees. */
function corners(from: number, to: number): number[] {
  const first = Math.floor(from / SQUARE);
  return Array.from(
    { length: Math.floor(to / SQUARE) - first + 1 },
    (_, i) => (first + i) * SQUARE,
  );
}

/** The squares the camera is close over, by name: none from far, or over another body. */
export function squaresSeen({ camera, focus }: Pick<ViewState, 'camera' | 'focus'>): string[] {
  const { target, distance } = camera;
  if (focus !== 'earth' || !isClose(distance)) return [];
  const reach = (distance - 1) * REACH * DEGREES + OVER;
  const south = Math.max(-90, target.latitude - reach);
  const north = Math.min(89, target.latitude + reach);
  // Nearer a pole the same ground is more degrees of longitude.
  const wide = Math.min(170, reach / Math.cos(Math.max(-south, north, 0) / DEGREES));
  return corners(south, north).flatMap((lat) =>
    corners(target.longitude - wide, target.longitude + wide).map((lon) =>
      named(lat, ((lon + 540) % 360) - 180),
    ),
  );
}
