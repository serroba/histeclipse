/**
 * Waiting for the simulated impact, a few megabytes fetched as the clock opens: play holds as
 * Theia comes in, for a few seconds at most, rather than change from the drawing to the
 * simulation mid-strike. Later than that, this pass plays on as the drawing to its end; moved
 * back by the reader, or opened again, the next is simulated.
 *
 * Pure but for its own count of how long it has waited.
 */

import { APPROACH } from '../../deepTime/formationClock';
import type { ImpactRun } from './impactRun';

/** The longest play holds for it, ms. */
export const WAIT_MOST = 8000;
/** Seconds after the impact from which there is nothing to wait for: the simulation is over. */
const OVER = 10 * 3600;

export interface ImpactWait {
  /** It has loaded; null if it could not be, or there is none. */
  loaded(run: ImpactRun | null): void;
  /** The run to draw at `seconds` since the impact: null to draw the illustration. */
  at(seconds: number): ImpactRun | null;
  /** What play holds for at the last moment drawn, in words; null to play on. */
  holds(): string | null;
}

export function impactWait(now: () => number = () => performance.now()): ImpactWait {
  let run: ImpactRun | null = null;
  let settled = false;
  let since: number | null = null;
  let late = false;
  let last = -Infinity;
  return {
    loaded(found) {
      run = found;
      settled = true;
    },
    at(seconds) {
      if (seconds < last) {
        late = false;
        since = null;
      }
      last = seconds;
      return late ? null : run;
    },
    holds() {
      if (settled || late || last < -APPROACH || last >= OVER) return null;
      since ??= now();
      if (now() - since < WAIT_MOST) return 'Loading the simulated impact';
      late = true;
      return null;
    },
  };
}
