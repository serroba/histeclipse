/**
 * The reef builders (#1770): the animals and microbes that built reefs, find by find, from the
 * archaeocyath sponges' reefs of the Siberian Platform, about 520 million years ago, to today's
 * corals and the fourth global bleaching. Each find is coloured by its builder group
 * (`builders.ts`), the story's key and the figure's rows, its outline dashed where who built it,
 * or whether it was a reef at all, is argued; a mixed reef takes its main builder's colour, and
 * its card names the others. The crises between, five bands on the figure, are `crises.ts`'s. As
 * the other stories' finds are, each is read in its paper's full text and checked against it a
 * second time, its words its paper's, with the page where one was read. Where each was found, and
 * where the plates had it, is the pipeline's (`public/data/reefs.json`), under the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { CENOZOIC_FINDS } from './cenozoicFinds';
import { LATE_PALAEOZOIC_FINDS } from './latePalaeozoicFinds';
import { MESOZOIC_FINDS } from './mesozoicFinds';
import { PALAEOZOIC_FINDS } from './palaeozoicFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A reef's builder group: the story's key, its colour and its row (`builders.ts`). Microbes
 * (stromatolites, thrombolites, calcimicrobes); sponges (archaeocyaths, stromatoporoids, others);
 * the Palaeozoic corals (rugose and tabulate); the scleractinian corals; and bivalves (rudists)
 * and others, the bryozoans and the calcareous algae among them.
 */
export type Builder = 'microbes' | 'sponges' | 'palaeozoic-corals' | 'scleractinians' | 'others';

export interface ReefFind {
  /** As `reefs.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** Its main builder group: its colour and its row. */
  readonly builders: Builder;
  /** Who built it, or whether it was built at all, argued: its outline dashed. */
  readonly disputed?: true;
  /** Who built it, in its papers' words: the main builders, then the others named. */
  readonly built: Claim;
  /** When it grew, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it is: its size, its shape, what it grew on, its setting, in its papers' words. */
  readonly what: Claim;
  /** What is argued about it, both ways. */
  readonly argued?: Claim;
  /** Corrections, errata and notices on its papers. */
  readonly notices?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from, said approximate where it is. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `ReefId`. */
const FINDS = [
  ...PALAEOZOIC_FINDS,
  ...LATE_PALAEOZOIC_FINDS,
  ...MESOZOIC_FINDS,
  ...CENOZOIC_FINDS,
] as const satisfies readonly ReefFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type ReefId = (typeof FINDS)[number]['id'];

export const REEF_FINDS: readonly ReefFind[] = FINDS;
