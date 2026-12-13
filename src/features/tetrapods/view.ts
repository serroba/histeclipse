/**
 * What the four-limbed animals' part decides (#1728), as pure functions: whether they are drawn,
 * which finds are marked at a moment and where the plates had them, how each looks, and a find's
 * card. What every story of finds decides alike is `data/storyFinds.ts`'s.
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
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { TETRAPOD_FINDS, type Claim, type TetrapodFind } from './finds';
import { rowName } from './rows';
import { stageName } from './stages';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function tetrapodsOn(state: ViewState): boolean {
  return findStoryOn(state, 'tetrapods');
}

export type TetrapodMark = FindMark<TetrapodFind>;

const FINDS: ReadonlyMap<string, TetrapodFind> = new Map(
  TETRAPOD_FINDS.map((find) => [find.id, find]),
);

/** A find's look: its limbs' colour. */
export function findClass(find: TetrapodFind): string {
  return `is-stage-${find.stage}`;
}

/** What its limbs were, as the key names it, "probably" where its paper says so. */
export function limbsName(find: TetrapodFind): string {
  return find.probable === true ? `${stageName(find.stage)}, probably` : stageName(find.stage);
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function tetrapodMarks(data: StoryFinds, ma: number): TetrapodMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function tetrapodsText(marks: readonly TetrapodMark[]): string {
  if (marks.length === 0) return 'No four-limbed animals’ find near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} four-limbed animals’ finds`;
}

/**
 * A find's card: the animal, what its limbs were and why, its branch, when, what it keeps, how
 * big, what is argued, what could not be read and where, with its papers.
 */
export function tetrapodCard(find: TetrapodFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.limbs,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread, find.where].filter(
      (claim): claim is Claim => claim !== undefined,
    ),
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Limbs', `${limbsName(find)}. ${find.limbs.text}`],
      ['Branch', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Size', find.size),
      ...optional('Argued', find.argued),
      ...optional('Not read', find.unread),
      ['Place', find.where === undefined ? site.name : `${site.name}. ${find.where.text}`],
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
  return find === undefined || site === undefined ? null : tetrapodCard(find, site);
}
