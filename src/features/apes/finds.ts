/**
 * Our ape ancestors before Homo (#1786): how each walked, find by find, from Toumaï and its femur
 * in Chad about 7 million years ago, through Orrorin, Ardi, the Laetoli footprints, Lucy, the
 * Dikika child, the Burtele foot and the Sterkfontein skeletons, to the Taung child, about 3
 * million years ago, and Australopithecus sediba, about 2 million, a closing pin past the story's
 * end. Danuvius, about 12 million years ago, is shown as an ape outside the hominins. Each find is
 * coloured by how it walked as its bones or tracks argue (`walks.ts`), the story's key: upright on
 * the ground, upright with climbing, or argued, its outline dashed and its card quoting both
 * readings. Each sits on its branch's row of the figure (`rows.ts`). As the other stories' finds
 * are, each is read in its paper's full text (or a later paper's that stands in for an unreadable
 * first description, said on its card) and checked against it a second time, its words its
 * paper's, with the page where one was read. Where each was found, and where the plates had it, is
 * the pipeline's (`public/data/apes.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { EARLIEST_FINDS } from './earliestFinds';
import { EAST_FINDS } from './eastFinds';
import { SOUTH_FINDS } from './southFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * How it walked, as its bones or tracks argue, the story's key and its colour: upright on the
 * ground; upright, and climbing too; or argued, the readings opposed, its card quoting both.
 */
export type Walk = 'ground' | 'climbing' | 'argued';

/** Its branch: its row of the figure (`rows.ts`). */
export type ApeRow =
  | 'outside'
  | 'sahelanthropus'
  | 'orrorin'
  | 'ardipithecus'
  | 'afarensis'
  | 'laetoli-a'
  | 'deyiremeda'
  | 'africanus'
  | 'prometheus'
  | 'sediba';

export interface ApeFind {
  /** As `apes.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** How it walked: its colour. */
  readonly walk: Walk;
  /** The bones or tracks its walking is read from, in a few words. */
  readonly anatomy: string;
  /** Its branch: its row. */
  readonly row: ApeRow;
  /** How it walked, in its papers' words: for an argued find, the one reading. */
  readonly walked: Claim;
  /** What is argued of it: for an argued find, the other reading. */
  readonly argued?: Claim;
  /** Who stands on each side, and whether the studies on a side share authors. */
  readonly who?: Claim;
  /** When, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its papers' words. */
  readonly what: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from, said approximate where it is. */
  readonly where: Claim;
}

/** The finds as written, by region, their ids kept literal for `ApeId`. */
const FINDS = [
  ...EARLIEST_FINDS,
  ...EAST_FINDS,
  ...SOUTH_FINDS,
] as const satisfies readonly ApeFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type ApeId = (typeof FINDS)[number]['id'];

export const APE_FINDS: readonly ApeFind[] = FINDS;
