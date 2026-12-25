/** When the Metals layer draws (#2075), for its front and its body. */

import type { ViewState } from '../../state/viewState';
import { PRESENT_YEAR } from '../../time/present';

/** The first year of the metals' record. */
const FIRST = 1900;

/** On the globe, in the years its record covers, held at its last from then to today. */
export function metalsHere({ layers, mode, ma, time }: ViewState): boolean {
  const { year } = time.date;
  return (
    layers.has('metals') && mode === 'globe' && ma === null && year >= FIRST && year <= PRESENT_YEAR
  );
}
