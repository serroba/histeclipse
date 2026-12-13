/**
 * The story of the four-limbed animals (#1728): how fish came onto land, find by find, from the
 * first fishes on the four-limbed line, through the Devonian's limbed animals and their tracks and
 * the Carboniferous finds of Romer's gap, to Hylonomus, an early egg-layer on the reptile line.
 * Each find is coloured by what its limbs were (`stages.ts`) and placed on a simplified tree
 * (`tree.ts`). As the other stories' finds are, each is read in its paper's full text and checked
 * against it a second time, its words its paper's, with the page where the notes give one, what is
 * argued shown both ways. Where each was found, and where the plates had it, is the pipeline's
 * (`public/data/tetrapods.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { CARBONIFEROUS_FINDS } from './carboniferousFinds';
import { DEVONIAN_FINDS } from './devonianFinds';
import { FISH_FINDS } from './fishFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** What a find's limbs were: the story's key, its colour (`stages.ts`). */
export type LimbStage =
  | 'lobe-fin'
  | 'wrist-fin'
  | 'many-digits'
  | 'five-digits'
  | 'digits-unknown'
  | 'not-preserved'
  | 'lost'
  | 'tracks';

/** The row of the story's tree a find sits on, as its paper places it (`tree.ts`). */
export type TetrapodRow =
  | 'lungfishes'
  | 'tetrapodomorphs'
  | 'lobe-fins'
  | 'elpistostegalians'
  | 'devonian-tetrapods'
  | 'carboniferous-stem'
  | 'amphibian-side'
  | 'amniote-side'
  | 'unplaced';

export interface TetrapodFind {
  /** As `tetrapods.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, as its paper names it. */
  readonly animal: string;
  readonly stage: LimbStage;
  /** Whether its paper gives the stage only as probable: its card says so. */
  readonly probable?: true;
  readonly row: TetrapodRow;
  /** What its limbs were, in its papers' words: what its stage rests on. */
  readonly limbs: Claim;
  /** When it lived, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its paper's words. */
  readonly what: Claim;
  /** How big it was, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from when not its paper. */
  readonly where?: Claim;
}

/** The finds as written, their ids kept literal for `TetrapodId`. */
const FINDS = [
  ...FISH_FINDS,
  ...DEVONIAN_FINDS,
  ...CARBONIFEROUS_FINDS,
] as const satisfies readonly TetrapodFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type TetrapodId = (typeof FINDS)[number]['id'];

export const TETRAPOD_FINDS: readonly TetrapodFind[] = FINDS;
