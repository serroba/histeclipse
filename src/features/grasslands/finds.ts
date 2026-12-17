/**
 * Grasses and grasslands (#1781): when and where grasses, then grasslands, spread, find by find,
 * from grass on a dinosaur's teeth in the Early Cretaceous of China and in titanosaur dung in
 * India, through the grassy soils, silica bodies, pollen and teeth of the Americas, Africa,
 * Eurasia and Australia, to C4 grasses still spreading on the Great Plains after the last
 * glaciation. Each find is coloured by its kind of evidence (`evidence.ts`), the story's key, its
 * outline dashed where its reading is argued, and placed on its region's row of the figure
 * (`regions.ts`). As the other stories' finds are, each is read in its paper's full text (or a
 * later paper's that stands in for an unreadable first description, said on its card) and checked
 * against it a second time, its words its paper's, with the page where one was read. Where each
 * was found, and where the plates had it, is the pipeline's (`public/data/grasslands.json`), under
 * the same ids.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { EARLY_FINDS } from './earlyFinds';
import { LATE_FINDS } from './lateFinds';
import { MIOCENE_FINDS } from './mioceneFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/**
 * A find's kind of evidence, the story's key and its colour: phytoliths (silica bodies of grass
 * leaves); pollen; tooth wear (crown height, mesowear, microwear); isotopes (carbon in soil
 * carbonates, tooth enamel and plant waxes); plant macrofossils; and fossil soils (their structure
 * and root traces). A find with two kinds takes the colour of the one its argued point rests on;
 * its card names the other.
 */
export type Evidence = 'phytoliths' | 'pollen' | 'teeth' | 'isotopes' | 'macrofossils' | 'soils';

/** Its region: its row of the figure (`regions.ts`). */
export type Region =
  | 'north-america'
  | 'south-america'
  | 'africa'
  | 'europe-west-asia'
  | 'south-asia'
  | 'east-asia'
  | 'australia';

export interface GrassFind {
  /** As `grasslands.json` names its place. */
  readonly id: string;
  readonly name: string;
  /** Its kind of evidence: its colour. */
  readonly evidence: Evidence;
  /** What was measured or found, in a few words, and any second kind of evidence. */
  readonly measured: string;
  /** Its region: its row. */
  readonly region: Region;
  /** Its reading argued: its outline dashed, paired on its card with the papers that differ. */
  readonly disputed?: true;
  /** What it says of the plants then: grass present, grass-dominated, C3 or C4, in its words. */
  readonly vegetation: Claim;
  /** When, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, and how much, in its papers' words. */
  readonly what: Claim;
  readonly argued?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from, said approximate where it is. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `GrassId`. */
const FINDS = [
  ...EARLY_FINDS,
  ...MIOCENE_FINDS,
  ...LATE_FINDS,
] as const satisfies readonly GrassFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type GrassId = (typeof FINDS)[number]['id'];

export const GRASS_FINDS: readonly GrassFind[] = FINDS;
