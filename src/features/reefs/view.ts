/**
 * What the reef builders' part decides (#1770), as pure functions: whether it is drawn, which finds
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
import { builderName } from './builders';
import { REEF_FINDS, type Claim, type ReefFind } from './finds';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function reefsOn(state: ViewState): boolean {
  return findStoryOn(state, 'reefs');
}

export type ReefMark = FindMark<ReefFind>;

const FINDS: ReadonlyMap<string, ReefFind> = new Map(REEF_FINDS.map((find) => [find.id, find]));

/** A find's look: its builder group's colour, and its outline dashed if who built it is argued. */
export function findClass(find: ReefFind): string {
  return [
    `is-builders-${find.builders}`,
    standingClass(find.disputed === true ? 'disputed' : undefined),
  ]
    .filter((part) => part !== '')
    .join(' ');
}

/** Its builder group, as the key names it, and whether that is argued. */
export function builderLine(find: ReefFind): string {
  const name = builderName(find.builders);
  return find.disputed === true
    ? `${name}. Disputed: who built it, or whether it was a reef, is argued.`
    : `${name}.`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they grew. */
export function reefMarks(data: StoryFinds, ma: number): ReefMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function reefsText(marks: readonly ReefMark[]): string {
  if (marks.length === 0) return 'No reef of the story near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} reefs`;
}

/**
 * A find's card: its builder group and whether it is argued, who built it, when, what it is, what
 * is argued, notices, what could not be read, and where, with its papers.
 */
export function reefCard(find: ReefFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.built,
    find.when,
    find.what,
    ...[find.argued, find.notices, find.unread].filter(
      (claim): claim is Claim => claim !== undefined,
    ),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Builders', builderLine(find)],
      ['Built by', find.built.text],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Argued', find.argued),
      ...optional('Notices', find.notices),
      ...optional('Not read', find.unread),
      ['Place', `${site.name}. ${find.where.text}`],
    ],
    links: claimLinks(claims),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if it grew within `aroundMa` of it.
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : reefCard(find, site);
}
