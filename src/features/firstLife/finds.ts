/**
 * The story of first life (#1765), "First life": the earliest traces of life, find by find, from
 * graphite in a 4.1-billion-year-old zircon to the whiff of oxygen before the Great Oxidation,
 * about 4,100 to 2,495 million years ago. Nearly every find is argued, so the story is mostly its
 * disputes. Each find is coloured by the kind of evidence it offers (`evidence.ts`), its outline
 * dashed where it is disputed, hollow where it was withdrawn, and its card says what kind of
 * dispute it is, quoting the claim and its critics. As the other stories' finds are, each is read
 * in its paper's full text (or a later paper's that stands in for an unreadable first description,
 * said on its card) and checked against it a second time, its words its paper's, with the page
 * where one was read. Where each was found is the pipeline's (`public/data/first-life.json`),
 * under the same ids: where it lies today, since no plate model reaches this far back.
 *
 * Pure.
 */

import type { SourceId } from '../../sources/registry';
import { HADEAN_FINDS } from './hadeanFinds';
import { NEOARCHEAN_FINDS } from './neoarcheanFinds';
import { PALEOARCHEAN_FINDS } from './paleoarcheanFinds';

export interface Claim {
  readonly text: string;
  readonly sources: readonly SourceId[];
}

/** The kind of evidence a find offers: the story's key, its colour, and its row (`evidence.ts`). */
export type Evidence = 'carbon' | 'mats' | 'microfossils' | 'biomarkers' | 'oxygen';

/**
 * What kind of dispute a dashed outline marks, as its card says: read as non-biological, as a
 * younger mineralisation, or its age argued.
 */
export type DisputeKind = 'non-biological' | 'younger' | 'age';

export interface LifeFind {
  /** As `first-life.json` names its place. */
  readonly id: string;
  readonly name: string;
  readonly evidence: Evidence;
  /** Disputed, and how: its outline dashed. */
  readonly disputed?: readonly DisputeKind[];
  /** Withdrawn by its own authors' later work: its mark hollow. */
  readonly withdrawn?: true;
  /** What it is claimed to show, in the claim's own words. */
  readonly claim: Claim;
  /** When, and which age in millions of years the story uses. */
  readonly when: Claim;
  /** What it keeps, and how big, in its papers' words. */
  readonly what: Claim;
  /** The claim and its critics, both ways. */
  readonly argued: Claim;
  /** Corrections and errata to its papers. */
  readonly notices?: Claim;
  /** What about it could not be read, so is not used. */
  readonly unread?: Claim;
  /** Where its place comes from: where it lies today. */
  readonly where: Claim;
}

/** The finds as written, oldest first, their ids kept literal for `LifeId`. */
const FINDS = [
  ...HADEAN_FINDS,
  ...PALEOARCHEAN_FINDS,
  ...NEOARCHEAN_FINDS,
] as const satisfies readonly LifeFind[];

/** Each find's id: a story's pictures name every one (#1689). */
export type LifeId = (typeof FINDS)[number]['id'];

export const LIFE_FINDS: readonly LifeFind[] = FINDS;
