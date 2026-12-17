/**
 * What the grasslands' finds (#1781) share: where a place comes from, a point its paper prints,
 * a drilling site's as PANGAEA lists it, or the Paleobiology Database's, said approximate where it
 * is.
 *
 * Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/**
 * A drilling site's position, as PANGAEA lists it, carried back through time with the coast it
 * lies off: the plate model does not carry the sea floor there.
 */
export function drilled(site: string, at: string, coast: string): Claim {
  return {
    text: `Its point is ${site}, at ${at}, as PANGAEA lists the drilling site. The plate model does not carry the sea floor there, so the point is carried back with ${coast}.`,
    sources: ['pangaeaDrillSites'],
  };
}
