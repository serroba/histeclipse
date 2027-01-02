/**
 * Keeps the address bar describing the current view, so it can be copied and shared at any
 * moment. Small changes (dragging the globe, scrubbing time) replace the current history entry,
 * so they don't flood the back button; a step a reader would want to go back from (picking an
 * eclipse, changing view, entering or leaving deep time) adds one, so Back returns to it.
 *
 * Writes are throttled, not debounced: the URL updates at most once per `intervalMs` while the
 * view keeps changing, and the final state is always written. A debounce would starve during
 * long continuous motion (a globe gliding after a flick on a slow device fires changes every
 * frame for many seconds). The interval also keeps us under Safari's limit of 100
 * `replaceState` calls per 30 seconds.
 */

import { changedStudy } from './investigation';
import { serializeViewState } from './url';
import type { ViewState } from './viewState';

export interface UrlWriter {
  replace(query: string): void;
  push(query: string): void;
}

export interface UrlSync {
  /**
   * Schedule writing `state`; within an interval only the latest state is written. A step a
   * reader would want to go back from is written at once, as a new history entry.
   */
  update(state: ViewState): void;
  /**
   * Make the next update a step, with its own history entry, whatever it changes. `joined`: the
   * steps in the task still running share the entry the last step added instead, as the rest of
   * one reader's action that waited on a file (an animal's story entering deep time once its
   * lineage has loaded, #1634).
   */
  step(joined?: boolean): void;
  /** Write any pending state now. */
  flush(): void;
  /** Take `state` as already in the address bar: after Back or Forward, nothing to write. */
  adopt(state: ViewState): void;
  /** Write `state` into an entry gone back to that names an earlier moment of the same view. */
  keep(state: ViewState): void;
  dispose(): void;
}

/** Whether going from one view to another is a step worth its own place in history. */
export function isStep(before: ViewState, after: ViewState): boolean {
  return (
    (before.interior === null) !== (after.interior === null) ||
    (before.flare === null) !== (after.flare === null) ||
    (before.outflow === null) !== (after.outflow === null) ||
    (before.cosmos === null) !== (after.cosmos === null) ||
    // Back retraces visits inside the Milky Way and beyond it.
    before.galactic !== after.galactic ||
    // The host, its system and each planet are destinations, even within the same viewer.
    before.exo !== after.exo ||
    (before.centre === null) !== (after.centre === null) ||
    (before.close === null) !== (after.close === null) ||
    before.comparison !== after.comparison ||
    // Down to the metals' cubes, and back up to the globe (#2075).
    before.metalsAs !== after.metalsAs ||
    // A new question or a subject's own map is a destination. Scrubbing its year stays put.
    before.climateTopic !== after.climateTopic ||
    (after.layers.has('futures') &&
      (before.climate.page !== after.climate.page ||
        before.climate.coast?.kind !== after.climate.coast?.kind)) ||
    // On to the estuary to follow London's plan, and away again (#2395): its steps are not.
    (before.planStep === null) !== (after.planStep === null) ||
    changedStudy(before.investigation, after.investigation) ||
    (after.layers.has('energy') && before.location !== after.location) ||
    before.mode !== after.mode ||
    before.view !== after.view ||
    before.focus !== after.focus ||
    before.selection !== after.selection ||
    (before.ma === null) !== (after.ma === null) ||
    before.deepScale !== after.deepScale ||
    before.years !== after.years ||
    before.seenIn !== after.seenIn ||
    !sameLayers(before.layers, after.layers) ||
    !sameCraters(before.craters, after.craters) ||
    before.lineages?.globe !== after.lineages?.globe ||
    before.lineages?.depth !== after.lineages?.depth ||
    before.lineages?.group !== after.lineages?.group ||
    before.lineages?.pick !== after.lineages?.pick
  );
}

/** Opening, closing or picking a crater in the impacts' paths: a step. */
function sameCraters(a: ViewState['craters'], b: ViewState['craters']): boolean {
  return a === b || (typeof a === 'object' && typeof b === 'object' && a?.id === b?.id);
}

function sameLayers(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((layer) => b.has(layer));
}

export function createUrlSync(writer: UrlWriter, intervalMs = 500): UrlSync {
  let pending: ViewState | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let written = '';
  /** The latest state seen, to tell a step from a small change. */
  let latest: ViewState | null = null;
  /** Whether the next update was asked to be a step. */
  let stepNext = false;
  /**
   * Whether a step was pushed in the task still running: further steps in it are the same one
   * reader's action (a story turning its layer on, then deep time going to its start), so they
   * share its entry and Back undoes them together (#1634).
   */
  let pushedNow = false;

  function joinNow(): void {
    pushedNow = true;
    queueMicrotask(() => {
      pushedNow = false;
    });
  }

  function flush(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (pending === null) return;
    const query = serializeViewState(pending);
    pending = null;
    if (query !== written) {
      written = query;
      writer.replace(query);
    }
  }

  function adopt(state: ViewState): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    pending = null;
    latest = state;
    written = serializeViewState(state);
  }

  return {
    update(state) {
      const before = latest;
      latest = state;
      const forced = stepNext;
      // A step asked for before the first view was seen is the one after it: what the reader
      // picked while the page was still loading (`shell/firstDraw.ts`).
      if (before !== null) stepNext = false;
      if (before !== null && (forced || isStep(before, state))) {
        // Settle the entry being left, then start a new one for the step.
        flush();
        const query = serializeViewState(state);
        if (query !== written) {
          written = query;
          if (pushedNow) writer.replace(query);
          else {
            writer.push(query);
            joinNow();
          }
        }
        return;
      }
      pending = state;
      // Keep an existing timer: later updates just replace what it will write.
      timer ??= setTimeout(flush, intervalMs);
    },
    step(joined = false) {
      stepNext = true;
      if (joined) joinNow();
    },
    flush,
    adopt,
    keep(state) {
      adopt(state);
      writer.replace(written);
    },
    dispose() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      pending = null;
    },
  };
}

/** Writes to the real address bar. */
export function browserUrlWriter(location: Location, history: History): UrlWriter {
  return {
    replace(query) {
      history.replaceState(history.state, '', `${location.pathname}?${query}${location.hash}`);
    },
    push(query) {
      history.pushState(null, '', `${location.pathname}?${query}${location.hash}`);
    },
  };
}
