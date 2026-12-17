/**
 * What the horses' finds (#1772) share: where a place comes from, a point its paper prints, the
 * Paleobiology Database's, or OpenStreetMap's for the place its paper names, said approximate where
 * it is; and an age that is the middle of a range a paper or the database gives, said as such.
 * Pure.
 */

import type { Claim } from './finds';

/** A place from the Paleobiology Database: which of its points, and how it was set. */
export function pbdb(what: string): Claim {
  return { text: `Its point is the Paleobiology Database’s ${what}.`, sources: ['pbdb'] };
}

/** A place from OpenStreetMap, for the place its paper names. */
export function mapped(place: string): Claim {
  return {
    text: `Its point is ${place}, as OpenStreetMap gives it.`,
    sources: ['openStreetMap'],
  };
}

/** The story's age for a find whose paper gives none: the middle of the database's range. */
export function pbdbAge(ma: number, range: string, collection: number): string {
  return `${String(ma)} Ma here, the middle of the Paleobiology Database’s ${range} for its collection ${String(collection)}, the database’s age, not a paper’s.`;
}

/** Messel's age, for its two horses. */
export const MESSEL_AGE: Claim = {
  text: 'Messel’s maar lake “formed 48.06 Ma … and persisted until at least 47.22 Ma” ([Smith et al. 2024](smith2024Messel), p. 860). 47.64 Ma here, the middle of that span.',
  sources: ['smith2024Messel'],
};
