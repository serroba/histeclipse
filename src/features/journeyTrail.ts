import { changedStudy } from '../state/investigation';
import type { ViewState } from '../state/viewState';
import { dinosaurTitle } from '../explore/dinosaurStops';
import { stopAt, type Stop } from './journeyStops';
import { studyStop } from './studyStops';

export function currentStop(state: ViewState): Stop | undefined {
  if (state.investigation) return studyStop(state.investigation);
  if (state.ma === null || state.lineages) return;
  return stopAt(state, dinosaurTitle(state) ?? (state.finds ? 'Fossil view' : 'Earth view'));
}

/**
 * Keep only the latest frame of the visit. Write it on departure, when opening
 * My journey or when the page is put away, never on each tick or camera change.
 */
export function journeyTrail(record: (stop: Stop) => void): {
  track: (state: ViewState) => void;
  flush: () => void;
} {
  let pending: ViewState | undefined;
  let title: string | null = null;
  function flush() {
    if (!pending) return;
    const stop = currentStop(pending);
    pending = undefined;
    if (stop) record(stop);
  }
  function track(state: ViewState) {
    const next = dinosaurTitle(state);
    const study = state.investigation;
    if (pending && (next !== title || changedStudy(pending.investigation, study))) flush();
    title = next;
    // A short investigation link is resolved asynchronously at the observing site.
    if (next !== null || (study && state.location)) pending = state;
  }
  return { track, flush };
}
