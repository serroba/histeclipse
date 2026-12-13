/**
 * What the dinosaurs' part decides (#1767), as pure functions: whether it is drawn, which finds are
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
import { DINOSAUR_FINDS, type Claim, type DinosaurFind } from './finds';
import { lineageLine } from './lineage';
import { rowName } from './rows';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function dinosaursOn(state: ViewState): boolean {
  return findStoryOn(state, 'dinosaurs');
}

export type DinosaurMark = FindMark<DinosaurFind>;

const FINDS: ReadonlyMap<string, DinosaurFind> = new Map(
  DINOSAUR_FINDS.map((find) => [find.id, find]),
);

/** A find's look: its lineage's colour, and its outline dashed if its place or claim is argued. */
export function findClass(find: DinosaurFind): string {
  return [
    `is-lineage-${find.lineage}`,
    standingClass(find.standing === undefined ? undefined : 'disputed'),
  ]
    .filter((part) => part !== '')
    .join(' ');
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function dinosaurMarks(data: StoryFinds, ma: number): DinosaurMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function dinosaursText(marks: readonly DinosaurMark[]): string {
  if (marks.length === 0) return 'No find of the dinosaurs near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the dinosaurs`;
}

/**
 * A find's card: the animal, its lineage and what is argued of it, its branch, when, what it
 * keeps, how big, what is argued, notices, what could not be read, where else it is told, and
 * where, with its papers.
 */
export function dinosaurCard(find: DinosaurFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.when,
    find.what,
    ...[find.size, find.argued, find.notices, find.unread].filter(
      (claim): claim is Claim => claim !== undefined,
    ),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Lineage', `${lineageLine(find)}.`],
      ['Branch', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Size', find.size),
      ...optional('Argued', find.argued),
      ...optional('Notices', find.notices),
      ...optional('Not read', find.unread),
      ...(find.elsewhere === undefined ? [] : [['Also told', find.elsewhere] as const]),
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
  return find === undefined || site === undefined ? null : dinosaurCard(find, site);
}
