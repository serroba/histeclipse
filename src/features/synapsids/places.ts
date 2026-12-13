/**
 * What the road to mammals' finds (#1759) share: a place from the Paleobiology Database, and an
 * age that is the middle of a range the database or the ICS chart gives, said as such. Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/** The story's age for a find whose paper gives none: the middle of the database's range. */
export function pbdbAge(ma: number, range: string, collection: number): string {
  return `${String(ma)} Ma here, the middle of the Paleobiology Database’s ${range} for its collection ${String(collection)}, the database’s age, not a paper’s.`;
}

/** The story's age for a find whose paper names a stage: its middle on the ICS chart. */
export function stageAge(ma: number, stage: string, range: string): string {
  return `${String(ma)} Ma here, the middle of the ${stage}, ${range}, on the ICS chart.`;
}
