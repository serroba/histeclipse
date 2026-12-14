/**
 * Horses, not a straight line (#1772): the horse family as a bush, find by find, from the early
 * odd-toed hoofed mammals of the PETM, about 56 million years ago, through the Messel mare and her
 * foal, the three-toed browsers and the high-crowned equines, the three-toed hipparionines that
 * outlasted most of them, and the first Equus, to the horses' DNA in frozen soil after the last
 * bones, Botai, today's domestic horses and their return to the Americas with people. Each find is
 * coloured by its key stage, its toes and tooth crowns (`stages.ts`), its outline dashed where its
 * place, its stage or what it is claimed to show is argued, and placed on its row of the bush
 * (`rows.ts`). As the other stories' finds are, each is read in its paper's full text (or a later
 * paper's that stands in for an unreadable first description, said on its card) and checked
 * against it a second time, its words its paper's, with the page where one was read. Where each was
 * found, and where the plates had it, is the pipeline's (`public/data/horses.json`), under the
 * same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { EARLY_FINDS } from './earlyFinds';
import { EQUUS_FINDS } from './equusFinds';
import { MIOCENE_FINDS } from './mioceneFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A find's key stage, its toes and tooth crowns: 1, four front toes, low-crowned; 2, three toes,
 * low-crowned; 3, three toes, high-crowned (the equines); 4, one toe, high-crowned; 5, domestic;
 * or not shown, where the papers read do not give its toes.
 */
export type Stage = 1 | 2 | 3 | 4 | 5 | 'unknown';

/** Its row of the bush (`rows.ts`). */
export type HorseRow =
  | 'perissodactyls'
  | 'palaeotheres'
  | 'hyracotheres'
  | 'basal-anchitheres'
  | 'anchitheriines'
  | 'stem-equines'
  | 'merychippines'
  | 'hipparionines'
  | 'equins'
  | 'haringtonhippus'
  | 'equus'
  | 'przewalski'
  | 'domestic';

/**
 * What is argued about a find, as its dashed outline marks it: its place on the bush, its key
 * stage, or what it is claimed to show.
 */
export type Standing = 'placement' | 'stage' | 'claim';

export interface HorseFind {
  /** As `horses.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, or the trace, as its papers name it. */
  readonly animal: string;
  readonly stage: Stage;
  /** Why that stage: quoted, inferred or argued, in its papers' words. */
  readonly stageSaid: Claim;
  readonly row: HorseRow;
  /** Argued, and what: its outline dashed. */
  readonly standing?: Standing;
  /** Footprints: its maker inferred, not known. */
  readonly traces?: true;
  /** When it lived, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its papers' words. */
  readonly what: Claim;
  /** How big it was, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from, said approximate where it is. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `HorseId`. */
const FINDS = [
  ...EARLY_FINDS,
  ...MIOCENE_FINDS,
  ...EQUUS_FINDS,
] as const satisfies readonly HorseFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type HorseId = (typeof FINDS)[number]['id'];

export const HORSE_FINDS: readonly HorseFind[] = FINDS;
