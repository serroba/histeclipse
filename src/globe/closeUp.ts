/**
 * How far marks on the ground are drawn in as the camera nears it (#2060): the pin is a ball and
 * the names stand a little above the land, both sized for the whole globe. A few kilometres up
 * the ball filled the view, and the names stood over other places than their own.
 */

import type { Camera } from 'three';

/** From this high up, in Earth radii, marks are their full size and height. */
const FULL_FROM = 2;

/** The share of its full size and height a mark on Earth has for `camera`. */
export const closeUp = ({ position }: Pick<Camera, 'position'>): number =>
  Math.min(1, Math.max(position.length() - 1, 0) / FULL_FROM);
