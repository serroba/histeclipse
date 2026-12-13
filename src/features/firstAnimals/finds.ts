/**
 * The story of the first animals (#1757), "First animals": from the Ediacaran's fronds and
 * embryo-like fossils to the Cambrian explosion's lagerstätten, find by find, about 609 to 500
 * million years ago. Each find is coloured by its body plan (`stages.ts`), the stage marked where
 * it is argued, inferred or only possible, and placed on its branch of the early animal tree
 * (`rows.ts`). As the other stories' finds are, each is read in its paper's full text (or a later
 * paper's that stands in for an unreadable first description, said on its card) and checked
 * against it a second time, its words its paper's, with the page where one was read, what is
 * argued shown both ways. Where each was found, and where the plates had it, is the pipeline's
 * (`public/data/first-animals.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { BOUNDARY_FINDS } from './boundaryFinds';
import { CAMBRIAN_FINDS } from './cambrianFinds';
import { EDIACARAN_FINDS } from './ediacaranFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A find's body plan: the story's key, its colour (`stages.ts`); or, for the Weng'an embryo-like
 * fossils, argued, outside the key, since whether they are animals at all is the dispute.
 */
export type BodyStage = 'fixed' | 'quilted' | 'moved' | 'skeletons' | 'today' | 'argued';

/** How sure its stage is, where the card marks it: argued, inferred, or only possible. */
type StageFlag = 'argued' | 'inferred' | 'possibly';

/** Its branch of the early animal tree: a row of the figure (`rows.ts`). */
export type AnimalRow =
  | 'sponges'
  | 'stem-eumetazoans'
  | 'cnidarians'
  | 'bilaterians'
  | 'ecdysozoans'
  | 'spiralians'
  | 'deuterostomes'
  | 'outside';

export interface AnimalFind {
  /** As `first-animals.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, as its paper names it. */
  readonly animal: string;
  readonly stage: BodyStage;
  /** Where its stage is argued, inferred or only possible: the card says so. */
  readonly flag?: StageFlag;
  readonly row: AnimalRow;
  /** Its body plan, in its papers' words: what its stage rests on. */
  readonly body: Claim;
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

/** The finds as written, oldest first, their ids kept literal for `AnimalId`. */
const FINDS = [
  ...EDIACARAN_FINDS,
  ...BOUNDARY_FINDS,
  ...CAMBRIAN_FINDS,
] as const satisfies readonly AnimalFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type AnimalId = (typeof FINDS)[number]['id'];

export const ANIMAL_FINDS: readonly AnimalFind[] = FINDS;
