/**
 * What the horses' part decides (#1772), as pure functions: whether it is drawn, which finds are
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
import { HORSE_FINDS, type Claim, type HorseFind, type Stage } from './finds';
import { rowName } from './rows';
import { stageLine } from './stages';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function horsesOn(state: ViewState): boolean {
  return findStoryOn(state, 'horses');
}

export type HorseMark = FindMark<HorseFind>;

const FINDS: ReadonlyMap<string, HorseFind> = new Map(HORSE_FINDS.map((find) => [find.id, find]));

/** A stage's class: "is-stage-3", "is-stage-unknown". */
export function stageClass(stage: Stage): string {
  return `is-stage-${String(stage)}`;
}

/** A find's look: its stage's colour, and its outline dashed if its place, stage or claim is argued. */
export function findClass(find: HorseFind): string {
  return [
    stageClass(find.stage),
    standingClass(find.standing === undefined ? undefined : 'disputed'),
  ]
    .filter((part) => part !== '')
    .join(' ');
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function horseMarks(data: StoryFinds, ma: number): HorseMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function horsesText(marks: readonly HorseMark[]): string {
  if (marks.length === 0) return 'No find of the horses near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the horses`;
}

/**
 * A find's card: the animal, its key stage and what is argued of it, why that stage, its branch,
 * when, what it keeps, how big, what is argued, what could not be read, and where, with its papers.
 */
export function horseCard(find: HorseFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.stageSaid,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Key', `${stageLine(find)}.`],
      ['Toes and teeth', find.stageSaid.text],
      ['Branch', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Size', find.size),
      ...optional('Argued', find.argued),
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
  return find === undefined || site === undefined ? null : horseCard(find, site);
}
