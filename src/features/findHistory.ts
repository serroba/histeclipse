/**
 * Going from one of Life's finds to another, and Back: each is a step of history of its own
 * (`findsTold.ts`), and the corner's story changes with the view.
 */

import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Capabilities } from './feature';
import type { ViewOpener } from '../explore/open';
import { element } from '../ui/dom';
import { citedText } from '../ui/citedText';
import { crossingQuery, type FindJourney } from './findCrossings';
import { rememberedFind, type Finds } from './findsTold';

/** A find's story may still be loading, or never load: the question says so, with a way back. */
function crossFind(
  history: Pick<History, 'back'>,
  opener: ViewOpener,
  pick: (key: string) => boolean,
  finds: Finds,
  journey: FindJourney,
): void {
  const { to, label, reason } = journey;
  const back = element('button', { type: 'button' }, 'Return to previous fossil');
  back.addEventListener(
    'click',
    () => {
      history.back();
    },
    { once: true },
  );
  opener.query((current) => crossingQuery(current, journey));
  finds.wait(`${to.layer}:${to.pick.slice(to.pick.indexOf(':') + 1)}`, label, [
    element('p', {}, ...citedText(reason)),
    back,
  ]);
  pick(to.pick);
}

/** Register after the view has been restored so lazy stories see the right layers and age. */
export function followFindHistory(
  host: Window,
  finds: Finds,
  pick: (key: string) => boolean,
): void {
  host.addEventListener('popstate', (event) => {
    const find = rememberedFind(event.state);
    if (find === null) {
      finds.leave();
      pick('');
      return;
    }
    finds.restore(find);
    // A story already loaded tells of its find at once, in the same corner.
    pick(find.pick.replace(':', ':chart:'));
  });
}

export function findRoutes(
  history: Pick<History, 'back'>,
  store: Store<ViewState>,
  opener: ViewOpener,
  finds: Finds,
  pick: (key: string) => boolean,
): Pick<Capabilities['cards'], 'branch' | 'cross'> {
  return {
    branch(_pick, group, pbdb) {
      const { ma } = store.get();
      if (ma === null || ma > 540) return;
      // The find stays with the view being left, and Back tells of it again.
      store.set((state) => ({ ...state, lineages: { group, pick: pbdb, at: ma } }));
      finds.leave();
    },
    cross(journey) {
      crossFind(history, opener, pick, finds, journey);
    },
  };
}
