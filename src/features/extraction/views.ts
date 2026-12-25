/** When the Metals layer draws (#2075), for its front and its body. */

import type { ViewState } from '../../state/viewState';
import { PRESENT_YEAR } from '../../time/present';

/** The first year of the metals' record. */
const FIRST = 1900;

/**
 * On the globe, in the years its record covers, held at its last from then to today. A reader among
 * the cubes stays there whatever the year: none stand before the record, and none grow after it.
 */
export function metalsHere({ layers, mode, ma, time, metalsAs }: ViewState): boolean {
  const { year } = time.date;
  const covered = year >= FIRST && year <= PRESENT_YEAR;
  return (
    layers.has('metals') && mode === 'globe' && ma === null && (covered || metalsAs === 'cubes')
  );
}
