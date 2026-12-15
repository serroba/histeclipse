/**
 * What the apes' part decides (#1786), as pure functions: whether it is drawn, which finds are
 * marked at a moment and where the plates had them, how each looks, and a find's card. What every
 * story of finds decides alike is `data/storyFinds.ts`'s.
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
import { APE_FINDS, type ApeFind, type Claim, type Walk } from './finds';
import { rowName } from './rows';
import { walkLine } from './walks';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function apesOn(state: ViewState): boolean {
  return findStoryOn(state, 'apes');
}

export type ApeMark = FindMark<ApeFind>;

const FINDS: ReadonlyMap<string, ApeFind> = new Map(APE_FINDS.map((find) => [find.id, find]));

/** A walk's class: "is-walk-climbing". */
export function walkClass(walk: Walk): string {
  return `is-walk-${walk}`;
}

/** A find's look: its walk's colour, and its outline dashed if its walking is argued. */
export function findClass(find: ApeFind): string {
  return [walkClass(find.walk), standingClass(find.walk === 'argued' ? 'disputed' : undefined)]
    .filter((part) => part !== '')
    .join(' ');
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function apeMarks(data: StoryFinds, ma: number): ApeMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function apesText(marks: readonly ApeMark[]): string {
  if (marks.length === 0) return 'No find of the apes before Homo near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the apes before Homo`;
}

/**
 * A find's card: how it walked and what it is read from, the reading, the other reading and who
 * holds each, its branch, when, what it keeps, what could not be read, and where, with its papers.
 */
export function apeCard(find: ApeFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.walked,
    ...[find.argued, find.who].filter((claim): claim is Claim => claim !== undefined),
    find.when,
    find.what,
    ...[find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Walked', walkLine(find)],
      ['How', find.walked.text],
      ...optional('Argued', find.argued),
      ...optional('Who argues', find.who),
      ['Branch', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Not read', find.unread),
      ['Place', `${site.name}. ${find.where.text}`],
    ],
    links: claimLinks(claims),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if it lived within `aroundMa` of it.
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : apeCard(find, site);
}
