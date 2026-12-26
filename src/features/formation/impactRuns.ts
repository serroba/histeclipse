/**
 * The giant impacts simulated for the formation clock, each fetched once, when its clock opens.
 * A scenario without one, or whose file fails to load, plays as the illustration
 * (`impactModel.ts`).
 */

import { loadMoonImpact } from '../../data/moonImpact';
import type { TheiaModel } from '../../deepTime/theia';
import { retryingFetch } from '../../util/fetchJson';
import { readImpactRun, type ImpactRun } from './impactRun';

const RUNS: Partial<Record<TheiaModel, typeof loadMoonImpact>> = { canonical: loadMoonImpact };

/** Whether `theia` plays as simulated, once its run has loaded. */
export function isSimulated(theia: TheiaModel): boolean {
  return RUNS[theia] !== undefined;
}

const loads = new Map<TheiaModel, Promise<ImpactRun | null>>();

/** The simulated impact of `theia`; null if there is none, or it could not be loaded. */
export function impactRunOf(theia: TheiaModel): Promise<ImpactRun | null> {
  const fetchRun = RUNS[theia];
  if (fetchRun === undefined) return Promise.resolve(null);
  let load = loads.get(theia);
  if (load === undefined) {
    // Asked for again next time the clock opens, if it failed: the illustration plays meanwhile.
    load = fetchRun(retryingFetch((url, init) => fetch(url, init)))
      .then(readImpactRun)
      .catch(() => {
        loads.delete(theia);
        return null;
      });
    loads.set(theia, load);
  }
  return load;
}
