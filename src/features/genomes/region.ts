/**
 * Going in to a region of ancient genomes and out again (#2209): the view remembers which one, so
 * a link opens it and Back leaves it, and zooming out until its places run together leaves it too.
 */

import type { AncientGenomes } from '../../data/ancientGenomes';
import { cardsAreSheets } from '../../ui/mobileSheet';
import type { FeatureContext } from '../feature';
import { placesCamera, regionKey, type GenomePlace } from './places';

/** Further out than this, in Earth radii, a region's places run together: it is counted again. */
const LEFT_BEYOND = 1.7;

export interface Region {
  /** The region the view is in, by its corner, or null. */
  key(): string | null;
  /** The view changed: the region it names now. */
  follow(key: string | null): void;
  /** Go in, as a step Back undoes. */
  enter(data: AncientGenomes, cell: number, places: readonly GenomePlace[]): void;
}

export function followRegion(context: FeatureContext<'camera'>): Region {
  let region: string | null = null;
  // Whether the camera has got there: on its way in, it is still far out.
  let arrived = false;
  context.camera.onCameraChange(({ distance }, focus) => {
    if (region === null) return;
    if (focus === 'earth' && distance < LEFT_BEYOND) arrived = true;
    else if (arrived) context.change((state) => ({ ...state, genomeRegion: null }));
  });
  return {
    key: () => region,
    follow(key) {
      if (key === region) return;
      region = key;
      arrived = false;
    },
    enter(data, cell, places) {
      const { innerWidth: width, innerHeight: height } = window;
      const camera = placesCamera(places, { width, height, sheet: cardsAreSheets() });
      context.change(
        (state) => ({ ...state, camera, genomeRegion: regionKey(data, cell) }),
        'step',
      );
      context.camera.setCamera(camera);
    },
  };
}
