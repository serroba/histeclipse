/**
 * The camera steps back as the halo comes on where the panels leave it too little room (#2186),
 * and again if the window changes. Only from the usual distance, or from where it stepped to: a
 * distance the reader chose is theirs. With the layer off it returns to the usual one.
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

export function standBack(zoomTo: (distance: number) => void): StandBack {
  const usual = DEFAULT_CAMERA.distance;
  let distance = usual;
  /** Where the camera was last asked to stand: not asked again, so a reader's zoom is left be. */
  let asked: number | null = null;
  return {
    at(now) {
      distance = now;
    },
    wants(times) {
      const to = usual * times;
      if (asked === null ? times === 1 : same(to, asked)) return;
      if (!same(distance, asked ?? usual)) return;
      asked = to;
      zoomTo(to);
    },
    off(now) {
      if (asked !== null && !same(asked, usual) && same(now, asked)) zoomTo(usual);
      asked = null;
    },
  };
}
