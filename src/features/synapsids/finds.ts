/**
 * The road to mammals (#1759): the synapsids, find by find, from the first of them in the coal
 * forests, about 311 million years ago, through the therapsids of the Permian and across the
 * end-Permian, the cynodonts, and the first mammaliaforms, to the Early Cretaceous mammals of
 * about 117 million years ago. Each find is coloured by its jaw joint and middle ear
 * (`stages.ts`), the bones that hinged the jaw becoming bones of the ear, its stage marked stated,
 * inferred or unknown, and placed on its branch of the synapsid tree (`rows.ts`). As the other
 * stories' finds are, each is read in its paper's full text (or a later paper's, or a thesis's,
 * that stands in for an unreadable first description, said on its card) and checked against it a
 * second time, its words its paper's, with the page where one was read, what is argued shown both
 * ways. Where each was found, and where the plates had it, is the pipeline's
 * (`public/data/synapsids.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { CYNODONT_FINDS } from './cynodontFinds';
import { PELYCOSAUR_FINDS } from './pelycosaurFinds';
import { THERAPSID_FINDS } from './therapsidFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A find's jaw joint and middle ear: the story's key, its colour (`stages.ts`); "unknown" where
 * the find keeps no jaw joint.
 */
export type JawStage = 'reptile' | 'double' | 'mammal-joint' | 'cartilage' | 'free' | 'unknown';

/**
 * How its stage is known, as the card marks it: stated by its paper for this specimen or taxon,
 * inferred from its grade or from part of the anatomy, or unknown, its joint not kept.
 */
type StageSure = 'stated' | 'inferred' | 'unknown';

/** Its branch of the synapsid tree: a row of the figure (`rows.ts`). */
export type SynapsidRow =
  | 'caseasaurs'
  | 'varanopids'
  | 'ophiacodontids'
  | 'edaphosaurids'
  | 'sphenacodontians'
  | 'therapsids'
  | 'biarmosuchians'
  | 'dinocephalians'
  | 'anomodonts'
  | 'gorgonopsians'
  | 'therocephalians'
  | 'cynodonts'
  | 'mammaliaforms'
  | 'crown-mammals'
  | 'monotremes'
  | 'therians';

export interface SynapsidFind {
  /** As `synapsids.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, as its paper names it. */
  readonly animal: string;
  readonly stage: JawStage;
  readonly sure: StageSure;
  readonly row: SynapsidRow;
  /** Its jaw joint and ear, in its papers' words: what its stage rests on. */
  readonly jaw: Claim;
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

/** The finds as written, oldest first, their ids kept literal for `SynapsidId`. */
const FINDS = [
  ...PELYCOSAUR_FINDS,
  ...THERAPSID_FINDS,
  ...CYNODONT_FINDS,
] as const satisfies readonly SynapsidFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type SynapsidId = (typeof FINDS)[number]['id'];

export const SYNAPSID_FINDS: readonly SynapsidFind[] = FINDS;
