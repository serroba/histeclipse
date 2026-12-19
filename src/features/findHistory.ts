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
    const state: unknown = event.state;
    if (
      typeof state !== 'object' ||
      state === null ||
      !('storyFind' in state) ||
      typeof state.storyFind !== 'string'
    ) {
      if (dialog.open) dialog.close();
      return;
    }
    // A cached find consumes this flag synchronously when it replaces the reader.
    // If it cannot be restored immediately, release the old modal and its stale evidence.
    if (dialog.open) dialog.setAttribute('data-restoring-find', '');
    pick(state.storyFind.replace(':', ':chart:'));
    if (dialog.hasAttribute('data-restoring-find')) {
      dialog.removeAttribute('data-restoring-find');
      dialog.close();
    }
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
