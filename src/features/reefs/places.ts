/**
 * What the reef builders' finds (#1770) share: where a place comes from, a point its paper
 * prints, the Paleobiology Database's or OpenStreetMap's for the place its paper names, said
 * approximate where it is; and an age that is the middle of a range a paper or the ICS chart
 * gives, said as such. Pure.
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

/** The story's age for a find whose paper names a stage: its middle on the ICS chart. */
export function stageAge(ma: number, stage: string, range: string): string {
  return `${String(ma)} Ma here, the middle of the ${stage}, ${range}, on the ICS chart.`;
}
