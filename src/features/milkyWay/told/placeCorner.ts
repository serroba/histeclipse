/**
 * The corner of the view where the place gone to is told of (`placeStory.ts`). It shows once the
 * camera is there and leaves with it. Nothing has to be opened or closed.
 */

import type { FeatureContext } from '../../feature';
import type { MarkerCardContent } from '../../../ui/markerCard';
import { element } from '../../../ui/dom';
import { placeFold, placeStory, placeWaiting } from './placeStory';
// The corner looks and lies as it does beyond the Galaxy.
import '../../../ui/told/corner.css';
import '../outerSpace.css';

/** The place gone to, by its key and name, and what is known of it once that is here. */
interface Place {
  readonly key: string;
  readonly name: string;
  readonly told: MarkerCardContent | null;
  /** It has panels of its own, so its story waits under its name. */
  readonly folded?: boolean;
}

export interface PlaceCorner {
  /** Tells of a place, or of none. */
  readonly tell: (place: Place | null) => void;
}

export function placeCorner(context: Pick<FeatureContext, 'globe'>): PlaceCorner {
  const corner = element('section', { class: 'sky-notes place-notes', 'aria-label': 'This place' });
  /** What the corner tells of now: the same place is not told again, and keeps what is open. */
  let now: string | null = null;
  const layer = context.globe.addLayer((host) => ({
    update(place: Place | null) {
      if (place === null) {
        now = null;
        corner.remove();
        return;
      }
      const { key, name, told, folded = false } = place;
      const next = `${key} ${told === null ? 'waiting' : String(told.facts.length)}`;
      if (next !== now) {
        now = next;
        const tell = folded ? placeFold : placeStory;
        corner.replaceChildren(told === null ? placeWaiting(name) : tell(told));
        corner.scrollTop = 0;
      }
      if (!corner.isConnected) host.container.append(corner);
    },
  }));
  return {
    tell(place) {
      layer.update(place);
    },
  };
}
