import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Capabilities } from './feature';
import type { ViewOpener } from '../explore/open';
import { crossingQuery, type FindJourney } from './findCrossings';

function rememberFind(history: History, pick: string): void {
  history.replaceState({ ...history.state, storyFind: pick }, '');
}

/** Keep chart selections on their own history entries, even if the destination never loads. */
function crossFind(
  history: History,
  opener: ViewOpener,
  pick: (key: string) => boolean,
  journey: FindJourney,
): void {
  rememberFind(history, journey.from.pick);
  opener.query((current) => crossingQuery(current, journey));
  rememberFind(history, journey.to.pick);
  pick(journey.to.pick);
}

/** Register after the view has been restored so lazy stories see the right layers and age. */
export function followFindHistory(
  host: Window,
  dialog: HTMLDialogElement,
  pick: (key: string) => boolean,
): void {
  host.addEventListener('popstate', (event) => {
    // A restored specimen is modal. Release it even if Back lands on a tree without a card.
    if (dialog.open) dialog.close();
    const state: unknown = event.state;
    if (
      typeof state !== 'object' ||
      state === null ||
      !('storyFind' in state) ||
      typeof state.storyFind !== 'string'
    )
      return;
    pick(state.storyFind.replace(':', ':chart:'));
  });
}

export function findRoutes(
  history: History,
  store: Store<ViewState>,
  opener: ViewOpener,
  select: (key: string) => boolean,
): Pick<Capabilities['cards'], 'branch' | 'cross'> {
  return {
    branch(pick, group, pbdb) {
      const { ma } = store.get();
      if (ma === null || ma > 540) return;
      rememberFind(history, pick);
      store.set((state) => ({ ...state, tree: null, lineages: { group, pick: pbdb, at: ma } }));
    },
    cross(journey) {
      crossFind(history, opener, select, journey);
    },
  };
}
