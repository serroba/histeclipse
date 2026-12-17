/**
 * Flight, four times (#1763): animals took to the air under their own power four times, the
 * insects, the pterosaurs, the birds and the bats, each building its wing differently. Find by
 * find, from the argued Devonian jaws of Rhyniognatha and the first winged insects, about 325
 * million years ago, through the pterosaurs and the first birds, to the bats of the Eocene. Each
 * find is coloured by what its wing is made of (`stages.ts`), and placed on its row of the figure
 * (`rows.ts`), the four origins with the gliders and the dead ends beside them. As the other
 * stories' finds are, each is read in its paper's full text (or a later paper's, that stands in
 * for an unreadable first description, said on its card) and checked against it a second time,
 * its words its paper's, with the page where one was read, what is argued shown both ways. The
 * birds are told in full by the Feathered animals story; here only their flight. Where each was
 * found, and where the plates had it, is the pipeline's (`public/data/flight.json`), under the
 * same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { BAT_FINDS } from './batFinds';
import { CRETACEOUS_FINDS } from './cretaceousFinds';
import { MESOZOIC_FINDS } from './mesozoicFinds';
import { PALAEOZOIC_FINDS } from './palaeozoicFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * What a find's wing is made of: the story's key, its colour (`stages.ts`). Five wings, and two
 * finds outside the wing colours: Rhyniognatha, argued and no flier, and the lagerpetids, the
 * pterosaurs' nearest kin, with no wings.
 */
export type WingStage =
  'body-wall' | 'one-finger' | 'feathers' | 'hand' | 'rod' | 'not-flier' | 'kin';

/** Its row of the figure (`rows.ts`): an origin of flight, its kin, or the argued Rhyniognatha. */
export type FlightRow =
  | 'rhyniognatha'
  | 'insects'
  | 'lagerpetids'
  | 'pterosaurs'
  | 'scansoriopterygids'
  | 'birds'
  | 'bats';

export interface FlightFind {
  /** As `flight.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, as its paper names it. */
  readonly animal: string;
  readonly stage: WingStage;
  /** Its stage is its lineage's only: the specimen itself has no wing. */
  readonly lineageOnly?: true;
  /** It glided, at best: no powered flight. */
  readonly glider?: true;
  readonly row: FlightRow;
  /** Its wing, in its papers' words: what its stage rests on. */
  readonly wing: Claim;
  /** Whether, and how, it flew. */
  readonly flew: Claim;
  /** When it lived, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its paper's words. */
  readonly what: Claim;
  /** How big it was, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** For Kachin amber: how it was acquired, and the argument over it. */
  readonly ethics?: Claim;
  /** Where else on the site its story is told. */
  readonly elsewhere?: string;
  /** Where its place comes from. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `FlightId`. */
const FINDS = [
  ...PALAEOZOIC_FINDS,
  ...MESOZOIC_FINDS,
  ...CRETACEOUS_FINDS,
  ...BAT_FINDS,
] as const satisfies readonly FlightFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type FlightId = (typeof FINDS)[number]['id'];

export const FLIGHT_FINDS: readonly FlightFind[] = FINDS;
