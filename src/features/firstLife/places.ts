/**
 * Where First life's finds (#1765) are placed: where each lies today, since no plate model reaches
 * this far back (PALEOMAP stops at 750 Ma, the Cao 2024 model the globe draws at 1,800 Ma), each
 * card saying so; at a point its paper prints, the Paleobiology Database's, or OpenStreetMap's for
 * the place its paper names. Pure.
 */

import type { Claim } from './finds';

/** What every card says of its place. */
export const TODAY = 'Where it lies today; no plate model reaches this far back.';

/** A place, with `TODAY` after it. */
export function today(text: string, sources: Claim['sources']): Claim {
  return { text: `${text} ${TODAY}`, sources };
}

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return today(`Its point is the Paleobiology Database’s ${what}.`, ['pbdb']);
}

/** The Pilbara's Strelley Pool point, for the reef and the sandstone's cells alike. */
export const STRELLEY_POOL = pbdb(
  'type-area point, collection 175541, “Strelley Pool, near” (“estimated from map”), not the outcrops the papers studied, for which none read prints coordinates',
);

/** The Dresser Formation's point, for its three finds. */
export const DRESSER = (why: string): Claim =>
  pbdb(`collection 227837, “North Pole Dome, locality A”, approximate: ${why}`);
