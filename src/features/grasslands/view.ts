/**
 * What the grasslands' part decides (#1781), as pure functions: whether it is drawn, which finds
 * are marked at a moment and where the plates had them, how each looks, and a find's card. What
 * every story of finds decides alike is `data/storyFinds.ts`'s.
 */

import {
  findMarks,
  siteOf,
  type FindMark,
  type StoryFinds,
  type StoryFindSite,
} from '../../data/storyFinds';
import type { ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { claimLinks, standingClass } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { evidenceLine } from './evidence';
import { GRASS_FINDS, type Claim, type Evidence, type GrassFind } from './finds';
import { regionName } from './regions';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function grasslandsOn(state: ViewState): boolean {
  return findStoryOn(state, 'grasslands');
}

export type GrassMark = FindMark<GrassFind>;

const FINDS: ReadonlyMap<string, GrassFind> = new Map(GRASS_FINDS.map((find) => [find.id, find]));

/** A kind of evidence's class: "is-evidence-phytoliths". */
export function evidenceClass(evidence: Evidence): string {
  return `is-evidence-${evidence}`;
}

/** A find's look: its kind of evidence's colour, and its outline dashed if its reading is argued. */
export function findClass(find: GrassFind): string {
  return [
    evidenceClass(find.evidence),
    standingClass(find.disputed === true ? 'disputed' : undefined),
  ]
    .filter((part) => part !== '')
    .join(' ');
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of their age. */
export function grassMarks(data: StoryFinds, ma: number): GrassMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function grasslandsText(marks: readonly GrassMark[]): string {
  if (marks.length === 0) return 'No find of the grasslands near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the grasslands`;
}

/**
 * A find's card: its kind of evidence and whether its reading is argued, what it says of the
 * plants, its region, when, what it keeps, what is argued, what could not be read, and where, with
 * its papers.
 */
export function grassCard(find: GrassFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.vegetation,
    find.when,
    find.what,
    ...[find.argued, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Evidence', evidenceLine(find)],
      ['Plants then', find.vegetation.text],
      ['Region', regionName(find.region)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Argued', find.argued),
      ...optional('Not read', find.unread),
      ['Place', `${site.name}. ${find.where.text}`],
    ],
    links: claimLinks(claims),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if its age is within `aroundMa` of it.
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : grassCard(find, site);
}
