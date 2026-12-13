/**
 * The dinosaurs (#1767): from the footprints of their first kin in the Early Triassic, about 250
 * million years ago, through the first dinosaurs of Ischigualasto and Santa Maria, the
 * sauropodomorphs, the ornithischians and the theropods, to the end, the impact's day at Tanis,
 * 66 million years ago. Each find is coloured by its lineage (`lineage.ts`), its outline dashed
 * where its place on the tree, or what it is claimed to show, is argued, and placed on its row of
 * the tree (`rows.ts`), the classic split drawn solid and the Ornithoscelida proposal dashed. As
 * the other stories' finds are, each is read in its paper's full text (or a later paper's that
 * stands in for an unreadable first description, said on its card) and checked against it a second
 * time, its words its paper's, with the page where one was read, what is argued shown both ways.
 * The birds and the feathered theropods are the Feathered animals' and Flight's; here they are a
 * hand-over. Where each was found, and where the plates had it, is the pipeline's
 * (`public/data/dinosaurs.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { CRETACEOUS_FINDS } from './cretaceousFinds';
import { MESOZOIC_FINDS } from './mesozoicFinds';
import { ORIGIN_FINDS } from './originFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A find's lineage: the story's key, its colour (`lineage.ts`). The early dinosaurs and their
 * close kin, those whose placement is argued among them; the sauropodomorphs; the ornithischians;
 * the non-avian theropods; the birds, a hand-over with no find of their own; and the end, the
 * impact's finds at Tanis, which describe no dinosaur.
 */
export type Lineage =
  'early' | 'sauropodomorphs' | 'ornithischians' | 'theropods' | 'birds' | 'end';

/** Its row of the tree (`rows.ts`). */
export type DinosaurRow =
  | 'bird-line'
  | 'dinosauromorphs'
  | 'silesaurids'
  | 'dinosaurs'
  | 'early-dinosaurs'
  | 'herrerasaurids'
  | 'sauropodomorphs'
  | 'theropods'
  | 'ornithischians'
  | 'the-end';

/** What is argued about a find, as its dashed outline marks it: its place on the tree, or its claim. */
export type Standing = 'placement' | 'claim';

export interface DinosaurFind {
  /** As `dinosaurs.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** The animal, or the trace, as its paper names it. */
  readonly animal: string;
  readonly lineage: Lineage;
  readonly row: DinosaurRow;
  /** Argued, and what: its outline dashed. */
  readonly standing?: Standing;
  /** Footprints or a dropping: its maker inferred, not known. */
  readonly traces?: true;
  /** When it lived, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, in its paper's words. */
  readonly what: Claim;
  /** How big it was, as said. */
  readonly size?: Claim;
  readonly argued?: Claim;
  /** Corrections, errata and notices on its papers. */
  readonly notices?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where else on the site its story is told. */
  readonly elsewhere?: string;
  /** Where its place comes from. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `DinosaurId`. */
const FINDS = [
  ...ORIGIN_FINDS,
  ...MESOZOIC_FINDS,
  ...CRETACEOUS_FINDS,
] as const satisfies readonly DinosaurFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type DinosaurId = (typeof FINDS)[number]['id'];

export const DINOSAUR_FINDS: readonly DinosaurFind[] = FINDS;
