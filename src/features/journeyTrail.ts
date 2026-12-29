import { changedStudy } from '../state/investigation';
import type { ViewState } from '../state/viewState';
import { dinosaurTitle, stops } from '../explore/dinosaurStops';
import { stopAt, type Stop } from './journeyStops';
import { studyStop } from './studyStops';

export function currentStop(state: ViewState): Stop | undefined {
  if (state.investigation)
    return studyStop(state.investigation, state.mode === 'sky' ? state.look : undefined);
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
  current: (state: ViewState) => Stop | undefined;
  endImpact: () => void;
  pauseImpact: (state: ViewState, seconds: number) => void;
} {
  let pending: ViewState | undefined;
  let title: string | null = null;
  let strike: number | undefined;
  function current(state: ViewState) {
    const stop = currentStop(state);
    return stop && strike !== undefined && !state.investigation && stops(state).atImpact
      ? { ...stop, strike }
      : stop;
  }
  function pauseImpact(state: ViewState, seconds: number) {
    if (!stops(state).atImpact || state.lineages || state.investigation) return;
    track(state);
    strike = seconds;
  }
  function flush() {
    if (!pending) return;
    const stop = current(pending);
    pending = undefined;
    if (stop) record(stop);
  }
  function track(state: ViewState) {
    const next = dinosaurTitle(state);
    const study = state.investigation;
    if (pending && (next !== title || changedStudy(pending.investigation, study))) flush();
    if (next !== title || study) strike = undefined;
    title = next;
    // A short investigation link is resolved asynchronously at the observing site.
    if (next !== null || (study && state.location)) pending = state;
  }
  function endImpact() {
    // Keep the last pause in the trail. Save current view now refers to deep time again.
    if (strike !== undefined) flush();
    strike = undefined;
  }
  return { track, flush, current, pauseImpact, endImpact };
}
