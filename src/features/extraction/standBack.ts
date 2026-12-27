/**
 * The camera steps back as the halo comes on where the panels leave it too little room (#2186),
 * and again if the window changes. Only from the usual distance, or from where it stepped to: a
 * distance the reader chose is theirs. With the layer off it returns to the usual one, also from
 * partway there (#2239): the camera says whether the glide it was asked for is still going.
 */

import { DEFAULT_CAMERA } from '../../state/viewState';

/** Distances closer than this share of each other are the same: links round them. */
const SAME = 0.01;

const same = (a: number, b: number): boolean => Math.abs(a - b) <= SAME * b;

export interface StandBack {
  /** The camera's distance now, Earth radii, with the layer on. */
  at(distance: number): void;
  /** How many times the usual distance the halo needs. */
  wants(times: number): void;
  /** The layer is off, the camera at `distance`. */
  off(distance: number): void;
}

/** Glide the camera to a distance; what it returns says whether that glide is still under way. */
type ZoomTo = (distance: number) => () => boolean;

export function standBack(zoomTo: ZoomTo): StandBack {
  const usual = DEFAULT_CAMERA.distance;
  let distance = usual;
  /** Where the camera was last asked to stand: not asked again, so a reader's zoom is left be. */
  let asked: number | null = null;
  /** Whether the glide there is still going: not once it lands, or the reader takes the globe. */
  let gliding = (): boolean => false;
  return {
    at(now) {
      distance = now;
    },
    wants(times) {
      const to = usual * times;
      if (asked === null ? times === 1 : same(to, asked)) return;
      if (!same(distance, asked ?? usual)) return;
      asked = to;
      gliding = zoomTo(to);
    },
    off(now) {
      // Standing where it stepped to, or still on its way: a reader's grab ends the glide.
      if (asked !== null && !same(asked, usual) && (same(now, asked) || gliding())) zoomTo(usual);
      asked = null;
    },
  };
}
