/**
 * A comet, an asteroid or a dwarf planet gone to: the camera stands just beyond it, and it is told
 * of beside the view for as long as it is drawn. What is told follows the moment shown.
 */

import type { Triple } from '../../globe/layerHost';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../markerCard';
import { beyond } from './beyond';
import type { Tell } from './things';

interface Ways {
  readonly tell: Tell;
  readonly change: (update: (state: ViewState) => ViewState) => void;
  readonly setCamera: (camera: GlobeCamera) => void;
  /** Draws again, for what is told of to be named, and no longer. */
  readonly refresh: () => void;
}

export interface Roamer {
  /** The one told of. */
  readonly told: () => string | null;
  /** Goes to `id`, at `km` from the Sun. The camera stays `least` km from the Sun or further. */
  readonly go: (id: string, km: Triple, least: number) => void;
  /** Tells of it as it is now, or puts it away once it is not drawn. */
  readonly keep: (card: MarkerCardContent | null) => void;
}

export function roamer(by: string, { tell, change, setCamera, refresh }: Ways): Roamer {
  let told: string | null = null;
  /** What was last told, to tell again only what has changed since. */
  let said = '';
  return {
    told: () => told,
    go(id, km, least) {
      told = id;
      const camera = beyond(km, least);
      change((state) => ({ ...state, focus: 'sun', view: 'free', on: null, camera }));
      setCamera(camera);
      refresh();
    },
    keep(card) {
      if (told === null || card === null) {
        if (told !== null) tell(by, null);
        told = null;
        said = '';
        return;
      }
      const now = JSON.stringify([told, card.facts, card.action?.label]);
      if (now === said) return;
      said = now;
      tell(by, {
        key: `${by} ${told}`,
        card,
        away: () => {
          told = null;
          said = '';
          refresh();
        },
      });
    },
  };
}
