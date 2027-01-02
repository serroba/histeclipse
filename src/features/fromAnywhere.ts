/**
 * Going to a marker from wherever the globe is. Search and Explore open a view of their own before
 * they name a marker: the state is then there already, and the globe still on its way. A flight
 * measured from the state would take the globe's next frames, far from it, for the reader turning
 * away, and let go of what it has just told of. So it is set off as from elsewhere in space: what is
 * told of is kept however far the globe has to come.
 */

import type { ViewState } from '../state/viewState';
import type { FeatureContext } from './feature';

type Ways = Pick<FeatureContext<'cards' | 'camera'>, 'cards' | 'camera' | 'change'>;
type Update = (state: ViewState) => ViewState;

interface FromAnywhere extends Ways {
  /**
   * Goes with `also` changed in the same step, such as the year: changed after it, the view would
   * be taken as there already, with the globe still on its way.
   */
  readonly along: (also: Update, go: () => void) => void;
}

export function fromAnywhere({ cards, camera, change }: Ways): FromAnywhere {
  let along: Update = (state) => state;
  return {
    cards,
    camera,
    change(update: Update, history) {
      change((state) => {
        // The teller brings the view back over Earth itself.
        const there = update({ ...state, focus: 'moon' });
        // From nearer than a tap goes, it is for the teller to say whether to stay as near.
        return along(state.camera.distance < there.camera.distance ? update(state) : there);
      }, history);
    },
    along(also, go) {
      along = also;
      go();
      along = (state) => state;
    },
  };
}
