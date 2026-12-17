import type { ViewOpener } from '../explore/open';
import { crossingQuery, type FindJourney } from './findCrossings';

function remember(history: History, pick: string): void {
  history.replaceState({ ...history.state, storyFind: pick }, '');
}

/** Keep chart selections on their own history entries, even if the destination never loads. */
export function crossFind(
  history: History,
  opener: ViewOpener,
  pick: (key: string) => boolean,
  journey: FindJourney,
): void {
  remember(history, journey.from.pick);
  opener.query((current) => crossingQuery(current, journey));
  remember(history, journey.to.pick);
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
    )
      return;
    dialog.close();
    pick(state.storyFind.replace(':', ':chart:'));
  });
}
