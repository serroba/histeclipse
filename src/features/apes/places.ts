/**
 * What the apes' finds (#1786) share: where a place comes from, the Paleobiology Database's point
 * or Smith & Reynolds's audited one, said approximate where it is.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/** A place from Smith & Reynolds's dataset, each point traced to its source. */
export function audited(what: string): Claim {
  return {
    text: `Its point is ${what} in the source-audited dataset of [Smith & Reynolds 2026](smithReynolds2026).`,
    sources: ['smithReynolds2026'],
  };
}
