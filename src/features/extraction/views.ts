/** When the Metals layer draws (#2075), for its front and its body. */

import type { ViewState } from '../../state/viewState';

/** Keep the reader's metal and a route back to its record even outside its years (#2496). */
export function metalsHere({ layers, mode, ma }: ViewState): boolean {
  return layers.has('metals') && mode === 'globe' && ma === null;
}
