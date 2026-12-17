/**
 * What the finds of Back to the water (#1753) share: a place from the Paleobiology Database, and
 * the ages the story takes where a paper gives none in millions of years. Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/** The Anisian, which the papers name without an age in millions of years. */
export const ANISIAN =
  'The paper gives no age in millions of years: 244.2 Ma here, the middle of the Anisian on the ICS chart.';

/** The Nanzhang–Yuan’an fauna’s span, as the Hupehsuchus paper dates it, for finds dated by stage. */
export const SPATHIAN_SPAN = '249.2–247.2 Ma ([Fang et al. 2023](fang2023), p. 2)';
