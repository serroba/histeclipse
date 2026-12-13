/**
 * The story of the animals that went back to the sea (#1753), "Back to the water": four-limbed
 * animals, reptiles, mammals and birds, that returned to the water, find by find, from the
 * ichthyosaurs of the Early Triassic to a Miocene sloth. Each find is coloured by how far back to
 * the sea it went (`stages.ts`), and placed on the row of its own return (`rows.ts`). As the other
 * stories' finds are, each is read in its paper's full text (or a later paper's that stands in for
 * an unreadable first description, said on its card) and checked against it a second time, its
 * words its paper's, with the page where one was read, what is argued shown both ways. Where each
 * was found, and where the plates had it, is the pipeline's (`public/data/sea-returns.json`),
 * under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { LATER_TRIASSIC_FINDS } from './laterTriassicFinds';
import { MESOZOIC_FINDS } from './mesozoicFinds';
import { NEOCETE_FINDS } from './neoceteFinds';
import { OTHER_FINDS } from './otherFinds';
import { TRIASSIC_FINDS } from './triassicFinds';
import { WHALE_FINDS } from './whaleFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** How far back to the sea a find went: the story's key, its colour (`stages.ts`). */
export type SeaStage = 'land' | 'both' | 'shore' | 'sea' | 'born-at-sea' | 'unknown';

/** The return to the sea a find belongs to: a row of the figure (`rows.ts`). */
export type SeaRow =
  | 'ichthyosaurs'
  | 'hupehsuchians'
  | 'sauropterygians'
  | 'dinocephalosaurs'
  | 'turtles'
  | 'sea-crocodiles'
  | 'mosasaurs'
  | 'hesperornithiforms'
  | 'penguins'
  | 'whales'
  | 'sea-cows'
  | 'pinnipeds'
  | 'desmostylians'
  | 'aquatic-sloth';

export interface SeaFind {
  /** As `sea-returns.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, as its paper names it. */
  readonly animal: string;
  readonly stage: SeaStage;
  /** Whether its stage is inferred, from the tree or its bones' structure, not from limbs. */
  readonly inferred?: true;
  readonly row: SeaRow;
  /** How far back to the sea it went, in its papers' words: what its stage rests on. */
  readonly sea: Claim;
  /** When it lived, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its paper's words. */
  readonly what: Claim;
  /** How big it was, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from. */
  readonly where: Claim;
}

/** The finds as written, their ids kept literal for `SeaId`. */
const FINDS = [
  ...TRIASSIC_FINDS,
  ...LATER_TRIASSIC_FINDS,
  ...MESOZOIC_FINDS,
  ...WHALE_FINDS,
  ...NEOCETE_FINDS,
  ...OTHER_FINDS,
] as const satisfies readonly SeaFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type SeaId = (typeof FINDS)[number]['id'];

export const SEA_FINDS: readonly SeaFind[] = FINDS;
